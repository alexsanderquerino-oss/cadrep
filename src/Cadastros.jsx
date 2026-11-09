import { useEffect, useState } from 'react';
import { api } from './api.js';
import { visiveis } from './campos.js';
import { dataBR } from './validar.js';
import { opcoesDe } from './Ficha.jsx';

function Impressao({ id, voltar }) {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { api.get(`/fichas/${id}`).then(setD).catch((e) => setErro(e.message)); }, [id]);
  if (erro) return <p className="aviso erro">{erro}</p>;
  if (!d) return <p>Carregando…</p>;
  const mostra = (c) => {
    const v = d[c.n] ?? '';
    if (c.k === 'date') return dataBR(v);
    if (c.k === 'select') return opcoesDe(c, null).find(([val]) => val === v)?.[1] ?? v;
    return v;
  };
  return (
    <div className="folha">
      <div className="acoes sem-impressao">
        <button onClick={voltar}>Voltar</button>
        <button className="primario" onClick={() => window.print()}>Imprimir</button>
      </div>
      <h1>Cadastro de representante</h1>
      {visiveis(d).map((s) => (
        <section key={s.t}>
          <h2>{s.t}</h2>
          <dl>{s.c.filter((c) => c.k !== 'check').map((c) => <div key={c.n} style={{ '--w': Math.min(c.w * 2, 12) }}><dt>{c.l}</dt><dd>{mostra(c) || '—'}</dd></div>)}</dl>
          {s.c.some((c) => c.k === 'check') && <p><b>Solicitações:</b> {s.c.filter((c) => c.k === 'check' && d[c.n]).map((c) => c.l).join(', ') || '—'}</p>}
        </section>
      ))}
      <section className="assinaturas"><div>E-mail do representante:</div><div>Senha:</div><div>Aparelho:</div><div>Nº da linha de dados:</div></section>
    </div>
  );
}

export default function Cadastros() {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [aberta, setAberta] = useState(null);
  useEffect(() => { api.get('/fichas').then(setLista).catch((e) => setErro(e.message)); }, []);

  if (aberta) return <Impressao id={aberta} voltar={() => setAberta(null)} />;
  return (
    <>
      <h1>Fichas cadastrais registradas</h1>
      {erro && <p className="aviso erro">Não foi possível carregar as fichas: {erro}</p>}
      <div className="tabela-rolagem">
        <table>
          <thead><tr><th>Nº</th><th>Enviada em</th><th>Representante</th><th>Início</th><th>Auxiliar</th><th>Cidade</th><th>RG</th><th>CPF</th><th /></tr></thead>
          <tbody>
            {lista?.length === 0 && <tr><td colSpan={9} className="vazio">Nenhuma ficha enviada ainda.</td></tr>}
            {lista?.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td><td>{r.cadastrado}</td><td>{r.nome_completo}</td><td>{dataBR(r.data_inicio)}</td>
                <td>{r.auxiliar}</td><td>{r.cidade}/{r.uf}</td><td>{r.rg}</td><td>{r.cpf}</td>
                <td><button onClick={() => setAberta(r.id)}>Imprimir</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
