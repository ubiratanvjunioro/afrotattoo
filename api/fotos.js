import { list } from '@vercel/blob';

// Lista pública das fotos da galeria (mais novas primeiro).
export default async function handler(req, res) {
  try {
    const blobs = [];
    let cursor;
    do {
      const r = await list({ prefix: 'tattoos/', cursor, limit: 1000 });
      blobs.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=60');
    res.status(200).json(blobs.map(b => ({ url: b.url, nome: b.pathname, data: b.uploadedAt })));
  } catch (e) {
    res.status(500).json({ erro: 'Não foi possível listar as fotos.' });
  }
}
