import { put } from '@vercel/blob';
import { barrar } from './_auth.js';

const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX = 4 * 1024 * 1024; // a Vercel aceita até ~4,5 MB por requisição

async function corpo(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const partes = [];
  for await (const p of req) partes.push(p);
  return Buffer.concat(partes);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido.' });
  if (await barrar(req, res)) return;
  const tipo = req.headers['x-tipo'] || 'image/jpeg';
  if (!TIPOS[tipo]) return res.status(400).json({ erro: 'Formato de imagem não aceito.' });
  const buf = await corpo(req);
  if (!buf.length) return res.status(400).json({ erro: 'Arquivo vazio.' });
  if (buf.length > MAX) return res.status(413).json({ erro: 'Foto grande demais.' });
  try {
    const b = await put('tattoos/foto.' + TIPOS[tipo], buf, { access: 'public', addRandomSuffix: true, contentType: tipo });
    res.status(200).json({ url: b.url });
  } catch (e) {
    res.status(500).json({ erro: 'Falha ao salvar a foto. Confira se o Blob está conectado ao projeto.' });
  }
}
