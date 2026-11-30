# Auditoria completa — Painel LT (visual + informação)

## Prompt (colar pro Claude)

```
Faça a AUDITORIA COMPLETA do Painel LT seguindo o arquivo AUDITORIA.md do repo notgg621/dashboard-lt (clone local /home/claude/dashboard-lt, online https://dashboard-lt-six.vercel.app).

Regras fixas:
- NÃO alterar dados, lançamentos, ofertas nem localStorage de dados (painel-lt-v1, painel-criativos-*). Só leitura. Para testar renomear/editar, simule em memória, nunca salve.
- NÃO mexer em campanhas Meta. Meta e Leona só leitura. Respeitar o pacing da Meta (não forçar refresh em loop).
- Visual alvo: Ridgeline (laterais estreitas, centro largo, escala fina) no tema Grafite (preto/cinza/branco, degradês metálicos). Verde/vermelho só com significado.
- Testar nas larguras 2048px (monitor dele, Windows 125%), 1568px, 1280px, 1024px e 390px (celular), nas telas Resumo, Criativos, Lançamentos e Conferência, nos períodos Hoje, Ontem, 7d, 30d e Tudo.
- Cada achado: print + onde + causa + correção. Separar VERIFICADO de HIPÓTESE.
- Números: conferir cada KPI contra a fonte (Meta Ads Manager / Leona / lançamentos) com conta feita, não "parece certo".
- Corrigir tudo o que for seguro, em commits pequenos, com node --check e cache-bust; reconferir no navegador depois do deploy.
- No fim: tabela do que foi corrigido, o que ficou pendente e por quê. Resposta em português, enxuta, com checks de andamento.
```

---

## Fase 1 — Integridade dos dados (prioridade máxima)

| # | Checagem | Como verificar | Critério de ok |
|---|---|---|---|
| 1.1 | Investido hoje/ontem/7d | Soma Meta por conta (C2+C3) com IOF/câmbio × KPI Investido | diferença ≤ R$ 0,50 |
| 1.2 | Faturamento hoje/ontem/7d | Leona `list_sales_history` filtrado por data SP × KPI Faturamento | idêntico |
| 1.3 | Lucro / ROI | recalcular fat − inv e fat/inv | idêntico |
| 1.4 | Lançamentos × auto | dia parcial usa max(lançado, ao vivo); dia fechado usa lançado | regra cumprida |
| 1.5 | Leads, custo/lead, conversão, CPA, ticket | contar leads Leona no período × card | idêntico |
| 1.6 | CTR, CPM, CPC, custo/conversa, hook | Meta insights do período × Métricas principais | ≤ 1% |
| 1.7 | Vs anterior | período anterior do mesmo tamanho; sem dados → "sem período anterior" | sem % inventado |
| 1.8 | Status do criativo (Escalar/Observar/Cortar) | regra 3d + 7d; nunca "Cortar" com ROI ≥ 1 ou vendas recentes | zero contradição |
| 1.9 | Fuso | tudo em America/Sao_Paulo (virada 00h) | sem venda no dia errado |
| 1.10 | Renomear oferta | simular rename em memória → dados continuam | não zera |
| 1.11 | Atualizar / auto-refresh | clicar Atualizar, trocar período no meio, nova venda | sem mistura de períodos |
| 1.12 | Textos fixos | "oferta X1 CRO" e similares hardcoded → nome atual da oferta | dinâmico |

## Fase 2 — Visual por widget (cada card nas 3 posições: lateral esq, centro, lateral dir)

| Widget | O que olhar |
|---|---|
| Agora | blocos 2×2 sem corte, anéis sem sobrepor texto, pílulas de criativos quebrando linha limpo |
| Indicadores | número não cortado em nenhuma largura, "vs anterior" numa linha, sparkline alinhada |
| Métricas principais | 6 colunas no centro / 2 nas laterais, pílula de variação com tamanho fixo e cor discreta |
| Gráfico | eixo, legenda, tooltip, modo hora (Hoje/Ontem) e modo dia; linhas em branco/cinza |
| Para onde foi o dinheiro | barra com cores dessaturadas, legenda sem quebrar feio |
| Funil / Estados / Vendas por hora | barras finas, rótulos alinhados, estado vazio |
| Top criativos / Pedindo atenção | linha sem estourar (nome, pílula, valor), valores alinhados à direita |
| Confiabilidade | valores alinhados, cores só com significado |
| Dia a dia / Por oferta | cabeçalho, total, tags hoje/ao vivo, rolagem em períodos longos |

Checklist geral de acabamento:
- [ ] Nenhum texto cortado, sobreposto ou saindo do card (procurar via script: `scrollWidth > clientWidth`).
- [ ] Escala única: título card 13px · rótulo 10.5–11px · valor 15px · número grande 30px · raio 14/9px · gap 12px.
- [ ] Nenhuma cor fora da paleta (procurar azul/limão/amarelo herdados).
- [ ] Estados vazios e de erro com frase útil, mesmo tamanho.
- [ ] Hover/tooltip (ponteiro) mostra números, nunca descrição; posição certa com zoom.
- [ ] Dock não cobre conteúdo importante no fim da página.
- [ ] Personalizar: arrastar, ocultar, restaurar, Esc; layout salvo após F5.
- [ ] Telas Criativos, Lançamentos, Conferência e modais (Configurações, oferta, colar, detalhe do criativo) no mesmo padrão Grafite.
- [ ] Celular 390px: uma coluna, nada estourando, dock utilizável.
- [ ] Console sem erros; carregamento < 3s; sem flash do tema antigo.

## Fase 3 — Correção e reteste
1. Lista priorizada: P0 número errado · P1 quebra visual · P2 acabamento.
2. Corrigir P0 → P1 → P2, um commit por grupo.
3. Reteste no navegador depois de cada deploy (Vercel ~30s, abrir com `?r=N` pra furar cache).
4. Relatório final: corrigido / pendente / hipóteses a confirmar com ele.
