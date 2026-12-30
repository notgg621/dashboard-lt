#!/usr/bin/env bash
# Checagem de regressão: cada linha = "marcador|arquivo|descrição". Se algum sumir, o push NÃO deve ser feito.
# Rode antes de todo push:  bash qa/features.sh
cd "$(dirname "$0")/.."
fail=0
while IFS='|' read -r m f d; do
  [ -z "$m" ] || [[ "$m" == \#* ]] && continue
  grep -qF -- "$m" "$f" 2>/dev/null || { echo "FALTANDO: $d  ($m em $f)"; fail=1; }
done <<'LIST'
tagByDays|criativos.js|Tags automáticas por dias com gasto
tagPop(|criativos.js|Popover de tags (Religar/Testando/…)
data-selall|criativos.js|Seleção múltipla na tabela
amLinkMany|criativos.js|Editar selecionados no Gerenciador
lvKey(|criativos.js|Níveis Campanhas/Conjuntos/Anúncios
creGallery|criativos.js|Análise de Criativos (galeria)
PRESETS = [|criativos.js|Presets de colunas (Resultado/Funil/Vídeo)
quickPeriod|criativos.js|Troca de período sem nova busca
SILENT|criativos.js|Busca de vendas em segundo plano silenciosa
cfgTabs|criativos.js|Configurações em 2 colunas
wPing|criativos.js|Edição na Meta: teste de conexão
wBudgetAsk|criativos.js|Edição na Meta: orçamento
wStatus(|criativos.js|Edição na Meta: liga/pausa
toUSDc|criativos.js|Conversão R$→US$ no orçamento
g.FE = |partes.js|Feed que ele monta
D1.testes|partes.js|Testes de Criativos no feed
D1.verba|partes.js|Sugestões de orçamento no feed
aplicaVerba|criativos.js|Botão que aplica a sugestão
tem-nt|estados.js|Marcas no html no lugar de :has()
function fitAll(L)|resumo.js|Widgets: encaixe por tamanho
status(id, title|notif.js|Avisos de sistema como notificação
sSale|notif.js|Escolha do som de venda
safeEq|api/meta.js|api/meta: chave do painel (constant-time)
dry|api/meta.js|api/meta: modo simulação
META_MAX_DAILY|api/meta.js|api/meta: teto por dia
safeEq|api/leona.js|api/leona: chave do painel
hero.js|index.html|Topo: dia, hora e clima
.tg.t-rel|mtm.css|Cores das tags
.cr-bulk|mtm.css|Barra de ações em massa
renderMan|criativos.js|Vendas manuais (Conferência)
window.NF = { arm, play }|numflow.js|Animação dos números que mudaram ao Atualizar
async function wApply|criativos.js|Liga/pausa e orçamento de 1 item direto no clique, sem confirmação (a pedido)
LVV++|criativos.js|Tabela atualiza na hora após editar status/orçamento/tags
MAN_DEL = new Set|criativos.js|Venda manual não some quando outra aba salva vendas
function quickSale|criativos.js|Botão + no dock e tecla V: registrar venda manual rápida (só faturamento)
function reconcile()|criativos.js|Venda manual some sozinha quando a venda real (mesmo valor, até 12 h, mesmo nome ou telefone) chega
const manTalvez =|criativos.js|Venda à mão sem nome nunca some sozinha: só avisa que pode ser a mesma
vira venda manual, que conta em vendas|index.html|Lançamento acima do rastreado vira venda manual (conta em vendas, sem anúncio)
ntp-clr|notif.js|Botão de limpar todas as notificações com confirmação
bgModal|bg.js|Seletor de Backgrounds 4K com filtro Liquid/Blur
function fitTable()|criativos.js|Tabela de campanhas termina --pg-y acima do dock
DESIGN SYSTEM|mtm.css|Tokens de espaçamento únicos (ver DESIGN.md)
--dock-space|index.html|Margem do fim da página até o dock medida em tempo real
--nmpre|criativos.js|Nomes alinhados: coluna de tags com a largura da maior
SEGURA = 1500|wg.js|Segurar 1,5 s numa widget entra no modo de mexer (iPhone)
poe('feP'|resumo.js|Feed: hoje, semana e mês lado a lado
const tagMini = t => `<span class="tg t-|criativos.js|Tags escritas e coloridas antes do nome (Testando azul, Religar amarelo)
ut-box.bulk>.ut-tool{visibility:hidden}|mtm.css|Barra de seleção cobre a linha de ferramentas (sem sobreposição)
const CAT_TTL = 60e3|criativos.js|Status ligado/pausado relido a cada sync (bate com o Gerenciador)
let openDay = tToday()|criativos.js|Busca dados ao abrir e ao voltar pra aba num dia novo (Hoje não fica zerado)
async function adByHour|criativos.js|Venda sem anúncio: vincula pelo horário (único anúncio com clique/conversa na hora em que o contato chegou)
class ReduceDataError|criativos.js|Erro reduce-data: gall reduz limit automaticamente sem esperar retry longo
act+'/campaigns'|criativos.js|loadAdMeta separado: campaigns + adsets + ads (evita erro 500 em contas grandes)
anúncio que a Meta não devolveu|criativos.js|Anúncio apagado/arquivado vira desligado (nunca ?)
function byParent|criativos.js|Campanhas/conjuntos marcados filtram as abas de baixo
function adByLink|criativos.js|Venda de página liga ao anúncio pelo ID; sem ID no link, pelo endereço exato do anúncio (nunca pelo nome)
function checkTrack|criativos.js|Aviso de anúncio de site no ar sem rastreio
function saleOffer(s)|criativos.js|Oferta por produto (vendas) e pixel (gasto): várias ofertas na mesma conta
function drawRules(o|index.html|Cadastro da oferta: produtos e pixel
function autoRules(extra)|criativos.js|Oferta liga produto e pixel sozinha (vendas, conta, nome)
id="moAuto"|index.html|Chave "Ligar produtos e pixel sozinho" na oferta
C.learnOffer|criativos.js|Vínculo descoberto fica gravado pelo ID do pixel (renomear não desfaz)
relearn[k]|criativos.js|Vínculo gravado pelo nome é corrigido quando o nome aponta para outra oferta (Brincando → brincadeiras)
const soId = o|criativos.js|Oferta com número próprio só por ID; o nome não liga nada a ela
_lvCache.v === VIEW|criativos.js|Tabela de campanhas não reaproveita linhas de outra oferta (cache preso ao VIEW)
/adspixels|criativos.js|Lê o nome dos pixels no Meta
function drawPend|index.html|Aviso "Campanha nova: de qual oferta é?" (1 clique)
function liveDaysOf|criativos.js|Desempenho: conta do dia por oferta feita 1x por clique (não 1000x)
function renderMainNow|index.html|Desempenho: vários redesenhos no mesmo clique viram 1
function montaEvento|api/venda.js|Aviso de venda paga à Meta por oferta (desligado até criar o webhook na Cakto)
async function creativeOf|criativos.js|Criativo da cliente pelo telefone: anúncio do contato ou horário de chegada
data-qsp|criativos.js|Registrar Venda: lista para escolher quando o nome se repete
'findChats'|api/_leona-core.js|Busca de conversas por nome (sem o texto da conversa)
async function hourAds|criativos.js|Venda sem anúncio: horário por anúncio (nome próprio, não colide com hourRows)
const leadAds|criativos.js|Anúncio do contato: ignora o texto {source_id} que a Leona grava quando não há anúncio
matches(':hover')|notif.js|Notificações sem limite na tela (a pilha rola)
MAX = 30;|notif.js|Sino guarda os últimos 30 avisos
const poda = |notif.js|Venda de hoje nunca sai do sino pelo limite de 30
function repoe(|notif.js|Sino confere e repõe a venda de hoje que faltar
dayByOffer(){|criativos.js|Avisos do dia com a conta de cada oferta (gasto e venda da mesma oferta)
offer:s.offer|notif.js|Venda aprovada mostra a oferta
key !== KEY|notif.js|Sino igual em duas abas abertas
function hojeDaOferta|criativos.js|Avisos saem dos mesmos números da tela, todos juntos
function moveOffer|index.html|Arrastar oferta na barra muda a ordem
mo-own|index.html|Cor da oferta à escolha (seletor livre)
o.act === true)))|criativos.js|Campanha nova ativa aparece antes de gastar
const utmAd|criativos.js|Venda de página: ID do anúncio no link, com 13 a 20 dígitos (C2 $new)
function adByMeta|criativos.js|Venda sem anúncio: compra que a Meta dá a um único criativo da oferta
function joinBumps|criativos.js|Compra com order bump = 1 venda da oferta, com o total
id="moIds"|index.html|Oferta ligada por ID: produto/bump da Cakto, pixel ou campanha
function fullPhones|criativos.js|Estados: telefone inteiro do contato (cortado, outros estados caíam no RS)
const isDisparo|criativos.js|Venda de disparo soma na oferta e não dá crédito a anúncio
const relOk|criativos.js|Venda sem anúncio: contato reconsultado a cada Atualizar
data-unpick|criativos.js|Venda sem anúncio: escolher o criativo na própria janela
const OFK|criativos.js|Em Todas, criativo de mesmo nome separado por oferta
painel-vendas-varredura|criativos.js|Venda registrada com data antiga entra (relê 45 dias)
function watchSales|notif.js|Aviso automático de venda a cada minuto, sem mudar o painel
async peekSales|criativos.js|Aviso automático lê as vendas sem gravar
function creFiltered|criativos.js|Filtro de conta vale na Análise
const accSel|criativos.js|Conta de outra oferta marcada não esvazia a lista
const adSt|criativos.js|Anúncio de campanha religada aparece como Ativo
const reachOf|criativos.js|Frequência usa o alcance do período escolhido
Notificações do mesmo tamanho|mtm.css|Todas as notificações com a mesma altura
const openTx|notif.js|Clicar no aviso comprido mostra o texto inteiro
class="nt t-${n.k}|notif.js|Avisos amarelos visíveis na tela e no sino
function renStart|criativos.js|Trocar o nome da campanha na linha
b.op === 'rename'|api/meta.js|API troca só o nome de campanha
function perPick|index.html|Período do calendário (dia ou intervalo)
data-day=|periodo.js|Calendário na barra de períodos
async function fillDays|criativos.js|Dia antigo do calendário é baixado sozinho
allBtn.id = 'ntAll'|notif.js|Botão Fechar todas as notificações da tela
async function confMeta|criativos.js|Saúde dos dados: gasto de cada conta comparado com a Meta
function semSumico|criativos.js|Resposta vazia da Leona ou Cakto não apaga venda
const diaVelho|criativos.js|Dia lido pela metade é baixado de novo
const DA_ABA|criativos.js|Vínculos feitos em outra aba não são perdidos
const adLead|criativos.js|Anúncio do contato que chega depois vale
function avisaPresos|criativos.js|Aviso de anúncio preso no celular da Rose
function semIcWpp|criativos.js|Checkout solto da Meta não aparece em campanha de WhatsApp
data-qso|criativos.js|Escolha da oferta na janela Registrar Venda
ouvir('change'|criativos.js|Vincular venda a um criativo pela Conferência
function isolamento|criativos.js|Vigia: cada gasto e cada venda em uma oferta só
const lost = new Set|criativos.js|Trava: pixel ou produto de oferta que saiu não passa para outra
function liveSem|criativos.js|Gasto e venda sem oferta entram em Todas
function setHide|index.html|Ocultar oferta sem perder o dinheiro dela em Todas
const delOff|index.html|Nenhuma oferta some ao salvar
function hojeDe|criativos.js|Hoje ao Vivo com o dinheiro da oferta da tela
function leadsFor|criativos.js|Contato segue a oferta do anúncio dele
const NUV|criativos.js|Base na nuvem: ligar, comparar e cópia fora do PC
const retCurve|criativos.js|Retenção do vídeo com uma base só
const tenta|api/meta.js|Meta recusou por excesso: tenta de novo sozinho
function monta|clientes.js|Clientes: quem comprou e está parada
clientesVendas|criativos.js|Clientes: só as vendas da oferta da tela
function ganchoDe|ganchos.js|Placar por gancho: marcação por ID do anúncio
const ganLista|criativos.js|Placar por gancho: mesma lista da tabela, com os pausados
function vida(|idade.js|Idade do criativo e aviso de cansaço
async function loadHis|criativos.js|Vida do criativo: lê todo o histórico guardado, não o período da tela
function linkAd(|criativos.js|Venda ligada depois entra também na linha da campanha
const ocupado|versao.js|Recarga automática: não interrompe janela, texto nem ordem à Meta
const olha = |versao.js|Versão nova entra só com a aba escondida, sem F5 na frente dele
crFade|mtm.css|Tabela de campanhas: cabeçalho e Total sem faixa, linha se apaga ao chegar neles
window.paintNow = |index.html|Atualizar: números e avisos no mesmo quadro
usePeek(){|criativos.js|Venda já avisada entra nos números mesmo se a busca falhar
const junto = JUNTO && force === true|criativos.js|Atualizar troca a tela inteira de uma vez, no fim da barrinha
async function semPrender(|criativos.js|Conta parada não segura o Atualizar
nomeOk = s =>|criativos.js|Venda sem telefone não prende o Atualizar na busca por nome
function filtroDaOferta(|criativos.js|Filtros de Campanhas com memória por oferta
async function adianta(|criativos.js|Busca adiantada: voltar para a aba ou chegar perto do botão
const caktoViva = |criativos.js|Clique leve: venda e gasto seguram, o resto entra logo depois
async function releAnuncios(|criativos.js|Anúncio atrasado do contato é lido depois da tela
function vereNumeros(|criativos.js|Avisa número de WhatsApp desconectado na Leona
async function esperaTudo(|criativos.js|Busca lenta não prende a tela: avisa pelo nome
function lerMeta(|criativos.js|Meta lenta: pede de novo depois de 3,5 s
const contaParada = id =>|criativos.js|Conta parada não gasta consulta a cada clique
function avisaSitu(|criativos.js|Avisa conta travada na Meta (pagamento) e quando libera
function paraLer(|criativos.js|Leitura leve: por dentro só campanhas ligadas, novas ou sem status
async function varreCat(|criativos.js|Conta inteira e fotos 2 vezes por dia, por trás
function podePedir(|criativos.js|Conta protegida: para sozinha em 35 dos 60 pontos da Meta
function pediuPausa(|criativos.js|Meta pediu pausa: 5 min sem insistir (10, 20, 40 se repetir)
if (parou){|api/meta.js|Lote de alterações para na hora se a Meta pedir pausa
function segura(|notif.js|Avisos esperam a barrinha terminar
const lembra = |criativos.js|Cliques rápidos: cada conta uma vez por desenho
const COPIA|criativos.js|Cópia automática diária (14 dias, sem chaves)
async function metaLote|criativos.js|Ordem à Meta em blocos, sem calar item
async function wConfere|criativos.js|Ordem sem resposta: lê a Meta antes de afirmar
const FEITO|criativos.js|Atualizar em andamento não desfaz liga, desliga e orçamento
function semRodar|criativos.js|Campanha ligada sem anúncio rodando avisa na linha
const provavel|criativos.js|Venda só provável aparece marcada
function herdaLink|criativos.js|Criativo da venda à mão passa para a verdadeira
async function zapEnvia|criativos.js|Venda com anúncio atrasado é reenviada à Meta, uma vez só
const PIXEL = /^1850|api/zap.js|Reenvio só para o pixel da Página da Rose
venda reenviada conta na Meta no dia do ENVIO|criativos.js|Venda reenviada não vira palpite de criativo no dia do envio
async function leNumeros|criativos.js|Contato sem anúncio vai para a oferta do número de WhatsApp dele
const deOutra|criativos.js|Palpite de criativo nunca atravessa de uma oferta para outra
Math.min(1.17|index.html|Tela em 100% do tamanho do antigo 90%
--tb:min(1780px|mtm.css|Tabela de campanhas mais larga que a página
const {q, ...p} = C|criativos.js|Busca por nome não fica gravada
function totais(){|criativos.js|Metas do topo com faturamento e lucro de sempre
const VIVOK = 'painel-vivo-v1'|criativos.js|Barras do topo ao vivo, sem mexer no resto da tela
id = 'prBar'|premios.js|Lucro este mês no topo
g.DC = {card|dica.js|Balão do mouse único
DC.on('cel'|criativos.js|Balão nos números de Campanhas e Análise
DC.on('rm'|resumo.js|Balão nas métricas do Resumo
const ima =|grade.js|Arrastar próprio dos widgets, sem biblioteca
Para Adicionar|wg.js|Lista separa o que falta do que já está na tela
idades(o)|criativos.js|Widget Vida do Criativo
ganchos()|criativos.js|Widget Gancho que Mais Vende
LIST
[ $fail = 0 ] && echo "OK: todas as funcionalidades presentes." || exit 1
id="crNotas"|criativos.js|Vendas fora das linhas em chips embaixo da barra
criativoDaVenda|criativos.js|Aviso de venda sempre com o criativo
W.calendario|resumo.js|Widget Calendário de Lucro
W.calor|resumo.js|Widget Mapa de Calor
W.mapa|resumo.js|Widget Mapa dos Criativos
W.trafego|resumo.js|Widget Tráfego (não tirar)
gs-abrindo|wg.js|F5 sem tremer: grade aparece pronta
const importado|criativos.js|Contato importado por nós conta como disparo
async function varreVendas|criativos.js|Releitura de 45 dias depois do clique, nunca na frente dele
async function adiantaVinculo|criativos.js|Contatos das vendas lidos em paralelo no Atualizar
