# Plano — Dashboard no padrão Made to Mars

Fonte do tema: repo notgg621/made-to-mars (css/styles.css, images/astronaut.png, Poppins).
Paleta MTM: fundo #050405 · sky #82B5BF · sand #F2BC79 · gold #D9A171 · clay #8C4434 · brown #47251D · texto #f7f3ef.
Regras fixas: não tocar dados/lançamentos; Meta e Leona só leitura; validar no navegador depois de cada fase.

## F1 · Base visual MTM (sistema único)
- [ ] mtm.css carregado por último: tokens MTM, Poppins, escala de espaço 4/8/12/16/24/32/48, raios 12/16/24, hairlines.
- [ ] Fundo: DarkVeil (WebGL, sem lib externa) em preto e branco, opacidade baixa, 30fps, pausa com aba oculta + 2 luzes ambiente MTM bem fracas.
- [ ] Astronauta flutuando no hero do Resumo (mesmo asset e animação do site).
- [ ] Cursor: seta branca (−30%) fixa em toda a dash; I-beam e mão personalizados no mesmo estilo; sem a seta do Windows.
- [ ] Transição entre telas: fade + leve blur/rise (≈220ms), sem salto.

## F2 · Cabeçalho do Resumo
- [ ] Frase de saudação com BlurText (palavra a palavra), centralizada, no lugar de "Resumo".
- [ ] 24 horas × 10+ frases, tom GTA 6 (irreverente, dinheiro em 1º lugar) + frases que usam dados reais (lucro de hoje, melhor criativo).
- [ ] Tag pill MTM com a oferta/período; filtro em pílulas; Atualizar no estilo "sovereign button" (borda correndo + barrinhas, texto fixo, sem "…").

## F3 · Resumo redesenhado (menos cards, mais tipografia)
- [ ] Linha de KPIs sem card: Lucro · Faturamento · Investido · ROI (números grandes, divisórias finas, variação vs anterior).
- [ ] Faixa "Métricas X1" em destaque: Leads, Custo/Lead, Conversão, CPA, Ticket, CPC, CTR, Custo/Conversa.
- [ ] Gráfico herói largo (barras finas MTM, média 7d).
- [ ] "Pulso": núcleo clicável (efeito Energy Flow) que abre nós com CPC, CPA, Vendas, Leads, ROAS.
- [ ] Blocos secundários leves: Hoje ao vivo, Funil (visual de funil), Vendas por hora (radial), Criativos (ranking), Estados, Pedindo atenção, Placar.
- [ ] Tudo reage ao filtro de período (exceto "Hoje ao vivo").
- [ ] Efeito Tilted (3D com mola) só nos blocos que continuam como card.

## F4 · Microcopy e balões
- [ ] Rótulos em Title Case.
- [ ] Balões novos: título + linhas com ícone, valor à direita, verde/vermelho quando é bom/ruim, frase curta.

## F5 · Outras telas e navegação
- [ ] Dock: animação de ampliação suave (lerp por frame, sem pulo), clique com feedback curto.
- [ ] Criativos (tabela respirando, cabeçalho fixo), Lançamentos, Conferência e modais (Configurações sem campos espremidos) no mesmo padrão.

## F6 · Validação
- [ ] 2048px, 1568px, 1280px e celular; console sem erros; números conferidos contra a fonte; ajuste fino e reteste.
