<?php
// Copie para config.php e preencha. Nunca versione o config.php.
// Para gerar o hash da senha do admin:  php -r "echo password_hash('SUA_SENHA', PASSWORD_DEFAULT);"
return [
    'db' => ['host' => 'localhost', 'user' => '', 'pass' => '', 'name' => 'fuzilweb'],
    'admin_login' => 'fuzil',
    'admin_senha_hash' => '',
    'smtp' => ['host' => 'email-ssl.com.br', 'port' => 465, 'user' => 'cadrep@fuzil.com.br', 'pass' => ''],
    'mail_de' => ['cadrep@fuzil.com.br', 'Cadastros Fuzil'],
    'mail_para' => ['escritorio@fuzil.com.br', 'leonardo@fuzil.com.br'],
];
