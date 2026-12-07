
## 2026-12-06 — Notificações de atualização
- numflow.js: cada atualização gera no máximo 1 aviso, só se houver evento (+vendas, +conversas, +cliques). Ex.: "+1 conversa · +2 cliques".
- Gasto/lucro/impressões/CPM não geram aviso; aparecem só como contexto (gasto/lucro só se mudarem ≥ R$1).
- criativos.js autoUn(): após cada atualização, venda dos últimos 2 dias sem anúncio é vinculada pelo anúncio do contato na Leona (aviso "vinculada"); sem isso, aviso único "venda sem anúncio".
- Cakto (LATAM): api/cakto.js (token OAuth, pedidos pagos BRL+USD, anúncio = número de 15–20 dígitos em utm_content/utm_term/sck). Credenciais em Configurações (client_id/secret, salvas só no navegador). USD convertido pela cotação do dia.
- Pendente: push (VM bloqueia git push) e chave Cakto (pede código no WhatsApp). Validar UTMs reais de um pedido LATAM.
- Plano: Utmify em paralelo 7 dias; corta quando Dashboard = planilha 7 dias seguidos.

## 2026-12-07 — Dashboard zerado de manhã (corrigido)
- Causa: ao abrir, o Dashboard só lia o cache; depois da meia-noite o cache de "Hoje" fica vazio → tudo zerado até clicar em Atualizar.
- Correção (criativos.js, início): ao abrir, busca Meta/Leona automaticamente (refresh normal, respeita o cache de 1 min). Aba aberta de um dia pro outro: ao voltar pra ela num dia novo, busca de novo. Nada de atualização periódica.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (removido antes desta mudança, provavelmente pelo Antigravity).
