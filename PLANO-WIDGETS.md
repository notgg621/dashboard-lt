# Plano — Resumo em Widgets (grid personalizável, estilo iPhone + Utmify, visual Made to Mars)

## 0. O que você pediu (pra eu não errar de novo)
1. Voltar com os **widgets nas colunas laterais**; o **centro** mostra só o mais importante, **sem cards** (ou quase nenhum).
2. **Grupos de widgets**.
3. **Bem personalizável**, como o "Personalizar" do Utmify: escolher entre muitas métricas, colocar, tirar e reorganizar.
4. **Redimensionar** como no iPhone: cada widget tem vários tamanhos, e você muda puxando a bordinha com o mouse.
5. Um **grid/template** bem feito, onde tudo se encaixa.
6. Cards **premium**, limpos, fáceis de entender.
7. Melhorar o **"back-end"**: dados consistentes, rápidos, um número igual em todo lugar.

Fora do escopo (não mexo sem você pedir): tema/cores, telas Criativos/Lançamentos/Conferência, dados e campanhas.

## 1. O que o Utmify tem (visto no seu painel, em modo edição, sem salvar)
- Modo edição com barra no topo: **"Você está editando esse dashboard para: Desktop"** + Redefinir · Mais · Cancelar · Salvar.
- Gaveta à esquerda **"Métricas Disponíveis"** em grupos:
  - **Metas:** Metas Diárias / Faturamento Líquido, Metas Diárias / Lucro
  - **Geral:** Faturamento Bruto, Gasto, ROAS, Lucro, Faturamento Líquido, Vendas/Produto, Vendas Pendentes, ROI, Margem, Reembolsos, Chargeback, Devolvidas, Taxa de Reembolso, ARPU, Custos de Produto, Vendas/Pagamento, Faturamento/Produto, Vendas/Fonte, Vendas/Src, Vendas/Posicionamento, Taxa de Aprovação, Gastos Adicionais, CPA, Leads
  - **Gráficos Avançados:** Vendas/País, Vendas/Horário, Lucro/Horário, Vendas/Dia, Funil de Conversão, Faturamento × Investimento × Lucro por Hora
  - **Impostos** · **WhatsApp:** Conversas, Custo por Conversa, Custo por Lead · **Recorrência:** MRR, ARR, Churn…
- Cada widget tem **alça de redimensionar** no canto e é arrastável; layout separado **por dispositivo**.
- Limites dele: cards todos iguais (caixa + número), sem tamanhos com conteúdo diferente, sem grupos/pilhas, visual simples.

## 2. Como vai ser aqui (melhor que o Utmify)
### 2.1 Template de grid
- Grid de **12 colunas**, linha base de 84px, espaço de 16px, centralizado na tela toda.
- **Template padrão (3 zonas):**
```
┌ Lateral E (3 col) ┬────────── Centro (6 col, sem moldura) ──────────┬ Lateral D (3 col) ┐
│ Hoje ao vivo  (P) │  Lucro · Faturamento · Investido · ROI  (faixa) │ Pedindo Atenção (M)│
│ Meta do Dia   (P) │  Métricas X1: Leads · CPL · Conversão · CPA …   │ Criativos Top  (G) │
│ Funil         (G) │  Gráfico Lucro por Dia/Hora (grande)            │ Vendas/Hora    (M) │
│ Estados       (M) │  Placar Dia a Dia (sem moldura)                 │ Tráfego Meta   (M) │
└───────────────────┴─────────────────────────────────────────────────┴────────────────────┘
```
- O centro usa widgets **"sem moldura"** (só tipografia + linhas finas); laterais usam **cards premium**. Todo widget tem a opção Card / Sem moldura.

### 2.2 Tamanhos (iPhone)
| Tamanho | Grid | O que mostra |
|---|---|---|
| **P** (pequeno) | 3×2 | número grande + variação |
| **M** (médio) | 6×2 | número + mini gráfico + 2 detalhes |
| **G** (grande) | 6×4 | número + gráfico/lista completa |
| **XG** (faixa) | 12×2 ou 12×4 | faixa de KPIs ou gráfico de largura total |
- Puxando a **bordinha/canto**, o widget **encaixa** no tamanho permitido mais próximo (com prévia fantasma) e o conteúdo **muda** conforme o tamanho.
- Os vizinhos **se reorganizam sozinhos** (empurram para baixo), sem sobreposição.

