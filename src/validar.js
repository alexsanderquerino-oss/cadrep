export const dig = (s) => String(s ?? '').replace(/\D/g, '');
const repetido = (d) => /^(\d)\1+$/.test(d);

const cpfOk = (s) => {
  const d = dig(s);
  if (d.length !== 11 || repetido(d)) return false;
  return [9, 10].every((n) => {
    let t = 0;
    for (let i = 0; i < n; i++) t += +d[i] * (n + 1 - i);
    return ((t * 10) % 11) % 10 === +d[n];
  });
};

const cnpjOk = (s) => {
  const d = dig(s);
  if (d.length !== 14 || repetido(d)) return false;
  const dv = (n) => {
    let t = 0, p = n - 7;
    for (let i = 0; i < n; i++) { t += +d[i] * p--; if (p < 2) p = 9; }
    return t % 11 < 2 ? 0 : 11 - (t % 11);
  };
  return dv(12) === +d[12] && dv(13) === +d[13];
};

const pisOk = (s) => {
  const d = dig(s);
  if (d.length !== 11) return false;
  const t = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2].reduce((a, w, i) => a + w * d[i], 0);
  const r = 11 - (t % 11);
  return (r >= 10 ? 0 : r) === +d[10];
};

const REGRAS = {
  tel: {
    fmt: (d) => (d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d),
    ok: (s) => [10, 11].includes(dig(s).length),
    msg: 'Telefone inválido. Informe o DDD e o número.',
  },
  cpf: { fmt: (d) => d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'), ok: cpfOk, msg: 'CPF inválido.' },
  cnpj: { fmt: (d) => d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'), ok: cnpjOk, msg: 'CNPJ inválido.' },
  cep: { fmt: (d) => d.replace(/(\d{5})(\d{3})/, '$1-$2'), ok: (s) => dig(s).length === 8, msg: 'CEP inválido. Informe 8 números.' },
  pis: { fmt: (d) => d, ok: pisOk, msg: 'PIS inválido.' },
};

/** Valida e formata um valor. Campo vazio nunca gera erro (obrigatoriedade é checada no envio). */
export function validar(tipo, valor) {
  const regra = REGRAS[tipo];
  if (!regra || !valor) return { valor, erro: '' };
  if (!regra.ok(valor)) return { valor, erro: regra.msg };
  return { valor: regra.fmt(dig(valor)), erro: '' };
}

export const dataBR = (s) => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '');
