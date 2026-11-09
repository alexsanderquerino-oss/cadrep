-- Colunas que o formulário coleta mas o email.php antigo não gravava.
-- Se alguma já existir, ignore o erro "Duplicate column name" daquela linha.
ALTER TABLE representantes ADD COLUMN indicacao VARCHAR(30) NULL;
ALTER TABLE informacoes_bancarias ADD COLUMN situacao_cadastral VARCHAR(20) NULL;
ALTER TABLE informacoes_bancarias ADD COLUMN chave_pix VARCHAR(100) NULL;
