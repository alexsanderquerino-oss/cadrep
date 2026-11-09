import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { visiveis } from './campos.js';
import { validar } from './validar.js';

const nomes = (l = []) => l.map((x) => x.nome ?? x.banco);

export function opcoesDe(def, opcoes) {
  if (Array.isArray(def.o)) return def.o.map((o) => (Array.isArray(o) ? o : [o, o]));
  const l = def.o === 'envio' ? [...nomes(opcoes?.auxiliares), ...nomes(opcoes?.supervisores)] : nomes(opcoes?.[def.o]);
  return l.map((x) => [x, x]);
}

function Campo({ def, valor = '', erro, opcoes, onChange, onBlur }) {
  const id = `c_${def.n}`;
  const comum = { id, name: def.n, value: valor, onBlur, 'aria-invalid': !!erro, onChange: (e) => onChange(def.up ? e.target.value.toUpperCase() : e.target.value) };
  let ctl;
  if (def.k === 'select') {
    ctl = <select {...comum}><option value="">Selecione</option>{opcoesDe(def, opcoes).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  } else if (def.k === 'textarea') {
    ctl = <textarea {...comum} rows={5} />;
  } else if (def.k === 'check') {
    return (
      <label className="check" style={{ gridColumn: `span ${def.w}` }}>
        <input type="checkbox" checked={!!valor} onChange={(e) => onChange(e.target.checked ? def.l : '')} /> {def.l}
      </label>
    );
  } else {
    ctl = <input {...comum} type={def.k || 'text'} placeholder={def.ph} />;
  }
  return (
    <div className="campo" style={{ '--w': def.w }}>
      <label htmlFor={id}>{def.l}{def.r ? <span className="req" title="Obrigatório"> *</span> : null}</label>
      {ctl}
      {erro && <small className="erro">{erro}</small>}
    </div>
  );
}

export default function Ficha() {
  const [dados, setDados] = useState({});
  const [erros, setErros] = useState({});
  const [opcoes, setOpcoes] = useState(null);
  const [aviso, setAviso] = useState(null); // { tipo: 'erro' | 'ok', titulo, itens }
  const [enviando, setEnviando] = useState(false);
  const avisoRef = useRef(null);

  useEffect(() => {
    api.get('/opcoes').then(setOpcoes).catch((e) => setAviso({ tipo: 'erro', titulo: `Não foi possível carregar as listas (${e.message}).` }));
  }, []);
  useEffect(() => { if (aviso) avisoRef.current?.focus(); }, [aviso]);

  const secoes = visiveis(dados);
  const set = (n, v) => {
    setDados((d) => ({ ...d, [n]: v }));
    setErros((e) => (e[n] ? { ...e, [n]: '' } : e)); // apaga o erro assim que o campo é editado
  };

  const aoSair = (def) => {
    if (!def.v) return;
    const { valor, erro } = validar(def.v, dados[def.n]);
    set(def.n, valor);
    setErros((e) => ({ ...e, [def.n]: erro }));
  };

  async function enviar(ev) {
    ev.preventDefault();
    const campos = secoes.flatMap((s) => s.c);
    const faltam = campos.filter((c) => c.r && !String(dados[c.n] ?? '').trim());
    // revalida a partir dos valores atuais (não depende de erros antigos guardados)
    const invalidos = campos.map((c) => [c, c.v ? validar(c.v, dados[c.n]).erro : '']).filter(([, m]) => m);
    if (faltam.length || invalidos.length) {
      setErros(Object.fromEntries([...faltam.map((c) => [c.n, 'Preencha este campo.']), ...invalidos.map(([c, m]) => [c.n, m])]));
      setAviso({ tipo: 'erro', titulo: 'Corrija os campos abaixo antes de enviar:', itens: [...faltam.map((c) => c.l), ...invalidos.map(([c, m]) => `${c.l}: ${m}`)] });
      return;
    }
    setAviso(null);
    setEnviando(true);
    try {
      const payload = Object.fromEntries(campos.map((c) => [c.n, dados[c.n] ?? '']));
      const r = await api.post('/fichas', payload);
      setDados({}); setErros({});
      setAviso({ tipo: 'ok', titulo: r.email === false ? 'Ficha gravada, mas o e-mail para o escritório não foi enviado. Avise a T.I.' : 'Ficha cadastral enviada com sucesso.' });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setAviso({ tipo: 'erro', titulo: `Não foi possível enviar a ficha: ${e.message}` });
    } finally { setEnviando(false); }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1>Ficha cadastral de representação</h1>
      {aviso && (
        <div ref={avisoRef} tabIndex={-1} role="alert" className={`aviso ${aviso.tipo}`}>
          <strong>{aviso.titulo}</strong>
          {aviso.itens && <ul>{aviso.itens.map((i) => <li key={i}>{i}</li>)}</ul>}
        </div>
      )}
      {secoes.map((s) => (
        <fieldset key={s.t} className="sec">
          <legend>{s.t}{s.dica && <small>{s.dica}</small>}</legend>
          <div className="grade">
            {s.c.map((c) => <Campo key={c.n} def={c} valor={dados[c.n]} erro={erros[c.n]} opcoes={opcoes} onChange={(v) => set(c.n, v)} onBlur={() => aoSair(c)} />)}
          </div>
        </fieldset>
      ))}
      <div className="acoes">
        <button className="primario" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar ficha'}</button>
        <button type="button" onClick={() => { setDados({}); setErros({}); setAviso(null); }}>Limpar</button>
      </div>
    </form>
  );
}
