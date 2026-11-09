<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
header('Content-Type: application/json; charset=utf-8');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();

function resp(array $d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function exigeAdmin(): void { if (empty($_SESSION['admin'])) resp(['erro' => 'Login necessário.'], 401); }
function q(mysqli $db, string $sql, array $p = []): mysqli_stmt {
    $st = $db->prepare($sql);
    if ($p) $st->bind_param(str_repeat('s', count($p)), ...$p);
    $st->execute();
    return $st;
}
function linhas(mysqli_stmt $st): array { return $st->get_result()->fetch_all(MYSQLI_ASSOC); }

// campo do formulário => coluna, por tabela (tabelas filhas ligam por id_representante)
const MAPA = [
    'representantes' => ['bandeira' => 'bandeira', 'data_ini' => 'data_inicio', 'indicacao' => 'indicacao', 'nome_rep' => 'nome_completo', 'end_rep' => 'endereco', 'num_rep' => 'numero', 'bairro_rep' => 'bairro', 'comple_rep' => 'complemento', 'cep_rep' => 'cep', 'cid_rep' => 'cidade', 'uf_rep' => 'uf', 'naturalidade' => 'naturalidade', 'nacional_rep' => 'nacionalidade', 'data_nasc_rep' => 'data_nascimento', 'est_civil_rep' => 'estado_civil', 'rg_rep' => 'rg', 'org_exp_rep' => 'orgao_expedidor', 'data_expedicao' => 'data_expedicao', 'cpf_rep' => 'cpf', 'nome_mae' => 'nome_mae', 'nome_pai' => 'nome_pai', 'tel_rep' => 'telefone_fixo', 'cell_rep' => 'celular', 'outro_rep' => 'outro', 'whatsapp' => 'whatsapp', 'instrucao' => 'grau_instrucao', 'email_rep' => 'email', 'op2' => 'tem_filhos'],
    'dados_conjuge' => ['conjuge' => 'nome_completo', 'data_nasc_conj' => 'data_nascimento', 'cpf_conj' => 'cpf', 'op1' => 'conjuge_dependente'],
    'dados_filhos' => ['f1' => 'nome1', 'cpf_f1' => 'cpf1', 'data_nasc_f1' => 'data_nascimento1', 'f2' => 'nome2', 'cpf_f2' => 'cpf2', 'data_nasc_f2' => 'data_nascimento2', 'f3' => 'nome3', 'cpf_f3' => 'cpf3', 'data_nasc_f3' => 'data_nascimento3', 'f4' => 'nome4', 'cpf_f4' => 'cpf4', 'data_nasc_f4' => 'data_nascimento4'],
    'experiencia_profissional' => ['estabelecimento' => 'estabelecimento', 'contato' => 'contato', 'tel_contato' => 'telefone', 'corcesp' => 'corcesp'],
    'firma_representacao' => ['op3' => 'tipo_firma', 'num_pis' => 'num_pis', 'razao' => 'razao_social', 'cnpj' => 'cnpj', 'ie' => 'inscricao_estadual', 'end' => 'endereco', 'num_emp' => 'numero', 'bairro_emp' => 'bairro', 'comple_emp' => 'complemento', 'cidade_emp' => 'cidade', 'uf_emp' => 'uf'],
    'informacoes_bancarias' => ['situacao_cadastral' => 'situacao_cadastral', 'op4' => 'tipo_conta', 'banco' => 'banco', 'agencia' => 'agencia', 'num_conta' => 'num_conta', 'titular' => 'nome_titular', 'chave_pix' => 'chave_pix'],
    'area_representacao' => ['regiao' => 'regiao', 'envio_ficha' => 'enviada_por', 'atendente' => 'atendente'],
    'solicitacoes' => ['solicitacao1' => 'ficha_cliente', 'solicitacao2' => 'catalogo', 'solicitacao3' => 'promocoes', 'solicitacao4' => 'amostras'],
    'observacoes' => ['observacao' => 'observacoes'],
];
const TIPOS = [ // rota => [tabela, colunas, tem coluna "ativo"]
    'auxiliares' => ['cad_auxiliares', ['nome', 'email'], true], 'atendentes' => ['cad_atendentes', ['nome'], true],
    'supervisores' => ['cad_supervisores', ['nome', 'email'], false], 'bancos' => ['cad_bancos', ['banco'], false],
];
const TITULO = ['nome_rep', 'end_rep', 'bairro_rep', 'cid_rep', 'nacional_rep', 'naturalidade', 'nome_mae', 'nome_pai', 'contato', 'bairro_emp', 'comple_emp', 'cidade_emp', 'titular', 'conjuge', 'f1', 'f2', 'f3', 'f4'];
const MAIUSC = ['estabelecimento', 'razao', 'org_exp_rep'];

function cpfOk(string $s): bool {
    $d = preg_replace('/\D/', '', $s);
    if (strlen($d) !== 11 || preg_match('/^(\d)\1+$/', $d)) return false;
    foreach ([9, 10] as $n) {
        $t = 0;
        for ($i = 0; $i < $n; $i++) $t += (int)$d[$i] * ($n + 1 - $i);
        if ((($t * 10) % 11) % 10 !== (int)$d[$n]) return false;
    }
    return true;
}
function dataBR(string $v): string { return preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $v, $m) ? "$m[3]/$m[2]/$m[1]" : $v; }
function valorDb(string $f, array $d): ?string { $v = (string)($d[$f] ?? ''); return ($v === '' && str_starts_with($f, 'data')) ? null : $v; }
function grava(mysqli $db, string $tab, int $id, array $map, array $d): void {
    $cols = ['id_representante', ...array_values($map)];
    $vals = [(string)$id];
    foreach (array_keys($map) as $f) $vals[] = valorDb($f, $d);
    q($db, "INSERT INTO $tab (" . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', $vals);
}
function enviar(array $cfg, string $assunto, string $html, array $para): bool {
    try {
        $m = new PHPMailer(true);
        $m->isSMTP(); $m->Host = $cfg['smtp']['host']; $m->Port = $cfg['smtp']['port']; $m->SMTPAuth = true;
        $m->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS; $m->Username = $cfg['smtp']['user']; $m->Password = $cfg['smtp']['pass'];
        $m->CharSet = 'UTF-8'; $m->setFrom(...$cfg['mail_de']); $m->Subject = $assunto;
        foreach ($para as $a) $m->addAddress($a);
        $m->msgHTML($html); $m->send();
        return true;
    } catch (Throwable $e) { error_log('CadRep e-mail: ' . $e->getMessage()); return false; }
}
function corpoEmail(array $d): string {
    $secoes = [
        'Dados principais' => ['bandeira' => 'Bandeira', 'data_ini' => 'Data de início', 'supervisor' => 'Supervisor', 'auxiliar' => 'Auxiliar', 'indicacao' => 'Indicação'],
        'Dados do representante' => ['nome_rep' => 'Nome', 'instrucao' => 'Grau de instrução', 'end_rep' => 'Endereço', 'num_rep' => 'Nº', 'bairro_rep' => 'Bairro', 'comple_rep' => 'Complemento', 'cep_rep' => 'CEP', 'cid_rep' => 'Cidade', 'uf_rep' => 'UF', 'naturalidade' => 'Natural de', 'nacional_rep' => 'Nacionalidade', 'data_nasc_rep' => 'Nascimento', 'est_civil_rep' => 'Estado civil', 'rg_rep' => 'RG', 'org_exp_rep' => 'Órgão expedidor', 'data_expedicao' => 'Expedição', 'cpf_rep' => 'CPF', 'nome_mae' => 'Mãe', 'nome_pai' => 'Pai', 'tel_rep' => 'Tel. fixo', 'cell_rep' => 'Celular', 'outro_rep' => 'Outro', 'whatsapp' => 'WhatsApp', 'email_rep' => 'E-mail', 'op2' => 'Tem filhos'],
        'Cônjuge' => ['conjuge' => 'Nome', 'data_nasc_conj' => 'Nascimento', 'cpf_conj' => 'CPF', 'op1' => 'Dependente'],
        'Filhos' => ['f1' => 'Filho 1', 'cpf_f1' => 'CPF', 'data_nasc_f1' => 'Nasc.', 'f2' => 'Filho 2', 'cpf_f2' => 'CPF', 'data_nasc_f2' => 'Nasc.', 'f3' => 'Filho 3', 'cpf_f3' => 'CPF', 'data_nasc_f3' => 'Nasc.', 'f4' => 'Filho 4', 'cpf_f4' => 'CPF', 'data_nasc_f4' => 'Nasc.'],
        'Experiência profissional' => ['estabelecimento' => 'Estabelecimento', 'contato' => 'Contato', 'tel_contato' => 'Telefone', 'corcesp' => 'CORCESP'],
        'Firma de representação' => ['op3' => 'Tipo', 'num_pis' => 'PIS', 'razao' => 'Razão social', 'cnpj' => 'CNPJ', 'ie' => 'IE', 'end' => 'Endereço', 'num_emp' => 'Nº', 'bairro_emp' => 'Bairro', 'comple_emp' => 'Complemento', 'cidade_emp' => 'Cidade', 'uf_emp' => 'UF'],
        'Dados bancários' => ['situacao_cadastral' => 'Pessoa', 'banco' => 'Banco', 'agencia' => 'Agência', 'op4' => 'Tipo de conta', 'num_conta' => 'Conta', 'titular' => 'Titular', 'chave_pix' => 'Chave PIX'],
        'Área de atuação' => ['regiao' => 'Região', 'envio_ficha' => 'Ficha enviada por', 'atendente' => 'Atendente'],
    ];
    $e = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8');
    $h = "<body style='font-family:Arial'><h3>Cadastro de Novo Representante</h3><b>Código:</b> ______________<hr>";
    $porLinha = 1; // quantos campos por linha na tabela (1 = um embaixo do outro; 2 = dois lado a lado)
    foreach ($secoes as $titulo => $campos) {
        $cel = [];
        foreach ($campos as $f => $rot) {
            $v = (string)($d[$f] ?? '');
            if ($v === '') continue;
            if (str_starts_with($f, 'data')) $v = dataBR($v);
            $cel[] = '<td style="padding:3px 12px 3px 0;color:#555;white-space:nowrap">' . $e($rot) . '</td>'
                . '<td style="padding:3px 28px 3px 0"><b>' . $e($v) . '</b></td>';
        }
        if (!$cel) continue;
        $h .= '<h4 style="margin:20px 0 6px;padding-bottom:3px;border-bottom:1px solid #ccc">' . $e(mb_strtoupper($titulo)) . '</h4>'
            . '<table cellspacing="0" style="font-size:14px">';
        foreach (array_chunk($cel, $porLinha) as $linha) $h .= '<tr>' . implode('', $linha) . '</tr>';
        $h .= '</table>';
    }
    $sol = array_filter([$d['solicitacao1'] ?? '', $d['solicitacao2'] ?? '', $d['solicitacao3'] ?? '', $d['solicitacao4'] ?? '']);
    return $h . '<b>E-mail do rep.:</b> ____________ <b>Senha:</b> ____________ <b>Aparelho:</b> ____________ <b>Nº linha de dados:</b> ____________<hr>'
        . '<h4>Solicitações</h4>' . $e(implode(' - ', $sol)) . '<h4>Observações</h4>' . nl2br($e($d['observacao'] ?? ''));
}

require_once __DIR__ . '/vendor/autoload.php';
$cfg = require __DIR__ . '/config.php';
try {
    $db = new mysqli($cfg['db']['host'], $cfg['db']['user'], $cfg['db']['pass'], $cfg['db']['name']);
    $db->set_charset('utf8mb4');
} catch (Throwable $e) { error_log($e->getMessage()); resp(['erro' => 'Banco de dados indisponível.'], 503); }

$metodo = $_SERVER['REQUEST_METHOD'];
$p = array_values(array_filter(explode('/', preg_replace('#^.*?/api/?#', '', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)))));
if (($p[0] ?? '') === 'index.php') array_shift($p); // permite /api/index.php/rota, sem depender do mod_rewrite
$in = json_decode(file_get_contents('php://input') ?: '', true) ?: [];

