import { barrar } from './_auth.js';

export default async function handler(req, res) {
  if (await barrar(req, res)) return;
  res.status(200).json({ ok: true });
}
