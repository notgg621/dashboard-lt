## 2026-12-20 — Atualizar troca tudo de uma vez (v=1797983000)
- 01/01 (v=1797983000): aviso de WhatsApp desconectado só para oferta com campanha ligada (a principal avisa sempre).
- 01/01 (v=1797982000): Orçamento diz o motivo de toda campanha ligada que não está na lista; a espera depois de mexer vale só para quem subiu, não para quem baixou.
- 01/01 (v=1797981000): Criativos ganhou Como Estão Agora: cada criativo no ar em Hoje, 2, 3 e 7 dias (contando hoje) e o ritmo (3 dias contra os 4 antes).
- 31/12 (v=1797980000): Criativos virou a operação inteira (sem período e sem os filtros das outras telas): comVida(f) roda f com HIS + DATA desde o 1º gasto. Placar, levas por semana de estreia, bons contra ruins, ranking e ficha. Bom = lucro com 3 vendas ou mais; pouco teste = menos de R$ 15 ou lucro com 1 ou 2 vendas.
- 31/12 (v=1797974000): tela de Criativos refeita (cria.css): lista ordenável com 14 dias de lucro por criativo e, ao lado, a ficha do escolhido (passo mais fraco contra a soma dos outros que dão lucro, retenção, ROI por semana de vida). Clique escolhe, dois cliques ou "Ver Tudo" abre a janela completa. Os 3 destaques viraram palavra na linha; Cansando virou filtro. Foto grande vem de video_data.image_url (ADS.thg), sem leitura a mais.
- 31/12 (v=1797973000): Melhor ROI (Análise) só considera criativo com 3 vendas ou mais e gasto de pelo menos metade da média dos que venderam (melhorRoi).
- 31/12 (v=1797972000): "Tudo" começa no 1º dia com gasto de anúncio nas contas ligadas (CR.inicio, guardado em C._ini), não mais no 1º Lançamento da planilha; nunca menor que 90 dias. Vendas de antes do 1º gasto (200, ago e set) ficam fora: não há custo delas.
- 31/12 (v=1797971000): widget Ritmo de Hoje mostra LUCRO (era faturamento): CR.ritmo(oferta), vendas − MED − gasto por hora, contra a média dos 7 dias antes no mesmo horário. Gasto por hora de dia fechado fica no IndexedDB (hr|conta|dia), lido da Meta uma vez.
- 31/12 (v=1797970000): Configurar sons enxuto: volume e ouvir de Vendas e Avisos; "Trocar sons" abre as três listas. Saíram "Som ativado" (já tem o botão no topo) e "Colocar todos de uma vez".
- 31/12 (v=1797969000): três sons separados: venda, avisos e Atualizar (st.sRef, NT.dingRef; vazio = igual aos avisos). "Colocar todos os sons de uma vez" aceita vários arquivos e distribui pelo nome.
- 31/12 (v=1797968000): som do PC dele em Configurar Sons (botão + ao lado de cada lista). O arquivo fica só no navegador (IndexedDB painel-sons; nomes em st.meus), volume igualado. Nenhum som de terceiros no repositório.
- 31/12 (v=1797967000): busca de comprovante sem venda (CR.leComp / CR.listaComp), com aviso no sino ("Comprovante sem venda?") 5 min depois da foto, uma vez por cliente; some quando a venda entra. Lê 12 conversas a cada 3 min (a Leona corta em ~60 leituras/min).
- **30/12, Orçamento com estratégia (v=1797964000):** depois de qualquer mudança de orçamento (Dashboard ou Gerenciador), "Subir" só volta quando as vendas de DEPOIS da mudança somarem o orçamento atual, ou depois de um dia inteiro no valor novo; baixar e pausar não esperam. Linha "Todas" com "Aplicar Todas"/"Desfazer Todas" (em sequência, para na primeira recusa). `semPassagem`: `IN_PROCESS` da Meta não aparece mais como campanha desligada.

