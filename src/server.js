const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { URL } = require('url');
const { ROOT_DIR, loadConfig, saveConfig } = require('./config');
const {
  runSync,
  testYouTubeApi,
  testDestinationCookies,
  getAllPlaylistHealth,
  getState
} = require('./syncService');
const downloadManager = require('./downloadManager');
const scheduler = require('./scheduler');
const channelScheduler = require('./channelScheduler');
const channelSyncService = require('./discovery/channelSyncService');
const channelState = require('./discovery/channelState');
const discoveryLock = require('./discovery/discoveryLock');
const { handleLibraryRoutes } = require('./routes/libraryRoutes');
const { handleDownloadRoutes } = require('./routes/downloadRoutes');
const { handleChannelRoutes } = require('./routes/channelRoutes');
const { handleErsatzTvRoutes } = require('./routes/ersatztvRoutes');
const { handleScriptedScheduleRoutes } = require('./routes/scriptedScheduleRoutes');
const { handleGlobalSubtitleTranslationRoutes } = require('./routes/subtitleTranslationRoutes');
const { handleYouTubeManagerRoutes } = require('./routes/youtubeManagerRoutes');
const { handleSubtitleWorkspaceRoutes } = require('./routes/subtitleWorkspaceRoutes');
const subtitleWorkspaceService = require('./tools/subtitleWorkspaceService');
const translationQueue = require('./subtitleTranslation/translationQueue');
const youtubePlaylistQueue = require('./youtubeManager/playlistQueue');
const auth = require('./auth');
const logger = require('./logger');
const { importManagedCookies, inspectCookiePath, removeManagedCookies, MANAGED_COOKIE_PATH } = require('./youtubeCookieService');
const { diagnoseYtDlpEnvironment } = require('./ytDlpDiagnostics');

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PACKAGE_PATH = path.join(ROOT_DIR, 'package.json');
const MAX_BODY_BYTES = 1024 * 1024;
const PUBLIC_LOGIN_ASSETS = new Set(['/login', '/login.html', '/login.js', '/styles.css', '/brand-mark.svg', '/favicon.ico']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function applySecurityHeaders(req, res) {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (auth.isSecureRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  }
}

function sendJson(res, statusCode, payload, headers = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8', headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(text),
    ...headers
  });
  res.end(text);
}

function sendBuffer(res, statusCode, content, contentType = 'application/octet-stream', headers = {}) {
  const body = Buffer.isBuffer(content) ? content : Buffer.from(content || '');
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  res.end(body);
}

function redirect(res, location) {
  res.writeHead(302, {
    Location: location,
    'Cache-Control': 'no-store'
  });
  res.end();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        const error = new Error('Payload grande demais.');
        error.statusCode = 413;
        reject(error);
        req.destroy();
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const body = await readBody(req);
  if (!body.trim()) return {};
  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('JSON invalido.');
    error.statusCode = 400;
    throw error;
  }
}

async function serveStatic(req, res, pathname) {
  let requested;
  if (pathname === '/') requested = 'index.html';
  else if (pathname === '/login' || pathname === '/login.html') requested = 'login.html';
  else requested = decodeURIComponent(pathname).replace(/^\/+/, '');

  const filePath = path.resolve(PUBLIC_DIR, requested);
  const relative = path.relative(PUBLIC_DIR, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    sendText(res, 403, 'Forbidden');
    return;
  }
  try {
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const noStore = ext === '.html' || requested === 'login.js' || requested === 'app.js';
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': noStore ? 'no-store' : 'public, max-age=300'
    });
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      sendText(res, 404, 'Not found');
      return;
    }
    throw error;
  }
}

