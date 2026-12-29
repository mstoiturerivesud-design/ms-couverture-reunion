import { handleCallback } from '@vercel/queue';

// Le destinataire et les réglages de livraison ne dépendent jamais du navigateur.
export const POST = handleCallback(async (data, meta) => {
  const response = await fetch('https://formsubmit.co/ajax/couvreurlareunion@gmail.com', {
    method:'POST',
    headers:{Accept:'application/json','Content-Type':'application/json',
      Origin:'https://couvreur974.fr', Referer:'https://couvreur974.fr/contact.html'},
    body:JSON.stringify({...data, _subject:'Nouvelle demande de devis — couvreur974.fr',
      _captcha:'false', _template:'table'}),
    signal:AbortSignal.timeout(240000)
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || ![true,'true'].includes(result?.success)) {
    throw new Error('Transmission non confirmée, statut ' + response.status);
  }
  console.info('devis974: transmission confirmée', meta.deliveryCount);
}, {
  visibilityTimeoutSeconds:300,
  retry: (_error, meta) => ({ afterSeconds: Math.min(7200, 300 * 2 ** (meta.deliveryCount - 1)) })
});
