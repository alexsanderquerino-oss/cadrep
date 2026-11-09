import { useState } from 'react';
import Ficha from './Ficha.jsx';
import Cadastros from './Cadastros.jsx';
import Admin from './Admin.jsx';

const ABAS = [['ficha', 'Nova ficha', Ficha], ['fichas', 'Fichas enviadas', Cadastros], ['admin', 'Administração', Admin]];

export default function App() {
  const [aba, setAba] = useState('ficha');
  const Tela = ABAS.find(([k]) => k === aba)[2];
  return (
    <>
      <header className="topo sem-impressao">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Fuzil" />
        <nav aria-label="Principal">
          {ABAS.map(([k, t]) => <button key={k} className={k === aba ? 'ativa' : ''} aria-current={k === aba ? 'page' : undefined} onClick={() => setAba(k)}>{t}</button>)}
        </nav>
      </header>
      <main><Tela /></main>
    </>
  );
}