- 30/12 (v=1797963000): gráfico do dia sem o valor na ponta da linha de hoje (já aparece no topo); ficam o ponto e o valor de ontem.
- **Registrar Venda (30/12):** os valores prontos só preenchem o campo e Enter não registra; a venda entra apenas no botão Registrar. Campo clicado sem contorno.
- 30/12 (v=1797961000): Orçamento mostra toda sugestão de subir, baixar ou pausar, mesmo em campanha já mexida no dia; saiu o aviso "Você já mexeu hoje". Desfazer fica 10 min.
- 30/12 (v=1797960000): o lucro do mês no topo diz "todas" (a widget Previsão do Mês é só da oferta aberta; os dois números diferentes confundiam).
- 30/12 (v=1797959000): **Orçamento reformulado** (Rhuan: "tá mt confuso e não tá ao vivo c as alterações nas campanhas"). Arcos saíram, viraram linhas: nome, motivo, "R$ 40 → R$ 60", botão. Só sugere subir quem deu lucro ontem e não está em prejuízo hoje (a partir de R$ 5 gastos). Mudança feita no Gerenciador aparece sozinha (`vivoCamps`: ao voltar à aba e a cada ~3 min, só a lista de campanhas) e conta como "já mexeu hoje". Não repropor arcos nem trilho.
- 30/12 (v=1797959000): **números que mudavam sem motivo**. Melhores Dias usa 8 semanas fechadas (segunda a domingo), só muda na segunda, e diz "Todos Parecidos" quando a diferença é pequena. Pior dia não conta hoje. Projeção de hoje pela média de 14 dias; projeção do mês nos 7 primeiros dias idem. Melhor horário em faixa de 3 h. Recorde e calendário com o período escrito.
- 29/12 (v=1797958000): botão "Cards ou Sem Fundo" saiu do menu (pedido dele); a escolha fica na janela Fundos.
- 29/12 (v=1797957000): **cor só em número e texto** (Rhuan: "deixa as cores concentradas nos números e dados, e nas widgets e cores sólidas prefira preto e branco"). No Resumo, toda forma cheia (barra, bolinha, arco, calendário, curva) é branca; prejuízo = cinza apagado, com o número em vermelho.
- 29/12 (v=1797957000): verde e vermelho de antes de volta (Rhuan, sobre Jade e Vinho: "não gostei dessas"). Não repropor essa paleta.
- 29/12 (v=1797957000): laterais apagadas acendem só o card embaixo do mouse, não o lado inteiro (pedido dele).
- 29/12 (v=1797956000): **laterais apagadas** (Rhuan: "muito poluído"; escolheu a opção 1 de 3). Parado, só a sombra dos números; o mouse acende o lado e destaca o card. Botão no menu, `painel-calmo-v1`, ligado de fábrica. Sempre aceso ao mexer nas widgets.
- 29/12 (v=1797956000): respiro no Resumo ("não tem espaço pra mais nada na tela"): laterais com no máximo 540px, 20px entre cards, borda de 36px e o que sobra fica vazio ao lado do feed.
- 29/12 (v=1797956000): fundo "Money Talks", imagem dele, em `img/fundos/` nas 4 versões, seção "Seus" da janela Fundos.
- 29/12 (v=1797955000): paleta "Jade e Vinho", escolhida por ele entre 8: lucro `#2fbf8f`, prejuízo `#de6480`, no sistema inteiro. Cores de oferta não mudam.
- 29/12 (v=1797953000): arcos do Orçamento em ordem de orçamento e, dentro dele, ROI de hoje (pedido dele).
- 29/12 (v=1797953000): gráfico do dia refeito, escolhido por ele entre 6 ("Gostei do gráfico 3"): faixa entre hoje e o dia anterior, total na ponta de cada linha, sem barras, sem legenda e sem eixo; o detalhe da hora segue no mouse. O gráfico de vários dias não mudou.
- 29/12 (v=1797952000): R$ pequeno nos arcos do Orçamento, no valor novo e no "era" (pedido dele).
- 29/12 (v=1797951000): Orçamento em arcos, escolhido por ele entre 13 desenhos ("Gostei do arco 8"): aceso só o que muda, valor novo no meio, "era 60" embaixo, ROI de hoje e botão. O trilho (v=1797949000) ele achou "mais feio ainda": não voltar.
- 29/12 (v=1797950000): a pausa pedida pela Meta guarda o código e qual leitura foi recusada (`painel-meta-cota-v1`, `cod` e `de`). C2 $new recusada às 20h39, 21h24 e 22h04 de 29/12, causa ainda não sabida.
- 29/12 (v=1797949000): Orçamento no feed redesenhado (Rhuan: "meio amador, só uma tabela"): trilho com os degraus de 8 a 100, ponto cinza = onde está, ponto branco = para onde vai; ROI de 3 dias e de hoje lado a lado; o que dá para aplicar agora separado do que é para amanhã.
- 29/12 (v=1797948000): Orçamento no feed mostra também a prévia das campanhas já mexidas hoje, marcadas com "amanhã" e sem botão (Rhuan: "não to vendo as sugestões": a lista ficava vazia).
- 29/12 (v=1797946000): **duas abas abertas não desfazem mais a ordem na tela**. Ele mudou 6 orçamentos para R$ 60 às 21h17, a Meta confirmou, e outra aba com catálogo antigo gravou por cima: a tabela voltou a 80 e 100. `juntaOrdens` aplica o registro de ordens confirmadas sobre leitura mais velha; `juntaAds` mantém a leitura mais nova de cada anúncio entre abas. `qa/abas.test.js`.
- 29/12 (v=1797945000): **Orçamento no feed** (Rhuan aprovou as regras: "gostei das regras como vc falou antes", quer sem instalação). `verba.js` só decide (8 para 20 com 2 vendas e ROI 1,2; depois 5 vendas e ROI 1,3 por degrau até 100; desce após R$ 50 sem vender; pausa R$ 25 sem nunca vender). `CR.verba(of)` monta a lista, `CR.aplicaVerba` é chamado SÓ por clique de verdade no botão e usa o mesmo `wRun` da tabela. Fora da lista: mexida hoje pela Dashboard (volta no dia seguinte), conta sem leitura há 3 h, campanha com mais de um criativo ou criativo em duas campanhas, Meta contando mais compra. Mudança feita direto no Gerenciador não trava o dia (não fica registrada aqui). Só Crochês x1, onde foi medido. Nada automático.
- 29/12 (v=1797944000): **parte nova no feed, Testes de Criativos** (Rhuan: "uma parte no feed que aponta os dados dos testes de criativos que subimos"). Lote = quem estreou (primeiro gasto) no mesmo dia; um ou dois segurados pela Meta voltam para o lote do número deles. Mostra os 6 últimos lotes (testes, venderam, no lucro, gastou, lucro, ROI), abre criativo por criativo, "2 Primeiros Dias" compara lotes na mesma idade, e a barra de quem não vendeu enche em R$ 25 (só Crochês x1). Contas em partes.js (`lotes`, `desde`, `placar`), dados em `CR.testes(of)`. Só fato: sem etiqueta automática. Não segue o filtro de período.
- 29/12 (v=1797943000): Linha do Dia desconta a devolução do banco (mostrava R$ 1.193 com o topo em R$ 1.163) e o cabeçalho dela muda quando só o gasto muda.
- 29/12 (v=1797942000): **feed que ele monta** (Rhuan: "quero poder mexer e adicionar coisas no feed, completamente separado das widgets"). `partes.js` + `partes.css`: alça ao lado do título arrasta, + entre as partes adiciona ali mesmo, "Montar o Feed" (menu de baixo ou fim do feed) vira lista com Desfazer, Padrão, Cancelar e Pronto. Partes novas: Linha do Dia, Caminho do Dinheiro, Escada do Lucro, Falta para Bater e Resumo em uma Frase. Ordem por oferta em `painel-feed-v1`. Teste `qa/partes.test.js`.
- 29/12 (v=1797942000): **troca de período e oferta instantânea** (Rhuan: "ta lento na hora de mudar os filtros"). Causa medida na tela dele: regras `:has()` no CSS faziam o navegador reler a página inteira a cada widget medida (55 ms cada, 1,5 a 3,3 s por clique). Saíram todas: `estados.js` põe `tem-ov`, `tem-qs` e `tem-nt` no html. As widgets são montadas fora da tela, só troca a que mudou (`monta` em wg.js) e a medição é uma vez para todas (`fitAll`). NUNCA voltar com `:has()` (`qa/veloz2.test.js` barra).
- 29/12 (v=1797942000): **mais tamanhos em todas as widgets** (3 a 6 cada, inclusive arcos e relógio na largura inteira).
- 29/12 (v=1797941000): **widgets de volta e gráficos novos** (Rhuan: "vc tirou varias widgets q eu gostava", "graficos de diferentes tipos", "nao exagere"). Voltaram Tráfego, Vendas e Leads, Custo e Conversão, Relógio e Previsão; novos: Calendário de Lucro, Mapa de Calor, Mapa dos Criativos, Público Cansado. Entram só na lista: o `DEFAULT` não muda, ele adorou a tela como está. Redesenho nunca tira o que ele usa sem mostrar antes.
- 29/12 (v=1797940000): **widgets refeitos (pedido do Rhuan: "não consigo arrastar para a esquerda" e "pacote definitivo").** A GridStack SAIU: não lidava com o zoom de 1,17 (cartão longe do mouse) e a lateral vazia só aceitava no topo. Agora o arrastar é nosso: `grade.js` faz as contas de lugar (teste `qa/grade.test.js`, 4.000 arrastos) e `wg.js` cuida do mouse. Cada tipo de widget existe uma vez só; a lista separa "Para Adicionar" de "Já na Tela". Pacote de 17 widgets em `resumo.js` (`CAT`), estilo em `pacote.css` (carrega por último), nenhum repete número do feed. Layout em `painel-grid-v1`, chave `pacote::<oferta>`; as `lados::` antigas ficaram guardadas sem uso. `CR.idades()` e `CR.ganchos()` são novas.
- 29/12 (v=1797938000): **volume das vendas separado do volume dos avisos** (`st.vSale` e `st.vol`, `volDe` em notif.js), de 0 a 100%. O da venda começa igual ao geral que ele já usava; soltar a régua toca o som dela. Teste: `qa/volume.test.js`.
- 29/12 (v=1797937000): **padrão único (`padrao.css`, carrega depois do fosco.css; pedido do Rhuan: "sistema único e completo em toda animação ou padrão visual").** Um tempo para cada tipo de movimento (`--m1` .14s responde, `--m2` .2s abre, `--m3` .32s anda) e uma curva; um verde e um vermelho; campo, botão, caixinha, chave, X e barra de rolagem iguais em tudo; título da tela no canto esquerdo e ofertas/períodos na mesma altura em todas. Notificações em linhas, sem ponto com contorno. Ordenar da Análise foi para a linha dos filtros.
- 29/12 (v=1797937000): **fundos refeitos** (`bg.js`). 20 fotos do Unsplash em 2560px (10 clássicas, 10 variadas) + 8 cores. Efeitos: Nítido, Suave, Embaçado, Só as cores, todos com o desfoque pronto do servidor (nunca filtro CSS). O escurecimento é calculado pelo brilho medido de cada foto (`m` e `p`); régua em 50 = "Ideal". Fora do Resumo a mesma foto entra desfocada (`.bg-calma`, `data-tela` no `#bgLayer`), para não brigar com as tabelas. Cards: a janela Fundos tem Escurecer e Desfocar os Cards (`cardE`, `cardB`, viram `--fo` e `--card-b`), e o botão "Cards ou Sem Fundo" do menu de baixo (`BG.cards()`, `body.sem-card`) tira ou devolve o fundo dos blocos do site inteiro. Troca sem piscar, cor da foto enquanto carrega ou se ela falhar, escolha antiga convertida (`painel-bg-v1` com `v:2`). Regras por efeito saíram do mtm.css e do fosco.css; a janela mora no padrao.css. Teste: `qa/fundo.test.js`.
- 29/12 (v=1797930000): **lentidão corrigida.** Trocar para "Tudo" montava 1.400 linhas de Vendas escondidas (11 mil elementos) e travava segundos. Agora `#legacy` não é montado, Vendas só desenha com a tela aberta (`telaVendas`, 100 linhas por vez), outra aba não redesenha por troca de período (`aoVer`), widgets sem `backdrop-filter`, foto de fundo já desfocada na origem (bg.js, `blur=`) com escuro uniforme, e nada anima parado. NUNCA montar lista em tela fechada nem pôr desfoque em área grande. Métrica sozinha usa o mesmo desenho do grupo.
- 29/12 (v=1797930000): **Resumo em 3 partes, desenho do Rhuan.** Meio = feed sem card (`#feed`, resumo.js; contas em `feed.js`, teste `qa/feed.test.js`): 4 números e gráfico fixos, Destaques, Criativos, Hoje/Semana/Mês com projeção, mês somado, 7 dias e melhores dias. Laterais = só widgets, duas grades GridStack de 6 colunas (`wgL`, `wgR`, wg.js), guardadas em `painel-grid-v1` como `lados::oferta`; o desenho antigo de 12 colunas não foi apagado e vira laterais na primeira vez. **Segurar 1,5 s** (`SEGURA`) entra no modo de mexer: arrasta entre os lados, − tira, clicar abre opções, clicar fora guarda. `CR.dias(oferta)` = gasto, faturamento e vendas por dia; dia não lido fica vazio, nunca inventado. Topo sem cápsulas (texto e risco fino), data à esquerda e "Lucro este mês" menor. Avisos sem sombra (a lista cortava a sombra num retângulo)
- 29/12: faixa de avisos de Campanhas com X por aviso (`painel-faixa-v1`, `fxFiltra`): fechou, não volta; só problema novo aparece. O sino continua avisando. Pilha de 1 item só não gira mais (piscava borrada a cada 8 s).
- 29/12: botão **Mexer nos Widgets** no menu de baixo (`WG.toggle`; clicar de novo ou trocar de tela salva), blocos centralizados e tudo que abre por cima translúcido (`--fo-up`). Opacidade animada com `fill: both` num pai quebra o `backdrop-filter` do filho: não usar.
- 29/12 (v=1797922000): **estilo fosco** na Dashboard toda (`fosco.css`, carrega por último; ver DESIGN.md) no lugar do vidro. **Melhores Dias da Semana** no lugar de "Vendas por Dia da Semana": o antigo somava as vendas de 60 dias (hoje pela metade, uns dias 9 vezes e outros 8) e um único 09/11 com 87 vendas coroava a segunda. Agora: lucro de um dia comum (mediana) em 8 semanas inteiras até ontem, conta em `semana.js` (`qa/semana.test.js`) e dados em `CR.semana(oferta)`, que usa os mesmos dias guardados do Lucro este mês. Oferta com menos de 3 semanas mostra aviso.
- **Desenho do "Lucro este mês" (29/12, ESCOLHIDO POR ELE entre 6 opções: a 2).** Nome, valor (18,5 px, 600; 264 px de largura, menor e mais baixo a pedido dele) e a curva do lucro somado dia a dia (`PR.curva`, SVG), verde no lucro e vermelha no prejuízo. Sem barra e sem meta escrita: a meta fica no balão ("Meta R$ 8.463 · 47%") e clicar no bloco troca a meta. Não mudar o desenho sem ele pedir; novas ideias só em imagem com opções.
- **Cartão do mês virou balão comum (29/12, Rhuan: "mt grande", "ta travando").** Era janela própria, que segurava com o mouse em cima e prendia no clique. Agora é `DC.on('mes')`, 272 px, some ao tirar o mouse e não repete lucro nem meta. `#prPop` ficou só para trocar a meta (clique em "meta"). Não voltar a ter janela própria.
- **Devolução do banco, MED (29/12, pedido do Rhuan: "ajusta na dash").** `S.med = [{id,d,h,m,v,of,nm}]` + `CR.addMed/delMed/medList`. `medDe` desconta em liveDaysOf, compute (fatD), totais (Lucro este mês), hourly, sameTimePrev e conferência. Não muda contagem de vendas, ticket, CPA nem criativo. Aparece em Vendas com a marca MED e no balão do Faturamento. Teste `qa/med.test.js`.
- **Balão nunca repete o que está na tela (28/12, 23h40, pedido do Rhuan: "coloque outras coisas que não tem ali", "bem específico, porque cada um funciona de um jeito").** Cada métrica do Resumo tem as linhas dela em `FATO` (resumo.js), com dados de `CR.fatos(a, b)`: criativos que puxam para cima e para baixo (só com 3% do volume), hora forte, última hora, quem voltou a comprar, verba que sobra. Em Campanhas o nome não repete as colunas (`resumoBal(q, 1)`) e as taxas mostram a média de todas.
- **Balões enxutos e transparentes (28/12, 23h20, pedido do Rhuan):** ele não gostou do número grande com barrinhas; voltou o jeito anterior (título + linhas com ícone), fundo mais transparente. Mudar balão é AGREGAR, nunca tirar: "Ontem até HH:MM" aparece em valor em toda métrica do Resumo e, em Campanhas, por linha (`ontemAgora`: gasto por hora da campanha + vendas com horário).
- **Balão do mouse único (28/12, pedido do Rhuan: "todas as partes que quando a gente passa o mouse").** Eram quatro jeitos (title do navegador, `.tip`, `#fp`, `::after` do sino); agora só `dica.js` (`window.DC`). `data-dc="tipo:arg"` calcula na hora por `DC.on`; `data-fp` é conteúdo pronto; `title` vira o balão pequeno sozinho. Nunca criar outro. Contas corrigidas: "somado no período" incluía dias de antes; "ontem até agora" usava a hora cheia (hoje é `sameTimePrev`, mesmo minuto); projeção do mês contava hoje pela metade. Cada coluna tem explicação em `EXP`. Testes `qa/dica.test.js` e `qa/premios.test.js`.
- **A barra do Lucro este mês voltou ao estilo das metas (28/12, 22h30):** só texto ele achou "muito feio". Barra com meta (padrão: lucro do mês passado; `S.ui.metaMes`, 0 = automática), risquinho do dia do mês e cartão com o mês dia a dia. Fica à direita e só na tela Resumo (pedido dele, 28/12). O rodapé do cartão (% da meta, quanto falta, "todas as ofertas") saiu: "isso nao tem necessidade"; a meta muda clicando no valor dela na barra. Continua sem a barra de Faturamento.
- **Lucro este mês (28/12, pedido do Rhuan).** Ele não gostou das barras de meta de Faturamento e Lucro: saíram (com meta, cor e total de sempre; não recriar). No topo ficou um número só, `#prBar` em `premios.js`: lucro de todas as ofertas do dia 1 até agora, ao vivo (`vivoLe`: vendas 1 min, gasto 2 min). Clica e abre a conta: faturamento, anúncios, hoje e mês passado. `totais()` lê só este mês e o passado; com dia do mês sem gasto lido, espera antes de aparecer. Teste `qa/premios.test.js`.
- **Venda de hoje nunca sai do sino (28/12, cobrança do Rhuan: "nao pode acontecer isso").** O limite de 30 contava tudo junto e leads, cliques e gasto empurravam venda para fora (5 das 12 vendas da tarde já tinham saído). Agora `poda` guarda 30 avisos + todas as vendas do dia, e `repoe` confere o sino com as vendas de hoje ao abrir e a cada Atualizar e devolve a que faltar, calada. O que ele limpa não volta (`st.limpo`). Teste `qa/sino.test.js`.
- **Filtros por oferta (27/12, pedido do Rhuan):** conta, status, produto e etiqueta ficam em `painel-filtros-v1` e trocam em `filtroDaOferta` antes de cada desenho (fora do `C`: ele viaja entre abas e misturava); a busca também é por oferta, mas só com a página aberta. "Todas" tem os dela. Teste `qa/filtros.test.js`.
- **Clique leve + busca adiantada (27/12, escolha do Rhuan entre 10).** Só venda e gasto seguram a tela; contatos e gasto por hora têm folga de 250 ms (`folga`) e, se passarem, entram sozinhos num desenho só (`entraDepois`), com o aviso de lead junto; status das campanhas e Cakto sem venda há 7 dias não seguram nada e só redesenham se algo mudou (`seMudou`). `adianta()`: ao voltar para a aba ou com o mouse a 320 px de um botão de atualizar, pede antes o gasto, o gasto por hora e os contatos; guarda só a resposta (`QT`, 30 s, máx. 1 vez a cada 25 s) e nada muda até o clique. Venda é sempre lida no clique. Status não é adiantado: gasta a cota da conta. Descartado: pré-carregar tudo a cada 1 min (~24 MB/h e mais da metade da cota da C2).
- **Atualizar mais rápido e aviso de WhatsApp desconectado (27/12).** Medido antes: 1,8 a 2,5 s com a tela aberta e 5,7 s logo ao abrir. Agora: (1) venda à mão sem telefone é procurada pelo nome no máximo a cada 10 min, e "Semcomprovante" nunca (`nomeOk`): essa busca chegou a 15 s na Leona e prendia todo clique; limites de espera 6 → 2,5 s e 5 → 1,5 s, e o que passar disso entra sozinho quando chegar; contato de venda que já tem anúncio é lido depois (`semContatoJa`; a Leona levou 25 s num deles); (2) contatos: só as páginas com gente nova seguram, o anúncio atrasado dos antigos é lido depois (`releAnuncios`, máx. 1 por minuto, entra no próximo clique; com 30 min sem ler, vão todas juntas como antes); (3) conta sem campanha ligada nem gasto hoje não segura (`semPrender`), e se vier gasto entra sozinho; (4) pausa da barrinha 200 → 120 ms; (5) gasto: hoje num pedido só dele e ontem relido no máximo a cada 3 min, antes o clique pedia os dois juntos. Venda, faturamento e vínculo continuam esperando tudo. Teste `qa/veloz.test.js`.
- **Número fora do ar (27/12):** a Ana caiu às 8h15 com anúncio rodando e nada avisou; um Pix de R$ 40 ficou sem comprovante. `olhaNumeros` (op `conexoes`, só leitura) olha a cada 3 min com a Dashboard aberta, avisa na 2ª leitura seguida, repete a cada 30 min e deixa uma faixa em Campanhas até voltar.
- **Venda à mão sem nome não some mais sozinha (26/12):** uma manual "Venda manual" de R$ 30 (12h50) saiu quando entrou a de outra cliente, mesmo valor, às 16h25, e o dia ficou R$ 30 abaixo do banco. Agora `manFits` só junta com telefone igual ou, na falta dele, primeiro nome igual. Sem nome e sem telefone as duas contam e `manTalvez` avisa na Saúde (2 dias) e na lista de Registrar Venda. O preço: se for a mesma venda, conta em dobro até ele tirar a manual. Teste `qa/manual.test.js`.
- **Astronauta e botão Personalizar: REMOVIDOS em 27/12 a pedido do Rhuan.** Não recriar. A arrumação dos widgets dele continua valendo; o modo de edição abre só por `WG.edit()` no console.
- **Lembretes: REMOVIDOS em 27/12 a pedido do Rhuan** (estavam vazios). Não recriar.
- **Busca por nome não é mais gravada (23/12):** `C.q` fica fora do `saveC` e é descartada ao abrir. Antes o texto apagado voltava ao recarregar. Teste `qa/busca.test.js`.
- **Tamanho e tabela maior (23/12):** ele usava o navegador em 90%; agora o 100% é igual ao antigo 90% (escala `innerWidth/1640*.9`, de 1 a 1,17). Em Campanhas só a `.ut-box` (filtros + tabela) é mais larga, 1.780 em vez de 1.560; o resto da tela fica igual. Esticar a página toda foi testado e ele não gostou. Fontes não mudaram.
- **Mistura corrigida em 23/12:** a oferta Amigurumis puxou pelo nome 4 vendas antigas da Cakto ("Guinomo Amigurumi", R$ 7,41 cada, 21/09 a 09/11) que eram do Crochês x1. Agora: oferta com `cx` (número próprio) só recebe por ID (`soId`); produto que já tem dono nunca troca de oferta por nome (só pixel troca); campanha com o nome dela mas sem o ID fica "sem oferta" e pergunta (`quase`, chave `ca:`). O vigia `isolamento` passou a olhar produto também. A Meta não informa pixel nem número nessas campanhas de mensagem: campanha nova da Amigurumis PRECISA do ID em "IDs desta oferta". Teste em `qa/ofertas.test.js`.
- Revisão de 22/12 do número próprio: contato antigo carregado depois não muda de oferta (`doNumero`), releitura desde a última leitura, e falha nessa leitura não derruba a dos contatos. Amigurumi é campanha de conversas sem pixel: a separação é por ID, não depende dele.
- **Oferta nova na mesma conta e com número próprio de WhatsApp (22/12), feita para a Amigurumi:** campanha e produto da Leona entram em "IDs desta oferta" (o campo aceita ID de 5 dígitos ou mais). `offer.cx = [{id: conexão da Leona, de: dia}]` diz de quem é o contato sem anúncio (`leNumeros`, op `numero` em `_leona-core`); não tem campo na tela. Palpite de criativo nunca atravessa oferta (`deOutra`). Conexão 94949 já foi do Cardigã: vale só para contato criado a partir de `de`. Teste `qa/numero.test.js`.
- **Reenvio à Meta, medido em 22/12 às 14h07:** a Meta conta a venda no dia em que RECEBE o reenvio, não no dia da venda (motivo não confirmado; `event_time` vai certo). As 2 do próprio dia entraram; das 12 antigas, os dias 16 a 20 não mudaram e as compras apareceram em 22/12: ctv 147, 149 (2), 22 e 152 sem nenhuma venda nesse dia. ctv 160 ainda não apareceu. `adByMeta` desconta essas compras no dia do envio (`qa/zap.test.js`).
- **Reenvio à Meta da venda que ganhou o anúncio depois (22/12): chave colocada pelo Rhuan em 22/12.** `api/zap.js` + `zapEnvia()` (fim do `autoUn`). Só Crochês x1, venda da Leona nascida sem anúncio e com o anúncio provado pelo contato (auto:1), até 6 dias. O servidor relê tudo na Leona e manda Purchase `business_messaging` com page_id + ctwa_clid. Prova do problema (14 a 22/12): venda que nasce com anúncio, 72 de 85 contadas pela Meta; que ganha depois, 0 de 14.
  - Liga sozinho quando existir META_ZAP_TOKEN na Vercel: chave com `page_events` na Página da Rose, gerada na BM 3 (usuário Painel Edicao, app Painel Leitura, que ganhou a permissão em 22/12). BM 1 não se usa mais. A META_WRITE_TOKEN antiga não tem page_events. Conferir com `CR.zapCheck()` (não envia) e `CR.zapFila()`.
  - O pixel é o "pixel pagina wpp" da Leona (1850...2234): é o pixel de mensagens da Página, e a Meta não o mostra no Gerenciador de Eventos. Outro pixel é recusado no código.
  - A Meta não tira repetida neste tipo de evento: marca gravada antes do envio (`painel-zap-v1` e `links.sale[id].z`), sem resposta não insiste. Nunca apagar essas marcas. Teste `qa/zap.test.js`.
