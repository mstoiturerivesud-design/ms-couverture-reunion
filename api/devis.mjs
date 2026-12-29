import { getCache } from '@vercel/functions';
import { send } from '@vercel/queue';
import { createHash } from 'node:crypto';

const fields = ['nom','telephone','commune','besoin','urgence','email','message'];
const reply = (status, success=false) => Response.json({success}, {
  status, headers:{'Cache-Control':'no-store'}
});

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (!['https://couvreur974.fr','https://www.couvreur974.fr'].includes(origin)) return reply(403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
  if (Number(request.headers.get('content-length')) > 32768) return reply(413);
  let input;
  try { input = await request.json(); } catch { return reply(400); }
  if (!input || input._honey || !/^[a-f0-9-]{36}$/i.test(input.reference || '')) return reply(400);
  const receipt = 'delivered-' + input.reference;
  if (input.delivered === true) {
    await getCache().set(receipt, true, { ttl: 86400 });
    return reply(200,true);
  }
  const fieldsData = {};
  for (const key of fields) {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length > (key === 'message' ? 5000 : 254)) return reply(400);
    if (value.trim()) fieldsData[key] = value.trim();
  }
  if (!fieldsData.nom || !fieldsData.telephone) return reply(400);
  const key = createHash('sha256').update(JSON.stringify([input.reference,fieldsData])).digest('hex');
  try {
    await send('devis974', { ...fieldsData, reference:input.reference }, {
      delaySeconds:600, retentionSeconds:86400, idempotencyKey:key
    });
    return reply(202,true);
  } catch {
    console.error('devis974: publication non confirmée');
    return reply(503);
  }
}
