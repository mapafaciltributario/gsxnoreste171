# Lumen — Vercel, Turso e Instagram

# Migração inicial Vercel
Deploy: Framework Other, build npm run build, output public. A interface é preservada. Login individual em /auth/login, configure ADMIN_PASSWORD forte e SESSION_SECRET aleatório. Configure TURSO_DATABASE_URL e TURSO_AUTH_TOKEN e execute drizzle/0000_lumen.sql no banco novo. Configure as chaves Instagram e callback HTTPS /auth/instagram/callback. Configure TOKEN_ENCRYPTION_KEY (32 bytes em base64), MEDIA_SIGNING_SECRET, CRON_SECRET. OPENAI_API_KEY é opcional e tem cobrança própria. O agendador externo deve chamar /api/jobs/tick com Authorization: Bearer CRON_SECRET a cada minuto; não foi configurado automaticamente. Upload limitado a 4 MiB pelo limite de requisição da Vercel; Blob público só funciona com ALLOW_PUBLIC_MEDIA=true, não use para vídeos confidenciais. A migração não foi validada em ambiente Vercel real. O projeto é de usuário único. Não há migração de dados existentes. Não exponha segredos no GitHub.


Diagnóstico: abra Configurações e clique em Testar integrações agora. Cada serviço tem resultado independente.

Referências: https://docs.turso.tech/sdk/ts/reference e https://vercel.com/docs/storage/vercel-blob
