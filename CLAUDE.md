# Regras para agentes (Claude e Antigravity) — Painel LT

Dois agentes editam este repositório. Para nenhum apagar o trabalho do outro:

1. **Sempre antes de editar:** `git pull --rebase`. Nunca edite em cima de uma cópia antiga.
2. **Nunca use `git push --force`**, `reset --hard` em main, nem reescreva arquivos inteiros a partir de uma versão antiga. Edite trechos.
3. **Antes de todo push:** `bash qa/features.sh`. Se aparecer "FALTANDO", você removeu algo do outro agente: restaure antes de enviar.
4. Se o push for rejeitado: `git pull --rebase`, resolva conflitos **mantendo as duas mudanças**, rode `qa/features.sh` de novo e só então envie.
5. Ao criar uma funcionalidade nova, **adicione um marcador dela em `qa/features.sh`** (marcador|arquivo|descrição).
6. Ao substituir uma funcionalidade de propósito (o usuário pediu), atualize o marcador e cite no commit: "substitui X por Y a pedido".
7. Commits pequenos, mensagem em português dizendo o que mudou. Um assunto por commit.
8. **Limite de deploy da Vercel (plano Hobby: ~100 por dia).** Cada push na main = 1 deploy. Em 30/11 o limite estourou e os últimos commits ficaram sem publicar ("Deployment rate limited — retry in 24 hours"). Por isso: agrupe o trabalho em commits locais e faça **push em lote** (no máximo 1 push a cada ~30 min, ou ao terminar um bloco). Confira o status do deploy depois do push: `gh api repos/notgg621/dashboard-lt/commits/<sha>/statuses --jq '.[0].description'`.
9. Cache-bust: ao mudar JS/CSS, atualize os `?v=` no index.html.

## Invariantes do produto
- Dados do usuário (localStorage `painel-*`) nunca são apagados ou alterados por testes.
- Meta e Leona: leitura. A única escrita é `api/meta.js` (liga/pausa e orçamento diário), 1 item aplica direto no clique (a pedido, 30/11); em lote, prévia e confirmação; servidor valida limites sempre; token só na Vercel.
- Nenhum segredo no código, no navegador do agente ou em commits.
- Números só atualizam ao abrir e no botão Atualizar (sem auto-refresh).
- Visual: preto/branco/cinza premium, verde/vermelho só para resultado, R$ em todo valor, Title Case, fonte Geist, ponteiro em círculo, sem laranja.
