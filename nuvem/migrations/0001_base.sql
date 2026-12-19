-- chaves (cifradas) e ajustes
CREATE TABLE cfg (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL);
-- gasto: 1 linha por conta e dia, com os anúncios no mesmo formato da Dashboard
CREATE TABLE dia (acc TEXT NOT NULL, d TEXT NOT NULL, at INTEGER NOT NULL, sp REAL NOT NULL, n INTEGER NOT NULL, cur TEXT NOT NULL, j TEXT NOT NULL, PRIMARY KEY (acc, d)) WITHOUT ROWID;
-- venda: do jeito que a fonte mandou. sumiu = a fonte parou de mandar (reembolso ou apagada); nunca é apagada daqui
CREATE TABLE venda (id TEXT PRIMARY KEY, o TEXT NOT NULL, d TEXT NOT NULL, v REAL NOT NULL, cur TEXT NOT NULL, j TEXT NOT NULL, ini INTEGER NOT NULL, upd INTEGER NOT NULL, sumiu INTEGER) WITHOUT ROWID;
CREATE INDEX venda_d ON venda (d, o);
-- contato novo, sem nome nem telefone
CREATE TABLE contato (id TEXT PRIMARY KEY, d TEXT NOT NULL, c TEXT NOT NULL, ad TEXT NOT NULL, upd INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX contato_d ON contato (d);
-- cópia da Dashboard fora do computador, sem chaves
CREATE TABLE espelho (d TEXT PRIMARY KEY, at INTEGER NOT NULL, j TEXT NOT NULL) WITHOUT ROWID;
-- fila do que precisa ser lido e quando
CREATE TABLE tarefa (k TEXT PRIMARY KEY, prox INTEGER NOT NULL, ult INTEGER, ok INTEGER, falhas INTEGER NOT NULL DEFAULT 0, erro TEXT, ms INTEGER, n INTEGER) WITHOUT ROWID;