### 2.3 Grupos
- **Pilha (Smart Stack do iPhone):** vários widgets no mesmo espaço; troca com rolagem/pontinhos ou girando sozinho.
- **Grupo com título:** um card com várias métricas pequenas dentro (ex.: "X1" = Leads, CPL, Conversão, CPA).
- **Pacotes prontos** para inserir com 1 clique: "Resultado", "X1 WhatsApp", "Tráfego Meta", "Criativos".

### 2.4 Biblioteca de widgets (busca + prévia de cada tamanho)
- **Resultado:** Lucro, Faturamento, Investido, ROI, ROAS, Margem, Lucro Hoje ao Vivo, Meta do Dia, Projeção do Mês, Dias no Lucro, Melhor/Pior Dia.
- **X1 WhatsApp:** Leads, Conversas, Custo por Lead, Custo por Conversa, Conversão, Conversão Mínima pro Empate, Vendas, CPA, Ticket Médio, Leads por Venda.
- **Tráfego Meta:** Gasto, CPM, CPC, CTR, Hook, Hold, Frequência, Impressões, Cliques.
- **Gráficos:** Lucro por Dia/Hora, Fat × Invest × Lucro Acumulado por Hora, Vendas por Hora (radial), Vendas por Dia da Semana, Funil, **Mapa do Brasil por Estado**, Para Onde Foi o Dinheiro.
- **Criativos:** Ranking, Pedindo Atenção, Sugestão de Escala, Criativos Ativos.
- **Operação:** Placar Dia a Dia, Vendas ao Vivo (feed), Vendas por Produto, Confiabilidade dos Números.

### 2.5 Modo edição (como o Utmify, mais polido)
- Botão **Personalizar** → barra no topo: Desfazer · Refazer · Pacotes · Redefinir · Cancelar · **Salvar**.
- Gaveta lateral com a biblioteca; **arrastar** para o grid ou clicar "+".
- Menu de cada widget (⋯): Tamanho · Estilo (Card/Sem moldura) · Período próprio (ex.: sempre "Hoje") · Duplicar · Remover · Juntar em Pilha.
- Layout salvo **por dispositivo** (Desktop / Celular), entra no Exportar/Importar backup.

## 3. "Back-end" (camada de dados)
- **Registro de métricas** único: id, nome, fórmula, formato, direção boa/ruim, fonte (Planilha / Meta / Leona) e balão.
- **Um cálculo por período**: tudo é calculado uma vez em um objeto de dados; todos os widgets leem dele → **o mesmo número em todo lugar** (acaba Gráfico ≠ KPI).
- Renderiza **só o que está na tela**, com cache; trocar de período atualiza tudo em < 200 ms.
- Cada widget mostra a **fonte e a hora** do dado no balão; estado de carregando/sem dados padronizado.

## 4. Tecnologia
- **Recomendo GridStack.js** (biblioteca madura, sem framework, faz arrastar + redimensionar com encaixe, empurrar vizinhos, salvar layout e celular). Alternativa: motor próprio (mais controle, ~3× mais tempo e mais risco de bug).

## 5. Execução em fases (cada fase validada no navegador antes da próxima)
1. **Camada de dados + registro de métricas** (sem mudar visual) → conferir números contra a fonte.
2. **Grid + template padrão** (sem edição) → aprovar diagramação com você por print.
3. **Widgets premium P/M/G/XG** com conteúdo adaptável → print de cada tamanho.
4. **Modo edição:** arrastar, redimensionar com encaixe, biblioteca, menu ⋯, salvar/cancelar/desfazer.
5. **Grupos:** Pilha, Grupo com título, Pacotes.
6. **Celular + polimento + validação final** (2048px, notebook, celular; console limpo).

## 6. Como vou trabalhar pra não repetir os erros
- Antes de cada fase: **3 linhas do que vou entregar**; só sigo com o seu ok quando mudar algo visual grande.
- Não adiciono coisa que você não pediu; ideias extras vêm como **sugestão**, não implementadas.
- Toda entrega com **print validado** e o que foi verificado × hipótese.
