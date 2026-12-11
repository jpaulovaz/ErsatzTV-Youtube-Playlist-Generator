# ErsatzTV YouTube Downloader 5.0.1

Aplicativo Node.js para descobrir conteúdo do YouTube, manter uma fila persistente de downloads locais e entregar mídia pronta ao ErsatzTV.

A **v5.0.1** mantém a experiência visual da v5 e corrige a integração com o yt-dlp atual, incluindo runtime JavaScript/EJS e o fluxo de cookies do YouTube. O sistema usa uma identidade escura com a paleta em arco-íris nas ações principais, hierarquia mais compacta, ajuda contextual `?`, detalhes técnicos sob demanda e estados vazios/descritivos. Processos demorados passam a aparecer em uma **Atividade global persistente**, visível no rodapé e em **Sistema → Atividade**, com percentual somente quando o backend realmente consegue medi-lo.

O antigo Gerenciador de Legendas passa a ser um **Estúdio de legendas** de duas colunas: acervo à esquerda e vídeo/legendas à direita. O player permanece estável enquanto o usuário percorre o acervo; extração embutida agora é executada como job assíncrono com progresso real do FFmpeg, e a integração Bazarr foi simplificada para busca/seleção orientada a pessoas leigas. Os motores existentes de streaming, aceleração por hardware, Gemini, OCR, remux, waveform, espectrograma e sincronização continuam preservados.

## Experiência v5

A navegação principal foi organizada por intenção:

- **Principal** — Visão geral, Adicionar vídeos e Downloads;
- **Organização** — Bibliotecas e Canais;
- **Programação** — Scripted Schedules;
- **Ferramentas** — Recuperar acervo e Gerenciar legendas;
- **Sistema** — Configurações, Atividade, Logs e Ajuda.

A **Visão geral** funciona como painel de decisão. A v5 acrescenta um **rodapé de Atividade** que acompanha tarefas demoradas em qualquer tela, além do histórico em Sistema → Atividade. Downloads destaca fila/erros primeiro; Bibliotecas e Canais mostram saúde antes de configuração; Configurações usa cartões recolhíveis; e a Ajuda cobre o aplicativo inteiro sem remover a referência detalhada de Scripted Schedules.

## Arquitetura

```text
Playlist ou vídeo do YouTube
          ↓
Descoberta (YouTube Data API ou yt-dlp)
          ↓
Deduplicação por destino + videoId
          ↓
Fila persistente, um item por vez
          ↓
yt-dlp + ffmpeg/ffprobe
          ↓
MP4 / H.264 / AAC + JPG/SRT + NFO conforme o perfil da biblioteca
          ↓
Biblioteca local do ErsatzTV
```

## Principais recursos

- Uma ou mais bibliotecas, cada uma com várias fontes.
- Gerenciador **Gerenciar conteúdo** para Bibliotecas e Playlists de Canais, com pastas reais, thumbnails, pesquisa, metadata de NFO, paginação e visões de Órfãos, Quarentena e Ignorados.
- Fontes do tipo playlist e vídeo individual.
- YouTube Data API como modo preferencial, com fallback automático para `yt-dlp`.
- Fila persistente em JSON; reiniciar o aplicativo não perde os itens pendentes.
- Um download simultâneo, evitando picos de CPU, rede e disco.
- Arquivos finais padronizados em MP4, vídeo H.264 e áudio AAC.
- Resolução máxima geral ou específica por biblioteca: 360p, 480p, 720p, 1080p, 1440p e 2160p.
- Organização padrão `Biblioteca/Artista/Artista - Título.mp4`, com nome canônico de artista para evitar duplicação apenas por diferenças de maiúsculas/minúsculas.
- Modo opcional para ErsatzTV/Shows com `Biblioteca/Artista/Season 01/`, `tvshow.nfo` e NFO por episódio.
- Metadata temporal do YouTube preservada no estado (`publishedAt`/`uploadDate`, `releaseDate`, origem e ano) para novos downloads.
- NFOs novos incluem `year` + `premiered` em Movies e `aired` em episódios de Clipes musicais.
- Thumbnail do vídeo como artwork de episódio (`-thumb.jpg`) e `poster.jpg` no nível do artista/Show.
- Legendas SRT externas opcionais por biblioteca, com suporte a legendas manuais e automáticas do YouTube.
- **Estúdio de legendas em Ferramentas**: workspaces recursivos de filmes/séries externos, player com seleção de áudio e reprodução compatível para MKV, ajuste rápido, edição de texto/horários, forma de onda e mapa de frequências opcionais, ajustes avançados, versões anteriores, extração de legendas embutidas, criação de cópias editáveis, tradução Gemini, reconhecimento de legendas em imagem, criação segura de cópias de vídeo e integração opcional com Bazarr. A interface usa duas colunas (acervo + área de trabalho), prioriza linguagem simples e exibe detalhes técnicos somente quando solicitados pelo `?`. Extração, tradução, OCR, remux e outras tarefas demoradas são acompanhadas pela Atividade global.
- **Gerenciador manual de legendas** no Gerenciar conteúdo: player, preview de SRT local/YouTube/LRCLIB, busca manual, offset e histórico de até cinco versões por idioma. O filtro/listagem atual é reconciliado automaticamente após aplicar, restaurar ou excluir uma legenda, inclusive removendo imediatamente um item de **Sem legendas** após aplicação bem-sucedida. Em **Com legendas**, a origem YouTube pode ser refinada por **Enviada pelo canal** ou **Automática**, usando a proveniência persistida de cada faixa.
- **Tradução em massa de legendas com Gemini**: pré-análise por biblioteca/playlist, fonte local preservada, saída traduzida, bilíngue ou ambas no mesmo job, fila persistente com pausa/retomada/cancelamento e origem Gemini rastreável. A Visão geral acompanha o progresso global da fila.
- **Gerenciador do YouTube** independente: pesquisa pública, conexão OAuth da conta, playlists próprias, criação/inserção com fila persistente, catálogo de acervo local, recuperação de Video ID, matching assistido e adoção sem redownload por Hardlink/Copy/Move com preflight e rollback.
- Seleção múltipla de idiomas: `pt-BR`, `pt`, `en` e `es`.
- Ação **Buscar legendas ausentes** para o acervo já baixado, sem baixar novamente os vídeos.
- Deduplicação por ID do YouTube dentro de cada destino; o mesmo vídeo pode existir intencionalmente em destinos diferentes.
- Retentativas automáticas após 1, 5 e 15 minutos.
- Pausa automática quando o espaço livre fica abaixo da reserva configurada.
- Política de arquivos órfãos por Biblioteca/Playlist de Canal: excluir automaticamente, marcar como órfão ou mover para quarentena recuperável.
- Controles de pausar, retomar, cancelar, priorizar, remover, limpar a fila e tentar novamente.
- Resumo permanente da fila e listagem paginada, aberta por padrão na área Downloads; detalhes técnicos ficam recolhidos.
- Interface profissional com navegação lateral no desktop e barra móvel inferior em carrossel horizontal, com ocultação automática e reaparecimento por interação.
- Painel móvel de ações rápidas para descoberta, fila, atualização e encerramento da sessão.
- Lista de downloads convertida automaticamente em cartões no celular, sem tabela horizontal.
- Login administrativo local com senha derivada por scrypt, sessão HttpOnly, CSRF e bloqueio de tentativas.
- Scan automático da biblioteca quando a fila entra em repouso, com suporte ao header `X-Etv-Api-Key`. Reset de Playout somente por ação manual confirmada.
- Seleção de Canal do ErsatzTV por nome, carregada automaticamente por `GET /api/channels`; o número do canal fica interno.
- Integração com Smart Collections: criar nova, agregar `library_id` a uma query existente ou substituir a query.
- Validação automática da API Key do ErsatzTV por `GET /api/version`, com exibição compacta da versão conectada em Configurações.
- Área **Scripted Schedules** com vários projetos independentes, **18 tipos de módulo**, Filler opcional, motor Universal versionado e geração de Python sem edição manual de código.
- Publicação atômica dos scripts em pasta configurável, com validação, SHA-256, backup e histórico para restauração.
- Centro **Ajuda** para uso diário do aplicativo, Bibliotecas, Downloads, Canais, Adicionar vídeos, problemas comuns e referência completa de Scripted Schedules/Queries do ErsatzTV.
- Ações manuais **Excluir e ignorar**, **Reativar**, **Restaurar e manter**, quarentena e exclusão definitiva, com bloqueio persistente contra redownload quando solicitado.

