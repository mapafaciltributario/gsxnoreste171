# Lumen Instagram Studio

Instagram Studio para Vercel, Turso, Vercel Blob e API oficial do Instagram. OpenAI opcional.

Antes de atualizar a instalação existente, leia **VERCEL.md** e aplique `npm run migrate` com as variáveis Turso existentes. Preserve as credenciais e o cron configurado.

```sh
npm ci
npm test
npm run typecheck
npm run check
npm run build
npm run validate
```

Testes de navegador: `npx playwright install chromium` e `npm run test:ui`. Opcionalmente use `PLAYWRIGHT_CHROMIUM_EXECUTABLE` para um Chromium existente. Testes usam fixtures somente na execução de teste, nunca como dados do sistema.

A implementação local não comprova a autorização e disponibilidade dos serviços em produção. O relatório `REVISAO.md` registra o que foi executado e as verificações pendentes.
