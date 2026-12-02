# Arquitetura e operação

## Componentes

O frontend chama somente a API da mesma origem. A hospedagem privada valida a identidade e injeta um ID estável no servidor. Cada operação autoriza o dono do perfil, arquivo ou publicação. Não há credencial Meta nem OpenAI no JavaScript do navegador.

A API usa Worker ES Modules, D1 para dados relacionais e R2 para vídeo. O frontend é JavaScript sem dependências e o build incorpora HTML/CSS/JS no Worker. O repositório e os artefatos de publicação são versionados juntos.

O gateway público tem duas funções: servir links temporários assinados e chamar o executor a cada minuto. Ele autentica as chamadas ao app privado com um token de serviço fornecido pela hospedagem. Os links assinados de vídeos são capacidades temporárias, válidas por até 24 horas; qualquer pessoa que tenha o link completo consegue acessar o vídeo durante esse período. Não inclua informação sensível nos nomes de arquivo. As chaves são UUIDs, sem o nome original.

## Fila

Estados locais:

`draft` → `scheduled` → `processing` → `publishing` → `published`

Estados de exceção: `failed`, `needs_review`, `cancelled`.

O relógio de publicação é armazenado em milissegundos UTC com o fuso editorial separado. O calendário usa America/Bahia. A escolha de outros fusos é convertida explicitamente ao salvar, com rejeição de horários inexistentes.

Cada execução:

1. Registra heartbeat e remove states OAuth expirados.
2. Detecta `publishing` sem confirmação após expiração do lease e marca conferência.
3. Renova até dois tokens válidos por execução que expiram em até 14 dias e têm mais de 24 horas desde a última renovação.
4. Busca até oito jobs vencidos, processa-os em paralelo e faz claim atômico com `UPDATE … WHERE status … AND lease_until < now RETURNING *`.
5. Verifica quota e cria contêiner de Reel, salvando seu ID antes de publicar.
6. Em outra execução, consulta processamento. `IN_PROGRESS` aguarda novo tick; `FINISHED` permite publicar.
7. Persiste `publishing` antes de chamar `media_publish`. Uma resposta sem confirmação leva a `needs_review`, sem novo envio automático.
8. Depois de confirmar a mídia publicada, faz claim do comentário. Respostas incertas também exigem conferência manual.

Não existe garantia de “exactly once” entre uma API externa e o banco local sem idempotência transacional do provedor. A estratégia prefere pausar um resultado incerto a arriscar uma segunda publicação. É possível que um conteúdo tenha sido publicado na Meta, mas seu status local precise ser conferido após uma falha. A interface informa isso.

Falhas antes da publicação têm backoff exponencial e no máximo cinco tentativas. Falhas de comentário não revertem o Reel já publicado. Estados de comentário `sending` abandonados são detectados na execução seguinte. A revisão é feita no Instagram; a versão atual não tem um botão de reconciliação automática de resultados incertos.

## Limites e capacidade

- Até oito publicações processadas por tick. Cada Reel normalmente precisa de ao menos dois ticks e do tempo de processamento Meta. Não é prometida precisão de segundos.
- Até 95 MB por vídeo e 2 GB de acervo por usuário nesta versão.
- Múltiplos vídeos geram Reels separados com o mesmo texto/horário inicial. Não são carrosséis.
- Lista de até 500 publicações locais e 100 arquivos/eventos por consulta. Grandes operações exigem paginação adicional e um executor em fila dedicado.
- Feed Meta paginado, 50 mídias por página.
- Insights disponíveis: alcance diário dos últimos 30 dias. Os números dependem de conta, permissões e disponibilidade da Meta.
- O endpoint de quota é consultado antes da criação do contêiner. A Meta é a autoridade final sobre limites e formatos.
- Mudanças em posts locais só são permitidas antes do processamento. Contêiner já criado exige cancelar e criar um envio novo. Posts publicados devem ser administrados no aplicativo nativo.
- A desconexão apaga o token local, desativa a conta e cancela rascunhos/agendamentos pendentes. Não apaga o histórico nem revoga automaticamente o consentimento global na Meta.
- A política de retenção e o fluxo administrativo para exclusão integral precisam ser definidos pelo operador antes de uso comercial.

## Segurança

OAuth com nonce HttpOnly/Secure/SameSite=Lax, state aleatório armazenado em hash, vínculo ao dono, expiração de dez minutos e consumo único. Token Meta criptografado com AES-256-GCM, IV aleatório de 96 bits por operação. A criptografia autenticada detecta adulteração. Trocas de token ocorrem somente no servidor.

Mutações da interface exigem Origin da própria aplicação e cabeçalho customizado. O endpoint de agendamento exige segredo de serviço independente. A entrega de vídeo exige assinatura HMAC-SHA256 com chave e expiração. O escopo dos segredos do gateway não permite ler perfis/tokens pela API do usuário.

Conteúdo externo e sugestões de IA são escapados ao renderizar. URLs de mídia externa precisam usar HTTPS. O frontend não interpreta HTML vindo da Meta ou da IA. Cabeçalhos incluem CSP, nosniff, Referrer-Policy e restrições de recursos. CSP permite scripts inline porque o bundle é incorporado; um lançamento comercial deve adotar hashes/nonces.

O serviço público deve ser operado com alertas, limites de requisição e proteção de abuso da plataforma. O aplicativo não implementa um WAF próprio. Não se deve expor diretamente o Worker principal em outra infraestrutura que aceite cabeçalhos de identidade arbitrários; sua autenticação depende do dispatch confiável da hospedagem.