## Requisitos

- Linux recomendado.
- Node.js 18 ou superior.
- `yt-dlp` atualizado.
- `ffmpeg` e `ffprobe`.
- Acesso de gravação à pasta definida em `paths.baseDir`.
- ErsatzTV acessível pela rede para scan automático e ações manuais da API.
- API Key do ErsatzTV quando a versão instalada exigir autenticação em `/api` (`X-Etv-Api-Key`).
- **Deno recomendado** para os desafios JavaScript atuais do YouTube. A aplicação deixa o yt-dlp localizar o runtime pelo `PATH` por padrão e aceita caminho explícito somente quando necessário.
- Para usar **Scripted Schedules**: Python 3 recomendado no host do aplicativo para validar o arquivo gerado; o processo do ErsatzTV precisa conseguir executar o script e gravar seu arquivo de estado.
- Opcional: uma YouTube Data API Key. Ela também alimenta a pesquisa pública do **Gerenciador do YouTube**.
- Para gerenciar playlists da própria conta: credenciais OAuth 2.0 do Google para aplicação Web, com `https://yt.johnflix.com.br/api/youtube-manager/oauth/callback` cadastrado como URI de redirecionamento autorizada.
- Para buscar letras sincronizadas no **LRCLIB**, o servidor precisa ter saída HTTPS para `https://lrclib.net`; nenhuma API key do LRCLIB é necessária.
- Opcional, para **Tradução de legendas**: uma Gemini API key (`GEMINI_API_KEY` recomendado) e saída HTTPS para `https://generativelanguage.googleapis.com`.
- Opcional: Bazarr acessível por HTTP/HTTPS e sua API Key para pesquisa/download/sincronização dentro de **Ferramentas → Gerenciar legendas**; o editor local não depende dele.
- Opcional, para **OCR de PGS/SUP**: Tesseract OCR e os pacotes de idioma desejados. O caminho padrão é `/usr/bin/tesseract` e pode ser alterado em Configurações.
- Opcional: `cookies.txt` em formato Netscape para vídeos que exigem sessão.

Exemplo de verificação:

```bash
node --version
/usr/local/bin/yt-dlp --version
/usr/bin/ffmpeg -version | head -n 1
/usr/bin/ffprobe -version | head -n 1
deno --version
```

## Instalação nova

1. Extraia o pacote completo em uma pasta permanente. O pacote de distribuição não leva uma configuração pessoal.
2. No primeiro `npm start`, o aplicativo cria automaticamente um `config/config.json` v12 com os padrões atuais. Se preferir pré-configurar caminhos antes da primeira inicialização, copie `config/config.example.json` para `config/config.json` e edite a cópia.
3. Crie o único usuário administrativo local:

```bash
npm run auth:set -- --username SEU_USUARIO
```

Quando a aplicação ficar exclusivamente atrás de um proxy reverso confiável, use `--trust-proxy` ou responda `sim` à pergunta do assistente. A senha não é gravada em texto puro.

4. Valide o projeto:

```bash
npm run verify
```

5. Inicie:

```bash
npm start
```

6. Acesse:

```text
http://ENDERECO_DO_SERVIDOR:3099
```

O projeto não usa dependências npm externas nesta versão; `npm install` não é necessário para a execução normal.

## Atualização

Use o pacote `update`, extraindo-o por cima da instalação atual. Esse pacote não contém `config/config.json`, `config/auth.json` nem o conteúdo de `data/`, portanto preserva configuração, autenticação e estado operacional.

A **v5.0.1** atualiza diretamente uma instalação **v5.0.0**. `configVersion` permanece em **12**. Esta manutenção corrige a integração atual do yt-dlp/EJS e adiciona importação segura de `cookies.txt` pela interface. Consulte [UPGRADE.md](UPGRADE.md).

## Reprodução compatível em tempo real

Em **Ferramentas → Gerenciar legendas**, a v4.2.1 prefere não criar um arquivo compatível completo antes de tocar. O fluxo é:

- **Direct Play** quando navegador, contêiner, vídeo e áudio já são adequados;
- **Direct Stream** para MKV/H.264 com áudio incompatível: o vídeo é copiado e somente o áudio é convertido para AAC enquanto a reprodução acontece;
- **Transcode em tempo real** quando o próprio vídeo precisa de conversão. Nesse caso a aplicação tenta o encoder de hardware configurado/descoberto e usa `libx264` por CPU se o teste falhar.

O player possui uma linha do tempo do filme inteiro tanto em streaming compatível quanto em reprodução direta de MP4. Ao pular para outro ponto em um stream compatível, o FFmpeg reinicia próximo daquele instante em vez de preparar todos os minutos anteriores; em MP4 direto, o navegador usa Range/seek do próprio arquivo. O **preview completo** permanece disponível como fallback manual para mídias ou conexões problemáticas.

Configurações novas (`configVersion` 12):

```json
"playback": {
  "liveCompatibilityStreaming": true,
  "hardwareAcceleration": "auto",
  "vaapiDevice": "/dev/dri/renderD128"
}
```

`hardwareAcceleration: "auto"` testa o encoder de verdade antes de usá-lo. São reconhecidos NVENC (NVIDIA), Quick Sync/QSV (Intel), VAAPI (Linux Intel/AMD), AMF (AMD) e VideoToolbox (macOS), conforme o suporte da build do FFmpeg e o acesso do processo ao dispositivo. Nenhum desses backends é obrigatório.

## Gerenciador do YouTube

A área **YouTube -> Gerenciador do YouTube** foi reorganizada inicialmente na v3.10.0 para priorizar o uso cotidiano: **escolher o destino, pesquisar e adicionar**. Recuperação de arquivos antigos, filas e OAuth continuam disponíveis, mas deixam de competir visualmente com a tarefa principal.

A interface possui quatro áreas orientadas por tarefa:

- **Adicionar vídeos** — tela inicial. Primeiro escolha uma Biblioteca/Playlist de Canal do aplicativo ou uma playlist apenas do YouTube; depois pesquise por artista, música, URL ou Video ID e use **Adicionar** no próprio resultado.
- **Atividade** — concentra fila de inserção, fila de adoção e histórico recente. Pendências aparecem também como indicador na navegação e no resumo superior.
- **Configurações** — conta Google/OAuth, quota estimada e manutenção das playlists da conta. Criar playlist fica recolhido até ser necessário.

No topo, três resumos clicáveis mostram **Conta Google**, **Atividade** e **Quota hoje**. O botão **Como funciona?** explica o fluxo básico sem exigir conhecimento da API. Ajuda contextual `?`, estados vazios com próximo passo e opções avançadas recolhidas reduzem a quantidade de controles exibidos ao mesmo tempo.

### Adicionar vídeos — fluxo principal

O seletor **Onde deseja adicionar?** prioriza destinos do próprio aplicativo que são alimentados por playlists pertencentes à conta Google conectada. O backend expõe somente referências seguras de destino e playlist; o navegador não recebe caminhos internos para executar a adição.

Quando uma Biblioteca usa mais de uma playlist YouTube, cada fonte elegível aparece de forma identificável. Playlists da conta que não alimentam nenhum destino do aplicativo continuam disponíveis no grupo **Somente no YouTube**.

O fluxo normal é:

```text
Escolher Biblioteca/Playlist de Canal
        ↓
Pesquisar por nome, URL ou Video ID
        ↓
Adicionar no próprio resultado
        ↓
Acompanhar em Atividade
        ↓
Sincronizar o destino quando a inserção terminar
        ↓
Download Manager reconhece/processa o item
```

A busca continua funcionando mesmo sem escolher um destino, mas o botão de adição só é habilitado quando a conta e o destino estiverem prontos. URLs e Video IDs diretos evitam `search.list` e consultam somente os metadados necessários. A opção de ignorar o cache fica em **Opções de pesquisa**, recolhida por padrão.

