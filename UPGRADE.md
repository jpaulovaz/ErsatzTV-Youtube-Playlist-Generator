# Atualização para 5.0.1

A versão **5.0.1** atualiza diretamente a **v5.0.0** e corrige a integração atual com o YouTube/yt-dlp, principalmente desafios JavaScript/EJS e o gerenciamento de `cookies.txt`.

## Versionamento

- aplicação: **v5.0.1**;
- Universal Scripted Schedules: **v1.3.1**;
- `configVersion`: **12**;
- Download state: **5**;
- Subtitle Manager state: **1**;
- Subtitle Workspace state: **1**;
- demais schemas operacionais permanecem inalterados.

Não existe migração de configuração ou de estado.

## O que muda

### yt-dlp / EJS

A v5.0.0 podia forçar `deno:/usr/local/bin/deno`. Se Deno estivesse instalado em outro local, o yt-dlp recebia um runtime inválido mesmo que `deno` estivesse disponível no `PATH`. A v5.0.1 usa o caminho explícito somente quando ele realmente existe; caso contrário, deixa o yt-dlp localizar o runtime pelo `PATH`.

Com Deno/Bun, `ejs:github` e `ejs:npm` são permitidos como fallback entre si. Falhas `Signature solving failed` / `n challenge solving failed` também são reconhecidas como problema do ambiente EJS e deixam de consumir automaticamente todas as retentativas da fila.

Em **Configurações → yt-dlp avançado**, use **Verificar ambiente yt-dlp** depois de atualizar.

### cookies.txt

O fluxo recomendado agora é **Configurações → Acesso ao YouTube com cookies → Importar cookies.txt**. O arquivo é validado, salvo como `config/cookies.txt` com permissão restrita e passa a ser usado como cookie global.

O yt-dlp não atualiza nem renova esse arquivo. Quando a sessão expirar ou o YouTube rotacionar os cookies, exporte uma nova sessão do navegador e importe o novo arquivo.

Se alguma biblioteca possuir `cookiesPath` próprio, o importador oferece usar o novo arquivo em todas as bibliotecas para evitar que um caminho antigo continue sobrescrevendo o global.

## Verificação recomendada no servidor

Antes ou depois do restart:

```bash
/usr/local/bin/yt-dlp --version
deno --version
```

Se `/usr/local/bin/yt-dlp` for uma instalação atualizável pelo próprio executável:

```bash
sudo /usr/local/bin/yt-dlp -U
```

Depois, na interface, use **Verificar ambiente yt-dlp**.

## Atualização com PM2

```bash
cd /caminho/do/aplicativo
pm2 stop NOME_DO_PROCESSO
unzip -o ErsatzTV-YouTube-Downloader-v5.0.0-to-v5.0.1-update.zip -d .
npm install
npm run verify
pm2 restart NOME_DO_PROCESSO
pm2 logs NOME_DO_PROCESSO
```

Recarregue a página com `Ctrl+F5` para carregar os assets da v5.0.1.

## Cookies do YouTube

Para uma sessão dedicada, siga a orientação atual do yt-dlp: abra uma janela privada/anônima, entre no YouTube, na mesma aba acesse `https://www.youtube.com/robots.txt`, exporte os cookies de `youtube.com` em formato Netscape/Mozilla e feche a janela privada sem voltar a usar essa sessão no navegador.
