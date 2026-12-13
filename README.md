# Radar Inteligente de Milhas e Pontos — versão 2.0

## O que esta etapa acrescenta
- Coleta automática diária de feeds RSS configurados.
- Painel de descobertas no aplicativo, com fonte e data.
- Filtro de palavras-chave para os programas Smiles, Livelo, Azul, Esfera e LATAM Pass.
- Aviso do navegador quando o app está aberto e detecta resultados novos.
- Execução manual do coletor pela aba Actions do GitHub.
- Resultados classificados explicitamente como `discovery_only` (não confirmados).

## Transparência: o que ainda NÃO está automatizado
1. Google Alerts descobre páginas/menções, mas não é fonte oficial de confirmação de campanha.
2. O coletor não interpreta regulamentos nem calcula elegibilidade/preço por milheiro.
3. O alerta web desta edição funciona quando o app está aberto. Push confiável em segundo plano para todos os usuários exige um servidor e um provedor push.
4. O Radar diário do ChatGPT é uma automação separada. Não existe API pública/integração direta neste pacote para ler os resultados dessa automação. Para evitar inventar integração, mantenha o relatório do ChatGPT como segunda camada de validação e registre/importa as campanhas confirmadas no app.

## Configuração necessária (uma vez)

### 1) Criar feeds de pesquisa no Google Alerts
Abra https://www.google.com/alerts e crie um alerta para cada consulta abaixo. Em "Mostrar opções", escolha:
- Frequência: no máximo uma vez por dia (ou conforme sua preferência)
- Fontes: Automático
- Idioma: Português
- Região: Brasil
- Entregar para: Feed RSS

Consultas recomendadas:
- `site:smiles.com.br (milhas OR "transferência bonificada" OR "compra de milhas" OR promoção)`
- `site:livelo.com.br (pontos OR "bônus de transferência" OR "compra de pontos" OR promoção)`
- `site:voeazul.com.br ("Azul Fidelidade" OR "compra de pontos" OR "pontos bônus" OR promoção)`
- `site:esfera.com.br (pontos OR "bônus de transferência" OR parceiros OR promoção)`
- `site:latampass.latam.com (milhas OR pontos OR bônus OR promoção)`

Copie a URL de cada feed RSS. O Google explica como criar alertas e escolher a forma de entrega: https://support.google.com/websearch/answer/4815696

### 2) Colar os feeds no arquivo feeds.json
No GitHub, abra `feeds.json`, clique no lápis e substitua os campos `url` vazios pelas URLs RSS copiadas. Preserve as aspas e vírgulas. Salve/commit.

### 3) Ativar GitHub Pages e o workflow
- O repositório precisa ser público para usar GitHub Pages no plano gratuito.
- Em Settings → Pages, publique a partir de `main` / root (ou configure conforme sua implantação anterior).
- Em Actions, permita workflows se o GitHub pedir.
- O workflow `.github/workflows/radar.yml` roda diariamente por volta de 08:15 BRT (11:15 UTC), mas o GitHub avisa que agendamentos podem sofrer atraso. Também é possível executar manualmente em Actions → Radar diário de promoções → Run workflow.

### 4) Reabrir o aplicativo
Abra o site publicado no Android e entre na aba "Radar automático". Toque em Atualizar. Para avisos quando o app estiver aberto, toque em "Ativar notificações" e permita no Chrome/Android.

## Notificações em segundo plano (fase seguinte)
O Firebase Cloud Messaging oferece mensageria sem custo, inclusive para web, mas exige configurar um projeto Firebase, VAPID, registrar os dispositivos e ter um ambiente confiável para enviar mensagens. A documentação oficial explica o fluxo:
- https://firebase.google.com/docs/cloud-messaging/web/get-started
- https://firebase.google.com/docs/cloud-messaging
O plano Spark inclui Cloud Messaging sem custo; outros serviços Firebase têm cotas e limites diferentes: https://firebase.google.com/docs/projects/billing/firebase-pricing-plans

Não publique chaves privadas, service-account JSON, tokens de dispositivos ou credenciais no repositório. Para versão multiusuário, precisamos de um backend seguro para armazenar inscrições e enviar push; não coloque segredos no JavaScript público.

## Compartilhamento com outras pessoas
Nesta versão, o painel público pode ser consultado por qualquer pessoa que tenha o endereço, mas a coleta de feeds é compartilhada para todos. Os dados pessoais e as ofertas manuais continuam locais no navegador. Não há contas nem sincronização de dados privados.

## Arquivos principais
- `feeds.json`: URLs RSS que você configura.
- `scripts/collect_feeds.py`: coleta e filtra resultados.
- `.github/workflows/radar.yml`: agenda a coleta diária.
- `data/discoveries.json`: resultados públicos publicados no app.
- `index.html`, `app.js`, `styles.css`: aplicativo PWA.

## Fontes oficiais e limitações de serviço
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages
- GitHub Actions schedule: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
- Google Alerts: https://support.google.com/websearch/answer/4815696
- Firebase Web Push: https://firebase.google.com/docs/cloud-messaging/web/get-started

## Privacidade
Os feeds RSS do Google Alerts podem conter parâmetros únicos da sua conta. Como o arquivo `feeds.json` é publicado em repositório público, considere essas URLs públicas. Se preferir não expor os feeds pessoais, crie alertas dedicados ao projeto e use uma solução backend privada antes de publicar os URLs.
