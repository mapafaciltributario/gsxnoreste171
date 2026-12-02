# Lumen Instagram Studio

`web/app.js` contém a interface original; `web/studio.js` integra menu mobile, sincronização, sequência e detalhes/comentários. O build combina esses arquivos e empacota `web/blob-client.js` como asset local. A identidade visual e o modo claro/escuro existentes são mantidos; animações respeitam `prefers-reduced-motion`.

`api/handler.js` adapta sessões HTTP, Turso e Blob ao backend. `api/blob-upload.js` autoriza uploads diretos e confirma metadados. `worker/index.js` preserva OAuth, entrega assinada, publicações individuais e o agendador; `worker/studio.js` trata cache persistido, APIs de detalhes/comentários e lotes atômicos. Apesar do nome histórico worker, o runtime de produção é a função Vercel. Os arquivos legados de outros ambientes não são usados pelo build Vercel.

A migração `0001_studio.sql` acrescenta cache com lease e backoff, autorização de recursos, reservas de upload, orçamento da API e a opção de compartilhar no feed. Nenhum banco ou serviço de fila adicional foi introduzido. Os testes usam SQLite em memória com a mesma SQL do adaptador Turso e mocks explícitos dos serviços externos; esses mocks não fazem parte da interface de produção.

Consulte VERCEL.md para ativação e limites de validação.
