
## 2026-12-06 — Notificações de atualização
- numflow.js: cada atualização gera no máximo 1 aviso, só se houver evento (+vendas, +conversas, +cliques). Ex.: "+1 conversa · +2 cliques".
- Gasto/lucro/impressões/CPM não geram aviso; aparecem só como contexto (gasto/lucro só se mudarem ≥ R$1).
- criativos.js autoUn(): após cada atualização, venda dos últimos 2 dias sem anúncio é vinculada pelo anúncio do contato na Leona (aviso "vinculada"); sem isso, aviso único "venda sem anúncio".
- Cakto (LATAM): api/cakto.js (token OAuth, pedidos pagos BRL+USD, anúncio = número de 15–20 dígitos em utm_content/utm_term/sck). Credenciais em Configurações (client_id/secret, salvas só no navegador). USD convertido pela cotação do dia.
- Pendente: push (VM bloqueia git push) e chave Cakto (pede código no WhatsApp). Validar UTMs reais de um pedido LATAM.
- Plano: Utmify em paralelo 7 dias; corta quando Dashboard = planilha 7 dias seguidos.