Se o destino escolhido for uma Biblioteca ou Playlist de Canal gerenciada, a tela explica qual playlist YouTube a alimenta e oferece **Sincronizar biblioteca agora** / **Sincronizar playlist agora** depois que não houver inserções pendentes para aquela fonte. Se o destino for apenas uma playlist YouTube, a interface deixa explícito que não existe vínculo automático com uma Biblioteca local.

A URL pública padrão desta instalação é:

```text
https://yt.johnflix.com.br/
```

Cadastre no projeto Google OAuth exatamente este redirect URI:

```text
https://yt.johnflix.com.br/api/youtube-manager/oauth/callback
```

O Client Secret nunca é devolvido integralmente à interface. As credenciais podem ficar em `config/youtube-account.json` (permissão 0600) ou ser fornecidas por `YOUTUBE_OAUTH_CLIENT_ID`, `YOUTUBE_OAUTH_CLIENT_SECRET` e `YOUTUBE_PUBLIC_BASE_URL`. Os tokens ficam somente no servidor em `data/youtube-account-state.json` (0600). O pacote full inclui apenas `config/youtube-account.example.json`; o arquivo real nunca é distribuído.

A partir da v4.0.3, expiração ou revogação do refresh token é tratada como **reconexão da conta Google**, não como expiração da sessão local da interface. O Gerenciador do YouTube entra no estado **Reconexão necessária**, bloqueia novas chamadas OAuth dependentes daquele token e mantém o restante do aplicativo operacional. Depois de uma nova autorização bem-sucedida, o circuit breaker é limpo automaticamente. Estados antigos que já contenham `invalid_grant` ou a mensagem equivalente também são reconhecidos sem migração.

A pesquisa pública reutiliza a YouTube Data API Key já configurada no aplicativo. Pesquisas idênticas são armazenadas em cache; uma URL/Video ID direto evita `search.list` e consulta somente os metadados do vídeo. O painel de quota é **estimativo** porque outras aplicações podem usar o mesmo projeto Google; o dia é contabilizado pelo fuso do Pacífico, compatível com o reset oficial da API.

### Atividade e filas

**Atividade** centraliza o que antes ficava espalhado entre abas. O resumo mostra inserções e adoções pendentes; abaixo ficam a **Fila de inserção**, a **Fila de adoção** e o **Histórico recente**.

A fila de playlist reconsulta **toda a playlist real no YouTube antes de inserir ou retomar**: IDs já existentes são classificados como já existentes e não consomem novo `playlistItems.insert`. Erros de quota, reconexão/autorização, playlist indisponível e falha temporária de rede/API são tratados como pausas operacionais, mantendo os itens pendentes intactos. O botão **Conferir com o YouTube** executa uma leitura autoritativa e reconcilia pendentes/histórico com a playlist real.

### Recuperar acervo local (Ferramentas)

A partir da v4.1.0 esta função fica em **Ferramentas → Recuperar acervo**. A implementação, estado, matching e adoção permanecem os mesmos. Esta área é deliberadamente secundária. Use-a quando já possuir arquivos no disco, perder a referência de um vídeo ou quiser reaproveitar mídia existente sem redownload.

A ação **Atualizar varredura** é assíncrona e mostra uma notificação persistente no canto inferior direito enquanto trabalha. O status informa fonte/pasta, arquivo atual, `processados/total`, IDs recuperados e erros; ao finalizar, métricas e catálogo são atualizados.

IDs exatos recuperados de filename, `.info.json`, NFO ou metadata embedded podem ser tratados em lote por **Validar IDs recuperados** ou individualmente por **Validar ID**. Conflito de identidade, vídeo indisponível ou diferença de duração acima de 45 segundos continuam exigindo revisão; diferenças entre 10 e 45 segundos são confirmadas com aviso.

O catálogo mantém estados independentes:

- **Identidade** — `Confirmado`, `ID recuperado`, `Sem correspondência`, etc.;
- **YouTube** — em fila, adicionado, já existente, falha ou cancelado por playlist;
- **Biblioteca** — ausente de todos os destinos, sincronizado aguardando mídia, mídia presente ou adotado.

Filtros e **Selecionar todos confirmados** atuam sobre todo o conjunto filtrado, não apenas nos itens renderizados. A barra de ações em lote aparece somente quando há seleção, reduzindo ruído visual.

As ações continuam separadas:

- **Adicionar à playlist** insere os Video IDs na playlist da conta Google escolhida;
- **Adotar na biblioteca** reutiliza mídia local em um destino gerenciado que já reconhece o Video ID.

A adoção exige preflight. Diferença de duração acima de 10 segundos gera aviso e acima de 45 segundos bloqueia. **Hardlink** é preferencial no mesmo filesystem, **Copy** preserva a origem e **Move** exige confirmação reforçada. Sidecars antigos permanecem intactos; o destino recebe NFO/artwork/metadata pelos serviços atuais e cada operação possui rollback persistente.

## Ferramentas — Gerenciar legendas

A v4.1.x permite usar o editor de legendas fora das Bibliotecas gerenciadas. Em **Ferramentas → Gerenciar legendas**, cadastre uma raiz de filmes/séries e execute **Atualizar varredura**. O scanner é recursivo por padrão, não segue links simbólicos e não move/importa a mídia. Caminhos considerados amplos (por exemplo `/`, `/mnt`, `/media` ou um mountpoint diretamente sob `/`) não são bloqueados: a interface exibe um modal de confirmação e permite continuar conscientemente.

O fluxo recomendado é:

```text
Cadastrar pasta
    ↓
Atualizar varredura
    ↓
Filtro: Não revisados
    ↓
Abrir vídeo → testar SRT no player
    ↓
Ajustar offset se necessário
    ↓
Revisado e próximo
```

A varredura inicial é leve: filesystem, vídeos e sidecars. `ffprobe` só é executado quando um item é aberto, para detectar duração e faixas embutidas. Se o navegador não conseguir reproduzir a mídia original, o mesmo serviço de prévia compatível do Gerenciar conteúdo pode criar um MP4 temporário via FFmpeg.

### Formatos

- `.srt`: editável, com preview, offset, histórico, restauração e exclusão recuperável;
- `.ass`, `.ssa`, `.vtt`, `.sub`, `.idx`, `.sup`: detectados e exibidos como **somente leitura** nesta versão;
- faixas embutidas em MKV/MP4: detectadas via FFprobe e exibidas como **somente leitura**.

Antes de salvar uma alteração, o aplicativo confere `mtime`, tamanho e SHA-256 do SRT aberto. Se Bazarr ou qualquer outro processo tiver alterado o arquivo durante a sessão, a gravação é bloqueada com `SUBTITLE_CHANGED_EXTERNALLY` e a tela pede recarga.

### Bazarr opcional

Em **Configurações → Integrações → Bazarr**, informe URL, API Key, timeout e, quando necessário, os path mappings entre o caminho visto por este aplicativo e o caminho usado pelo ambiente Bazarr/Sonarr/Radarr. A API Key é mascarada na leitura da configuração e preservada quando o campo fica vazio.

Quando um vídeo também está indexado no Bazarr, a ferramenta pode:

- pesquisar candidatos manualmente;
- exibir idioma, provider, score, release e flags;
- pedir o download de um candidato específico, preferindo SRT;
- revarrer o sidecar recebido e registrar a proveniência Bazarr;
- solicitar sincronização da legenda SRT ativa pelo Bazarr, preservando a versão anterior no histórico.

Nenhuma busca de provider é disparada durante o scan em massa. Bazarr indisponível não bloqueia scanner, player, offset, histórico nem revisão local. Para reduzir falsos positivos, o matching é feito por caminho após aplicar o path mapping, nunca apenas por título.

## Estrutura dos arquivos

Com uma biblioteca chamada `Mix_Principal`, o resultado é semelhante a:

