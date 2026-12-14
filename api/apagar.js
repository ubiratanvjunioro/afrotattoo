import { del } from '@vercel/blob';
import { barrar } from './_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido.' });
  if (await barrar(req, res)) return;
  const url = req.body && req.body.url;
  if (typeof url !== 'string' || !/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/tattoos\//i.test(url))
    return res.status(400).json({ erro: 'Endereço da foto inválido.' });
  try {
    await del(url);
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ erro: 'Não foi possível apagar a foto.' });
  }
}