async function handleAuthApi(req, res, url) {
  if (!url.pathname.startsWith('/api/auth/')) return false;

  if (req.method === 'GET' && url.pathname === '/api/auth/session') {
    const session = auth.getSession(req);
    sendJson(res, 200, auth.publicSession(req, session));
    return true;
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    if (!auth.validateOrigin(req)) {
      sendJson(res, 403, { ok: false, error: 'Origem da requisicao nao autorizada.', code: 'AUTH_ORIGIN_INVALID' });
      return true;
    }
    const payload = await readJson(req);
    try {
      const result = await auth.login(payload.username, payload.password, req);
      await logger.info('Login realizado na interface web.', { ip: auth.getClientIp(req) });
      sendJson(res, 200, {
        ok: true,
        ...auth.publicSession(req, result.session)
      }, { 'Set-Cookie': result.cookie });
    } catch (error) {
      const headers = {};
      if (error.retryAfterSeconds) headers['Retry-After'] = String(error.retryAfterSeconds);
      await logger.warn('Tentativa de login rejeitada.', {
        ip: auth.getClientIp(req),
        code: error.code || 'AUTH_LOGIN_FAILED'
      });
      sendJson(res, error.statusCode || 401, {
        ok: false,
        error: error.message,
        code: error.code || 'AUTH_LOGIN_FAILED',
        retryAfterSeconds: error.retryAfterSeconds || null
      }, headers);
    }
    return true;
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const session = auth.getSession(req);
    if (session && !auth.validateCsrf(req, session)) {
      sendJson(res, 403, { ok: false, error: 'Sessao de seguranca invalida.', code: 'CSRF_INVALID' });
      return true;
    }
    const cookie = auth.logout(req);
    if (session) await logger.info('Logout realizado na interface web.', { ip: auth.getClientIp(req) });
    sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
    return true;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint de autenticacao nao encontrado.' });
  return true;
}

async function getVersion() {
  try {
    const pkg = JSON.parse(await fs.readFile(PACKAGE_PATH, 'utf8'));
    return pkg.version || 'desconhecida';
  } catch {
    return 'desconhecida';
  }
}

async function handleApi(req, res, url) {
  const routeDeps = { readJson, sendJson, sendBuffer, redirect, loadConfig, saveConfig, downloadManager, channelScheduler, libraryScheduler: scheduler };
  if (url.pathname.startsWith('/api/playlists/')) {
    if (await handleLibraryRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/downloads/')) {
    if (await handleDownloadRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/channels')) {
    if (await handleChannelRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/ersatztv/')) {
    if (await handleErsatzTvRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/scripted-schedules')) {
    if (await handleScriptedScheduleRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/subtitle-translation/')) {
    if (await handleGlobalSubtitleTranslationRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/youtube-manager/')) {
    if (await handleYouTubeManagerRoutes(req, res, url, routeDeps)) return;
  }
  if (url.pathname.startsWith('/api/tools/subtitles')) {
    if (await handleSubtitleWorkspaceRoutes(req, res, url, routeDeps)) return;
  }

  if (req.method === 'GET' && url.pathname === '/api/activity') {
    const limit = Math.max(10, Math.min(200, Number(url.searchParams.get('limit')) || 80));
    const items = [];
    const now = new Date().toISOString();
    const normalizeStatus = (value) => {
      const key = String(value || '').toLowerCase();
      if (['downloading', 'running'].includes(key)) return 'running';
      if (['pending', 'queued', 'paused'].includes(key)) return key === 'paused' ? 'paused' : 'queued';
      if (['completed', 'complete', 'done'].includes(key)) return 'completed';
      if (['failed', 'error'].includes(key)) return 'failed';
      if (['cancelled', 'canceled'].includes(key)) return 'cancelled';
      return key || 'completed';
    };
    const downloads = downloadManager.getItemsPage({ limit: 60, offset: 0 }).items || [];
    for (const item of downloads) {
      const status = normalizeStatus(item.status);
      if (!['running', 'queued', 'failed', 'cancelled', 'completed'].includes(status)) continue;
      const progress = Number(item.progress?.percent);
      items.push({
        id: `download:${item.id}`,
        kind: 'download',
        title: item.title || item.videoTitle || item.id || 'Download',
        detail: status === 'running' ? (item.progress?.etaSeconds != null ? `Baixando · ${Math.max(0, Math.round(Number(item.progress.etaSeconds)))}s restantes` : 'Baixando vídeo') : status === 'queued' ? 'Aguardando na fila' : status === 'failed' ? (item.error || item.lastError || 'Falha no download') : status === 'cancelled' ? 'Download cancelado' : 'Download concluído',
        status,
        progress: Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : (status === 'completed' ? 100 : null),
        createdAt: item.createdAt || item.discoveredAt || item.updatedAt || null,
        updatedAt: item.updatedAt || item.completedAt || item.failedAt || item.createdAt || null,
        finishedAt: item.completedAt || item.failedAt || null,
        error: status === 'failed' ? (item.error || item.lastError || null) : null,
        context: { library: item.libraryName || item.libraryFolder || '' }
      });
    }
    const discovery = getState();
    if (discovery.running || discovery.startedAt || discovery.finishedAt) {
      items.push({
        id: `discovery:${discovery.startedAt || discovery.finishedAt || 'latest'}`,
        kind: 'discovery',
        title: 'Buscando novidades',
        detail: discovery.currentStep && discovery.currentStep !== 'idle' ? String(discovery.currentStep) : (discovery.lastError ? String(discovery.lastError) : 'Verificação das fontes concluída'),
        status: discovery.running ? 'running' : (discovery.lastError ? 'failed' : 'completed'),
        progress: null,
        createdAt: discovery.startedAt || discovery.finishedAt || now,
        updatedAt: discovery.finishedAt || now,
        finishedAt: discovery.finishedAt || null,
        error: discovery.lastError || null
      });
    }
    const translation = await translationQueue.getStatus();
    for (const job of translation.jobs || []) {
      const counts = job.counts || {};
      const total = Object.values(counts).reduce((sum, value) => sum + (Number(value) || 0), 0);
      const done = (Number(counts.completed) || 0) + (Number(counts.failed) || 0) + (Number(counts.skipped) || 0) + (Number(counts.cancelled) || 0);
      const status = normalizeStatus(job.status);
      items.push({
        id: `translation:${job.id}`,
        kind: 'translation',
        title: `Traduzindo legendas · ${job.destinationName || 'Biblioteca'}`,
        detail: job.currentItem?.title || (status === 'completed' ? 'Tradução concluída' : status === 'failed' ? 'Tradução concluída com falhas' : 'Processando fila de tradução'),
        status,
        progress: total > 0 ? Math.max(0, Math.min(100, Math.round(done / total * 100))) : null,
        createdAt: job.createdAt || null,
        updatedAt: job.completedAt || job.startedAt || job.createdAt || null,
        finishedAt: job.completedAt || null,
        error: job.failures?.[0]?.error || null
      });
    }
    const playlistStatus = await youtubePlaylistQueue.getStatus().catch(() => null);
    for (const job of playlistStatus?.jobs || []) {
      const counts = job.counts || {};
      const total = (job.items || []).length || Object.values(counts).reduce((sum, value) => sum + (Number(value) || 0), 0);
      const done = (Number(counts.completed) || 0) + (Number(counts.failed) || 0) + (Number(counts.skipped) || 0) + (Number(counts.cancelled) || 0);
      const status = normalizeStatus(job.status);
      items.push({
        id: `youtube-playlist:${job.id}`,
        kind: 'youtube-playlist',
        title: `Atualizando playlist · ${job.playlistTitle || job.playlistId || 'YouTube'}`,
        detail: status === 'running' ? 'Adicionando vídeos à playlist' : status === 'queued' ? 'Aguardando processamento' : status === 'failed' ? (job.lastError || 'Falha ao atualizar playlist') : 'Playlist atualizada',
        status,
        progress: total > 0 ? Math.max(0, Math.min(100, Math.round(done / total * 100))) : null,
        createdAt: job.createdAt || null,
        updatedAt: job.updatedAt || job.completedAt || job.createdAt || null,
        finishedAt: job.completedAt || null,
        error: status === 'failed' ? (job.lastError || null) : null
      });
    }
    items.push(...await subtitleWorkspaceService.listActivities(limit));
    items.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    sendJson(res, 200, { ok: true, items: items.slice(0, limit), now });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/yt-dlp/diagnostics') {
    const result = await diagnoseYtDlpEnvironment(await loadConfig());
    sendJson(res, 200, { ok: result.ok, result });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/youtube-cookies') {
    const config = await loadConfig();
    const status = await inspectCookiePath(config.paths && config.paths.cookiesPath);
    sendJson(res, 200, { ok: true, status, managedPath: MANAGED_COOKIE_PATH });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/youtube-cookies/test') {
    const config = await loadConfig();
    const playlist = (config.playlists || []).find((item) => item && item.enabled !== false && Array.isArray(item.urls) && item.urls.length > 0);
    if (!playlist) {
      sendJson(res, 400, { ok: false, error: 'Configure ao menos uma biblioteca com fonte do YouTube para executar o teste ativo.' });
      return;
    }
    const probeDestination = {
      ...playlist,
      cookiesPath: String(config.paths?.cookiesPath || '').trim()
    };
    const result = await testDestinationCookies(config, probeDestination);
    sendJson(res, 200, { ok: result.ok, result });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/youtube-cookies/import') {
    const payload = await readJson(req);
    const imported = await importManagedCookies(payload.content);
    const currentConfig = await loadConfig();
    const nextConfig = JSON.parse(JSON.stringify(currentConfig));
    nextConfig.paths = nextConfig.paths || {};
    nextConfig.paths.cookiesPath = imported.path;
    if (payload.clearPlaylistOverrides === true && Array.isArray(nextConfig.playlists)) {
      nextConfig.playlists = nextConfig.playlists.map((playlist) => ({ ...playlist, cookiesPath: '' }));
    }
    const config = await saveConfig(nextConfig);
    downloadManager.configure(config);
    await logger.info('Novo cookies.txt do YouTube importado pela interface.', {
      sizeBytes: imported.sizeBytes,
      cookieCount: imported.cookieCount,
      youtubeRelated: imported.youtubeRelated
    });
    const clientConfig = JSON.parse(JSON.stringify(config));
    if (clientConfig.bazarr) {
      clientConfig.bazarr.apiKeyConfigured = Boolean(config.bazarr.apiKey);
      clientConfig.bazarr.apiKey = '';
    }
    sendJson(res, 200, {
      ok: true,
      imported: { ...imported, path: imported.path },
      warning: imported.youtubeRelated ? null : 'O arquivo foi aceito, mas nao encontrei dominios do YouTube/Google.',
      config: clientConfig
    });
    return;
  }

  if (req.method === 'DELETE' && url.pathname === '/api/youtube-cookies') {
    const currentConfig = await loadConfig();
    const wasManaged = path.resolve(String(currentConfig.paths?.cookiesPath || '')) === path.resolve(MANAGED_COOKIE_PATH);
    await removeManagedCookies();
    let config = currentConfig;
    if (wasManaged) {
      const nextConfig = JSON.parse(JSON.stringify(currentConfig));
      nextConfig.paths.cookiesPath = '';
      config = await saveConfig(nextConfig);
      downloadManager.configure(config);
    }
    await logger.info('cookies.txt gerenciado removido pela interface.');
    const clientConfig = JSON.parse(JSON.stringify(config));
    if (clientConfig.bazarr) {
      clientConfig.bazarr.apiKeyConfigured = Boolean(config.bazarr.apiKey);
      clientConfig.bazarr.apiKey = '';
    }
    sendJson(res, 200, { ok: true, config: clientConfig });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/config') {
    const config = await loadConfig();
    const clientConfig = JSON.parse(JSON.stringify(config));
    if (clientConfig.bazarr) {
      clientConfig.bazarr.apiKeyConfigured = Boolean(config.bazarr.apiKey);
      clientConfig.bazarr.apiKey = '';
    }
    sendJson(res, 200, clientConfig);
    return;
  }

  if (req.method === 'PUT' && url.pathname === '/api/config') {
    const currentConfig = await loadConfig();
    const payload = await readJson(req);
    if (payload.bazarr && typeof payload.bazarr === 'object') {
      if (!String(payload.bazarr.apiKey || '').trim() && payload.bazarr.apiKeyConfigured && currentConfig.bazarr?.apiKey) {
        payload.bazarr.apiKey = currentConfig.bazarr.apiKey;
      }
      delete payload.bazarr.apiKeyConfigured;
    }
    const config = await saveConfig(payload);
    scheduler.configure(config);
    channelScheduler.configure(config);
    downloadManager.configure(config);
    await logger.info('Configuracao salva pela interface.');
    const clientConfig = JSON.parse(JSON.stringify(config));
    if (clientConfig.bazarr) {
      clientConfig.bazarr.apiKeyConfigured = Boolean(config.bazarr.apiKey);
      clientConfig.bazarr.apiKey = '';
    }
    sendJson(res, 200, { ok: true, config: clientConfig });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/youtube-api/test') {
    const result = await testYouTubeApi(await loadConfig());
    sendJson(res, 200, { ok: result.ok, result });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/run') {
    if (discoveryLock.getStatus().locked) {
      sendJson(res, 409, { ok: false, error: 'Ja existe uma descoberta/sincronizacao em execucao.' });
      return;
    }
    const config = await loadConfig();
    runSync(config, { trigger: 'manual' }).catch((error) => logger.error(`Descoberta manual falhou: ${error.message}`));
    sendJson(res, 202, { ok: true, message: 'Descoberta iniciada.' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/status') {
    const config = await loadConfig();
    await downloadManager.refreshStorage(false);
    const persistentChannelState = await channelState.load();
    const channelsHealth = {};
    for (const channel of config.channels || []) {
      channelsHealth[channel.channelId] = downloadManager.getChannelStats(config, channel.channelId);
    }
    sendJson(res, 200, {
      version: await getVersion(),
      discovery: getState(),
      channelDiscovery: channelSyncService.getState(),
      discoveryLock: discoveryLock.getStatus(),
      queue: downloadManager.getQueueStatus(),
      subtitleTranslation: await translationQueue.getStatus(),
      scheduler: scheduler.getStatus(),
      channelScheduler: channelScheduler.getStatus(),
      health: getAllPlaylistHealth(config),
      channelsHealth,
      channelState: persistentChannelState,
      now: new Date().toISOString()
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/downloads') {
    const page = downloadManager.getItemsPage({
      limit: url.searchParams.get('limit'),
      offset: url.searchParams.get('offset'),
      status: url.searchParams.get('status'),
      library: url.searchParams.get('library')
    });
    sendJson(res, 200, {
      queue: downloadManager.getQueueStatus(),
      items: page.items,
      pagination: {
        total: page.total,
        offset: page.offset,
        limit: page.limit,
        hasMore: page.hasMore
      }
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/logs') {
    const limit = Number(url.searchParams.get('limit')) || 200;
    sendJson(res, 200, { logs: await logger.getLogs(limit) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/logs/clear') {
    await logger.clear();
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'API endpoint nao encontrado.' });
}

function isMutatingMethod(method) {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(String(method || '').toUpperCase());
}

const operationalErrorLogAt = new Map();

async function logServerError(error) {
  if (error && error.code === 'YOUTUBE_RECONNECT_REQUIRED') {
    const now = Date.now();
    const previous = operationalErrorLogAt.get(error.code) || 0;
    if (now - previous >= 60000) {
      operationalErrorLogAt.set(error.code, now);
      await logger.warn(`Conta do YouTube requer reconexao: ${error.message}`, { code: error.code });
    }
    return;
  }
  await logger.error(`Erro no servidor: ${error.message}`);
}

function createServer() {
  return http.createServer(async (req, res) => {
    applySecurityHeaders(req, res);
    try {
      const url = new URL(req.url, 'http://localhost');

      if (await handleAuthApi(req, res, url)) return;

      const session = auth.getSession(req);
      if (url.pathname.startsWith('/api/')) {
        if (auth.setupRequired) {
          sendJson(res, 503, {
            ok: false,
            error: 'Autenticacao ainda nao configurada. Execute npm run auth:set no servidor.',
            code: 'AUTH_SETUP_REQUIRED'
          });
          return;
        }
        if (!session) {
          sendJson(res, 401, { ok: false, error: 'Sessao expirada ou inexistente.', code: 'AUTH_REQUIRED' });
          return;
        }
        if (isMutatingMethod(req.method) && !auth.validateCsrf(req, session)) {
          sendJson(res, 403, { ok: false, error: 'Sessao de seguranca invalida. Recarregue a pagina.', code: 'CSRF_INVALID' });
          return;
        }
        await handleApi(req, res, url);
        return;
      }

      if (req.method !== 'GET') {
        sendText(res, 405, 'Method not allowed');
        return;
      }

      if (PUBLIC_LOGIN_ASSETS.has(url.pathname)) {
        if ((url.pathname === '/login' || url.pathname === '/login.html') && session) {
          redirect(res, '/');
          return;
        }
        await serveStatic(req, res, url.pathname);
        return;
      }

      if (auth.setupRequired || !session) {
        redirect(res, '/login');
        return;
      }

      await serveStatic(req, res, url.pathname);
    } catch (error) {
      await logServerError(error);
      if (!res.headersSent) {
        const headers = {};
        if (error.retryAfterSeconds) headers['Retry-After'] = String(error.retryAfterSeconds);
        sendJson(res, error.statusCode || 500, {
          ok: false,
          error: error.message,
          code: error.code || null
        }, headers);
      } else {
        res.end();
      }
    }
  });
}

async function startServer(config) {
  await auth.init();
  translationQueue.configure({ getConfig: loadConfig, downloadManager });
  await translationQueue.init();
  await youtubePlaylistQueue.init();
  const server = createServer();
  const host = config.server.host || '0.0.0.0';
  const port = Number(config.server.port) || 3099;
  await new Promise((resolve) => server.listen(port, host, resolve));
  await logger.info(`Interface iniciada em http://${host}:${port}`, { version: await getVersion() });
  if (auth.setupRequired) {
    await logger.warn('A interface esta bloqueada ate que config/auth.json seja criado com npm run auth:set.');
  }
  return server;
}

module.exports = { startServer, createServer };
