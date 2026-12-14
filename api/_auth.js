import { createHash, timingSafeEqual } from 'node:crypto';

const hash = s => createHash('sha256').update(String(s)).digest();

// Retorna true (e já responde) se a requisição NÃO estiver autorizada.
// Senha errada espera um pouco antes de responder, para atrapalhar tentativas em massa.
export async function barrar(req, res) {
  const senha = process.env.ADMIN_PASSWORD;
  if (!senha) {
    res.status(500).json({ erro: 'A variável ADMIN_PASSWORD ainda não foi configurada na Vercel.' });
    return true;
  }
  let enviada = '';
  try { enviada = decodeURIComponent(req.headers['x-admin-password'] || ''); } catch { /* senha inválida */ }
  if (!timingSafeEqual(hash(senha), hash(enviada))) {
    await new Promise(r => setTimeout(r, 800));
    res.status(401).json({ erro: 'Senha incorreta.' });
    return true;
  }
  return false;
}