```text
/srv/media/youtube/
├── .youtube-downloader-work/        # arquivos temporários; não é biblioteca
└── Mix_Principal/
    ├── Queen/
    │   ├── Queen - Bohemian Rhapsody.mp4
    │   ├── Queen - Bohemian Rhapsody.jpg
    │   └── Queen - Bohemian Rhapsody.nfo
    └── Outros/
        ├── Vídeo sem separador de artista.mp4
        ├── Vídeo sem separador de artista.jpg
        └── Vídeo sem separador de artista.nfo
```

O aplicativo divide o título no primeiro separador ` - ` (com espaços), preservando hífens que façam parte do artista ou da música. Quando não consegue determinar o artista, usa a pasta `Outros`. Nomes simples de artista com duas ou mais palavras totalmente em maiúsculas ou minúsculas são normalizados para capitalização legível; grafias estilizadas são preservadas.

Em caso de colisão de nome, o ID do YouTube é acrescentado ao arquivo. O índice interno continua sendo o `videoId`.

O nome da biblioteca também é sua identidade interna e define a pasta física. Renomeá-la depois que a fila já possui itens é tratado como a criação de outra biblioteca; não use uma simples renomeação para mover arquivos existentes. Mudanças de `paths.baseDir` também devem ser feitas com a fila parada e com migração planejada dos arquivos e do estado.

## Gerenciar conteúdo e gerenciamento do acervo

Em **Bibliotecas -> Conteúdo -> Gerenciar conteúdo**, a tela de configuração dá lugar temporariamente ao gerenciador do acervo. Playlists selecionadas dentro de **Canais** usam o mesmo navegador e as mesmas ações; não existe uma segunda implementação paralela.

A visão **Conteúdo** preserva a navegação derivada do caminho real de cada vídeo:

```text
Clipes musicais: Artista -> Season 01 -> vídeos
Filmes:          Artista -> pasta do filme -> vídeo
Genérico:         Artista -> vídeos
```

A listagem usa o estado persistente para identidade, duração, tamanho, Video ID e localização, mas **prefere o NFO existente** para título, artista do Show, temporada/episódio e data quando esses campos estiverem presentes. Assim, correções manuais de NFO continuam aparecendo sem que o navegador regrave o arquivo.

O seletor **Exibir** também permite abrir **Sem legendas**, **Com legendas**, **Órfãos**, **Quarentena** e **Ignorados**. **Sem legendas** mostra somente vídeos ativos sem faixa registrada. **Com legendas** habilita ao lado o filtro **Origem da legenda**, com **Todas as origens**, **YouTube**, **LRCLIB** e **Arquivo local / origem não registrada**; um vídeo com faixas de origens diferentes pode aparecer em mais de uma origem. Quarentena e Ignorados permanecem visíveis mesmo quando o item não faz mais parte da árvore ativa da biblioteca. Ações disponíveis dependem do estado: **Excluir e ignorar**, **Reativar**, **Restaurar e manter**, **Enviar para quarentena** e **Excluir definitivamente**. A quarentena aceita seleção múltipla para restauração/exclusão.

A pesquisa continua aceitando título, artista, `SxxExx`, Video ID e caminho relativo. Os cards são paginados e thumbnails usam `loading=lazy`. O painel de detalhes mostra somente informações seguras e caminhos **relativos**. Caminhos absolutos do servidor não são enviados ao navegador; thumbnails/posters ativos e de quarentena são resolvidos internamente e validados contra suas raízes permitidas.

## Canais

A área **Canais** é separada de **Bibliotecas**. O fluxo começa por **Adicionar canal → Analisar**. A análise apenas identifica o canal, fontes globais e playlists; ela não cria downloads.

Fontes disponíveis:

- Todos os uploads;
- Vídeos;
- Shorts;
- Transmissões finalizadas;
- playlists públicas, listadas individualmente por nome.

As fontes globais usam o perfil Genérico. Playlists selecionadas podem usar os mesmos três perfis de mídia de Bibliotecas e podem ter `Library ID`, **Canal no ErsatzTV** selecionado por nome, resolução, cookies e legendas próprios. Uma playlist é tratada como unidade editorial completa, inclusive quando contém vídeos publicados por outros canais.

A identidade persistente é baseada em `channelId`, `playlistId` e `destinationId`. Renomes no YouTube atualizam o nome exibido, mas não movem automaticamente a pasta física. Cada Playlist selecionada recebe sua própria política de órfãos e o mesmo **Gerenciar conteúdo** das Bibliotecas. As fontes globais do Canal (Todos os uploads, Vídeos, Shorts e Transmissões) permanecem fora dessa política configurável nesta versão.

Por padrão, os arquivos de Canais ficam abaixo de `paths.channelsBaseDir`:

```text
/srv/media/youtube-channels/
└── Canal/
    ├── Uploads/
    ├── Videos/
    ├── Shorts/
    ├── Streams/
    └── Playlists/
        ├── Playlist A/
        └── Playlist B/
```

O intervalo automático de Canais é configurado separadamente em `channelScheduler`. O worker/fila de downloads continua sendo único para Bibliotecas e Canais.

## Configuração no ErsatzTV

Para cada biblioteca do aplicativo, adicione ao ErsatzTV a pasta correspondente, por exemplo:

```text
/srv/media/youtube/Mix_Principal
```

Use o tipo local conforme o perfil escolhido no aplicativo:

- **Genérico**: estrutura simples; use o tipo que fizer sentido no seu fluxo, normalmente `Other Videos`.
- **Show / vídeo completo (Filmes)**: `Movies`.
- **Clipes musicais (Seriados)**: `Shows`.

Aponte o `Library ID` do aplicativo para a biblioteca local que deve receber o scan. Quando a conexão com o ErsatzTV estiver disponível, o campo **Canal no ErsatzTV** lista os canais por nome e guarda internamente o número necessário ao **Reset Playout**.

Na API do ErsatzTV v26.10.0, o aplicativo usa:

- `GET /api/version` para validar URL/API Key e mostrar a versão conectada;
- `GET /api/channels` para listar canais e mostrar seus nomes;
- `POST /api/libraries/{id}/scan` para scan da biblioteca;
- `POST /api/maintenance/empty_trash` para esvaziar a lixeira global;
- `POST /api/channels/{channelNumber}/playout/reset` para reset manual do Playout;
- `GET /api/collections/smart`, `POST /api/collections/smart/new` e `PUT /api/collections/smart/update` para Smart Collections.

Com `Library ID` preenchida, o formulário libera **Smart Collection**. É possível criar uma nova coleção com `library_id:<ID>`, agregar esse filtro à query atual ou substituir a query existente. A opção de exclusão de Smart Collection permanece fora do aplicativo. A última Smart Collection utilizada com sucesso fica armazenada por `Library ID` e aparece ao lado do seletor.

Preencha também **Configurações → ErsatzTV → API Key do ErsatzTV** quando a instalação proteger as rotas `/api`. Com URL e chave preenchidas, a tela consulta `GET /api/version` automaticamente e mostra a versão conectada ou um estado curto de falha. O aplicativo envia a chave como `X-Etv-Api-Key`.

## Scripted Schedules

A área **Scripted Schedules** é independente do downloader. Cada projeto representa um arquivo `.py` que pode ser usado por um ou mais Playouts com a mesma programação. O aplicativo salva a configuração estruturada e gera o Python a partir do **Universal v1.3.1**, único motor suportado pela v4.0.0.

O editor é dividido em **Geral**, **Recursos**, **Programação**, **Revisão** e **Publicar**. Em Recursos, a ordem visual prioriza o fluxo mais comum: **Grupos de Graphics -> Presentation Profiles -> Sources -> Scripted Playlists**. O pre-roll do Presentation Profile é opcional e pode ser selecionado depois que a Scripted Playlist existir. Em Programação, o **Filler** aparece antes dos módulos porque ele é usado pelo Pad To Nearest Minute. O botão **Adicionar módulo** abre um modal com a lista de nomes à esquerda; ao selecionar um módulo, o painel direito mostra a descrição curta e as combinações sugeridas. O valor **Nenhum** nos seletores de Presentation é interno e sempre vazio; ele não aparece como perfil editável.

