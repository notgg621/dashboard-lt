# Erros conhecidos da Dashboard

Lista aberta. Regra (20/12): auditoria serve para achar erro, nunca para dizer "tudo certo". Achou defeito, entra aqui, mesmo sem solução. Corrigiu, sai daqui e vai para o ESTADO.md com o teste. Nada de nome, telefone ou dado de cliente neste arquivo.

## Com defeito, sem correção ainda
1. **Reembolso em dia com lançamento à mão parcial** não baixa o faturamento do Resumo daquele dia.
2. **Dois anúncios do mesmo criativo:** a venda sem prova de qual deles fica sem campanha ou com o último anúncio do contato. Some com a regra de 1 criativo por campanha.
3. **Venda à mão sem nome e sem telefone** pode casar com a venda de outra cliente de mesmo valor em até 12 h. Um caso em 14/12 (R$ 10) não dá para provar.

4. Mudança feita no Gerenciador menos de 15 segundos depois de uma ordem pela Dashboard só aparece no Atualizar seguinte.
5. Com a Leona fora do ar, a Dashboard insiste nos mesmos contatos a cada ciclo. Não muda número, só gasta pedido.

## Limites que não são defeito do código
6. A Leona às vezes entrega o contato sem o anúncio: a venda conta no total e fica sem campanha. Não se adivinha.
7. Pix que a Leona não leu só aparece comparando com o banco.
8. A Leona é relida só nos últimos 45 dias; ajuste de gasto que a Meta faz depois de 72 h não entra.
9. Vendas, vínculos e lançamentos moram no navegador deste PC. Limpar o navegador apaga. A nuvem está pronta e desligada.
10. O Gerenciador converte dólar pela cotação de hoje; a Dashboard usa a de cada dia. Os dois valores em real nunca vão ser idênticos: comparar em dólar.

## Suspeitas não testadas
11. Conta de anúncio em real teria o orçamento lido como dólar (hoje as contas são em dólar).
12. Memória do navegador cheia: não se sabe o que deixa de ser salvo.
13. Duas abas da Dashboard abertas ao mesmo tempo.

## Não conferido
- Vendas de antes de 16/11 contra a Leona.
- Gasto digitado de 01 a 20/11: cerca de R$ 94 abaixo da Meta.
- Código não revisado por inteiro: hero.js, wg.js, numflow.js, cartao.js, sync.js, versao.js, clientes.js, ganchos.js, api/venda.js, nuvem/, partes de notif.js, resumo.js e index.html.
