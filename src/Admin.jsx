import { useEffect, useState } from 'react';
import { api } from './api.js';

const TIPOS = [
  { k: 'auxiliares', t: 'Auxiliares', c: [['nome', 'Nome'], ['email', 'E-mail']] },
  { k: 'atendentes', t: 'Atendentes', c: [['nome', 'Nome']] },
  { k: 'supervisores', t: 'Supervisores', c: [['nome', 'Nome'], ['email', 'E-mail']] },
  { k: 'bancos', t: 'Bancos', c: [['banco', 'Nome do banco']] },
];

export function Login({ aoEntrar }) {
  const [v, setV] = useState({ login: '', senha: '' });
  const [erro, setErro] = useState('');
  const entrar = async (e) => {
    e.preventDefault();
    try { await api.post('/login', v); aoEntrar(); } catch { setErro('Login ou senha incorretos.'); }
  };
  return (
    <form onSubmit={entrar} className="login">
      <h1>Entrar na administração</h1>
      {erro && <p className="aviso erro" role="alert">{erro}</p>}
      <div className="campo"><label htmlFor="l">Login</label><input id="l" value={v.login} onChange={(e) => setV({ ...v, login: e.target.value })} autoComplete="username" /></div>
      <div className="campo"><label htmlFor="s">Senha</label><input id="s" type="password" value={v.senha} onChange={(e) => setV({ ...v, senha: e.target.value })} autoComplete="current-password" /></div>
      <div className="acoes"><button className="primario">Entrar</button></div>
    </form>
  );
}

function Lista({ tipo, itens, recarregar }) {
  const [novo, setNovo] = useState({});
  const [erro, setErro] = useState('');
  const run = async (fn) => { setErro(''); try { await fn(); await recarregar(); } catch (e) { setErro(e.message); } };
  const adicionar = (e) => { e.preventDefault(); run(async () => { await api.post(`/admin/${tipo.k}`, novo); setNovo({}); }); };
  return (
    <section className="cartao">
      <h2>{tipo.t}</h2>
      <form onSubmit={adicionar} className="linha-add">
        {tipo.c.map(([n, l]) => <input key={n} aria-label={l} placeholder={l} value={novo[n] ?? ''} onChange={(e) => setNovo({ ...novo, [n]: e.target.value })} required />)}
        <button className="primario">Adicionar</button>
      </form>
      {erro && <p className="aviso erro">{erro}</p>}
      <div className="rolagem">
        <table><tbody>
          {itens.length === 0 && <tr><td className="vazio">Nenhum item cadastrado.</td></tr>}
          {itens.map((i) => (
            <tr key={i.id}>
              {tipo.c.map(([n]) => <td key={n}>{i[n]}</td>)}
              <td className="dir"><button onClick={() => window.confirm(`Excluir "${i[tipo.c[0][0]]}"?`) && run(() => api.del(`/admin/${tipo.k}/${i.id}`))}>Excluir</button></td>
            </tr>
          ))}
        </tbody></table>
      </div>
    </section>
  );
}

export default function Admin() {
  const [listas, setListas] = useState(null);
  const [precisaLogin, setPrecisaLogin] = useState(false);
  const [erro, setErro] = useState('');
  const carregar = () => api.get('/admin/listas').then((l) => { setListas(l); setPrecisaLogin(false); }).catch((e) => (e.status === 401 ? setPrecisaLogin(true) : setErro(e.message)));
  useEffect(() => { carregar(); }, []);

  if (precisaLogin) return <Login aoEntrar={carregar} />;
  return (
    <>
      <h1>Configurações e parâmetros</h1>
      {erro && <p className="aviso erro">{erro}</p>}
      {listas && <div className="admin-grade">{TIPOS.map((t) => <Lista key={t.k} tipo={t} itens={listas[t.k] ?? []} recarregar={carregar} />)}</div>}
    </>
  );
}
