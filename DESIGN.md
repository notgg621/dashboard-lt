# Padrão de design — Painel LT

Regras para Claude e Antigravity. O bloco "DESIGN SYSTEM" no fim do `mtm.css` é a fonte da verdade. Mudança visual nova usa estes tokens; nada de margem solta em px.

## Espaçamento (tokens)
| Token | Valor | Uso |
|---|---|---|
| `--s1` | 4px | ícone ↔ texto, dentro de chips |
| `--s2` | 8px | entre chips/botões da mesma linha |
| `--s3` | 12px | entre linhas do cabeçalho e entre blocos/cards empilhados |
| `--s4` | 16px | padding interno de cards |
| `--s5` | 24px | separação entre seções grandes |
| `--pg-y` | 20px | margem do topo da página **e** do fim do conteúdo até o dock (sempre iguais) |

- O espaço do dock é medido em tempo real (`--dock-space`, no `index.html`). Nunca fixar `padding-bottom` na mão.
- O último elemento de cada página não tem margem embaixo.
- O cabeçalho da página segue esta ordem: título → (linha `--s3`) → filtros de período → (`--pg-y`) → conteúdo.
- O seletor de ofertas só aparece no Resumo. Nas outras abas ele não ocupa espaço.

## Estilo fosco (29/12, pedido do Rhuan: "tirar o estilo vidro e deixar mais sólido, transparente e com desfoque")
Referência: https://golf-robot-fleet.reui.io/. Tudo no `fosco.css`, que carrega por último e manda em fundo, borda e raio.
- Painel parado: `--fo` (branco a 5%), raio 22, sem borda, sem sombra, sem degradê. O desfoque nunca é de cada painel (mais leve). Foto nova em `bg.js` precisa de brilho medido (`m` média, `p` parte clara), senão o texto some em foto clara.
- O que flutua (barra de baixo, avisos, janelas, balões): `--fo-up` + desfoque de 40.
- Camada dentro do painel: `--fo2`; ligada ou com o mouse: `--fo3`.
- Barras de cor cheia, ponta redonda. Números com peso 500. Título e números dos blocos centralizados (ele pediu; não alinhar à esquerda).
- Nunca: fio de luz, brilho em volta do texto, borda clara, botão metálico, rótulo todo em maiúsculas.

## Alinhamento
- Linhas de tabela: checkbox, chave liga/desliga, tags e nome ficam centralizados na vertical da linha (`vertical-align: middle`; nada de `display:flex` em `td`).
- Coluna de tags antes do nome tem a largura da maior tag da tabela, para os nomes começarem todos na mesma linha.

## Cores
- Preto, branco e cinza premium. Verde e vermelho só para resultado (lucro, ROI). Sem laranja.
- Tags (escritas, nunca só ícone): Testando = azul, Religar = amarelo, Escalar Depois = verde, Observar = lilás. Decisão do dia: Escalar (verde), Cortar (vermelho), Observar/Fadiga/Aquecendo (cinza).

## Texto e números
- Fonte Geist, Title Case nos rótulos, R$ em todo valor monetário.

## Ícones do dock
- Cada item tem um ícone próprio. Não repetir: Campanhas = megafone, Análise = gráfico de barras, Fundos = paleta.

## Checklist antes de publicar uma mudança visual
1. Conferir topo e fim da página: as duas margens iguais (`--pg-y`).
2. Conferir uma linha da tabela: checkbox, chave e nome no mesmo eixo.
3. Nenhum botão coberto por outro elemento (testar o clique).
4. Rodar `bash qa/features.sh`.

O que abre por cima (menu, notificações, janelas, calendário, balões) usa o MESMO translúcido dos blocos (`--fo-up` + `--fo-bl`), nunca cor sólida.

Blocos do Resumo não têm título (o nome só aparece em Mexer nos Widgets). O conteúdo ocupa o bloco inteiro: fileiras de altura igual e o mesmo respiro em cima e embaixo. Todos os números dos blocos têm o MESMO tamanho (`iguala()` em wg.js acha o maior que cabe em todos).

## Resumo em 3 partes (29/12, desenho do Rhuan)

- **Meio é feed, sem card nenhum**: seções separadas só por linha fina, números centralizados. Card existe só nas widgets das laterais.
- Partes do feed: título à esquerda, detalhe à direita, desenho sem moldura; frase, destaques, criativos, bater, mês e semana cabem lado a lado. Controles (alça e +) só aparecem com o mouse por perto.
- CSS sem `:has()`: estado do que está aberto vem por classe no html (estados.js).
- Widget só na lateral: metade (3) ou inteira (6). Nada do feed se repete nelas, e cada widget existe uma vez só.
- Anatomia única da widget (`.pk`): pergunta pequena, resposta grande, detalhe pequeno e o desenho embaixo (na larga, ao lado). Cada uma responde a uma pergunta; se não responde, não entra.
- Mexer é igual ao iPhone: segurar 1,5 s, arrastar, − tira, clicar fora guarda.
- Topo é texto: ofertas e períodos sem cápsula, o ativo em branco com risco fino embaixo.
- O que flutua dentro de lista que rola não leva sombra: a lista corta e aparece um retângulo.

## Padrão único (29/12) — `padrao.css`

- Peça nova usa os tokens daqui, nunca tempo, curva, raio ou verde/vermelho avulso: `--m1/--m2/--m3`, `--me`, `--in/--in-h`, `--rc`, `--pos/--neg`.
- Movimento: tela só aparece (fade); janela sobe 8 px; menu desce 6 px do botão; aviso e painel entram 14 px da direita. Sai em .14s. Nada anima parado.
- Número peso 500, título 16 a 17 px peso 500, rótulo 12,5 px peso 400. Nada em maiúsculas.
- Campo e botão sem borda; botão em cápsula; claro só na ação principal. Fechar é sempre o X redondo de 30 px.
- Sem contorno preto em ponto, número ou selo. Sem brilho (glow).
- Janela aberta esconde o menu de baixo.

## Cor (29/12)

Verde e vermelho só em número e texto. Forma cheia (barra, ponto, arco, calendário, curva) é preto e branco: branco = lucro, cinza apagado = prejuízo. Pedido dele.