A **Source define o conteúdo**, não mais a ordem em que ele será percorrido. Para os tipos compatíveis com ordenação do Scripted Schedule — Smart Collection, Collection, Multi Collection, Search e Show — cada uso na Programação, no Filler, em Scripted Playlists ou como Fallback escolhe **Chronological** ou **Shuffle**. Se a mesma Source for usada com as duas ordens, o gerador registra automaticamente duas Sources internas no `.py`, uma para cada ordem, sem duplicar o cadastro na interface. **Random** e **Shuffle In Order** não são oferecidos porque a API de Scripted Schedule usada pelo projeto não suporta esses modos. Marathon continua com suas próprias opções internas de agrupamento/ordem.

Módulos disponíveis na v4.0.0:

- **Rotação por tempo**: alterna Sources por blocos de minutos.
- **Rotação por quantidade**: alterna depois de X itens.
- **Rotação por peso**: escolhe Sources por proporção.
- **Bloco contínuo por horário**: uma Source vira a programação-base a partir de um horário, sem horário de término; eventos entram no meio e depois a base volta.
- **Inserções após X itens**: exemplo 4 músicas -> 1 vinheta -> repete.
- **Encaixar até o próximo evento**: tenta ocupar o espaço disponível antes do próximo horário com itens que caibam sem corte.
- **Horário fixo · quantidade**.
- **Horário fixo · duração**.
- **Horário fixo · todos os itens**.
- **Faixa de horário · fonte única**.
- **Faixa de horário · rotação**.
- **Sequência programada**.
- **Repetição por intervalo**.
- **Escolha entre fontes**.
- **Relógio de programação**: posições repetidas em um ciclo, como :00, :15, :30 e :45.
- **Programação especial temporária**: uma Source assume entre duas datas/horas e depois a grade normal volta.
- **Evento em data específica**.
- **Janela offline**.

Cada item principal desses módulos possui **Duplicar item** na área de ações. A cópia é inserida imediatamente depois do original e já abre para edição. Todos os campos são clonados, inclusive estruturas internas complexas; somente o ID é ajustado automaticamente quando necessário (`_copy`, `_copy_2`, ...) e o **Nome opcional** recebe **(cópia)**. O horário não é alterado automaticamente, permitindo usar a duplicação tanto para repetir o mesmo bloco em outro horário quanto para manter horário/filtros e trocar apenas a Source ou outra configuração.

O **Filler** permanece separado dos módulos e é opcional. O **Tipo de Filler** pode ser escolhido entre Post-roll, Pre-roll, Mid-roll e Nenhum. **Post-roll** é o padrão e a opção recomendada para preencher lacunas e para o Pad. Programações de fundo como rotações, Bloco contínuo e Inserções após X itens são alternativas de programação-base; o validador avisa quando várias bases são configuradas ao mesmo tempo. Eventos fixos podem ser colocados por cima da base usando prioridade e horários.

Em **Reprodução avançada**, **Título customizado** possui dois modos. Com **Agrupar itens no EPG usando este título** desligado, o aplicativo continua enviando `customTitle` para cada operação de conteúdo e cada item permanece uma entrada separada no guia. Com a opção ligada, o gerador não envia `customTitle` por item: ele converte a configuração para o agrupamento nativo do ErsatzTV (`epg_group`, `epg_title` e `epg_advance`), criando uma única entrada de EPG para o bloco. O campo só pode ser agrupado quando há um título preenchido. O agrupamento de **Presentation Profiles -> Agrupar no EPG** continua existindo como mecanismo independente; quando o agrupamento do Título customizado está ligado no próprio bloco, o título desse bloco é o que deve nomear o grupo.

Os filtros de dias e datas também suportam **recorrência avançada**, incluindo primeira/segunda/terceira/quarta/última ocorrência de um dia da semana no mês e repetição a cada N dias.

Os eventos com horário marcado compatíveis com o Universal v1.3.1 têm a opção **Se o conteúdo passar do horário**. Em **Usar o horário mais próximo**, o motor consulta a duração do próximo item antes de iniciá-lo. Se esse item ultrapassaria o evento, compara quanto o evento teria de ser adiantado com quanto ele ficaria atrasado; o menor desvio vence, desde que o adiantamento não ultrapasse **Pode adiantar até**, cujo valor inicial é 40 minutos. Em **Esperar o conteúdo terminar**, o comportamento continua permitindo que o item em andamento termine antes de liberar o evento. Quando o próximo item ainda cabe antes do evento, o motor toca apenas esse item e reavalia a fronteira depois. O Universal também considera um pre-roll simples na estimativa quando a Scripted Playlist do pre-roll pode ser medida com segurança.

**Trim** e **Deixar o vídeo terminar** passam a ser mutuamente exclusivos. Se Trim estiver ligado, o gerador e o motor forçam `allow_overrun=false`, evitando pedir ao ErsatzTV ao mesmo tempo para cortar e para deixar ultrapassar o limite.

**Pad To Nearest Minute** pode ser habilitado nos módulos que o motor consegue executar **item por item**. Depois de cada item, o Filler completa até a próxima marca de 5, 10, 15 ou 30 minutos. Exemplo: filme termina 10:07 -> Filler até 10:15 -> próximo filme. Se existir um evento marcado para 10:10, o Pad termina em 10:10; as regras normais de prioridade do projeto continuam valendo.

A API de Scripted Schedule do ErsatzTV Legacy v26.10.0 oferece controle item a item para operações de **Quantidade**. Já **Duração**, **Todos os itens** e preenchimentos de **faixa de horário** são operações inteiras; não existe um ponto seguro para inserir Filler entre os itens sem mudar o significado dessas funções. Por isso o campo de Pad não aparece nesses casos. Em módulos com modo variável, ele aparece somente em **Quantidade**; em Sequência, somente quando os passos de conteúdo não usam Duração nem Todos os itens. O Filler não recebe Pad porque ele próprio é o conteúdo usado pelo alinhamento.

A pasta de saída é configurada na própria área. Projetos novos e duplicados ficam como rascunho sem identidade de arquivo definitiva. Na **primeira publicação**, o aplicativo usa o nome atual da configuração para criar o nome do `.py`, gera o `state_key` a partir desse nome e do canal escolhido, valida as referências, gera o script de forma determinística, tenta executar `python3 <script> --validate-config`, publica de forma atômica e registra hash/histórico. Depois dessa primeira publicação, arquivo e `state_key` permanecem estáveis para não quebrar um Playout já configurado.

Ao duplicar um Scripted Schedule, Recursos, Programação e opções são copiados, mas o vínculo com o canal original não é levado para a cópia. Renomeie a configuração, escolha o novo canal e publique; só então o caminho e o `state_key` passam a aparecer no Assistente de vínculo. O primeiro cadastro do caminho do Scripted Schedule no Playout continua manual, porque a API pública da v26.10.0 não expõe esse cadastro.

**Reset Playout** é uma ação separada e destrutiva. Publicar um script nunca dispara reset automaticamente.

A opção lateral **Ajuda** possui explicações simples de Recursos, Queries, todos os módulos, combinações sugeridas, publicação e termos técnicos. A aba **Queries** organiza os campos oficiais por assunto (identidade, classificação, créditos, séries, música, idiomas, datas e características técnicas), indica em quais tipos de mídia cada campo é aceito e mostra exemplos com `AND`, `OR`, `NOT`, `*`, aspas e intervalos. Os `?` contextuais continuam disponíveis diretamente ao lado dos campos; a ajuda da Source Search aponta para essa aba completa. Em **Variáveis dos Graphics**, a Ajuda deixa claro que não existe uma lista fixa: a chave deve ser a mesma usada pelo YAML/Scriban. Dados que o ErsatzTV já fornece ao Graphics, como `MediaItem_Title`, `MediaItem_Artist`, `MediaItem_Path` e `MediaItem_Duration`, são usados diretamente no YAML e não precisam ser cadastrados como variáveis personalizadas. Para os próprios Graphics Elements, use caminhos relativos como `image/watermark.yml`; uma barra inicial em `/image/watermark.yml` é normalizada automaticamente.

Os dados do builder ficam em `data/scripted-schedules/` e não alteram o `configVersion` principal da aplicação.

