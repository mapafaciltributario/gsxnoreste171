# Ativação da integração real

## 1. Aplicativo Meta existente

No painel do aplicativo, use o produto Instagram com **API setup with Instagram Login**. Copie o Instagram App ID e o Instagram App Secret desse produto (podem ser diferentes dos identificadores gerais do aplicativo).

Cadastre exatamente este OAuth redirect URI:

```
https://lumen-instagram-studio.autumnbell3.chatgpt.site/auth/instagram/callback
```

Configure `INSTAGRAM_APP_ID` e `INSTAGRAM_APP_SECRET` como segredos de produção no gerenciador de variáveis da hospedagem do Lumen, depois publique uma versão para aplicar a nova revisão. A chave `TOKEN_ENCRYPTION_KEY` já é gerada como 32 bytes aleatórios em base64 durante esta entrega e armazenada como segredo. Não a substitua depois de conectar contas sem um procedimento de recriptografia.

Permissões solicitadas pelo fluxo implementado:

| Permissão | Finalidade |
| --- | --- |
| `instagram_business_basic` | Dados da conta profissional e mídias |
| `instagram_business_content_publish` | Publicação de Reels |
| `instagram_business_manage_comments` | Primeiro comentário |
| `instagram_business_manage_insights` | Alcance do perfil |

Use uma conta Business ou Creator. No modo de desenvolvimento, inclua a conta entre os usuários/testadores autorizados no aplicativo e aceite o convite. Para atender contas de clientes, conclua verificação comercial e App Review/acesso avançado conforme o painel da Meta exigir. Não há suporte a contas pessoais.

O login do estúdio é fornecido pela hospedagem. Depois dele, o botão Instagram inicia OAuth oficial com state aleatório, cookie HttpOnly de nonce, expiração de dez minutos e consumo único. Após consentimento, o servidor troca o código, obtém token de longa duração, criptografa o token e redireciona ao dashboard.

## 2. Serviço de mídia e agendador

A instalação principal é privada. A Meta precisa baixar vídeos sem uma sessão de navegador. O arquivo `worker/gateway.js` é um serviço público separado: valida links assinados e encaminha o download ao armazenamento privado, com uma credencial de serviço. Não torna o dashboard público e não duplica os vídeos.

Crie uma conta Cloudflare e habilite Workers. Na pasta do projeto, com o Wrangler instalado e autenticado na sua conta:

```sh
npx wrangler login
npx wrangler secret put SITE_SERVICE_TOKEN --config wrangler.gateway.jsonc
npx wrangler secret put MEDIA_SIGNING_SECRET --config wrangler.gateway.jsonc
npx wrangler secret put CRON_SECRET --config wrangler.gateway.jsonc
npx wrangler deploy --config wrangler.gateway.jsonc
```

Os valores de `MEDIA_SIGNING_SECRET` e `CRON_SECRET` devem ser os mesmos segredos do aplicativo principal. Eles foram gerados durante a entrega e não estão no código. Para instalar o gateway posteriormente, o administrador pode definir novos valores compartilhados em ambos os serviços antes de gerar links/agendar publicações. Não é necessário alterar a chave de criptografia de tokens.

`SITE_SERVICE_TOKEN` deve ser obtido pelo acesso de serviço suportado pela hospedagem privada. É aceito como `OAI-Sites-Authorization: Bearer …` e não deve ser colocado em prompts de tarefas, código ou navegador. O gateway envia também `Authorization: Bearer CRON_SECRET` apenas ao endpoint de execução.

A configuração contém `* * * * *`: execução a cada minuto, mesmo com navegador e dispositivos desligados. Configure o `PUBLIC_MEDIA_BASE_URL` no aplicativo principal para a URL HTTPS retornada pelo deploy do gateway. Publique a configuração atualizada e espere o primeiro heartbeat ou acione o Cron por uma execução de teste autorizada. O painel Configurações deve mostrar agendador e entrega de mídia ativos.

O gateway `/health` verifica apenas que o processo responde; não prova que a autenticação com o aplicativo principal funciona. Faça os testes abaixo antes de liberar o agendamento a usuários.

## 3. IA

Configure uma chave OpenAI com faturamento ativo como `OPENAI_API_KEY` no servidor. Use o gerenciador de segredos, nunca Git. `OPENAI_MODEL` é opcional, padrão `gpt-4.1-mini`. O editor envia até quatro quadros JPEG do vídeo e o contexto fornecido para `/v1/responses`. O usuário deve revisar todos os textos. A aplicação não transcreve áudio automaticamente.

## 4. Validação com uma conta real

1. Autorize um perfil profissional de teste e confirme nome, avatar, biografia e contagens.
2. Sincronize o perfil e abra a aba No Instagram para comparar o conteúdo existente com o aplicativo nativo.
3. Consulte o alcance e confira a permissão de insights se a Meta responder com erro.
4. Envie um MP4 curto que você tenha direito de publicar. Recomendado: H.264/AAC, 9:16, 1080×1920. A validação definitiva do formato é feita pela Meta; o aplicativo aceita MP4/MOV até 95 MB.
5. Use um link assinado de mídia em uma chamada sem cookies para verificar o download/range e confirme expiração e assinatura inválida retornando 403.
6. Publique um Reel de teste com primeiro comentário; confira mídia, legenda, hashtags e comentário no Instagram. A fixação é manual.
7. Agende outro conteúdo com alguns minutos de antecedência. Feche o navegador e confira execução, status, horário e eventos do Cron.
8. Revogue a autorização na Meta e confirme o erro de reconexão. Teste novamente após reconectar.
9. Verifique concorrência e falhas de rede em ambiente de homologação antes de disponibilizar a clientes.

Os testes automatizados incluídos verificam o comportamento interno usando fixtures isoladas e rede substituída. Eles não certificam que sua conta ou seu aplicativo Meta têm as permissões necessárias. Nenhum post foi enviado ao seu Instagram durante o desenvolvimento.

## 5. Antes de comercializar

Defina controlador e contato LGPD, retenção e exclusão integral, contratos e política de privacidade, domínio, backups/restauração, alertas de Cron parado, orçamento de serviços, limites por plano, auditoria e monitoramento de token/permissões. Acrescente cobrança e times se fizerem parte do modelo comercial. O código desta entrega é uma base funcional; esses itens exigem decisões e operação do negócio.
