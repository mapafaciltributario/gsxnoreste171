# Atualização do Lumen na Vercel

O pacote contém implementação e testes locais. Não representa um deploy já realizado nem uma validação com a conta real do Instagram.

## Aplicar no projeto existente

1. Mantenha as variáveis de ambiente, tokens, credenciais, Blob store e banco Turso atuais. Nenhuma nova credencial é necessária.
2. Execute `npm ci` com Node 24 (os testes locais usam `node:sqlite`).
3. Com `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` existentes disponíveis no terminal, execute **`npm run migrate` antes de liberar a nova versão**. O script reconhece a instalação inicial existente e aplica `drizzle/0001_studio.sql` em transação, sem recriar contas, tokens ou publicações. Não execute `0000_lumen.sql` novamente no banco existente.
4. Execute `npm test`, `npm run typecheck`, `npm run check`, `npm run build` e `npm run validate`.
5. Envie os arquivos ao repositório/projeto Vercel existente. Build: `npm run build`; saída: `public`; Framework: Other. `api/handler.js` continua sendo o ponto de entrada.
6. Preserve o cron-job.org: chamada a `/api/jobs/tick` a cada minuto, com `Authorization: Bearer CRON_SECRET`. GET e POST continuam aceitos pela adaptação Vercel existente.
7. Abra Configurações → Testar integrações. Depois valide com a conta autorizada: perfil, detalhes, comentários, vídeo individual e sequência de dois vídeos. Faça esses testes com conteúdo escolhido pelo titular.

## Upload direto

A interface envia MP4/MOV de até 1 GB diretamente ao Vercel Blob, em multipart, usando o SDK oficial incluído no build. Apenas a autorização e a confirmação (JSON pequeno) passam pela função Vercel. O progresso vem dos bytes informados pelo SDK. O espaço total permanece 2 GB por proprietário, incluindo reservas simultâneas de upload.

A rota `/api/uploads/prepare` reserva capacidade; `/api/uploads/token` autentica a sessão, verifica origem e autoriza um caminho único; `/api/uploads/complete` verifica tamanho, tipo e caminho pelo SDK do Blob e grava o arquivo no Turso. O callback do Blob usa a assinatura validada pelo SDK e confirma o mesmo registro de forma idempotente. Reservas não concluídas expiram após uma hora. O endpoint de upload antigo permanece para compatibilidade, com seu limite original.

`ALLOW_PUBLIC_MEDIA=true`, `BLOB_READ_WRITE_TOKEN`, `PUBLIC_MEDIA_BASE_URL` e `MEDIA_SIGNING_SECRET` continuam com a semântica atual. A entrega para a Meta mantém links assinados. O Blob store público existente permanece público; os links assinados da aplicação não tornam os objetos do store privados.

## Sincronização e limites

O navegador solicita o perfil na entrada, no retorno à aba/janela e a cada 30 segundos enquanto visível. Um cache e uma trava persistidos no Turso combinam consultas concorrentes. Feed: cache de 90 segundos; detalhes: 120 segundos; comentários: 60 segundos; alcance agregado: 5 minutos. O botão manual respeita o cache e o bloqueio por limite.

A camada da Meta acompanha `Retry-After`, os códigos de rate limit e os cabeçalhos de utilização. Há ainda um orçamento conservador local de 180 consultas por token por hora; esse número é uma proteção do Lumen, não uma afirmação sobre a cota contratual da Meta. Os limites efetivos dependem do endpoint e do aplicativo. A frequência diminui quando necessário. Dados preservados continuam identificados pela última consulta bem-sucedida e pelo aviso de desatualização. A Meta pode entregar uma contagem com atraso; o Lumen não força o valor 2.881.

## Publicação e sequência

O lote é validado integralmente e gravado numa transação Turso. Cada item tem chave de idempotência. A cota é consultada em `content_publishing_limit` na confirmação e novamente no processamento. Reels são publicados com legenda, hashtags e primeiro comentário, com opção de compartilhamento no feed. Contêineres só são criados perto do horário de publicação, evitando expiração durante agendamentos distantes.

O processamento permanece no cron existente, independente do navegador. Itens vencidos da mesma conta são processados em ordem de horário. Uma trava atômica por item impede execuções concorrentes. Publicações com resultado incerto ficam em `needs_review`, sem reenvio automático. Falhas anteriores à publicação podem ser tentadas novamente. Comentários com resposta incerta também exigem conferência, evitando duplicatas.

O horário escolhido representa o início do processamento. O cron de um minuto e o processamento da Meta podem atrasar a publicação. Datas são persistidas como instantes UTC e apresentadas em America/Bahia.

## Permissões e compatibilidade

O fluxo de autenticação existente foi preservado, inclusive o suporte preexistente ao modo unificado. O caminho com Instagram Login continua disponível, sem exigir página Facebook. Comentários dependem de `instagram_business_manage_comments`; insights dependem de `instagram_business_manage_insights`; publicação depende de `instagram_business_content_publish`, além de `instagram_business_basic`. Não são alterados tokens nem escopos já concedidos. Permissões ausentes precisam ser liberadas no app/conta pela Meta.

Métricas ausentes ou negativas de privacidade são exibidas como “Indisponível”; zero só aparece quando a API retorna zero. Operações sem permissão exibem o erro sanitizado. A IA continua opcional.

## Documentação oficial consultada

- https://developers.facebook.com/documentation/instagram-platform/content-publishing
- https://developers.facebook.com/documentation/instagram-platform/comment-moderation
- https://developers.facebook.com/documentation/instagram-platform/insights
- https://developers.facebook.com/docs/graph-api/overview/rate-limiting/
- https://vercel.com/docs/vercel-blob/client-upload
- https://vercel.com/docs/vercel-blob/using-blob-sdk
- https://docs.turso.tech/sdk/ts/reference