## Descoberta e fila

`Buscar novidades` não baixa tudo ao mesmo tempo. A descoberta atualiza o índice e acrescenta somente itens desconhecidos à fila.

Estados principais:

- `pending`: aguardando a vez ou uma retentativa;
- `downloading`: download/processamento em andamento;
- `completed`: arquivo local validado;
- `failed`: esgotou as tentativas automáticas;
- `cancelled`: cancelado pelo operador;
- `orphaned`: não está mais nas fontes atuais, mas foi preservado;
- `removed`: retirado manualmente da fila e suprimido até uma ação de retry.

Ao reiniciar o aplicativo, um item que estava em `downloading` volta para `pending`. Arquivos temporários ficam em `.youtube-downloader-work` e não são apresentados ao ErsatzTV como itens concluídos.

### Limpar uma fila criada por engano

A ação `Limpar fila` pode atuar sobre todas as bibliotecas ou apenas uma. Ela:

- preserva todos os vídeos concluídos e seus arquivos locais;
- opcionalmente encerra o download atual;
- remove da fila ativa itens pendentes, falhos, cancelados e órfãos sem arquivo concluído;
- mantém esses itens como `removed` e `suppressed`, evitando que a mesma descoberta os recoloque automaticamente.

Antes da próxima busca, remova ou corrija a URL da playlist errada. Um item suprimido ainda pode ser reativado individualmente com `Tentar novamente`. A listagem detalhada da fila inicia fechada e carrega os itens em páginas de 100 registros.

## Legendas por biblioteca

As legendas são configuradas individualmente em **Bibliotecas**. Para bibliotecas existentes, o recurso permanece **desativado por padrão** até ser habilitado explicitamente.

Quando ativado, o aplicativo pode buscar:

- legendas publicadas pelo canal/criador;
- legendas automáticas geradas pelo YouTube;
- um ou mais dos idiomas `pt-BR`, `pt`, `en` e `es`;
- sempre em arquivo externo `.srt`.

Os arquivos usam o mesmo nome-base do vídeo, por exemplo:

```text
Artista - Musica.mp4
Artista - Musica.pt-BR.srt
Artista - Musica.en.srt
```

Para vídeos novos, a busca de legendas entra no fluxo automaticamente depois que o MP4 é concluído. A ausência de legenda não transforma o download do vídeo em falha. Se houver uma falha temporária no `yt-dlp`, o vídeo permanece `completed` e a legenda recebe retentativas independentes.

Para o acervo existente, habilite as legendas na biblioteca, selecione os idiomas e clique em **Buscar legendas ausentes**. O aplicativo verifica apenas os vídeos concluídos, não baixa o MP4 novamente e, quando novos SRT forem adicionados, dispara **um único scan da biblioteca no ErsatzTV ao final da operação**.

O `yt-dlp` usa `--write-subs`, `--write-auto-subs` quando habilitado, `--sub-langs` para os idiomas selecionados e `--convert-subs srt`. O aplicativo preserva SRT já existentes e busca somente os idiomas selecionados que ainda estiverem ausentes.

## Gerenciador manual de legendas e player

Em **Gerenciar conteúdo**, abra um item e use **Gerenciar legendas**. Quando existe mídia local, **Abrir player** inicia a mesma área já focada na reprodução. O gerenciador é compartilhado por Bibliotecas e Playlists selecionadas em Canais.

O fluxo é deliberadamente seguro:

1. pesquisar ou selecionar uma faixa;
2. **Testar no player** sem alterar o SRT ativo;
3. ajustar o offset temporariamente, se necessário;
4. somente **Aplicar** ou **Salvar ajuste** grava uma alteração definitiva.

As legendas `.srt` já presentes ao lado do vídeo também podem ser testadas no player. Isso inclui arquivos baixados por versões anteriores do fluxo do YouTube. Quando a origem histórica não foi registrada, a interface mostra **Arquivo local · origem não registrada**; novos downloads automáticos do YouTube podem ser identificados como **YouTube · tipo não identificado**, enquanto faixas escolhidas pelo novo gerenciador registram corretamente se eram enviadas pelo canal ou automáticas.

### YouTube

Escolha primeiro o **Idioma desejado** entre **Português (Brasil)** (`pt-BR`), **English** (`en`) e **Español** (`es`). Em seguida, **Consultar faixas do YouTube** lista somente as faixas compatíveis com essa escolha, distinguindo legendas publicadas pelo canal e automáticas. A consulta pode ser feita mesmo quando a mídia local não está disponível, mas **Testar no player** requer o vídeo local e **Aplicar** requer um item ativo gravável. O sidecar salvo usa sempre o código selecionado (`.pt-BR.srt`, `.en.srt` ou `.es.srt`), evitando persistência acidental como `und`.

### LRCLIB para Clipes musicais

O provider LRCLIB aparece somente para o perfil **Clipes musicais**. Artista, música e álbum são preenchidos com os metadados conhecidos, mas permanecem editáveis; **Restaurar dados originais** desfaz correções feitas apenas para uma busca. Os candidatos mostram dados de faixa, duração, diferença em relação ao vídeo e uma indicação local de correspondência.

A aplicação usa apenas resultados com letra sincronizada. Resultados instrumentais ou sem timestamps podem ser exibidos como informação, mas não são aplicáveis. Nenhum resultado é escolhido automaticamente.

### Offset e histórico

O preview permite adiantar ou atrasar a faixa em passos de 100 ms ou 1 s, além de um valor exato. O offset do preview não altera arquivo algum. **Salvar ajuste** reescreve os timestamps do SRT ativo e guarda a versão anterior antes da alteração.

Ao substituir, ajustar, restaurar ou **excluir** uma legenda, o gerenciador mantém até **cinco versões anteriores por idioma** em `data/subtitle-history/`. **Excluir legenda** remove o SRT ativo, mas guarda uma cópia no histórico quando possível; a ação **Restaurar** pode recriar a faixa depois.

### Player e compatibilidade

O player transmite a mídia local por uma rota autenticada com suporte a HTTP Range, portanto seek não exige carregar o arquivo inteiro. As cues de preview são entregues ao player sem expor caminhos arbitrários do filesystem. Ao fechar o Gerenciador de Legendas ou os detalhes do conteúdo, a reprodução é pausada e a fonte do player é descarregada para impedir áudio em segundo plano. Se o navegador não reproduzir diretamente o codec do arquivo, a interface oferece **Criar prévia compatível**, gerada temporariamente por ffmpeg; essa prévia não substitui a mídia da biblioteca e é limpa automaticamente. O layout do Gerenciar conteúdo e do gerenciador adapta player, ações, busca, resultados e controles de offset para telas estreitas.

O gerenciador grava seu próprio estado em `data/subtitle-manager-state.json` (versão 1). Esse arquivo armazena proveniência, offset aplicado e referências de histórico; ele não substitui `download-state.json`.

## Tradução em massa de legendas

Em **Gerenciar conteúdo**, use **Traduzir legendas** no nível da Biblioteca ou Playlist de Canal. A função traduz somente arquivos SRT já existentes e ativos; ela não procura legendas nem altera sincronismo. O arquivo-fonte nunca é modificado e os timestamps do resultado precisam ser idênticos aos da fonte.

O fluxo recomendado é:

1. selecione a **Legenda-fonte** realmente presente no acervo, normalmente `en`;
2. escolha o destino entre **Português (Brasil)**, **English** e **Español**;
3. escolha **Somente traduzida**, **Somente bilíngue** ou **Traduzida + bilíngue**;
4. escolha **Resultado filtrado atual** ou **Toda a biblioteca / playlist**;
5. para destino já existente, mantenha **Ignorar** ou use **Substituir com histórico**;
6. execute **Pré-analisar** para ver separadamente traduções e bilíngues existentes/a gerar, fontes ausentes, SRTs inválidos, cues e estimativa de tokens;
7. confirme **Iniciar tradução**.

Quando as duas saídas são solicitadas, o texto é traduzido **uma única vez**; o mesmo mapa de cues validado gera os dois arquivos, sem dobrar chamadas ao Gemini. A convenção de sidecars é:

