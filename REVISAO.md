# Revisão da atualização — Lumen Instagram Studio

Data: 2 de dezembro de 2026. Entrega: código atualizado a partir do ZIP fornecido. O site em produção não foi alterado nesta sessão.

## Implementado no código

| Área | Implementação |
| --- | --- |
| Menu no celular | Rolagem independente, altura dinâmica, bloqueio e restauração da rolagem de fundo, botão X, clique fora inclusive durante a transição, Escape, fechamento na navegação e controle de foco. |
| Movimento | Entradas de páginas/cards, feedback de botões/abas/toasts, menus e modais, skeletons, spinners e atualização animada de métricas; respeito a movimento reduzido. |
| Sincronização | Consulta na abertura, retorno à aba/janela e ciclo de 30 s com cache e bloqueio persistidos; atualização manual, data de consulta e indicação de dados antigos. Durante os detalhes, o perfil tem intervalo de 90 s para reservar capacidade para métricas e comentários. |
| Vídeos em sequência | Quantidades predefinidas/personalizada; seleção múltipla; nome, tamanho, duração e prévias; remoção/substituição/reordenação; legendas e comentários padrão ou individuais; hashtags e compartilhamento no feed. |
| Envio | Upload multipart direto ao Vercel Blob, progresso por bytes e por arquivo, progresso total, restantes, erros e repetição de envios incompletos. Confirmação de tamanho/tipo/caminho pelo servidor antes da persistência. |
| Agenda | Início imediato ou relativo/personalizado; intervalos predefinidos/personalizados; prévia, edição de horários e reorganização antes de confirmar. Gravação atômica no Turso e execução pelo cron existente. |
| Detalhes | Legenda, mídia/vídeo quando fornecido pela API, data e hora em America/Bahia, tempo decorrido dinâmico, curtidas/comentários, visualizações, alcance, compartilhamentos, salvamentos e link. Dados ausentes são “Indisponível”. Atualização manual e recorrente das métricas. |
| Comentários | Lista e paginação, respostas e paginação, responder, ocultar/reexibir e excluir com confirmação; atualização recorrente e erros reais sanitizados. |
| Fila | Estados reais, repetição segura de falhas anteriores à publicação, controle de concorrência, idempotência, ordem cronológica por conta, pausa por limite e preservação de envios incertos para revisão. |
| Infraestrutura | Turso, Blob, Vercel, OAuth e credenciais existentes, endpoint cron, segredo cron e entrega assinada preservados. OpenAI permanece opcional. |

Os estados “Enviando vídeo” e a confirmação no armazenamento pertencem ao assistente de upload. “Processando vídeo”, “Agendado”, “Publicando”, “Publicado”, “Falhou” e “Cancelado” são apresentados conforme a persistência/retorno do processamento. O estado adicional “Conferir envio” mantém a proteção existente contra reenvio de uma publicação cujo resultado é incerto.

## Validação executada

- **39 testes de backend aprovados**, incluindo os 22 existentes e novos testes de cache/sincronização, rate limit, cota real consultada na API, isolamento entre contas, lotes atômicos, concorrência e ordem da fila, validação de metadados do Blob, callback não assinado, migração repetida e preservação de dados/tokens.
- **5 testes de navegador aprovados**: menu/rolagem/fechamento; assistente até a confirmação com callbacks de upload; botão de detalhes; zero real versus métrica indisponível e resposta a comentário; responsividade em 320, 390, 768 e 1440 pixels.
- `npm run typecheck` aprovado. O projeto é JavaScript; a configuração usa o compilador TypeScript com `allowJs`, `noEmit` e `checkJs: false`. Isso valida os arquivos como JavaScript, sem afirmar uma checagem estrita de tipos que o projeto não possui.
- `npm run check` aprovado: sintaxe dos arquivos JavaScript do projeto.
- `npm run build` aprovado: HTML de produção e bundle local do SDK de upload.
- `npm run validate` aprovado: estrutura do build, presença do bundle e análise sintática do JavaScript efetivamente embutido no HTML.
- Migração validada localmente contra libSQL, inclusive uma instalação anterior com conta e token já existentes. A segunda execução não reaplica a alteração.

Os testes usam respostas externas controladas somente dentro dos testes. Nenhuma fixture ou contagem de seguidores fictícia alimenta a aplicação de produção. Os testes de progresso confirmam o uso dos callbacks de bytes; não equivalem a um envio de arquivo pela rede real da Vercel.

O Chromium inicial deste ambiente estava incompleto e o download oficial foi bloqueado; os testes foram executados com um binário alternativo local, sem acrescentá-lo às dependências ou ao pacote entregue.

## Ainda depende de validação na instalação real

Não foram fornecidos acesso ao projeto Vercel/Turso, sessão administrativa do site ou autorização operacional para publicar um conteúdo específico da conta. Por isso, não foram executados nesta sessão:

- Migração no banco Turso de produção e deploy na Vercel.
- Consulta autenticada à sua conta para confirmar a contagem atualmente retornada pela Meta.
- Envio de um vídeo grande ao Blob real e callback real entre Blob e Vercel.
- Publicação real, primeiro comentário e execução pelo cron-job.org com o navegador fechado.
- Verificação das permissões efetivamente concedidas ao token atual e operações reais de comentários/insights.
- Teste físico em Android/iOS e navegadores móveis além da emulação Chromium.

Esses itens não estão marcados como verificados. O código inclui os caminhos reais de integração e não substitui falhas por resultados inventados. A Meta pode devolver métricas com atraso; consultar novamente não garante atualização instantânea na origem.

## Aplicação da atualização

Leia **VERCEL.md**. Instale com `npm ci`; execute **`npm run migrate` antes de liberar o novo código**, usando as variáveis Turso já existentes; execute os checks e faça o deploy no mesmo projeto. Não troque os tokens, segredos, banco, Blob store ou configuração do cron. Depois, execute o diagnóstico do sistema e os testes reais com conteúdo escolhido pelo titular.

O horário de agenda inicia o processamento em nuvem. O cron de um minuto e o processamento da Meta podem fazer a publicação ocorrer após o horário selecionado. O armazenamento total existente de 2 GB foi preservado; uma sequência de arquivos grandes precisa caber nesse espaço.

## Documentação oficial consultada

- [Publicação e cota](https://developers.facebook.com/documentation/instagram-platform/content-publishing)
- [Gerenciamento de comentários](https://developers.facebook.com/documentation/instagram-platform/comment-moderation)
- [Insights e permissões](https://developers.facebook.com/documentation/instagram-platform/insights)
- [Rate limits](https://developers.facebook.com/docs/graph-api/overview/rate-limiting/)
- [Uploads diretos ao Blob](https://vercel.com/docs/vercel-blob/client-upload)
- [SDK Blob](https://vercel.com/docs/vercel-blob/using-blob-sdk)
- [Turso/libSQL](https://docs.turso.tech/sdk/ts/reference)
