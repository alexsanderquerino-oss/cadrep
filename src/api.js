/*
 * Contrato da API esperado pelo front-end (JSON, cookie de sessão para /admin):
 *   GET    /api/opcoes            -> { supervisores:[{id,nome}], auxiliares:[{id,nome}], atendentes:[{id,nome}], bancos:[{id,banco}] }
 *                                    (auxiliares e atendentes: somente ativos)
 *   POST   /api/fichas            -> grava a ficha (campos planos, mesmos nomes do formulário PHP) e envia os e-mails
 *   GET    /api/fichas            -> [{ id, cadastrado, nome_completo, data_inicio, auxiliar, cidade, uf, rg, cpf }]
 *   GET    /api/fichas/:id        -> ficha completa, campos planos, com supervisor/auxiliar já como nome
 *   POST   /api/login             -> { login, senha }  (401 se inválido)
 *   GET    /api/admin/listas      -> { auxiliares, atendentes, supervisores, bancos }  (401 sem sessão)
 *   POST   /api/admin/:tipo       -> cria item;  DELETE /api/admin/:tipo/:id -> remove
 */
const BASE = import.meta.env.VITE_API_URL ?? '/api';

async function req(method, path, body) {
  const r = await fetch(BASE + path, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({}))).erro || `Erro ${r.status}`;
    throw Object.assign(new Error(msg), { status: r.status });
  }
  return r.status === 204 ? null : r.json();
}

export const api = {
  get: (p) => req('GET', p),
  post: (p, b) => req('POST', p, b ?? {}),
  del: (p) => req('DELETE', p),
};