```text
Musica.en.srt       -> original em inglês
Musica.pt-BR.srt    -> somente tradução em Português (Brasil)
Musica.srt          -> bilíngue (original + tradução), idioma ErsatzTV: und
```

No modo bilíngue, cada cue mantém o original acima e a tradução abaixo. A partir da v4.0.2, quebras internas de linha dentro do original ou da tradução são compactadas localmente para que cada lado ocupe **uma única linha**; a faixa bilíngue fica, portanto, com no máximo uma linha de original + uma linha de tradução por cue. Essa compactação não usa IA adicional, não altera timestamps e não modifica a saída somente traduzida. O Gerenciador de Legendas identifica `Musica.srt` como **Bilíngue**, registra `sourceLanguage`, `targetLanguage` e `ersatzTvLanguage=und`, e permite preview, exclusão, histórico e restauração normalmente. A convenção sem sufixo é reservada pelo aplicativo para a faixa bilíngue.

A fila de tradução é independente da fila de downloads. Ela pode ser pausada, retomada e ter pendentes cancelados; seu estado fica em `data/subtitle-translation-state.json` (versão 1) e checkpoints em `data/subtitle-translation-jobs/`. Após restart, trabalho que estava em execução volta de forma retomável; resultados parciais nunca são publicados como SRT final. A **Visão geral** exibe o estado da fila, item atual, concluídas, aguardando, falhas e ignoradas, com ação rápida de pausar/retomar e atalho para **Gerenciar conteúdo**.

Se uma instalação v3.7.0 já tiver criado uma faixa bilíngue em `.pt-BR.srt`, ela é preservada. Para adotar a nova convenção e manter as duas variantes, execute um novo job com **Traduzida + bilíngue** e **Substituir com histórico**: a `.pt-BR.srt` passa a ser a tradução pura e a bilíngue é criada como `.srt`.

Cada tradução concluída é registrada no Gerenciador de Legendas com origem **Gemini**, modelo, idioma-fonte, idioma-alvo, modo de saída e SHA-256 do SRT de origem. Se a fonte for substituída depois, a faixa pode aparecer como **Tradução desatualizada**. Ela continua testável no player e usa as mesmas ações de excluir/restaurar/histórico.

### Configuração do Gemini

A configuração fica separada do `config.json`. Prefira definir a chave no ambiente:

```bash
export GEMINI_API_KEY="SUA_CHAVE"
```

Alternativamente, a chave pode ser salva pela seção **Configurações -> Tradução de legendas**, em `config/subtitle-translation.json`, com permissões restritas. O arquivo real não faz parte dos pacotes de distribuição; somente `config/subtitle-translation.example.json` é distribuído. A UI nunca devolve a chave completa ao navegador.

O modelo é configurável. **Atualizar modelos** consulta os modelos compatíveis com `generateContent`, e **Testar conexão** valida chave/modelo antes de iniciar uma operação em massa. O padrão de lote é 300 cues e a concorrência inicial é 1. Erros 429/5xx/timeout usam retry/backoff; respostas estruturais inválidas fazem o lote ser reduzido, sem publicar arquivo incompleto.

O texto dos cues é enviado ao Google Gemini para tradução. Timestamps não são enviados ao modelo e permanecem sob controle local.

## Perfis de mídia

O perfil é escolhido diretamente na biblioteca. Não existem switches separados de Movie/Show.

### Genérico

Mantém o layout simples:

```text
Biblioteca/
└── Artista/
    ├── Artista - Titulo.mp4
    ├── Artista - Titulo.jpg
    ├── Artista - Titulo.nfo
    └── Artista - Titulo.pt-BR.srt
```

O NFO grava título, plot, `uniqueid` do YouTube e, quando disponível, `year` + `premiered` derivados da data de publicação.

### Show / vídeo completo (Filmes)

Usa o layout por pasta de filme:

```text
Biblioteca/
└── Artista/
    └── Artista - Titulo/
        ├── Artista - Titulo.mp4
        ├── Artista - Titulo.nfo
        ├── Artista - Titulo.pt-BR.srt
        └── poster.jpg
```

O NFO coloca o artista em `title`, o nome do vídeo em `outline`/`plot` e, quando disponível, grava `year` + `premiered` derivados da data de publicação.

### Clipes musicais (Seriados)

Usa o layout de Show/episódio:

```text
Biblioteca/
└── Twenty One Pilots/
    ├── tvshow.nfo
    ├── poster.jpg
    └── Season 01/
        ├── Twenty One Pilots - S01E01 - City Walls.mp4
        ├── Twenty One Pilots - S01E01 - City Walls.nfo
        ├── Twenty One Pilots - S01E01 - City Walls-thumb.jpg
        └── Twenty One Pilots - S01E01 - City Walls.pt-BR.srt
```

O artista vira o Show e a música vira o episódio. Cada artista recebe numeração persistente e incremental: um vídeo novo recebe o próximo episódio livre sem renumerar os arquivos que já existem. O NFO do episódio recebe `aired` quando a data de publicação está disponível.

A normalização de nomes continua conservadora: casing claramente ruidoso é corrigido, enquanto grafias estilizadas como `AC/DC`, `P!NK`, `deadmau5`, `blink-182` e `CHVRCHES` são preservadas.

## Datas e numeração de Clipes musicais

Downloads novos continuam preservando metadata temporal do YouTube e escrevendo `year`/`premiered` ou `aired` conforme o perfil. Em **Clipes musicais (Seriados)**, a numeração é estável: itens novos recebem o próximo número livre e a biblioteca não é renumerada em massa. Se uma restauração da quarentena encontrar um `SxxExx` já ocupado, somente o item restaurado é remapeado para o próximo episódio livre; os demais arquivos permanecem intactos. O enriquecimento de data continua ativo no serviço atual de descoberta.

## Compatibilidade de mídia

O aplicativo tenta obter H.264/AAC diretamente quando a resolução é 1080p ou inferior. Para resoluções maiores, pode baixar codecs como VP9/AV1 e normalizar o arquivo localmente.

Antes de concluir um item:

1. `ffprobe` valida que há vídeo e áudio.
2. Quando necessário, `ffmpeg` remuxa o container.
3. Se os codecs não forem H.264/AAC, `ffmpeg` transcodifica.
4. O arquivo final é validado novamente.
5. Somente então ele é movido para o destino `.mp4`.

Um arquivo final preexistente que falhar na validação é preservado com sufixo `.invalid-TIMESTAMP` para análise, em vez de ser sobrescrito silenciosamente.

## Espaço em disco

A interface mostra total, usado e livre. Por padrão, novos downloads são bloqueados quando o espaço disponível fica abaixo de 20 GB.

A pausa por pouco espaço não exclui arquivos nem remove itens da fila. Depois de liberar espaço, o worker volta a prosseguir automaticamente.

## Gestão de órfãos, quarentena e controle manual

Cada **Biblioteca** e cada **Playlist de Canal** possui a configuração **Arquivos órfãos**:

- **Excluir automaticamente**: na primeira ausência confirmada por uma descoberta autoritativa, remove o pacote da mídia e o estado correspondente.
- **Marcar como órfão**: mantém o arquivo no lugar. **Limpar órfãos** só aparece quando esta política está selecionada e existem órfãos.
- **Mover para quarentena recuperável**: retira o pacote da biblioteca ativa e o preserva fora da raiz escaneada. A retenção pode ser **Nunca**, 30, 90 ou 180 dias.

Cada destino atual precisa ter uma política de órfãos válida. A v4.0.0 não executa migração automática de destinos antigos; configurações já atualizadas para `configVersion` 9 continuam preservadas.

A quarentena fica em uma pasta irmã da base de mídia, preferencialmente no mesmo filesystem, para que movimentos sejam feitos por `rename` quando possível. Em filesystems diferentes o aplicativo usa cópia, validação e só então remove o original. Nunca sobrescreve silenciosamente um arquivo existente durante restauração. MP4, NFO, thumbnail/poster e SRTs são tratados como um pacote; em Clipes musicais, assets compartilhados do Show só são retirados quando não resta outro episódio ativo/mantido.

