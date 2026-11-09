// Esquema do formulário. n = nome do campo (igual ao formulário PHP), l = rótulo, w = colunas (de 12),
// r = obrigatório, k = tipo, o = opções, v = validação/máscara, s = condição para exibir.
export const UF = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const SN = ['Sim', 'Não'];
const F = (n, l, w, x = {}) => ({ n, l, w, ...x });
const casado = (f) => f.est_civil_rep === 'Casado';
const filhos = (f) => f.op2 === 'Sim';
const rpa = (f) => f.op3 === 'RPA';
const pj = (f) => f.op3 && f.op3 !== 'RPA';

export const SECOES = [
  { t: 'Dados principais', c: [
    F('bandeira', 'Bandeira', 3, { r: 1, k: 'select', o: [['01 - Fuzil', 'Fuzil'], ['05 - Gol Atacado', 'Gol Atacado'], ['03 - Mantiqueira Atacado', 'Mantiqueira Atacado'], ['06 - Stok Atacado', 'Stok Atacado'], ['04 - VG Atacado', 'VG Atacado']] }),
    F('data_ini', 'Data de início', 3, { r: 1, k: 'date' }),
    F('supervisor', 'Supervisor', 3, { r: 1, k: 'select', o: 'supervisores' }),
    F('auxiliar', 'Auxiliar', 3, { k: 'select', o: 'auxiliares' }),
    F('indicacao', 'Indicação', 3, { r: 1, k: 'select', o: ['Promotor', 'Comercial Interno', 'Outros'] }),
  ] },
  { t: 'Dados do contratado', c: [
    F('nome_rep', 'Nome completo', 12, { r: 1 }),
    F('end_rep', 'Endereço', 9, { r: 1 }), F('num_rep', 'Nº', 3, { r: 1 }),
    F('bairro_rep', 'Bairro', 6, { r: 1 }), F('comple_rep', 'Complemento', 6),
    F('cep_rep', 'CEP', 3, { r: 1, v: 'cep', ph: '00000-000' }),
    F('cid_rep', 'Cidade', 6, { r: 1 }), F('uf_rep', 'UF', 3, { r: 1, k: 'select', o: UF }),
    F('naturalidade', 'Natural de', 3, { r: 1 }), F('nacional_rep', 'Nacionalidade', 3, { r: 1 }),
    F('data_nasc_rep', 'Data de nascimento', 3, { r: 1, k: 'date' }),
    F('est_civil_rep', 'Estado civil', 3, { r: 1, k: 'select', o: [['Solteiro', 'Solteiro'], ['Casado', 'Casado'], ['Divorciado', 'Divorciado'], ['Separado', 'Separado'], ['Viuvo', 'Viúvo']] }),
    F('rg_rep', 'RG', 3, { r: 1 }), F('org_exp_rep', 'Órgão expedidor', 3, { r: 1, up: 1 }),
    F('data_expedicao', 'Data de expedição', 3, { r: 1, k: 'date' }),
    F('cpf_rep', 'CPF', 3, { r: 1, v: 'cpf', ph: 'Apenas números' }),
    F('nome_mae', 'Nome da mãe', 6, { r: 1 }), F('nome_pai', 'Nome do pai', 6, { r: 1 }),
    F('tel_rep', 'Telefone fixo', 3, { r: 1, v: 'tel', k: 'tel' }), F('cell_rep', 'Celular', 3, { r: 1, v: 'tel', k: 'tel' }),
    F('outro_rep', 'Outro telefone', 3, { v: 'tel', k: 'tel' }), F('whatsapp', 'WhatsApp', 3, { v: 'tel', k: 'tel' }),
    F('instrucao', 'Grau de instrução', 4, { r: 1, k: 'select', o: ['Analfabeto', 'Fundamental Incompleto', 'Fundamental Completo', 'Médio Incompleto', 'Médio Completo', 'Superior Incompleto', 'Superior Completo', 'Pós-Graduação', 'Mestrado', 'Doutorado'] }),
    F('email_rep', 'E-mail', 4, { r: 1, k: 'email' }),
    F('op2', 'Tem filhos', 4, { k: 'select', o: SN }),
  ] },
  { t: 'Dados do cônjuge', s: casado, c: [
    F('conjuge', 'Nome completo', 4), F('data_nasc_conj', 'Data de nascimento', 3, { k: 'date' }),
    F('cpf_conj', 'CPF', 3, { v: 'cpf' }), F('op1', 'Cônjuge é dependente', 2, { k: 'select', o: SN }),
  ] },
  { t: 'Filhos', s: filhos, c: [1, 2, 3, 4].flatMap((i) => [
    F(`f${i}`, `Filho ${i}: nome`, 6), F(`cpf_f${i}`, 'CPF', 3, { v: 'cpf' }), F(`data_nasc_f${i}`, 'Nascimento', 3, { k: 'date' }),
  ]) },
  { t: 'Experiência profissional', c: [
    F('estabelecimento', 'Estabelecimento', 8, { r: 1 }), F('contato', 'Contato', 4, { r: 1 }),
    F('tel_contato', 'Telefone', 6, { r: 1, v: 'tel', k: 'tel' }), F('corcesp', 'CORCESP', 6, { r: 1 }),
  ] },
  { t: 'Firma de representação comercial', c: [
    F('op3', 'Tipo', 3, { r: 1, k: 'select', o: ['RPA', 'MEI', 'Simples Nacional', 'Lucro Real Presumido'] }),
    F('num_pis', 'Nº do PIS', 3, { r: 1, v: 'pis', s: rpa, ph: 'Apenas números' }),
    F('razao', 'Razão social', 9, { r: 1, s: pj }),
    F('cnpj', 'CNPJ', 6, { r: 1, v: 'cnpj', s: pj, ph: 'Apenas números' }), F('ie', 'Inscrição estadual', 6, { r: 1, s: pj }),
    F('end', 'Endereço', 10, { r: 1, s: pj }), F('num_emp', 'Nº', 2, { r: 1, s: pj }),
    F('bairro_emp', 'Bairro', 3, { r: 1, s: pj }), F('comple_emp', 'Complemento', 3, { s: pj }),
    F('cidade_emp', 'Cidade', 4, { r: 1, s: pj }), F('uf_emp', 'UF', 2, { r: 1, k: 'select', o: UF, s: pj }),
  ] },
  { t: 'Informações bancárias', c: [
    F('situacao_cadastral', 'Pessoa', 4, { k: 'select', o: [['Pessoa fisica', 'Física'], ['Pessoa Juridica', 'Jurídica']] }),
    F('op4', 'Tipo de conta', 4, { r: 1, k: 'select', o: ['Conta Corrente', 'Conta Poupança'] }),
    F('banco', 'Banco', 4, { r: 1, k: 'select', o: 'bancos' }),
    F('agencia', 'Agência', 3, { r: 1 }), F('num_conta', 'Nº da conta', 3, { r: 1 }),
    F('titular', 'Nome do titular', 6, { r: 1 }), F('chave_pix', 'Chave PIX', 12),
  ] },
  { t: 'Área de representação', dica: 'Antes de preencher a região, confirme com o departamento de cadastros.', c: [
    F('regiao', 'Região', 12, { r: 1 }),
    F('envio_ficha', 'Ficha enviada por', 6, { r: 1, k: 'select', o: 'envio' }),
    F('atendente', 'Atendente', 6, { r: 1, k: 'select', o: 'atendentes' }),
  ] },
  { t: 'Solicitações e observações', c: [
    ...['Ficha de Clientes', 'Catálogos', 'Promoções', 'Amostras'].map((x, i) => F(`solicitacao${i + 1}`, x, 3, { k: 'check' })),
    F('observacao', 'Observações', 12, { k: 'textarea' }),
  ] },
];

export const visiveis = (dados) => SECOES.filter((s) => !s.s || s.s(dados)).map((s) => ({ ...s, c: s.c.filter((c) => !c.s || c.s(dados)) }));