- **Porteira e o espaço de cliente removidos de vez (21/12, v=1797871000).** O Rhuan vai usar só a Utmify para ela. Não recriar. Ficaram duas melhorias gerais: importar vendas por planilha só conta pedido pago e lê o utm_content (`qa/planilha.test.js`), e conta que saiu das Configurações não aparece mais na janela Nova oferta.
- Faixa "Fora das linhas" (21/12): sem negrito, valor em verde (#86e3ae); gasto escondido pelo filtro fica branco (`cn-s`).
- Aviso de venda não se perde no F5 (21/12): a venda era marcada como avisada antes de o criativo chegar (até 8 s). Agora `solta()` desmarca no `pagehide` e o aviso sai na próxima abertura.
- Janela de orçamento: botão de R$ 80 (21/12); 9 valores em grade 3x3.
- **Atualizar mais rápido (21/12):** medido 3,9 s, e 3,4 s eram as páginas de contatos da Leona uma esperando a outra. Agora saem juntas (`lote` em `fetchNewLeads`). A releitura de 45 dias (a cada 6 h) saiu da frente do clique: `varreVendas()` roda depois e só troca dias fechados. Contatos das vendas sem criativo e gasto por hora são lidos em paralelo com a Meta (`adiantaVinculo`; quem decide continua sendo `autoUn1`). Contas em paralelo em `adByHour`.
- Disparo × contato importado (21/12): a exceção "cliente de até 3 dias veio do anúncio" pegava também a lista que nós subimos. Agora `importado(s)` (sem anúncio na venda e no contato, criado num minuto com LOTE=15+ contatos sem anúncio) conta como Disparo. Lista com menos de 15 por minuto não é reconhecida: a venda fica sem criativo.
- F5 sem tremer (20/12): os cartões nasciam com 109 px e esticavam por animação até o tamanho certo, e a grade era baixada duas vezes. Agora `#gs.gs-abrindo` esconde a grade até a 1ª pintura com dados (máx. 3 s) e ela aparece uma vez só; animação da grade só depois (para arrastar).
- "Venda aprovada!" mostra sempre valor (verde), criativo (etiqueta) e cliente. `CR.criativoDaVenda`: vínculo/anúncio da venda; senão relê o contato na Leona (até 8 s); pelo horário sai "(provável)"; sem nada, "Criativo não identificado".
- Pedido do Rhuan: venda só avisa quando cai ("Venda aprovada!"). O Atualizar não repete mais com "Vendas +N"; lead, clique, checkout e gasto continuam.
- Campanhas: o texto corrido (disparo, sem campanha certa, provável, filtro, sem criativo, tabela não fecha) virou chips de vidro em `#crNotas`, embaixo da barra, com o detalhe ao passar o mouse. O selo laranja "não trackeada" saiu ("Conferir" abre a mesma janela).
- **Avisos do Atualizar iguais à tela (20/12):** lead, clique, checkout, gasto e venda saem de `hojeDaOferta` (mesma conta da tela; lead = contato da Leona, não conversa da Meta) e aparecem juntos (`avisaTudo`). Base por aba (`painel-offer-snap-v2`). Ao abrir também avisa. Venda já avisada sozinha que só agora entrou na tela sai como "Vendas +N". Teste: `qa/avisos.test.js`.
- Pedido do Rhuan: depois do clique nada muda enquanto a barrinha anda; quando ela enche, muda tudo no mesmo quadro (números, tabela, gráfico por hora, contatos, vínculo das vendas, avisos). `JUNTO` liga isso: nesse tempo só clique dele desenha. Quem desenha sozinho usa `pinta()`/`pintaResumo()`, nunca `render()` direto.
- Contatos, status, gasto por hora e vínculo das vendas agora são esperados, com limite de 6 s e 5 s (`esperaTudo`). O que passar não desenha sozinho: fica dito no aviso e entra no próximo desenho.
- A barrinha (`prog`) soma o que já chegou de cada busca. Nada de porcentagem inventada.
- `lerMeta`: resposta da Meta presa por mais de 3,5 s é pedida de novo (medido: uma levou 9 s e segurou tudo).
- Um aviso só no fim. Falha de gasto, venda ou câmbio = "Atualizado em parte" com o motivo. O que não muda dinheiro (`LEVE`) vira uma linha calma ("Status das campanhas: de 3 min atrás"), nunca aviso vermelho.
- **Proteção da conta na Meta** (`podePedir`, `pediuPausa`, teste `qa/cota.test.js`). Regra oficial do acesso limitado: 60 pontos por conta a cada 5 min, ler = 1, alterar = 3; passou, trava 5 min e insistir aumenta. A Dashboard para em 35, somando todas as abas (`painel-meta-cota-v1`). Pausa pedida: 5, 10, 20, 40 min. Gasto (insights) tem cota própria. O cabeçalho de uso da Meta NÃO chega ao navegador: por isso a conta é feita aqui.
- Leitura leve (`loadAdMeta` + `paraLer`): 1 pedido com a lista de campanhas e, por dentro, só as ligadas, novas ou com anúncio sem status. A conta inteira e as fotos só 2 vezes por dia, por trás (`varreCat`). `guardaCat` só marca anúncio como apagado em campanha que foi lida por dentro. Teste `qa/leitura.test.js`.
- Aviso de conta travada (ok do Rhuan 20/12): `lerSitu` lê account_status a cada leitura de status (+1 ponto da cota), `situ` traduz, `avisaSitu` avisa ao travar, 1 vez por dia enquanto durar e ao liberar. Faixa fixa em Campanhas com o link da cobrança. Só conta com campanha ligada. Teste `qa/trava.test.js`.
- Conta travada na Meta (200/2490592, pagamento recusado): a edição falha e a mensagem diz isso. Em 20/12 às 16h38 parecia defeito da Dashboard e era cartão recusado na C2 $new.
- Lote de alterações: `api/meta.js` para na hora se a Meta pedir pausa e diz o que não foi enviado. Orçamento de conjunto: 4 trocas por hora.
- O robô de comentários (`projetos/robo-comentarios`, a cada 10 min) divide a mesma cota. Desde 20/12 lê cada conta uma vez por rodada, não uma por Página.
- Antes de ligar a base na nuvem (`nuvem/`, roda a cada minuto): ela também precisa entrar nesta conta de 60 pontos.
- Consultas por clique: status só de conta com campanha ligada ou gasto hoje (`contaParada`: as outras a cada 10 min). Não somar pedido novo à Meta no clique sem tirar outro.
- `NT.segura`: avisos feitos durante a busca saem junto com os números. `usePeek` não desenha mais; só vale se a Leona ou a Cakto falhar.

## 2026-12-20 — Atualizar e cliques instantâneos (v=1797840000)
- Números e avisos entram no mesmo quadro (`paintNow`). Antes o Resumo esperava 2,1 s quando havia animação, e o número ainda contava por 1 s. Ficou só um brilho curto. Não recolocar contagem nem espera.
- Venda já avisada pelo vigia entra no instante do clique (`usePeek`); a busca confirma em seguida.
- Cálculo: `autoRules` com memória por trecho (`ART`), vendas por dia numa passada só, um cálculo por troca de oferta, blocos da Conferência só na tela dela, alcance pedido junto com os dias.
- `lendo(f)`/`lembra(k, f)`: dentro de um desenho cada conta (vendas, contatos, oferta da linha, cotação) é feita uma vez. Só para leitura: nunca mudar venda ou vínculo dentro de `lendo`. Cansaço (`vidas`) não é mais refeito a cada período.

## 2026-12-20 — Cartão de Anúncios removido (v=1797820000)
- A pedido do Rhuan saiu inteiro: `cartao.js`, botão da barra de baixo, comando do Ctrl+K, widget do Resumo, saldo na janela de orçamento e o aviso "Cartão de anúncios baixo". Não recriar.

## 2026-12-20 — Tabela sem a faixa cinza (v=1797810000)
- Cabeçalho e linha Total das Campanhas não têm mais fundo: ficam no fundo do tema. Ao rolar, cada linha se apaga antes de passar por trás (`crFade` em mtm.css, só CSS, preso à rolagem). Não voltar a pôr cor sólida; transparente sem esse efeito mostra texto por cima de texto.
- Divisória das colunas mais fina; aparece mais forte com o mouse no cabeçalho.

## 2026-12-20 — Conta tirada não pede oferta (v=1797802000)
- O aviso "Campanha nova: de qual oferta é?" só olha contas cadastradas nas Configurações. A C5 tinha saído, mas 28 anúncios dela ficaram guardados no navegador e continuavam no aviso, na tabela de Campanhas e no total de orçamento (`accFora`, usado em `isOn` e na lista). O aviso segue igual para as outras contas (o Rhuan gosta dele).

## 2026-12-20 — Porteira e C5 removidas
- A pedido do Rhuan ("como se nunca tivesse existido"): saíram a oferta Porteira, a conta C5, a venda manual de R$ 20 dela, o histórico, os anúncios e a liberação em api/meta.js. Não recriar. Os números das outras ofertas ficaram iguais em hoje, 3, 7, 30 e 60 dias.
- Cópia de antes no navegador: `painel-copias`, chave "2026-12-20 antes de tirar a Porteira" (sem a chave da conta).
- Uma conta de outra BM continua podendo usar chave própria; basta entrar em META_ACCOUNTS.

## 2026-12-20 — Versão nova entra com a aba escondida (v=1797800000)
- Recarregar no clique de Atualizar piscava a tela inteira. O clique agora só busca números; `versao.js` olha a versão 5 s depois que a aba é escondida e a cada 1 min enquanto estiver, e recarrega ali. Volta na mesma tela, oferta, período e altura.
- Não troca com janela aberta, busca escrita, campanha marcada, lançamento digitado, Ajustes aberto ou ordem indo para a Meta: tenta de novo na próxima.

## 2026-12-20 — Etiquetas automáticas removidas (v=1797799000)
- A pedido do Rhuan saíram Escalar, Cortar, Fadiga, Observar e Aquecendo de toda a tela: tabela, legenda, Análise, Resumo ("Pedindo Atenção" e sugestão de Escalar), avisos do sino e Ajustes. Erravam com campanha religada e com venda só provável. Não recriar sem ele pedir.
- Continuam: tags postas à mão, aviso "Cansando", "Gasto sem venda hoje", "Ligada, mas ..." em vermelho e os números dos últimos 3 dias.
- Quadro salvo do Resumo que tinha "Pedindo Atenção" abre sem ele (`wg.js` ignora widget que não existe mais).

## 2026-12-20 — Revisão independente: 12 defeitos, 10 corrigidos (v=1797796000)
- Um revisor que não escreveu o código achou 12 defeitos que os testes não pegavam, e depois mais 9 nas correções e no que já existia. O que continua aberto está em `ERROS-CONHECIDOS.md`: **ler antes de dizer que um número está certo**.
- Ordem à Meta: vai em blocos (antes, acima de 50 itens o resto sumia calado); sem resposta, `wConfere` pergunta à Meta item por item e diz aplicou, não aplicou ou não sei. Atualizar no meio não desfaz mais liga, desliga e orçamento (`FEITO`).
- Campanha ligada sem anúncio rodando (pausado, reprovado, em análise, apagado) avisa em vermelho na linha. Campanha apagada na Meta deixa de aparecer ativa.
- Venda ligada pelo horário ou pela Meta é só provável: aparece marcada na etiqueta, embaixo da tabela e na Saúde. Contato com anúncio de fora das contas nunca recebe palpite, e o palpite antigo sai.
- Resumo: venda de disparo continua em Vendas e Faturamento e sai de conversão, CPA, ticket e ROAS. Disparo de produto fora da lista aparece como erro na Saúde.
- Venda à mão: telefone decide se é a mesma cliente; o criativo marcado passa para a venda verdadeira. Nome e valor iguais com telefone diferente: aviso de possível repetida.
- Linha por linha confere também o valor e roda com filtro ligado. Com o ajuste à planilha, diz que não dá para conferir. "Tudo bate com as fontes" saiu da tela.
- Filtro de produto diz quanto gasto escondeu. Virada do dia com a tela aberta atualiza sozinha. Contato da Leona: sem telefone igual, não pega o de outra pessoa.
- Saúde dos dados: a parte local é refeita a cada cálculo da tela (antes, só a cada 6 horas); a comparação com a Meta segue a cada 6 horas ou no Atualizar.
- Testes: `qa/ordens.test.js` e casos novos em `qa/auditoria.test.js`.

## 2026-12-20 — Contato de disparo não é lead (v=1797785000)
- A lista de 50 clientes da Cakto subida em 19/12 às 20h12 entrava como lead do crochê: inflava os contatos de 19/12, baixava o custo por lead e disparava o aviso falso "contatos esperando o anúncio".
- `leadsReais()`: 15 ou mais contatos sem anúncio no mesmo minuto = lista importada, fora de leads, do aviso e da Saúde dos dados. Teste em `qa/saude.test.js`.

## 2026-12-20 — Atualizar troca a versão da página sozinho (v=1797780000)
- A aba aberta seguia com o código antigo: Atualizar só buscava números. Agora `versao.js` lê o index publicado no clique (até 2,5 s) e, se algum arquivo mudou de `?v=`, recarrega e atualiza os dados em seguida.
- Não recarrega com janela aberta, valor digitado em Lançamentos ou ordem indo para a Meta (`__envios` em `metaW`): avisa e tenta no próximo clique. Nunca recarrega duas vezes pela mesma versão em 1 minuto. Site fora do ar: segue a atualização normal.
- Vale enquanto toda publicação subir o `?v=`. Não mexe em número nenhum. Teste: `qa/versao.test.js`.

## 2026-12-20 — Conferência linha por linha das campanhas (v=1797775000)
- Auditoria feita de fora, pelo chat Gestor: 639 vendas da Leona iguais uma a uma; gasto igual ao Gerenciador (C2 $new e C3, 21/11 a 19/12); tabela recalculada do zero em hoje, ontem, 3, 7, 14, 30, 60 e 90 dias.
- `prova.js` + `provaTela()`: depois de cada cálculo, refaz gasto e vendas por campanha a partir do dado cru e compara com as linhas da tela. Divergiu: faixa na tabela, item "Linha por linha" na Saúde dos dados e 1 aviso por dia. Antes só os totais eram comparados. Com filtro ligado não confere. Leitura: `CR.prova()`.
- Venda com criativo e sem anúncio certo não cabia em linha nenhuma e não era avisada: agora aparece ao lado do disparo ("sem campanha certa").
- Campanha com anúncio apagado na Meta se partia em duas linhas, e nomes iguais se juntavam (só gasto até 14/11): `lvKey` usa o ID guardado no gasto do dia.
- 21 a 29/11: com o ok do Rhuan (20/12), o gasto dos 9 lançamentos à mão do crochê virou o da Meta; o digitado ficou em `invDigitado` em cada lançamento. Faturamento não mudou. Dado do navegador, não é código. Teste: `qa/prova.test.js`.

## 2026-12-19 — Idade do criativo e aviso de cansaço
- `idade.js` faz a conta; `vidas()` em criativos.js junta o histórico guardado (até 120 dias) por oferta|criativo, sem depender do período, da conta ou da oferta da tela. Idade = dias em que gastou.
- Cansando = 7+ dias gastando, 5+ vendas, ROI total 1,1+, R$ 40+ nos últimos 7 dias, ROI de 7 dias abaixo de 1,3 e 15% menor que na 1ª semana. Hoje não entra. Só avisa: não muda Escalar, Fadiga nem Cortar.
- Medido no crochê (out a dez), sem o ctv 41: ROI 1,53 nos dias 1 a 3, 1,33 nos dias 4 a 7, 1,04 na 2ª semana, 0,86 na 3ª. Depois do 1º aviso, 7 dias seguintes deram 0,75 (10 criativos); depois da etiqueta Fadiga, 1,01. Queda de CTR, gancho e CPM quase não separou.
- Navegador sem o começo do criativo guardado mostra "N+ dias" e não avisa. Aviso no sino: 1 por criativo a cada 7 dias. Leitura pronta: `CR.vidas()`. Teste: `qa/idade.test.js`.

## 2026-12-20 — Aviso de Escalar contradizia a tabela (v=1797770000)
- Causa: venda ligada depois (contato da Leona, horário, Meta ou à mão) guardava só o nome do criativo, sem o anúncio. Contava no criativo e sumia da linha da campanha, do conjunto e do anúncio. O ctv 160 tinha 2 vendas no aviso e 0 hoje na tabela. Eram 40 vendas (R$ 966) assim.
- `linkAd`/`linkOf`: o vínculo agora acha o anúncio só com prova (guardado no vínculo, na venda ou no contato, do mesmo criativo; ou o criativo tem um anúncio só). Dois ou mais possíveis: fica sem campanha, não chuta. `guardaAd` grava o que foi provado.
- `noAr`: Escalar, Cortar e Fadiga nos avisos e no Resumo só saem se a campanha LIGADA tiver a mesma etiqueta na tabela, com os números dela. Conta da Meta que falhou fica de fora.
- `firme`: nenhum aviso de decisão com dado velho, atualização no meio, venda ainda sendo ligada ou Leona/Cakto/câmbio fora do ar. Com muitos contatos esperando o anúncio, não manda cortar.
- Regra de Escalar (ROI 1,5 e 2 vendas em 3 dias) não mudou. Teste: `qa/campanha.test.js`.

## 2026-12-19 — Placar por gancho (Análise > Ganchos)
- `ganchos.js`: agrupa os criativos da oferta aberta pelo gancho. Mesma conta da tabela (`creFiltered`), incluindo pausados; período, conta e produto valem, busca e status não.
- O gancho vem da marcação dele (`C.gan`, por ID do anúncio e por oferta|criativo) ou da lista `INICIAL` (por ID da oferta). Criativo novo cai em "Sem Gancho Marcado": abrir a linha e escolher. Lote novo do crochê: pode entrar em `INICIAL`.
- Testado = gastou R$ 15 ou mais. Leitura: Repetir (lucro mesmo sem o criativo que mais vendeu), Só um Puxa, Fraco (2+ testados, gasto de 3 vendas e ROI abaixo de 1), Poucos Dados. É só leitura: não muda Escalar/Cortar.
- Em "Todas" pede para escolher a oferta: ganchos não se misturam. Teste: `qa/ganchos.test.js`.

## 2026-12-19 — Clientes: quem comprou e está parada (Vendas > Clientes)
- `clientes.js` só lê as vendas salvas (`CR.clientesVendas`, sempre da oferta da tela). **Não envia mensagem.** Junta a pessoa por DDD + 8 finais; venda sem telefone (Cakto) fica fora e aparece contada no rodapé.
- Filtros: dias parada, produto que ainda não levou, busca. Copiar números, baixar planilha, marcar como chamadas (`C.rmk`, até 60 rodadas, some da lista por 15 dias, × desfaz).
- Resultado da rodada = quem comprou em até 7 dias depois; cada venda conta uma vez, na última rodada antes dela.
- Medido: 38 das 40 clientes que voltaram compraram o Papai Noel. Produto novo é o que traz de volta. Teste: `qa/clientes.test.js`.

## 2026-12-19 — Retenção do vídeo, envio à Meta e rótulos do Resumo
- **Retenção:** 3s era sobre impressões e 25–100% sobre views de 3s; a curva subia. Agora tudo sobre impressões (`retCurve`). A coluna da tabela e o comparador seguem sobre views de 3s, como o título diz.
- **Meta recusava por excesso (613):** iam 8 alterações juntas. Agora 2 por vez e até 3 tentativas; limite de trocas por hora (1487632) não insiste. Teste: `qa/limite.test.js`.
- **Resumo:** Melhor/Pior Dia só com 2 dias ou mais; "Antes Era Zero" quando o período anterior existe e é zero; Análise mostra "Menor Prejuízo" quando ninguém lucrou.
- **Medido, sem mudança:** Cortar em 1,5x em vez de 3x quase não economiza (campanhas desde 11/11: pouparia R$ 419 e perderia R$ 384 em vendas). Contatos sem anúncio de 13 a 15/12 = disparo de Natal na base.

## 2026-12-19 — Base na nuvem (melhoria 1 de 7), pronta e ainda desligada
- `nuvem/` = Cloudflare Worker + D1. Cron de 1 min, 1 tarefa por vez (`src/fila.js`). Só LÊ Meta, Leona e Cakto; não altera campanha nem venda. Leona e Cakto usam o mesmo código de `api/`; a linha de gasto é a mesma de `normRow` (teste garante).
- **Ainda não alimenta a tela.** `NUVEM_URL` vazio em criativos.js = aba escondida. Para ligar: criar o D1 (id em `wrangler.jsonc`), segredo `COFRE`, `wrangler deploy`, pôr o endereço em `NUVEM_URL` e no `connect-src` do vercel.json. Depois o Rhuan clica em Configurações > Nuvem > Ligar.
- Acesso só com a Chave do painel (guardado só o hash); chaves das fontes cifradas. Venda que some da fonte fica marcada, nunca apagada; fonte vazia é tratada como falha.
- Só trocar a fonte da tela depois de 7 dias seguidos batendo (`CR.nuvem.seguidos()`).
- `src/escada.js` = motor da escada de orçamento (melhoria 3): só decide, não fala com a Meta e ainda não está ligado na fila.
- Teste: `cd nuvem && npm run teste`. `.vercelignore` deixa a pasta fora do site.

## 2026-12-19 — Auditoria: toda tela com a mesma regra de dono + cópia automática
- **Regra única:** venda = `saleMine`, gasto = `rowMine`, conta = `accIs`, contato = `leadsFor`, principal = `isMain` (pelo ID; nome parecido só em configuração antiga sem ID). Tabela, Resumo, Hoje e topo usam as mesmas. Oferta desconhecida não vira a principal.
- **Hoje ao Vivo (`hojeDe`):** mostrava sempre o gasto e o faturamento da principal, com os contatos e vendas da oferta aberta (medido: Cardigã R$ 12, certo R$ 2). Meta do dia só vale na principal e em Todas.
- **Contatos:** anúncio de oferta ligada pela conta caía na principal; "ontem até esta hora" somava contatos de todas as ofertas.
- **Oferta ligada só por campanha ou página:** `liveDaysOf` devolvia nulo e o dinheiro sumia dela e de Todas.
- **Oferta que anuncia na conta de outra (Cardigã na C2):** hora a hora e lançamento automático vinham zerados (`accsForOffer`).
- **Lançamentos (31, só do crochê, até 01/12):** eram aplicados por cima de outras ofertas e de Todas; agora cada um troca só a parte da oferta dele.
- **Vigia (`isolamento`):** confere também a soma das vendas.
- **Cópia automática (`COPIA`, banco `painel-copias`):** 1 por dia, 14 dias, sem chaves. Configurações > Avançado > Restaurar; antes de voltar guarda o estado de agora. Não protege contra perda do computador: para isso, Exportar backup.
- Programa externo (gridstack) só roda se for idêntico ao conferido (`integrity`). Falha ao salvar avisa na tela. A trava de 3x no orçamento saiu em 06/12 (28716e8); o texto que ainda a prometia foi tirado.

## 2026-12-19 — Ofertas nunca se misturam + ocultar oferta
- **O que aconteceu:** 5 ofertas foram excluídas em 18/12. 10 vendas delas (R$ 366,48) e gasto de 4 contas/pixels passaram a contar no Crochês x1, porque tudo que ficava sem dono caía na oferta principal. A conta C5 (Porteira) foi religada sozinha ao crochê.
- **Dados:** as 5 voltaram com o MESMO ID (Porteira, Crochês Latam, 7 Selos, Mapa Refrigeração, Brincadeiras). Cópia de antes em `painel-lt-v1-backup-2026-12-19` e `painel-criativos-v1-backup-2026-12-19` (localStorage).
- **Trava (`lost` em autoRules, `semDono`, `linkOffers`, `accSetOf`):** conta, pixel, campanha, produto ou venda com dono que saiu da lista fica "sem oferta". Nunca é herdado. Produto que nenhuma oferta conhece (a partir de 19/12) também. Conta liga pelo ID da oferta, nunca por nome parecido.
- **"Todas"** = todas as ofertas + ocultas + "Sem oferta" (`SEM`/`liveSem`, id `__pend`). Antes só somava as ofertas existentes.
- **Ocultar (`o.hide`, `setHide`, janela `#mOrg`):** sai da barra e das listas de escolha; o dinheiro continua nela e em Todas. Excluir só existe para oferta sem nenhum dado. `save()` devolve oferta que sumiu sem ordem (`delOff`).
- **Vigia (`isolamento()`, na Saúde dos dados):** venda em duas ofertas, soma diferente do total, conta ligada a oferta inexistente, campanha que trocou de oferta sozinha (`painel-dono-v1`, pelo ID da campanha). Avisa como erro.
- Lançamento manual não troca mais de oferta sozinho: pergunta. Teste: `qa/ofertas.test.js`.

## 2026-12-18 — Conferência: "vincular a…" não gravava
- **Defeito:** as listas foram movidas para `#vConf`, mas `wire()` só escutava `#vCriativos`. Na Conferência, vincular, desvincular, usar o anúncio sugerido, buscar o contato e "Ajustar tabela à planilha" não faziam nada, sem avisar.
- **Agora:** `ouvir()` liga os mesmos cliques nas duas telas.
- **Vendas antigas ligadas com prova:** 3 (18/11, 01/12 e 03/12), todas no ctv 41. As demais sem criativo seguem sem: contato sem anúncio e vários anúncios ativos na hora.

## 2026-12-18 — Registrar Venda escolhe a oferta
- **Defeito:** `addManual` não guardava a oferta; sem produto nem anúncio a venda caía sempre na oferta principal (Crochês x1), mesmo registrada com outra aberta. O formulário da Conferência e o valor a mais do lançamento do dia tinham o mesmo defeito.
- **Agora:** a venda manual guarda `s.of` (ID da oferta), que vem antes de qualquer regra em `saleOffer`. A janela começa na oferta aberta; em "Todas" ele precisa escolher. A lista de criativos é só da oferta escolhida (`offCres`), a cliente só é ligada ao criativo se o anúncio dela for da mesma oferta (`adOwner`), e o Purchase só vai para o pixel se for a oferta principal.
- **Conciliação:** venda real de outra oferta não tira a manual (`manSameOffer`). Manuais antigas, sem `of`, seguem como eram.
- O formulário da Conferência virou um botão que abre a mesma janela.

## 2026-12-17 — "Checkouts +1" na Crochês x1
- **O que era:** a Meta contou 1 `initiate_checkout` no ctv 152 (C2, WhatsApp) em 17/12: o primeiro em 420 anúncios de WhatsApp desde 01/10, sem nenhuma visita a página. O fluxo da Rose só manda "Compra"; a origem do sinal na Meta não foi identificada.
- **Ajuste:** `semIcWpp` zera o checkout de campanha com conversa e sem visita a página, só na tela (aviso, coluna e totais). O dado salvo fica como a Meta mandou. Ofertas com página continuam avisando checkout.

## 2026-12-17 — Anúncio do contato: lia o campo errado + aviso de anúncio preso no celular
- **Medido (01 a 17/12, 1.200 contatos):** 906 com o anúncio na hora, 186 com o anúncio depois (metade em até 3 h 30, o mais lento em 25 h), 108 nunca. Dos 108, 73 caíram entre 13/12 8h e 15/12 10h45 (de 270 contatos). Fora dessa janela: 4%.
- **Causa:** a 1ª mensagem do anúncio não abre no aparelho conectado (Leona/uazapi); a Leona espera 2 min e grava "Não foi possível descriptografar". O anúncio só chega quando o WhatsApp do celular responde, e aí chegam em lote (12 em 12 s em 06/12, 11 em 10/12, 6 em 16/12 22h59).
- **Defeito nosso:** `NL.by[].a` guardava `primeiro_anuncio` (o fluxo grava no início, muitas vezes o texto "{source_id}") e jogava fora o `source_id` da Leona; contato já visto nunca era relido. Agora `adLead` (a, depois s), relê até o mais antigo sem anúncio dos últimos 2 dias, e `NL.full = 2` relê uma vez desde 28/11.
- **Novo:** `presos()`/`avisaPresos()`: 4 ou mais contatos e mais de 12% sem anúncio em 24 h = aviso para abrir o WhatsApp no celular da Rose (no Atualizar, no máximo a cada 4 h) e atenção na Saúde dos dados.

## 2026-12-17 — Caminho dos dados revisado de ponta a ponta + Saúde dos dados
**De onde vem cada número:** gasto e cliques = Meta, por anúncio e por dia (IndexedDB `painel-criativos-hist`, chave `act|dia`); vendas = Leona e Cakto (`painel-vendas-*`, `SALES`); contatos = Leona (`NL`); dólar = AwesomeAPI (`C.fx.daily`); oferta = `S.offers`.
**Defeitos que falhavam calados, corrigidos:**
- Dia da Meta lido antes de acabar virava definitivo depois de 2 dias. Agora `diaVelho`: relê se foi lido antes do fim do dia e, por 72 h, a cada 6 h. O mesmo em "por hora" e no alcance.
- Conta da Meta que falhava sumia do gasto (o lucro parecia maior). Agora usa o último salvo e avisa.
- Lista da Meta cortada no meio era aceita como completa. Agora é erro.
- Leona ou Cakto respondendo vazio apagava as vendas do período. Agora `semSumico` + os proxies devolvem erro se não vier lista.
- Cakto não era relida: agora 45 dias a cada 6 h (`painel-cakto-varredura`), pega reembolso.
- Dólar: valia a 1ª cotação da manhã (até 1,7% errado). Agora vale a de fechamento; dias antigos relidos uma vez (`fx.dv = 2`).
- Duas abas abertas: a antiga apagava vínculos feitos na outra. Agora escuta `storage` (`DA_ABA` = o que continua só da aba).
- Contato da Leona usava `l.s` (0/1) como ID do anúncio; agora `l.a`.
**Saúde dos dados** (`conferir()`, topo da Conferência): roda no fim do Atualizar. Pede o total por conta e dia (45 dias) à Meta, compara com a soma dos anúncios e baixa de novo só os dias diferentes. Mostra também vendas sem anúncio com o motivo, contatos sem anúncio, gasto ou venda sem oferta, dólar, status e memória cheia. Aviso só para erro novo. Ler de fora: `CR.saude()`.
- Teste: `node qa/saude.test.js`.

## 2026-12-17 — Vendas do crochê sem anúncio
- Medido de 08 a 17/12: 109 vendas, 71 ligadas, 32 do disparo de Natal, 6 sem anúncio de verdade (2 delas na manhã de 17/12).
- **Causa das 6:** a 1ª mensagem chega na Leona como "Não foi possível descriptografar" e o anúncio vem dentro dela. Em parte dos contatos ele aparece horas depois.
- **Defeito nosso 1:** `autoUn` só reconsultava o contato uma vez por página aberta. Agora `relOk`: a cada Atualizar, no máximo 1 vez a cada 5 min, por 30 dias.
- **Defeito nosso 2:** "Tentar trackear" usava a cópia guardada do contato. Agora busca na hora e, sem resposta, mostra os anúncios daquela hora para ele escolher (`data-unpick`).
- **Disparo:** só a partir de 12/12 (`DISP0`) e só cliente que já existia 3 dias antes da compra (`dispNovo`). Vendas de 29/11 (ctv 72) e 06/12 (ctv 76) voltaram para o anúncio.
- Vínculo pelo horário ou pela Meta (auto 2/3) é trocado pelo anúncio do contato quando ele aparece.
- **NÃO usar:** "conversas da Meta por hora menos contatos já identificados". Testado em 5 dias: 80 acertos e 21 erros.

## 2026-12-15 — Auditoria dos números + aviso automático de venda
- Conferido na fonte (16/11 a 14/12): gasto e impressões das 3 contas batem com o Gerenciador; vendas da Leona batem dia a dia, menos 29/11 (faltavam R$ 20) e 06/12 (faltavam R$ 10).
- **Venda com data antiga:** dia fechado nunca era relido. Agora, ao clicar em Atualizar, a cada 6 h relê 45 dias da Leona (`painel-vendas-varredura`).
- **Disparo (`DISPARO`, produto Leona 36994, Papai Noel):** a venda vem com o anúncio antigo da cliente. `attrib` não dá crédito a anúncio; `attribAd` (anúncio original) só serve para achar a oferta. Soma no total da oferta. Disparo novo com outro produto: incluir o ID em `DISPARO`. A Meta também não conta essas vendas.
- **Todas as ofertas:** criativo de mesmo nome em ofertas diferentes vira linhas separadas ("ctv 1 · Oferta"). Chave com `OFK`; tag e vínculo usam `baseK`.
- Gráfico: o dia em andamento não aparece mais como "abaixo da média".
- **Aviso automático de venda** (pedido do Rhuan): `NT.watchSales` + `CR.peekSales`, a cada 60 s, aviso e som. NUNCA grava venda nem redesenha: o painel só muda no botão Atualizar. Com várias abas, só uma olha.
- **Filtro de conta:** na Análise o botão "C2" ficava marcado e somava todas as contas (`creFiltered`); e, marcado em uma oferta, deixava vazia a lista da oferta de outra conta (`accSel`). Filtro de status e produto também valem na Análise.
- **Status "Ativo":** ligar a campanha não atualizava o anúncio, e o criativo sumia do filtro Ativo e dos avisos até a próxima leitura. Usar sempre `isOn`/`adSt`, nunca `ADS[id].st` direto.
- **Regra do "Cortar" (Rhuan aprovou em 15/12):** olha sempre 14 dias. Corta com 3x a venda média da oferta gasto sem vender nada desde a última venda, ou com 5+ vendas de base e ROI de 3 dias abaixo de 0,7. De 1 a 4 vendas fica "Observar". ROI de 7 dias a partir de 1,2 protege. Ajustável em Ajustes > Regras.
- **Nome da campanha:** lápis ou dois cliques na linha (`renStart`), `op:'rename'` em api/meta.js, só campanha. Se o nome novo mudasse a oferta, ela fica presa pelo ID (`C.pinOffer['ca:'+id]`).
- **Notificações:** todas com 70px (título + 2 linhas), na tela e no sino; texto maior abre ao clicar. Corrigido: avisos amarelos ficavam escondidos por `.warn{display:none}` do index.html.
- **Fechar todas (16/12):** botão `#ntAll` ao lado do sino, só com 2 ou mais avisos na tela. Fecha os da tela, não apaga o histórico do sino, e deixa o "Atualizando" até terminar.
- **Dia ou período escolhido (16/12):** `periodo.js`, botão de calendário na barra de períodos. Fica em `S.ui.period` e `C.period` como `d:início:fim`; quem lê é `perPick()` (index.html). Dia antigo que não está guardado no navegador é baixado sozinho (`fillDays`); os demais só mudam no botão Atualizar. O botão Backgrounds saiu do Resumo (segue na barra de baixo).
- **Só computador:** o Rhuan usa a Dashboard só no PC (16/12). Não ajustar nem testar celular.
- **Fadiga:** a base (11 dias antes dos últimos 3) e a frequência (14 dias, `painel-alcance-14`) são fixas; nenhuma etiqueta depende do período da tela. Limites iguais.
- Trocar de período usava o alcance do período anterior na frequência (`reachOf`).
- IOF/imposto fica fora (decisão do Rhuan). Teste: `qa/auditoria.test.js`.

## 2026-12-15 — Estados: contatos de outros estados caíam no RS
- Causa: o contato era guardado só com os 11 últimos dígitos do telefone. Celular sem o nono dígito (55 + DDD + 8) virava "5" + DDD + 8 e o estado lido era 51/53/54/55 = RS. Vendas sempre vieram com o número inteiro.
- Agora `api/_leona-core.js` manda o telefone inteiro com "+" e `ufOf` entende os dois formatos. Contato antigo "549…" pode ser RS (54) ou SC (49): fica sem estado até ser relido.
- `fullPhones()`: relê uma vez, em segundo plano, os contatos antigos (cerca de 135 páginas) e grava o número inteiro. Retoma de onde parou (`NL.fp`); pronto = `NL.full`.
- O quadro de países usava o mesmo telefone cortado para os contatos; agora também usa o inteiro.
- Referência de 15/11 a 14/12: SP 1245, MG 623, PR 470, RS 387, RJ 312, GO 304, SC 293, BA 260. Teste: `qa/estado.test.js`.


## 2026-12-15 — Revisão completa dos avisos
- Avisos do dia (lucro, meta, gasto sem venda) usam `CR.dayByOffer()`: gasto e venda da MESMA oferta, para todas. Antes misturava o gasto da oferta principal com as vendas da oferta aberta e só avisava uma vez por dia no total.
- Venda: 1 aviso só ("Venda aprovada!", com oferta, criativo e hora com minutos); saiu o "Vendas +N" repetido. Venda registrada à mão não volta como nova.
- Limpar o histórico não traz vendas antigas de volta (st.seen fica). Duas abas abertas dividem o sino e a base dos números.
- Fonte que falha: "Atualizado em parte" + aviso próprio a cada clique em Atualizar. Se Leona ou Cakto falhou, não afirma "sem venda".
- "Leads +N" contava em dobro no WhatsApp (ld já repete cv): agora usa ld ou cv, nunca a soma.
- NT.info: ícone certo para aviso/erro, e dois juntos não se apagam. Avisos esperam ele voltar para a aba.

## 2026-12-15 — Avisos sem limite na tela, cores e ordem das ofertas
- Avisos: saiu o limite de 4 na tela; a pilha vai até o dock e rola por dentro (mais de 6 = sem desfoque, para não pesar). Mouse em cima segura todos.
- Avisos que sumiam: mesmo texto em duas ofertas seguidas era tratado como repetido; abrir a página engolia a diferença (notifyOfferDeltas agora só troca a base quando avisa); 1ª atualização do dia e oferta nova contam desde zero.
- Sino: guarda só os 30 últimos (pedido do Rhuan em 15/12; não aumentar).
- Oferta: 23 cores + seletor livre; oferta nova já vem com cor que nenhuma outra usa.
- Barra: arrastar a oferta muda a ordem (S.offers), com Alt + setas no teclado e segurar no celular. Não recalcula nada.

## 2026-12-14 — Campanha nova sumia em Campanhas (300 almoços)
- Causa: campanha ativa que já veio da Meta com gasto 0 entrava na lista e era cortada pelo filtro "tem gasto ou venda". Agora campanha/conjunto/anúncio ativo aparece mesmo sem gasto (commit b068e97).
- Oferta 300 almoços (urnmi7d0) ligada por ID: produtos Cakto 337c2cfc… e 1b04fb6e…, pixel 1171734401996874, campanha 52597879540756.
- Oferta nova: vendas da Cakto vêm de todos os produtos (API de pedidos pagos); pixel ligado sem ID cai no aviso "sem oferta" ou é aprendido pelo nome; colar os IDs no ✎ da oferta deixa fixo. Regra na skill lancar-oferta (pré-voo).

## 2026-12-12 — Venda sem criativo: o anúncio chega atrasado na Leona
- **Causa medida:** desde 01/12 à noite, cerca de 1 em cada 4 contatos novos entra na Leona com a 1ª mensagem "não foi possível descriptografar". O anúncio vem dentro dela, então o contato e a venda nascem sem ele. Em cerca de 8 de cada 10 casos a Leona preenche o `source_id` do contato depois (minutos a horas), mas a venda continua vazia.
- **Mudança (`autoUn`):** venda com telefone procura o anúncio do contato por 30 dias (antes 3). Horário e compras da Meta seguem só nos últimos 3 dias.
- O que continua sem anúncio no contato e com 2 ou mais candidatos no horário fica sem criativo (não chuta).
- A origem do defeito é a conexão da Leona/uazapi, fora deste código.

## 2026-12-11 — Venda sem criativo: ID de 14 dígitos e compras da Meta
- Causa (Mapa, R$ 17,41 às 02h): o link trazia o anúncio (utm_content = ctv 8|52596220958556), mas a Dashboard só aceitava ID de 15+ dígitos. A conta C2 $new usa 14. Afetava toda oferta de página na C2 $new. Agora aceita de 13 a 20 (api/cakto.js e `utmAd`), e venda já guardada lê o ID do próprio link (`lkAd`).
- A Dashboard lê as compras que a Meta dá a cada anúncio (`pu`). Criativo com compra na Meta acima das vendas ligadas nunca recebe "Cortar": vira "Observar" com o aviso "ligar a venda".
- 3º caminho do vínculo automático (depois do contato da Leona e do horário): `adByMeta`. Se um único criativo da mesma oferta ficar com compra da Meta sobrando no dia, a venda é dele. Dois ou mais: não chuta. Vale também para venda da Cakto.
- X1 (WhatsApp) de 11/12: 3 vendas com contato sem anúncio na Leona e 5 a 10 candidatos pelo horário. A Meta dá as compras do dia só ao ctv 129 (1) e ao ctv 41 (2), que já têm essas vendas ligadas: para as outras 3 não há anúncio com compra, então ficam sem criativo (não chuta). Conferido no ar: Mapa 02h R$ 17,41 → ctv 8.

## 2026-12-11 — Oferta calendário ligada por ID e compra com order bump = 1 venda

- **IDs desta oferta** (janela da oferta, um por linha): produto ou bump da Cakto, pixel ou campanha. Fica em `S.offers[].ids`, vale antes de nome, conta e escolha no aviso (`autoRules().ids`). Um ID pertence a uma oferta só.
- **Order bump:** a Cakto devolve um pedido por produto, sem campo do principal. Nas 5 compras reais com bump conferidas, principal e bump têm a mesma cliente e o mesmo `paidAt`. `joinBumps` junta tudo na venda do principal, com o total. Só age quando o produto principal está nos IDs de uma oferta: LATAM e ofertas antigas seguem como estavam.
- O bump entra junto mesmo sem o ID dele cadastrado. Cadastrar serve para o caso raro de o principal ser estornado e só o bump ficar.
- Aviso à Meta (`api/venda.js`, desligado) já somava os bumps num evento só. Testes: `qa/bump.test.js`.

## 2026-12-11 — Registrar Venda escolhe a cliente certa e acha o criativo

- **Nome repetido:** a janela lista as clientes (final do telefone e última conversa) e só registra depois da escolha. Antes pegava a primeira com anúncio, e a venda caía no criativo de outra pessoa.
- **`CR.creativeOf(telefone)`**: anúncio salvo no contato da Leona; sem ele, o horário em que ela chegou × cliques/conversas por anúncio na Meta, inclusive contato antigo. Só crava com um único criativo e todas as contas respondendo; senão devolve `cands` (prováveis).
- **Corrigido:** desde 09/12 (87b93ec) havia duas `hourRows`; a segunda anulava a primeira e nenhuma venda era vinculada pelo horário. A de anúncios agora é `hourAds`.
- **Corrigido:** contato sem anúncio vem da Leona com o texto `{source_id}`; a Dashboard tratava como anúncio e não cruzava o horário (`leadAds`). E o vínculo automático (`autoUn`) agora olha os últimos 3 dias, não só o período aberto na tela.
- Proxy: `findChats` (`list_chats`, só leitura; devolve nome, telefone e data, nunca o texto).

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

## 2026-12-07 — Venda sem anúncio: atribuição pelo horário
- Caso real: venda R$20 (Valter, lead +55 19 98342-4363, 05:21). 1ª mensagem chegou "não foi possível descriptografar" → Leona sem source_id/ctwa_clid no contato → venda sem anúncio.
- Achado no Gerenciador (C3, detalhamento por hora, fuso da conta = Brasília): único anúncio com clique entre 4h e 6h = ctv 73 (120250858679300620; nome conferido no Dashboard). Venda 14313640 corrigida na Leona (source_id).
- criativos.js: autoUn() agora tem 2º passo `adByHour()`: se o contato não tem anúncio, busca na Meta cliques + conversas por anúncio hora a hora (breakdown hourly_stats_aggregated_by_advertiser_time_zone, fuso de cada conta) na hora em que o contato chegou e na anterior. Vincula só se houver UM anúncio (vínculo auto:2, aviso "vinculada pelo horário"); com 2+ mostra os prováveis no aviso e não vincula. Contato com mais de 3 dias: não tenta.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-08 — Seleção filtra as abas (como no Gerenciador)
- criativos.js: PICK guarda a marcação por aba; byParent() filtra Conjuntos e Anúncios (e o CSV) pelas campanhas/conjuntos marcados. Contador com ✕ na aba limpa. A seleção não sobrevive a recarregar a página.
- Testado com dados fictícios em Chromium; falta conferir com os dados reais.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-08 — Orçamento: atalho R$ 20
- criativos.js wBudgetAsk(): atalhos 8, 20, 40, 100, 200, 300, 500 (a pedido).

## 2026-12-09 — Venda Cakto = valor líquido (corrigido)
- Caso real: Bertha (MX, PayPal) aparecia R$ 72,08; Utmify R$ 56,55; Cakto líquido US$ 8,51. Causa: api/cakto.js usava `amount` (o que a cliente pagou, com a taxa do PayPal/Nequi).
- Agora a venda vale a comissão do produtor (`commissions[type=producer].commissionValue`) = "Valor líquido" da Cakto; sem comissão, cai para baseAmount − discount. `paid` guarda o que a cliente pagou.
- Conferido: 4 vendas de 09/12 = US$ 28,66 na dashboard e na Cakto. Migração única `painel-cakto-liq` rebaixa as vendas Cakto salvas no navegador.

## 2026-12-09 — Ofertas por produto (várias ofertas na mesma conta)
- Motivo: 3 ofertas novas em teste na C2. Antes, conta = 1 oferta; gasto e vendas da C2 iam todos para a mesma oferta.
- Oferta agora tem `prods` (produtos → vendas), `pix` (pixel do conjunto → gasto) e `tag` (trecho do nome da campanha, para campanha sem pixel). Cadastro em "+ Oferta"/editar oferta (index.html drawRules).
- Conta pode ficar como "várias (separar por produto)" (offer = '*'): gasto sem regra dessa conta aparece só em "Todas".
- Ordem: venda → produto da oferta; senão anúncio → pixel/nome da campanha; senão conta (como antes). Sem regras = comportamento idêntico ao antigo (testado).
- criativos.js: núcleo em saleOffer/rowOffer/rowMine/saleMine; pixel lido de adsets.promoted_object (catálogo v5); visão por hora agora por campanha (cache hr3).
- Teste local com dados simulados (crochês na C3 + 3 ofertas na C2 + campanha sem regra): cada chip mostra só o seu, "Todas" soma tudo.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-09 — Oferta liga produto e pixel sozinha (automático)
- Pedido: ele é leigo e não sabe qual pixel/produto marcar. Agora toda oferta nasce no automático (chave "Ligar produtos e pixel sozinho", ligada por padrão); a janela só mostra o que ficou com a oferta e o motivo.
- criativos.js autoRules(): 1) nome — palavra que só o nome de UMA oferta tem (ex.: "bíblia", "mapa") no produto ou nas campanhas do pixel; 2) pixel ← vendas de produto já ligado (≥70%); 3) pixel ← conta (todas as contas do pixel são de uma oferta); 4) produto ← vendas dos anúncios (pixel/conta, ≥70%). Campanha sem pixel com o nome da oferta também entra. Recalcula sozinho (cache 5 s, versão LVV + SV das vendas).
- Desligar a chave = manual (o.manual = true), já vem marcado com o que o automático tinha escolhido. Oferta antiga com marcação e sem o campo `manual` continua manual.
- Conferido com os dados reais do Chrome dele (só leitura): Biblioteca Secreta e Cardigã → crochês x1; Muñeca e Biblioteca de Muñecas → crochês latam; pixel C3 e C2 antigo → crochês x1; pixel C4 → latam. Bíblia oculta e mapa ainda sem venda/pixel (ligam sozinhas quando a campanha tiver o nome da oferta ou vier a 1ª venda).
- Dica para campanhas novas: pôr o nome da oferta no nome da campanha (ex.: "C2 | Bíblia Oculta | ctv 1") liga o pixel no mesmo instante, antes da 1ª venda.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-09 (noite) — Oferta sem depender do nome da campanha
- Pedido: renomear campanha "certinho" não pode ser obrigatório; e renomear pixel também não pode quebrar nada.
- Novo sinal: nome do pixel no Meta (loadAdMeta lê act/adspixels a cada 30 min → localStorage painel-criativos-pixels-v1). Reais hoje: "A Bíblia Oculta" → bíblia oculta, "Mapa Visual do Técnico" → mapa refrigeração.
- Gravado pelo ID: o que for descoberto por sinal forte (nome do pixel/produto/campanha, vendas) vai para C.learnOffer {'px:<id>'|'pr:<produto>': {o, w, at}}. Depois disso renomear pixel, campanha ou a oferta não muda nada. "Pela conta" não é gravado (é só reserva).
- Pixel ligado, sem venda e sem sinal → "sem oferta" (PEND): gasto só em Todas + aviso no topo "Campanha nova: de qual oferta é?" com a imagem do criativo e botões das ofertas (C.pinOffer). Antes caía calado na oferta da conta.
- Campanha sem pixel: página do Facebook do anúncio (creative.actor_id → A.pg). Página nunca vista + campanha ligada → mesmo aviso (pin 'pg:<id>'); página conhecida → oferta da conta, como antes.
- Testado local (dados simulados): pixel renomeado e oferta renomeada continuam ligados; 2 avisos certos; 1 clique liga e some o aviso.