**Excluir e ignorar** é uma decisão manual distinta de órfão: o conteúdo pode continuar presente na fonte, mas o aplicativo move a cópia para quarentena e mantém um bloqueio persistente contra redownload. **Reativar** restaura a cópia quando ainda existe ou reenfileira o vídeo quando os bytes já expiraram. Se um item restaurado continuar fora da fonte, ele passa a **manter fora da fonte**; se reaparecer naturalmente depois, volta ao gerenciamento normal.

Antes de qualquer ação por ausência, a descoberta precisa ser **autoritativa**. Timeout, retorno parcial do yt-dlp, erro indicado em stderr, paginação/fonte incompleta ou falha de qualquer origem de um destino multi-fonte bloqueiam exclusão, marcação e quarentena naquele ciclo. Itens encontrados em um resultado parcial ainda podem ser adicionados/atualizados; apenas a inferência de ausência é desabilitada.

## Autenticação e proxy reverso

A interface e todas as APIs operacionais são bloqueadas até que `config/auth.json` seja criado. Há somente um usuário local, adequado a uma instalação administrativa privada.

Crie ou troque as credenciais com:

```bash
npm run auth:set -- --username SEU_USUARIO
```

O arquivo contém apenas hash scrypt, salt e segredo aleatório de sessão; a senha não é persistida. As permissões são ajustadas para `600`. Não copie `auth.example.json` como configuração ativa: ele contém apenas marcadores ilustrativos.

Proteções incluídas:

- cookie de sessão `HttpOnly`, `SameSite=Strict` e `Secure` automaticamente sob HTTPS;
- expiração absoluta e por inatividade;
- token CSRF para ações de escrita;
- validação de origem;
- limitação e bloqueio temporário após falhas de login;
- cabeçalhos CSP, anti-frame, anti-MIME-sniffing e HSTS sob HTTPS;
- sessões somente em memória, invalidadas quando o processo reinicia.

Para um proxy no mesmo servidor, prefira `server.host = 127.0.0.1` e publique apenas o proxy em HTTPS. Ative `trustProxy` somente quando a aplicação receber tráfego exclusivamente de um proxy controlado, pois nessa modalidade ela confia em `X-Forwarded-For`, `X-Forwarded-Host` e `X-Forwarded-Proto`.

Depois de mudar `config/auth.json`, reinicie o processo.

## Cookies

Cookies são opcionais e o `yt-dlp` **não renova nem edita** esse arquivo: ele apenas lê a sessão exportada do navegador. Na v5.0.1, a forma recomendada é **Configurações → Acesso ao YouTube com cookies → Importar cookies.txt**. O aplicativo valida o formato Netscape/Mozilla, salva o arquivo em `config/cookies.txt` com permissão restrita e configura o caminho global automaticamente.

Para o YouTube, exporte uma sessão dedicada conforme a orientação atual do yt-dlp: abra uma janela anônima/privada, entre no YouTube, na mesma aba acesse `https://www.youtube.com/robots.txt`, exporte os cookies de `youtube.com` e feche a janela privada sem voltar a usar essa sessão no navegador.

Bibliotecas ainda podem ter `cookiesPath` próprio. Ao importar um novo arquivo pela interface, o aplicativo informa se existem sobrescritas e oferece usar o novo cookie em todas as bibliotecas.

O botão **Testar** faz uma consulta ativa. Se o teste detectar `Signature solving failed` / `n challenge solving failed`, o problema é classificado como JavaScript/EJS em vez de chamar o cookie de inválido.

Para instalações que preferem um arquivo externo, `paths.cookiesPath` continua disponível em **yt-dlp avançado**. Nunca armazene o conteúdo dos cookies dentro do JSON de configuração.

## JavaScript / EJS do yt-dlp

O YouTube atual exige um runtime JavaScript e os scripts de desafio EJS. Deno é o runtime recomendado. A v5.0.1 não força mais `/usr/local/bin/deno` quando esse caminho não existe; nesse caso o yt-dlp procura `deno` pelo `PATH` do processo. Com Deno, a aplicação permite os dois canais oficiais de componentes EJS (`ejs:github` e `ejs:npm`) como fallback entre si.

Em **Configurações → yt-dlp avançado**, use **Verificar ambiente yt-dlp** para conferir a versão do yt-dlp, o runtime efetivamente encontrado e os componentes EJS habilitados.

## YouTube Data API

Quando habilitada no modo `api`, a API é usada para descobrir IDs e metadados. Se a API falhar ou receber uma fonte não suportada, o aplicativo tenta `yt-dlp` para aquela descoberta.

A API não substitui o `yt-dlp` para baixar vídeo e áudio.

## Agendador

O intervalo recomendado é 360 minutos. O agendador apenas procura novidades e alimenta a fila; o worker continua processando itens independentemente do agendador.

`runOnStartup` dispara uma descoberta logo após a inicialização. Em uma migração com uma playlist grande, isso pode enfileirar imediatamente todos os vídeos ainda não registrados.

## Ações do ErsatzTV

Quando a fila fica sem item executável e existem arquivos novos:

1. o aplicativo espera `idleActionDelaySeconds`;
2. solicita apenas o scan usando `Library ID`, quando o scan automático está habilitado;
3. registra o resultado no estado da biblioteca.

O aplicativo não executa Reset de Playout automaticamente. **Reset Playout** é uma ação manual e destrutiva, protegida por modal de confirmação. A ação **Buscar legendas ausentes** também agrupa o trabalho e executa somente um scan ao final quando algum SRT novo foi criado.

## Remoção de bibliotecas

- `Remover configuração` retira a biblioteca do JSON e preserva todos os arquivos.
- `Excluir biblioteca e arquivos` exige digitar exatamente o nome e remove a pasta, os itens do índice e os temporários relacionados.

A segunda ação é destrutiva e não possui restauração automática.

## Arquivos de estado

```text
config/config.json                  configuração ativa
config/auth.json                    credencial derivada e parâmetros de sessão
config/youtube-account.json         credenciais OAuth da conta YouTube (opcional; 0600)
data/download-state.json            fila, histórico e índice por videoId
data/channel-state.json             estado de descoberta/sincronização dos Canais
data/youtube-cache.json             cache da YouTube Data API
data/youtube-manager-state.json     fontes locais, matches, cache de pesquisa, fila e quota estimada
data/youtube-account-state.json     tokens OAuth e identidade da conta (0600)
data/subtitle-manager-state.json    proveniência, offsets e histórico lógico do gerenciador de legendas
data/subtitle-workspace-state.json  raízes externas, scan, revisão e vínculo Bazarr da ferramenta
data/subtitle-history/              cópias restauráveis de SRT substituídos/ajustados
data/.subtitle-preview/             prévias temporárias do player; limpeza automática
data/app.log                        log operacional
data/scripted-schedules/            projetos, histórico e metadados do gerador de Scripted Schedules
.youtube-downloader-work/           arquivos temporários dentro da pasta base
```

Faça backup de `config/` e `data/`. A mídia pode ser copiada separadamente conforme sua política de armazenamento.

## Comandos

```bash
npm start          # interface + worker + agendador
npm run auth:set   # criar ou trocar usuário/senha local
npm run sync       # uma descoberta pelo terminal
npm run check      # valida sintaxe JavaScript
npm test           # testes automatizados
npm run verify     # sintaxe + testes + consistência da release
```

## Serviço systemd

Há um exemplo em:

```text
deploy/ersatztv-youtube-downloader.service.example
```

Ajuste `User`, `Group` e `WorkingDirectory`, copie para `/etc/systemd/system/ersatztv-youtube-downloader.service` e execute:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ersatztv-youtube-downloader
sudo journalctl -u ersatztv-youtube-downloader -f
```

## Segurança operacional

- Publique a interface externa somente por HTTPS e mantenha a porta do Node restrita ao proxy/rede confiável.
- Proteja `config/auth.json`, API Keys, cookies e backups da configuração.
- O processo precisa escrever apenas na pasta da aplicação, na pasta base e nos arquivos de log/estado.
- Antes de usar exclusões, mantenha um backup ou snapshot do armazenamento.
