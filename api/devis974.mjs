import { randomUUID } from 'node:crypto';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = code => res.status(code).json({success:false});
  if (req.method !== 'POST') return fail(405);
  if (!['https://couvreur974.fr','https://www.couvreur974.fr'].includes(req.headers.origin)) return fail(403);
  if (!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) return fail(415);
  const fields = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body;
  if (!fields || fields._honey) return fail(400);
  const data = {};
  for (const [k,n] of Object.entries({nom:100,telephone:32,besoin:100,urgence:60,commune:60,email:254,message:5000})) {
    const v = fields[k] ?? '';
    if (typeof v !== 'string' || v.length > n || (k !== 'message' && /[\r\n]/.test(v))) return fail(400);
    data[k] = v.trim();
  }
  if (!data.nom || !/^[+0-9(). -]+$/.test(data.telephone) || data.telephone.replace(/\D/g,'').length < 6) return fail(400);
  data.id = typeof fields.reference === 'string' && /^[a-f0-9-]{36}$/.test(fields.reference) ? fields.reference : randomUUID();
  const url = process.env.DEVIS974_URL || 'https://script.google.com/macros/s/AKfycbyclVg0bLghtXZk3QOwCQ2rM7kLQZA5VaaOeJ52jQ_f--7fsUknOuytLdppS9w3yXIA/exec';
  if (!url?.startsWith('https://script.google.com/macros/s/')) return fail(503);
  try {
    const r = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(22000)});
    if (!r.ok || (await r.json()).status !== 'sent') return fail(502);
    if (!req.headers.accept?.includes('application/json')) return res.redirect(303,'/merci.html');
    return res.status(200).json({success:true});
  } catch { return fail(502); }
}