try {
    if ($metodo === 'GET' && $p === ['opcoes']) {
        resp([
            'supervisores' => linhas(q($db, 'SELECT id, nome FROM cad_supervisores ORDER BY nome')),
            'auxiliares' => linhas(q($db, "SELECT id, nome FROM cad_auxiliares WHERE ativo = 'Sim' ORDER BY nome")),
            'atendentes' => linhas(q($db, "SELECT id, nome FROM cad_atendentes WHERE ativo = 'Sim' ORDER BY nome")),
            'bancos' => linhas(q($db, 'SELECT id, banco FROM cad_bancos ORDER BY banco')),
        ]);
    }

    if ($metodo === 'POST' && $p === ['login']) {
        if (hash_equals($cfg['admin_login'], (string)($in['login'] ?? '')) && password_verify((string)($in['senha'] ?? ''), $cfg['admin_senha_hash'])) {
            session_regenerate_id(true); $_SESSION['admin'] = true; resp(['ok' => true]);
        }
        usleep(800000); resp(['erro' => 'Login ou senha incorretos.'], 401);
    }

    if ($metodo === 'POST' && $p === ['fichas']) {
        $d = array_map(fn($v) => is_string($v) ? trim($v) : '', $in);
        foreach (TITULO as $k) if (!empty($d[$k])) $d[$k] = mb_convert_case($d[$k], MB_CASE_TITLE, 'UTF-8');
        foreach (MAIUSC as $k) if (!empty($d[$k])) $d[$k] = mb_strtoupper($d[$k], 'UTF-8');

        $obrig = ['bandeira', 'data_ini', 'supervisor', 'indicacao', 'nome_rep', 'cpf_rep', 'email_rep', 'op3', 'banco', 'agencia', 'num_conta', 'envio_ficha', 'atendente', 'regiao'];
        $obrig = array_merge($obrig, ($d['op3'] ?? '') === 'RPA' ? ['num_pis'] : ['razao', 'cnpj']);
        $falta = array_filter($obrig, fn($k) => ($d[$k] ?? '') === '');
        if ($falta) resp(['erro' => 'Campos obrigatórios em branco: ' . implode(', ', $falta)], 422);
        if (!cpfOk($d['cpf_rep'])) resp(['erro' => 'CPF do representante inválido.'], 422);
        if (!filter_var($d['email_rep'], FILTER_VALIDATE_EMAIL)) resp(['erro' => 'E-mail do representante inválido.'], 422);

        $sup = linhas(q($db, 'SELECT id FROM cad_supervisores WHERE nome = ?', [$d['supervisor']]))[0] ?? null;
        if (!$sup) resp(['erro' => 'Supervisor não encontrado.'], 422);
        $aux = ($d['auxiliar'] ?? '') !== '' ? (linhas(q($db, 'SELECT id, email FROM cad_auxiliares WHERE nome = ?', [$d['auxiliar']]))[0] ?? null) : null;

        $db->begin_transaction();
        try {
            $mapa = MAPA;
            $rep = $mapa['representantes'];
            $cols = array_merge(['supervisor', 'auxiliar'], array_values($rep));
            $vals = [$sup['id'], $aux['id'] ?? null];
            foreach (array_keys($rep) as $f) $vals[] = valorDb($f, $d);
            q($db, 'INSERT INTO representantes (' . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', $vals);
            $id = (int)$db->insert_id;

            $ds = $d;
            foreach (array_keys($mapa['solicitacoes']) as $f) $ds[$f] = ($d[$f] ?? '') !== '' ? 'S' : 'N';
            if (($d['op3']) === 'RPA') $mapa['firma_representacao'] = ['op3' => 'tipo_firma', 'num_pis' => 'num_pis'];
            else unset($mapa['firma_representacao']['num_pis']);
            foreach ($mapa as $tab => $map) {
                if ($tab === 'representantes') continue;
                if ($tab === 'dados_conjuge' && ($d['est_civil_rep'] ?? '') !== 'Casado') continue;
                if ($tab === 'dados_filhos' && ($d['op2'] ?? '') !== 'Sim') continue;
                if (implode('', array_map(fn($f) => (string)($ds[$f] ?? ''), array_keys($map))) === '') continue;
                grava($db, $tab, $id, $map, $ds);
            }
            $db->commit();
        } catch (Throwable $e) { $db->rollback(); throw $e; }

        $ok = enviar($cfg, 'Cadastro de Novo Representante', corpoEmail($d), $cfg['mail_para']);
        if (!empty($aux['email'])) {
            enviar($cfg, 'Cadastro de Novo Representante', 'Olá ' . htmlspecialchars($d['auxiliar']) . '.<br>Recebemos a ficha de ' . htmlspecialchars($d['nome_rep']) . '.<br><br>*** Mensagem automática, não responda ***', [$aux['email']]);
        }
        resp(['ok' => true, 'id' => $id, 'email' => $ok], 201);
    }

    // ---- a partir daqui: somente com login de administrador ----
    if ($metodo === 'GET' && $p === ['fichas']) {
        exigeAdmin();
        resp(linhas(q($db, 'SELECT r.id, r.cadastrado, r.nome_completo, r.data_inicio, a.nome AS auxiliar, r.cidade, r.uf, r.rg, r.cpf FROM representantes r LEFT JOIN cad_auxiliares a ON r.auxiliar = a.id ORDER BY r.cadastrado DESC')));
    }

    if ($metodo === 'GET' && ($p[0] ?? '') === 'fichas' && isset($p[1])) {
        exigeAdmin();
        $r = linhas(q($db, 'SELECT r.*, s.nome AS _sup, a.nome AS _aux FROM representantes r LEFT JOIN cad_supervisores s ON r.supervisor = s.id LEFT JOIN cad_auxiliares a ON r.auxiliar = a.id WHERE r.id = ?', [$p[1]]))[0] ?? null;
        if (!$r) resp(['erro' => 'Ficha não encontrada.'], 404);
        $out = ['id' => $r['id'], 'cadastrado' => $r['cadastrado'], 'supervisor' => $r['_sup'] ?? '', 'auxiliar' => $r['_aux'] ?? ''];
        foreach (MAPA as $tab => $map) {
            $row = $tab === 'representantes' ? $r : (linhas(q($db, "SELECT * FROM $tab WHERE id_representante = ?", [$p[1]]))[0] ?? []);
            foreach ($map as $f => $c) $out[$f] = $row[$c] ?? '';
        }
        foreach (['solicitacao1' => 'Ficha de Clientes', 'solicitacao2' => 'Catálogos', 'solicitacao3' => 'Promoções', 'solicitacao4' => 'Amostras'] as $f => $rot) $out[$f] = $out[$f] === 'S' ? $rot : '';
        resp($out);
    }

    if (($p[0] ?? '') === 'admin') {
        exigeAdmin();
        if ($metodo === 'GET' && ($p[1] ?? '') === 'listas') {
            $o = [];
            foreach (TIPOS as $rota => [$tab]) $o[$rota] = linhas(q($db, "SELECT * FROM $tab ORDER BY 2"));
            resp($o);
        }
        $tipo = TIPOS[$p[1] ?? ''] ?? null;
        if (!$tipo) resp(['erro' => 'Rota inexistente.'], 404);
        [$tab, $cols, $ativo] = $tipo;
        if ($metodo === 'POST') {
            $vals = array_map(fn($c) => trim((string)($in[$c] ?? '')), $cols);
            if (in_array('', $vals, true)) resp(['erro' => 'Preencha todos os campos.'], 422);
            if (in_array('email', $cols) && !filter_var($vals[1], FILTER_VALIDATE_EMAIL)) resp(['erro' => 'E-mail inválido.'], 422);
            if ($ativo) { $cols[] = 'ativo'; $vals[] = 'Sim'; }
            q($db, "INSERT INTO $tab (" . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', $vals);
            resp(['ok' => true], 201);
        }
        if ($metodo === 'DELETE' && isset($p[2])) { q($db, "DELETE FROM $tab WHERE id = ?", [$p[2]]); resp(['ok' => true]); }
    }

    resp(['erro' => 'Rota inexistente.'], 404);
} catch (Throwable $e) {
    error_log('CadRep: ' . $e->getMessage());
    $r = ['erro' => 'Erro interno. Tente novamente ou avise a T.I.'];
    if (!empty($cfg['debug'])) $r['detalhe'] = $e->getMessage(); // só em testes locais
    resp($r, 500);
}