## 2026-12-10 — Notificações estilo iPhone
- Pedido: notificações mais clean, finas e refinadas, fundo levemente mais transparente, bem parecido com o iPhone.
- Bug corrigido: a etiqueta da oferta ia dentro do título (notif.js card()) e era cortada com "..." ("Investido +R$ 3,77..."). Agora a oferta fica numa linha própria embaixo do título (ponto colorido + nome, sem caixa alta).
- Visual (bloco no fim do mtm.css, seletor #ntStack#ntStack para vencer as camadas antigas e os modos de fundo): vidro rgba(38,38,42,.55) com blur 40px, borda 0,5px, cantos 20px, ícone grafite uniforme 34px com o símbolo colorido por tipo, entrada descendo de cima (estilo iOS). Corpo quebra em até 2 linhas.
- Testado com Chrome invisível (página de teste com mtm.css + notif.js reais); não testado com os dados reais da produção.

## 2026-12-10 — Copiar widgets de outra oferta
- wg.js: no Personalizar, seletor "Copiar Widgets de…" lista as outras ofertas e carrega o layout delas na oferta atual (dá para desfazer; só fica gravado ao clicar em Salvar).
- Motivo: oferta direct que não tem "latam"/"direct" no nome (ex.: mapa refrigeração) abria com as widgets de X1.
- Layout continua só no navegador (painel-grid-v1, chave `desktop::<id da oferta>`).

## 2026-12-10 — Dashboard mais leve (cliques rápidos)
- Pedido: com várias ofertas o Dashboard travava; deixar liso e tirar animação inútil, sem mexer nas notificações.
- Medido no Chrome dele (produção): troca de período 0,6–2,3 s; troca de oferta até 4,5 s. Causa: liveDay() rodava ~1.000x por clique (dia × oferta, cada vez varrendo todas as linhas da Meta e vendas), renderMain 3x e renderCockpit 5x por clique. Vidro/desfoque não era a causa (testado desligando).
- criativos.js: liveDaysOf() calcula todos os dias de uma oferta numa passada; liveDay() guarda até o fim da tarefa (chave DATA + SV + LVV). render() só redesenha tabela/Análise se a tela delas estiver aberta (onScreen redesenha ao entrar).
- index.html: renderMain() junta os pedidos do mesmo clique em 1 (requestAnimationFrame; aba oculta usa setTimeout) → renderMainNow(). Trocar período não chama mais renderTop/onOfferChange (só renderPeriods + CR.setPeriod).
- resumo.js: window.renderCockpit também junta pedidos (1 por quadro).
- Animações cortadas: entrada com desfoque dos cards (mtmfx reveal, 1,6 s a cada troca de tela); KPI contando do zero a cada troca de período/oferta (agora aparece na hora; ao Atualizar continua animando a partir do valor anterior); gráfico crescendo a cada clique (só ao abrir, classe .ready); troca de tela 0,42 s com desfoque → 0,2 s sem desfoque. Notificações, dock e odômetro do Atualizar intactos.
- Teste: cópia local com os dados reais dele (sem tokens; Meta do IndexedDB) rodando versão antiga × nova lado a lado: todos os números iguais (liveDay de 4 ofertas × 7 dias, KPIs, Resumo inteiro, Campanhas, 6 períodos, 6 ofertas), zero erros. Cliques: antiga 250–860 ms → nova 60–120 ms (30d sem cache ~270 ms, espera o IndexedDB).
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-10 — Oferta errada nas Campanhas (selos mostrava o Brincando)
- Causa 1: em 09/12 o pixel "Brincando com a Bíblia" foi gravado (C.learnOffer, "pelo nome do pixel") na oferta da Bíblia (selos), porque "bíblia" era palavra só dela; a oferta "brincadeiras" veio depois e a gravação travava.
  Correção: gravação feita PELO NOME é refeita quando o nome de hoje aponta para outra oferta; nome casa pelo radical de 5 letras (brincando ↔ brincadeiras). Simulado em 184 nomes: só os 2 do Brincando mudam.
- Causa 2 (antiga): cache das linhas da tabela (_lvCache) usava só a quantidade de campanhas → ofertas com o mesmo número (latam → mapa) mostravam a lista da anterior. Agora preso ao VIEW.
- Teste no ar: 6 ofertas × 3 ordens de troca, lista estável; selos = BÍBLIA, brincadeiras = BRINCANDO, mapa = MAPA, latam = C4 ES; soma bate com Todas.

## 2026-12-10 — "Reconecte seu número do WhatsApp" ao pausar anúncio (resolvido)
- Sintoma: pausar ANÚNCIO de WhatsApp falha sempre (ctv 97, ctv 13, ctv 80, ctv 82); campanha, conjunto, orçamento e anúncio de site funcionam.
- Causa: o token de edição (usuário do sistema "Painel Edicao", BM 3) só tem ads_management/ads_read e nenhuma Página atribuída. A Meta revalida a Página/WhatsApp do anúncio, não enxerga e devolve 100/2446880. Mesmo erro na v21.0 e na v25.0.
- Feito: api/meta.js troca esse texto pelo motivo certo e explica o limite de 30 s (erro 613); GET /api/meta?op=diag&id=<anúncio>[&v=v25.0] simula a pausa (validate_only, não altera nada) e mostra se o token vê a Página; passo a passo das Configurações inclui Páginas.
- Resolvido às 19:33 de 10/12: Página "Comunidade Biblioteca das Artesãs" (1124438724094804) atribuída ao "Painel Edicao" na BM 3, só Anúncios + Insights. Não precisou de token novo. Teste real: ctv 97 pausado via /api/meta e confirmado na Meta.
- Anúncio de WhatsApp com OUTRA Página: atribuir essa Página ao "Painel Edicao" do mesmo jeito (hoje todos os de WhatsApp da C2 e C3 com Página identificada usam a das Artesãs).
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-10 — Venda de página liga ao anúncio pelo ID, nunca pelo nome
- Motivo: Bíblia Oculta e Brincando subiram com `utm_content=ctv-N` fixo, sem o ID do anúncio; a venda da Cakto entrava sem criativo. Pedido: nada pode depender do nome da campanha ou do criativo.
- 1º o ID que o link carrega ({{ad.id}} → s.sid). Sem ID: loadLinks() lê na Meta (só leitura) o link exato de cada anúncio (botão, cards, criativo flexível + url_tags) e guarda em ADS[id].lks com histórico; adByLink() acha o ID do único anúncio com o mesmo utm_campaign + utm_content da venda. Dois anúncios com o mesmo link = fica sem anúncio (não chuta).
- api/cakto.js devolve também utm_campaign; normSale guarda s.lk só quando a venda veio sem ID.
- checkTrack(): aviso único por anúncio de site NO AR sem {{ad.id}} e sem link só dele.
- Leitura dos links: tudo na 1ª vez ou com anúncio novo; depois só os ativos, a cada 30 min. Erro fica em C._lkErr e não bloqueia o resto.
- Testado com dados simulados (13 casos, inclusive com todos os nomes trocados). No ar, com os dados reais: Bíblia 10 de 10 e Brincando 10 de 10 com link único, Mapa 10 de 10 e C4 27 de 27 com ID, zero anúncio no ar sem rastreio. Falta só ver a 1ª venda real dessas duas.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-10 — Aviso de venda à Meta com uma chave só (pronto, DESLIGADO)
- Para quê: oferta nova não precisar mais de token próprio no pixel da Cakto.
- api/venda.js: recebe o webhook `purchase_approved` da Cakto num link assinado (PAINEL_KEY) com produto + pixel. Só Pix/boleto pago, BRL, daquele produto. Sem pixel padrão. event_id = id do pedido. Leva fbc/fbp.
- Só envia quando existir webhook ativo na Cakto com esse link. Hoje não existe nenhum.
- Chave: META_PIXEL_TOKEN ou, na falta dela, META_WRITE_TOKEN (Painel Edicao). Ops de conferência com x-painel-key: link, check, teste, simular.
- Evento de teste da Meta TAMBÉM conta na medição: por isso op=teste manda "TesteDashboard", nunca Purchase.
- Ao ligar uma oferta: desligar na Cakto o aviso de servidor daquele pixel (deixar só o navegador), para não haver dois avisando.
- Teste: `node qa/venda.test.js` (21 casos, sem internet).
- Conferido no ar: a chave atual (META_WRITE_TOKEN, Painel Edicao) não vence e acessa os pixels do Mapa, Bíblia Oculta e Brincando, inclusive no endereço de envio (pedido vazio, sem evento). Nenhum evento enviado até aqui; falta o primeiro envio real ou op=teste.
- fbc/fbp: 95 vendas de crochê conferidas na Cakto, fbc no link do checkout em 95, fbp em 84 (falta nas 8 de nov/dez). O webhook não traz IP nem navegador do cliente; a Cakto direta pode casar melhor. Recomendação: não trocar ofertas que já avisam; usar só em oferta nova.
- Pixel do Calendário 2027 (1904229301017725, BM Secundária): a chave atual também alcança, leitura e endereço de envio (op=check, nenhum evento enviado).

### Ligar uma oferta (só com o ok do usuário; só oferta nova)
1. Conferir o pixel: `GET /api/venda?op=check&pixels=<pixel>` tem de dar `ok:true` e, em `envio`, "param data must be non-empty". Se vier "does not exist", ligar o pixel à conta C2 $new e repetir.
2. Gerar o link: `GET /api/venda?op=link&produto=<uuid do produto na Cakto>&pixel=<pixel>`. Um link por produto.
3. No pixel da Cakto desse produto: deixar só "Navegador" (sem API/servidor e sem token), Pix e boleto quando pago.
4. Na Cakto, Integrações → Webhooks: criar com o link, só este produto e só o evento "compra aprovada" (`purchase_approved`).
5. Na 1ª venda por Pix: o histórico do webhook tem de mostrar `enviado:true`, e o Gerenciador de Eventos, 1 compra com o valor certo.
(op=check e op=link pedem o cabeçalho x-painel-key: rodar na própria Dashboard aberta.)

### Desligar uma oferta
1. Pausar o webhook dela na Cakto. Para na hora e não afeta as outras.
2. Se a oferta continuar vendendo, religar no pixel da Cakto o modo servidor (aí sim com o token daquele pixel, colado pelo usuário); sem isso, Pix pago com a página fechada deixa de ser avisado.
