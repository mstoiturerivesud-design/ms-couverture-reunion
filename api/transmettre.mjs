import { getCache } from '@vercel/functions';
import { handleCallback } from '@vercel/queue';

// Le destinataire et les réglages de livraison ne dépendent jamais du navigateur.
export const POST = handleCallback(async (data, meta) => {
  const receipt = 'delivered-' + data.reference;
  if (await getCache().get(receipt).catch(() => false)) return;
  const body = new FormData();
  for (const [k,v] of Object.entries(data)) body.set(k,v);
  body.set('_subject','Nouvelle demande de devis — couvreur974.fr');
  body.set('_captcha','false');
  body.set('_template','table');
  const response = await fetch('https://formsubmit.co/ajax/couvreurlareunion@gmail.com', {
    method:'POST',
    headers:{Accept:'application/json',
      Origin:'https://couvreur974.fr', Referer:'https://couvreur974.fr/contact.html'},
    body,
    signal:AbortSignal.timeout(240000)
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || ![true,'true'].includes(result?.success)) {
    throw new Error('Transmission non confirmée, statut ' + response.status);
  }
  await getCache().set(receipt, true, {ttl: 86400}).catch(() => {});
  console.info('devis974: transmission confirmée', meta.deliveryCount);
}, {
  visibilityTimeoutSeconds:300,
  retry: (_error, meta) => ({ afterSeconds: Math.min(7200, 1800 * 2 ** (meta.deliveryCount - 1)) })
});
