# Lumen — Instagram Studio

Aplicação full stack para gerenciar contas profissionais do Instagram, acervo de vídeos, Reels, rascunhos, calendário, agendamentos, insights e sugestões editoriais com IA. Frontend em português, responsivo, temas claro e escuro. Sem contas, publicações ou métricas de demonstração.

## Estado desta entrega

Frontend e backend implementados, banco D1 e bucket R2 declarados para provisionamento na hospedagem. O acesso ao estúdio usa a identidade autenticada da hospedagem; Instagram Login vincula os perfis profissionais. Os dois consentimentos têm finalidades diferentes.

As chamadas oficiais estão implementadas, mas publicação real, OAuth e IA **ainda precisam de credenciais e validação com sua conta**. O aplicativo não apresenta uma integração não configurada como ativa. O agendamento é bloqueado até haver um heartbeat recente do executor e um endereço de mídia configurado. Rascunhos exigem um perfil vinculado, mas o acervo de mídia funciona antes da conexão.

Não é um SaaS comercial certificado ou pronto para venda: faltam validação real com Meta, App Review para clientes externos, políticas legais do operador, operação de infraestrutura, monitoramento, backups e testes de carga. Não há cobrança ou assinaturas nesta versão.

## Executar e verificar

Node 24 ou superior. Nenhuma dependência de produção ou pacote externo é necessário.

```sh
npm test
npm run build
npm run validate
npm run dev
```

`dev` usa SQLite e arquivos locais para testar persistência. Não inventa identidade nem simula Meta. As APIs privadas exigem os cabeçalhos de identidade da hospedagem. O executor local não substitui a autenticação de produção. Os testes criam fixtures isoladas e substituem a rede exclusivamente dentro da suíte; nenhum dado de teste vai para o banco hospedado.

## Ativação

Siga [docs/ATIVACAO.md](docs/ATIVACAO.md). O app Meta existente pode ser usado. Configure segredos nos painéis dos serviços; nunca os inclua em Git, URLs públicas ou no frontend.

## Arquivos

- `web/`: interface, calendário, acervo, editor de publicação e prévias.
- `worker/index.js`: API, autorização, criptografia, Instagram e fila persistente.
- `worker/gateway.js`: entrega pública de mídia com HMAC e Cron a cada minuto.
- `drizzle/`: migração SQL inicial, aplicada pelo fluxo de publicação.
- `tests/`: segurança, isolamento, idempotência e recuperação de falhas.
- `docs/ARQUITETURA.md`: estados, limites e modelo operacional.

## Dados oficiais

Perfil: nome, username, biografia, avatar e contagens. Feed e Reels: paginação da API. Insights: alcance diário dos últimos 30 dias, sujeito a permissões e disponibilidade; não se inventam zeros. Agendamentos e histórico vêm do banco do Lumen.

A publicação é de um Reel por arquivo. O envio múltiplo cria publicações individuais, com os mesmos textos e horário inicialmente selecionados. Carrosséis, Stories, edição e exclusão de posts já publicados no Instagram não estão implementados. O editor altera/cancela registros locais antes do processamento.

A IA analisa até quatro quadros e o contexto digitado; não transcreve áudio. Sugestões nunca são publicadas automaticamente. O limite configurado é 30 gerações por usuário/dia; o provedor pode cobrar por chamada.

O primeiro comentário é enviado após confirmação da publicação. Não há pinagem automatizada. Em respostas incertas, o Lumen pausa e pede conferência, sem tentar repetir uma ação que pode já ter sido concluída.

## Fontes oficiais consultadas

Verificadas em 02/12/2026:

- https://developers.facebook.com/documentation/instagram-platform/content-publishing
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- https://developers.facebook.com/documentation/instagram-platform/insights
- https://developers.facebook.com/documentation/instagram-platform/comment-moderation
- https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/
- https://platform.openai.com/docs/api-reference/responses

A versão Graph padrão é `v27.0`, configurável por `META_API_VERSION`. Permissões e campos podem mudar; o tratamento de erros conserva as informações disponíveis sem apresentar dados inventados.
