// Servidor Web Multijugador Blindado (v2 Security-Hardened): EL CLAN DE LOS GARROCHOS
// Garantiza aislamiento estricto de información: ningún cliente (ni siquiera el anfitrión
// inspeccionando el tráfico de red) recibe jamás los sobres ni roles secretos de otros jugadores.

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { URL } = require('url');

const { STAGES_META, generateMatch, computeRoundScores } = require('./game_engine');
const { generateQrSvg } = require('./qr_svg');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_URL = String(process.env.PUBLIC_URL || '').replace(/\/+$/, '');
const TRUST_PROXY = process.env.TRUST_PROXY !== 'false';
const MAX_ACTIVE_ROOMS = Number(process.env.MAX_ACTIVE_ROOMS || 500);
const MAX_SSE_PER_ROOM = 35;
const ROOM_IDLE_TTL_MS = 3 * 3600 * 1000; // 3 horas de inactividad en Internet público

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'rooms_snapshot.json');

const rooms = new Map();
const failedPinAttemptsByIp = new Map(); // Anti-fuerza bruta de PIN
const roomCreatesByIp = new Map();       // Anti-spam de creación de salas

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; manifest-src 'self'; frame-ancestors 'none'"
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

// === PERSISTENCIA LIGERA EN DISCO PARA TOLERAR REINICIOS EN LA NUBE ===
let saveTimer = null;

function saveRoomsSnapshotSync() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const cutoff = Date.now() - ROOM_IDLE_TTL_MS;
    const serialized = [];
    for (const room of rooms.values()) {
      if (room.updatedAt >= cutoff) {
        serialized.push({
          code: room.code,
          hostToken: room.hostToken,
          status: room.status,
          options: room.options,
          history: room.history,
          leaderboard: room.leaderboard,
          roundScoreHistory: room.roundScoreHistory || {},
          players: room.players,
          match: room.match,
          createdAt: room.createdAt,
          updatedAt: room.updatedAt
        });
      }
    }
    const tmpFile = SNAPSHOT_FILE + '.tmp';
    fs.writeFileSync(tmpFile, JSON.stringify({ savedAt: Date.now(), rooms: serialized }), 'utf8');
    fs.renameSync(tmpFile, SNAPSHOT_FILE);
  } catch (_) {
    // Si el sistema de archivos es de solo lectura en algún contenedor efímero, seguir en RAM sin fallar
  }
}

function scheduleSnapshotSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveRoomsSnapshotSync();
  }, 3500);
  if (saveTimer.unref) saveTimer.unref();
}

function restoreRoomsSnapshot() {
  try {
    if (!fs.existsSync(SNAPSHOT_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
    const cutoff = Date.now() - ROOM_IDLE_TTL_MS;
    let restored = 0;
    for (const r of raw.rooms || []) {
      if (r && r.code && r.updatedAt >= cutoff) {
        rooms.set(r.code, {
          ...r,
          sseClients: new Set()
        });
        restored++;
      }
    }
    if (restored > 0) {
      console.log(`  [Snapshot] Restauradas ${restored} sala(s) activa(s) desde disco.`);
    }
  } catch (_) {}
}

restoreRoomsSnapshot();

function randomId(bytes = 12) {
  return crypto.randomBytes(bytes).toString('hex');
}

function randomPin4() {
  return String(crypto.randomInt(1000, 10000));
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let tries = 0; tries < 100; tries++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[crypto.randomInt(0, chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return randomId(3).toUpperCase();
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
  }
  return String(req.socket?.remoteAddress || 'unknown');
}

function checkRoomCreateLimit(ip) {
  // En desarrollo local no limitar tests automatizados
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') return true;
  const now = Date.now();
  const entry = roomCreatesByIp.get(ip);
  if (!entry || now - entry.firstAt > 3600 * 1000) {
    roomCreatesByIp.set(ip, { count: 1, firstAt: now });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count++;
  return true;
}

function evictStaleRoomsIfNeeded() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAt > ROOM_IDLE_TTL_MS) {
      for (const c of room.sseClients) {
        try { c.res.end(); } catch (_) {}
      }
      rooms.delete(code);
    }
  }
  if (rooms.size >= MAX_ACTIVE_ROOMS) {
    // Desalojar la sala más antigua sin actividad reciente
    let oldestCode = null;
    let oldestTs = Infinity;
    for (const [code, room] of rooms.entries()) {
      if (room.updatedAt < oldestTs) {
        oldestTs = room.updatedAt;
        oldestCode = code;
      }
    }
    if (oldestCode) rooms.delete(oldestCode);
  }
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = failedPinAttemptsByIp.get(ip);
  if (!entry) return true;
  if (now - entry.firstAt > 60000) {
    failedPinAttemptsByIp.delete(ip);
    return true;
  }
  return entry.count < 6;
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const entry = failedPinAttemptsByIp.get(ip);
  if (!entry || now - entry.firstAt > 60000) {
    failedPinAttemptsByIp.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count++;
  }
}

// Limpieza periódica de salas abandonadas y contadores IP
setInterval(() => {
  evictStaleRoomsIfNeeded();
  const now = Date.now();
  for (const [ip, e] of failedPinAttemptsByIp.entries()) {
    if (now - e.firstAt > 120000) failedPinAttemptsByIp.delete(ip);
  }
  for (const [ip, e] of roomCreatesByIp.entries()) {
    if (now - e.firstAt > 3600 * 1000) roomCreatesByIp.delete(ip);
  }
}, 15 * 60 * 1000).unref();

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ iface: name, ip: net.address });
      }
    }
  }
  ips.sort((a, b) => {
    const score = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
    return score(a.ip) - score(b.ip);
  });
  return ips;
}

/**
 * Sanitiza y limita el tamaño de la libreta enviada por un jugador,
 * calculando además un índice objetivo de detalle (elaborationScore) para gamificar los apuntes.
 */
function sanitizeNotebookPayload(rawNb, validSuspectIds) {
  const nb = rawNb && typeof rawNb === 'object' ? rawNb : {};
  const generalNotes = String(nb.generalNotes || '').slice(0, 1200);
  const clueNotes = String(nb.clueNotes || '').slice(0, 800);
  const rawEntries = nb.entries && typeof nb.entries === 'object' ? nb.entries : {};
  const entries = {};

  let detailUnits = 0;
  if (generalNotes.trim().length >= 15) detailUnits += Math.min(4, Math.ceil(generalNotes.trim().length / 40));
  if (clueNotes.trim().length >= 10) detailUnits += Math.min(3, Math.ceil(clueNotes.trim().length / 35));

  for (const sid of validSuspectIds) {
    const e = rawEntries[sid];
    if (!e || typeof e !== 'object') continue;
    const status = ['unknown', 'prime', 'discarded'].includes(e.status)
      ? e.status
      : e.discarded
      ? 'discarded'
      : 'unknown';
    const quirk = String(e.quirk || '').slice(0, 120);
    const alibiVerdict = ['neutral', 'credible', 'lie'].includes(e.alibiVerdict)
      ? e.alibiVerdict
      : 'neutral';
    const linkedIds = Array.isArray(e.linkedIds)
      ? e.linkedIds.filter((id) => id !== sid && validSuspectIds.includes(id)).slice(0, 12)
      : [];
    const details = String(e.details !== undefined ? e.details : e.text || '').slice(0, 500);

    if (status !== 'unknown') detailUnits += 1;
    if (quirk.trim().length >= 3) detailUnits += 1;
    if (alibiVerdict !== 'neutral') detailUnits += 1;
    if (linkedIds.length > 0) detailUnits += Math.min(2, linkedIds.length);
    if (details.trim().length >= 8) detailUnits += Math.min(3, Math.ceil(details.trim().length / 30));

    entries[sid] = {
      status,
      quirk,
      alibiVerdict,
      linkedIds,
      details
    };
  }

  return {
    generalNotes,
    clueNotes,
    entries,
    detailUnits,
    updatedAt: Date.now()
  };
}

/**
 * Recalcula limpiamente los puntos de la ronda actual y reconstruye el Ranking General
 * acumulado a partir de `roundScoreHistory` (evita doble suma cuando llegan votos a libretas en Etapa 5).
 */
function recalculateEndedRoundAndLeaderboard(room) {
  if (!room.match) return;
  if (!room.roundScoreHistory) room.roundScoreHistory = {};
  const roundScores = computeRoundScores(room.match);
  room.match.gamification.roundScores = roundScores;
  room.roundScoreHistory[room.match.roundNumber] = roundScores;

  const freshLb = {};
  for (const rScores of Object.values(room.roundScoreHistory)) {
    for (const [pid, sc] of Object.entries(rScores || {})) {
      if (!freshLb[pid]) freshLb[pid] = { totalPoints: 0, medals: [] };
      freshLb[pid].totalPoints += sc.points || 0;
      if (sc.medals && sc.medals.length > 0) {
        freshLb[pid].medals.push(...sc.medals);
      }
    }
  }
  room.leaderboard = freshLb;
}

/**
 * Determina si quien hace la petición tiene autoridad judicial (El Juez o la Juez / Fiscal,
 * o el Director de Sala únicamente cuando el anfitrión NO participa como jugador).
 */
function hasJudicialAuthority(room, token, localAuth = null) {
  if (!room.match) return false;

  // 1. Si el anfitrión NO juega (Director externo puro), puede gestionar pistas y sentencia
  const hostIsPlaying = room.players.some((p) => p.isHostPlayer);
  if (token === room.hostToken && !hostIsPlaying) {
    return true;
  }

  // 2. Jugador con móvil propio que es El Juez o la Juez o El Fiscal
  const viewer = room.players.find((p) => !p.isLocalPass && p.token === token);
  if (viewer && room.match.assignments[viewer.id]?.isInvestigator) {
    return true;
  }

  // 3. Jugador local ("Sin Móvil") que es El Juez o la Juez / Fiscal autenticándose con su PIN privado
  if (token === room.hostToken && localAuth && localAuth.playerId && localAuth.pin) {
    const lp = room.players.find((p) => p.isLocalPass && p.id === localAuth.playerId);
    if (lp && lp.pin && lp.pin === String(localAuth.pin).trim()) {
      if (room.match.assignments[lp.id]?.isInvestigator) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Construye la vista filtrada ESTRICTAMENTE para `token`.
 * - Jamás incluye sobres de otros jugadores (ni siquiera de jugadores `localPass`).
 * - Jamás incluye el texto de pistas bloqueadas ni `m.solution` hasta `status === 'ENDED'`.
 */
function buildPlayerView(room, token) {
  const viewer = room.players.find((p) => !p.isLocalPass && p.token === token) || null;
  const isHost = room.hostToken === token;
  const hostIsPlaying = room.players.some((p) => p.isHostPlayer);

  // Clasificación acumulada del Torneo Familiar (solo suma rondas ya terminadas -> cero fugas en vivo)
  const leaderboard = room.players
    .map((p) => {
      const lb = (room.leaderboard && room.leaderboard[p.id]) || { totalPoints: 0, medals: [] };
      return {
        playerId: p.id,
        playerName: p.name,
        totalPoints: lb.totalPoints,
        medals: lb.medals.slice(-6)
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints || a.playerName.localeCompare(b.playerName, 'es'));

  const base = {
    code: room.code,
    status: room.status, // 'LOBBY' | 'PLAYING' | 'ENDED'
    roundNumber: room.match ? room.match.roundNumber : 0,
    twoInvestigators: room.options.twoInvestigators,
    isHost,
    hostIsPlaying,
    stagesMeta: STAGES_META,
    leaderboard,
    me: viewer
      ? {
          id: viewer.id,
          name: viewer.name,
          recoveryPin: viewer.pin
        }
      : null,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHostPlayer: p.isHostPlayer,
      isLocalPass: p.isLocalPass
    }))
  };

  if (!room.match) {
    return base;
  }

  const m = room.match;
  const myAssignment = viewer ? m.assignments[viewer.id] || null : null;

  // Para el dispositivo anfitrión: SOLO metadatos públicos de los jugadores "Sin Móvil" (NUNCA sus sobres)
  const localPassPlayers = isHost
    ? room.players
        .filter((p) => p.isLocalPass)
        .map((p) => ({
          id: p.id,
          name: p.name,
          hasPin: Boolean(p.pin),
          isInvestigator: Boolean(m.assignments[p.id]?.isInvestigator),
          characterTitle: m.assignments[p.id]?.envelopeA?.title || ''
        }))
    : [];

  const publicClues = m.clues.map((c) => ({
    id: c.id,
    title: c.title,
    unlocked: c.unlocked,
    text: c.unlocked || room.status === 'ENDED' ? c.text : null
  }));

  const canControlJustice =
    (!hostIsPlaying && isHost) || Boolean(myAssignment && myAssignment.isInvestigator);

  const g = m.gamification;
  // Termómetro agregado de sospecha (solo conteos anónimos, sin revelar quién votó a quién)
  const radarCounts = {};
  for (const targetId of Object.values(g.radarVotes)) {
    radarCounts[targetId] = (radarCounts[targetId] || 0) + 1;
  }
  const radarTop = Object.entries(radarCounts)
    .map(([playerId, votes]) => ({ playerId, votes }))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, 4);

  const myGamification = viewer
    ? {
        ready: Boolean(g.readyByPlayer[viewer.id]),
        alibi: g.alibiByPlayer[viewer.id] || '',
        missionDone: Boolean(g.missionDoneByPlayer[viewer.id]),
        actingVote: g.actingVotes[viewer.id] || '',
        radarVote: g.radarVotes[viewer.id] || '',
        finalBet: g.finalBets[viewer.id] || '',
        notebookVote: (g.notebookVotes && g.notebookVotes[viewer.id]) || ''
      }
    : null;

  // Durante PLAYING solo el propio autor recibe su libreta sincronizada (100 % privada)
  const myNotebook = viewer && g.notebooksByPlayer ? g.notebooksByPlayer[viewer.id] || null : null;

  const view = {
    ...base,
    stage: m.stage,
    scandal: m.scandal,
    twist: m.twist,
    prologue: m.prologue,
    alibiOptions: m.alibiOptions,
    hasAccomplice: Boolean(m.solution.accomplicePlayerId),
    publicRoster: m.publicRoster.map((r) => ({
      ...r,
      publicAlibi: g.alibiByPlayer[r.playerId] || '',
      isReady: Boolean(g.readyByPlayer[r.playerId])
    })),
    myAssignment,
    myGamification,
    myNotebook,
    gamificationPublic: {
      readyCount: Object.keys(g.readyByPlayer).length,
      totalPlayers: room.players.length,
      actingVotesCount: Object.keys(g.actingVotes).length,
      radarVotesCount: Object.keys(g.radarVotes).length,
      finalBetsCount: Object.keys(g.finalBets).length,
      radarTop: m.stage >= 3 ? radarTop : [],
      activeDuel: g.activeDuel,
      timerEndsAt: g.timerEndsAt,
      timerLabel: g.timerLabel,
      serverNow: Date.now()
    },
    localPassPlayers,
    clues: publicClues,
    canControlJustice,
    verdict: m.verdict
  };

  if (room.status === 'ENDED') {
    const nbVotes = g.notebookVotes || {};
    const nbVoteCounts = {};
    for (const tid of Object.values(nbVotes)) {
      nbVoteCounts[tid] = (nbVoteCounts[tid] || 0) + 1;
    }

    const notebooksGallery = m.publicRoster.map((r) => {
      const nb = (g.notebooksByPlayer && g.notebooksByPlayer[r.playerId]) || {
        generalNotes: '',
        clueNotes: '',
        entries: {},
        detailUnits: 0
      };
      return {
        playerId: r.playerId,
        playerName: r.playerName,
        characterCode: r.characterCode,
        characterTitle: r.characterTitle,
        isInvestigator: r.isInvestigator,
        votesReceived: nbVoteCounts[r.playerId] || 0,
        detailUnits: nb.detailUnits || 0,
        generalNotes: nb.generalNotes || '',
        clueNotes: nb.clueNotes || '',
        entries: nb.entries || {}
      };
    });

    view.reveal = {
      solution: m.solution,
      roundScores: g.roundScores || {},
      notebooksGallery,
      totalNotebookVotes: Object.keys(nbVotes).length,
      allRoles: m.publicRoster.map((r) => {
        const a = m.assignments[r.playerId];
        const rs = (g.roundScores && g.roundScores[r.playerId]) || {
          points: 0,
          breakdown: [],
          medals: []
        };
        return {
          playerId: r.playerId,
          playerName: r.playerName,
          characterTitle: a.envelopeA.title,
          isInvestigator: a.isInvestigator,
          jobTitle: a.envelopeB ? a.envelopeB.title : 'INVESTIGACIÓN JUDICIAL',
          roleKey: a.envelopeC ? a.envelopeC.key : 'JUSTICE',
          roleTitle: a.envelopeC ? a.envelopeC.title : a.envelopeA.title,
          roundPoints: rs.points,
          breakdown: rs.breakdown,
          medals: rs.medals
        };
      })
    };
  }

  return view;
}

function broadcastRoom(room) {
  room.updatedAt = Date.now();
  scheduleSnapshotSave();
  for (const client of room.sseClients) {
    try {
      const payload = JSON.stringify(buildPlayerView(room, client.token));
      client.res.write(`data: ${payload}\n\n`);
    } catch (_) {
      room.sseClients.delete(client);
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 250000) {
        req.destroy();
        reject(new Error('Payload demasiado grande'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('Formato JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const data = JSON.stringify(obj);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;
    const clientIp = getClientIp(req);

    // 0. Healthcheck para plataformas cloud (Render, Railway, Fly.io, Koyeb, Docker)
    if (req.method === 'GET' && (pathname === '/healthz' || pathname === '/api/health')) {
      return sendJson(res, 200, {
        ok: true,
        service: 'el-clan-de-los-garrochos',
        activeRooms: rooms.size,
        uptimeSec: Math.floor(process.uptime())
      });
    }

    // 1. Info de red + QR SVG offline (compatible con nube HTTPS y con Wi-Fi local)
    if (req.method === 'GET' && pathname === '/api/net-info') {
      const roomCode = (reqUrl.searchParams.get('room') || '').toUpperCase();
      const originOverride = String(reqUrl.searchParams.get('origin') || '').replace(/\/+$/, '');
      const lanIps = getLanAddresses();
      const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
      const isLocalhost =
        hostHeader.startsWith('localhost') || hostHeader.startsWith('127.0.0.1');

      let baseUrl;
      if (PUBLIC_URL) {
        baseUrl = PUBLIC_URL;
      } else if (
        originOverride &&
        /^https?:\/\//i.test(originOverride) &&
        !originOverride.includes('localhost') &&
        !originOverride.includes('127.0.0.1')
      ) {
        baseUrl = originOverride;
      } else if (isLocalhost && lanIps.length > 0) {
        baseUrl = `http://${lanIps[0].ip}:${PORT}`;
      } else {
        const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
        baseUrl = `${proto}://${hostHeader}`;
      }

      const joinUrl = roomCode ? `${baseUrl}/?sala=${encodeURIComponent(roomCode)}` : baseUrl;
      const qrSvg = generateQrSvg(joinUrl);
      return sendJson(res, 200, { port: PORT, isCloud: Boolean(PUBLIC_URL || !isLocalhost), joinUrl, qrSvg });
    }

    // 2. Crear nueva sala
    if (req.method === 'POST' && pathname === '/api/rooms') {
      if (!checkRoomCreateLimit(clientIp)) {
        return sendJson(res, 429, {
          error: 'Has creado demasiadas salas seguidas desde esta conexión. Reutiliza tu sala actual o espera unos minutos.'
        });
      }
      evictStaleRoomsIfNeeded();
      const body = await readJsonBody(req);
      const hostName = String(body.hostName || '').trim();
      const hostPlays = body.hostPlays !== false;
      if (hostPlays && !hostName) {
        return sendJson(res, 400, { error: 'Escribe tu nombre para participar en la sala.' });
      }

      const code = generateRoomCode();
      const hostToken = randomId(16);

      const room = {
        code,
        hostToken,
        status: 'LOBBY',
        options: {
          twoInvestigators: Boolean(body.twoInvestigators)
        },
        history: {
          usedScandals: [],
          usedTwists: [],
          investigatorCountByPlayer: {},
          recentCharactersByPlayer: {},
          recentJobsByPlayer: {}
        },
        leaderboard: {},
        players: [],
        match: null,
        sseClients: new Set(),
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      if (hostPlays) {
        room.players.push({
          id: 'p_' + randomId(6),
          name: hostName.slice(0, 28),
          token: hostToken,
          pin: randomPin4(),
          isHostPlayer: true,
          isLocalPass: false
        });
      }

      rooms.set(code, room);
      scheduleSnapshotSave();
      return sendJson(res, 200, {
        code,
        token: hostToken,
        state: buildPlayerView(room, hostToken)
      });
    }

    // Rutas /api/rooms/:code/...
    const roomMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9]+)(?:\/([a-z-]+))?$/);
    if (roomMatch) {
      const code = roomMatch[1].toUpperCase();
      const action = roomMatch[2] || 'state';
      const room = rooms.get(code);
      if (!room) {
        return sendJson(res, 404, { error: 'No existe ninguna sala activa con ese código.' });
      }

      const token =
        req.headers['x-player-token'] || reqUrl.searchParams.get('token') || '';

      // SSE Stream en tiempo real (X-Accel-Buffering: no evita buffering en proxies cloud como Render/Nginx/Cloudflare)
      if (req.method === 'GET' && action === 'events') {
        if (room.sseClients.size >= MAX_SSE_PER_ROOM) {
          return sendJson(res, 429, { error: 'La sala ha alcanzado el límite máximo de conexiones simultáneas.' });
        }
        res.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
          Connection: 'keep-alive'
        });
        const client = { token, res };
        room.sseClients.add(client);
        res.write(`data: ${JSON.stringify(buildPlayerView(room, token))}\n\n`);

        const keepAlive = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch (_) {
            clearInterval(keepAlive);
            room.sseClients.delete(client);
          }
        }, 20000);

        req.on('close', () => {
          clearInterval(keepAlive);
          room.sseClients.delete(client);
        });
        return;
      }

      // Estado filtrado del jugador
      if (req.method === 'GET' && action === 'state') {
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Unirse o reconectarse con PIN anti-suplantación
      if (req.method === 'POST' && action === 'join') {
        if (!checkRateLimit(clientIp)) {
          return sendJson(res, 429, {
            error: 'Demasiados intentos fallidos de PIN. Espera 1 minuto antes de reintentar.'
          });
        }

        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().slice(0, 28);
        const recoveryPin = String(body.pin || '').trim();

        if (!name) {
          return sendJson(res, 400, { error: 'Escribe tu nombre para entrar en la sala.' });
        }

        // Reconexión directa si conserva su token criptográfico válido
        if (token) {
          const existingByToken = room.players.find((p) => !p.isLocalPass && p.token === token);
          if (existingByToken) {
            return sendJson(res, 200, {
              code: room.code,
              token: existingByToken.token,
              state: buildPlayerView(room, existingByToken.token)
            });
          }
        }

        // ¿Existe ya un jugador con ese nombre? -> EXIGIR SU PIN DE 4 DÍGITOS (impide suplantación)
        const existingByName = room.players.find(
          (p) => !p.isLocalPass && p.name.toLowerCase() === name.toLowerCase()
        );
        if (existingByName) {
          if (!recoveryPin) {
            return sendJson(res, 401, {
              needsPin: true,
              error: `El nombre «${existingByName.name}» ya está en la sala. Si eres tú reconectándote desde otro navegador, introduce tu PIN personal de 4 dígitos (o usa otro nombre si eres otra persona).`
            });
          }
          if (recoveryPin !== existingByName.pin) {
            recordFailedAttempt(clientIp);
            return sendJson(res, 403, {
              needsPin: true,
              error: 'PIN de recuperación incorrecto. Nadie puede entrar en el perfil de otro jugador sin su PIN.'
            });
          }
          return sendJson(res, 200, {
            code: room.code,
            token: existingByName.token,
            state: buildPlayerView(room, existingByName.token)
          });
        }

        if (room.status !== 'LOBBY') {
          return sendJson(res, 400, {
            error: 'La partida ya está en marcha y no admite jugadores nuevos hasta la siguiente ronda.'
          });
        }

        if (room.players.length >= 15) {
          return sendJson(res, 400, { error: 'La sala ya ha alcanzado el máximo de 15 jugadores.' });
        }

        // Comprobar también colisión con nombres locales
        if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
          return sendJson(res, 400, { error: 'Ya hay un familiar sin móvil con ese nombre en la sala.' });
        }

        const playerToken = randomId(16);
        room.players.push({
          id: 'p_' + randomId(6),
          name,
          token: playerToken,
          pin: randomPin4(),
          isHostPlayer: false,
          isLocalPass: false
        });
        broadcastRoom(room);
        return sendJson(res, 200, {
          code: room.code,
          token: playerToken,
          state: buildPlayerView(room, playerToken)
        });
      }

      // Añadir jugador local ("Modo Pasar Dispositivo")
      if (req.method === 'POST' && action === 'add-local') {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo quien creó la sala puede añadir jugadores locales.' });
        }
        if (room.status !== 'LOBBY') {
          return sendJson(res, 400, { error: 'Solo se pueden añadir jugadores en la sala de espera.' });
        }
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().slice(0, 28);
        if (!name) return sendJson(res, 400, { error: 'Escribe el nombre del familiar.' });
        if (room.players.length >= 15) {
          return sendJson(res, 400, { error: 'Máximo 15 jugadores por partida.' });
        }
        if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
          return sendJson(res, 400, { error: 'Ese nombre ya está en la lista.' });
        }
        room.players.push({
          id: 'p_' + randomId(6),
          name,
          token: 'local_' + randomId(12),
          pin: null, // El propio familiar crea su PIN privado de 4 dígitos la primera vez que abre su sobre
          isHostPlayer: false,
          isLocalPass: true
        });
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Abrir sobre privado de un jugador "Sin Móvil" protegido con PIN personal
      if (req.method === 'POST' && action === 'local-envelope') {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Acceso permitido únicamente desde el dispositivo anfitrión.' });
        }
        if (!room.match) {
          return sendJson(res, 400, { error: 'Aún no se han repartido los sobres.' });
        }
        if (!checkRateLimit(clientIp)) {
          return sendJson(res, 429, { error: 'Demasiados intentos de PIN fallidos. Espera 1 minuto.' });
        }

        const body = await readJsonBody(req);
        const lp = room.players.find((p) => p.isLocalPass && p.id === String(body.playerId || ''));
        if (!lp) {
          return sendJson(res, 404, { error: 'Jugador local no encontrado.' });
        }

        const pin = String(body.pin || '').trim();
        if (!/^\d{4}$/.test(pin)) {
          return sendJson(res, 400, { error: 'El PIN privado debe tener exactamente 4 cifras numéricas.' });
        }

        if (!lp.pin) {
          // Primera apertura: guarda su PIN personal para toda la sesión y siguientes rondas
          lp.pin = pin;
          broadcastRoom(room);
        } else if (lp.pin !== pin) {
          recordFailedAttempt(clientIp);
          return sendJson(res, 403, { error: 'PIN incorrecto. Este sobre está protegido por su dueño.' });
        }

        const g = room.match.gamification;
        return sendJson(res, 200, {
          assignment: room.match.assignments[lp.id],
          playerGamification: {
            ready: Boolean(g.readyByPlayer[lp.id]),
            alibi: g.alibiByPlayer[lp.id] || '',
            missionDone: Boolean(g.missionDoneByPlayer[lp.id]),
            actingVote: g.actingVotes[lp.id] || '',
            radarVote: g.radarVotes[lp.id] || '',
            finalBet: g.finalBets[lp.id] || '',
            notebookVote: (g.notebookVotes && g.notebookVotes[lp.id]) || ''
          }
        });
      }

      // Quitar jugador en el lobby
      if (req.method === 'POST' && action === 'remove-player') {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo el anfitrión puede quitar jugadores.' });
        }
        if (room.status !== 'LOBBY') {
          return sendJson(res, 400, { error: 'No se pueden quitar jugadores con la partida empezada.' });
        }
        const body = await readJsonBody(req);
        const target = room.players.find((p) => p.id === body.playerId);
        if (target && target.isHostPlayer) {
          return sendJson(res, 400, { error: 'No puedes eliminarte a ti mismo siendo el anfitrión.' });
        }
        room.players = room.players.filter((p) => p.id !== body.playerId);
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Cambiar opciones en el lobby
      if (req.method === 'POST' && action === 'options') {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo el anfitrión puede cambiar opciones.' });
        }
        if (room.status !== 'LOBBY') {
          return sendJson(res, 400, { error: 'Las opciones solo se cambian antes de repartir.' });
        }
        const body = await readJsonBody(req);
        if (typeof body.twoInvestigators === 'boolean') {
          room.options.twoInvestigators = body.twoInvestigators;
        }
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Empezar partida o lanzar NUEVA RONDA (solo en LOBBY o cuando la ronda anterior está en ENDED)
      if (req.method === 'POST' && (action === 'start' || action === 'new-round')) {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo quien creó la sala puede repartir una nueva partida.' });
        }
        if (action === 'start' && room.status !== 'LOBBY') {
          return sendJson(res, 400, { error: 'La partida ya ha comenzado.' });
        }
        if (action === 'new-round' && room.status !== 'ENDED' && !bodyForceAllowed(reqUrl)) {
          return sendJson(res, 400, { error: 'Primero debe dictarse sentencia antes de empezar la siguiente ronda.' });
        }
        if (room.players.length < 4) {
          return sendJson(res, 400, {
            error: 'Se necesitan al menos 4 jugadores en la sala (1 Juez y al menos 3 sospechosos).'
          });
        }

        const prevRound = room.match ? room.match.roundNumber : 0;
        room.match = generateMatch(room.players, {
          twoInvestigators: room.options.twoInvestigators,
          previousRound: prevRound,
          history: room.history
        });
        room.status = 'PLAYING';
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Volver al lobby (solo cuando la ronda ya terminó)
      if (req.method === 'POST' && action === 'back-to-lobby') {
        if (token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo el anfitrión puede volver a la sala de espera.' });
        }
        if (room.status === 'PLAYING') {
          return sendJson(res, 400, { error: 'Termina la partida actual antes de volver a la sala de espera.' });
        }
        room.status = 'LOBBY';
        room.match = null;
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Acciones interactivas de gamificación de cualquier jugador (móvil o local con PIN)
      if (req.method === 'POST' && action === 'player-action') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'No hay una partida activa.' });
        }
        const body = await readJsonBody(req);
        let actor = null;
        if (body.localAuth && token === room.hostToken) {
          const lp = room.players.find((p) => p.isLocalPass && p.id === body.localAuth.playerId);
          if (lp && lp.pin && lp.pin === String(body.localAuth.pin).trim()) actor = lp;
        } else {
          actor = room.players.find((p) => !p.isLocalPass && p.token === token) || null;
        }
        if (!actor) {
          return sendJson(res, 403, { error: 'Jugador no autenticado.' });
        }

        const g = room.match.gamification;
        const assign = room.match.assignments[actor.id];
        const actType = String(body.type || '');

        if (actType === 'ready') {
          if (!assign.isInvestigator) {
            const alibi = String(body.alibi || '').trim().slice(0, 140);
            if (alibi) g.alibiByPlayer[actor.id] = alibi;
          }
          g.readyByPlayer[actor.id] = true;
        } else if (actType === 'mission') {
          g.missionDoneByPlayer[actor.id] = Boolean(body.done);
        } else if (actType === 'acting-vote') {
          const tid = String(body.targetPlayerId || '');
          if (tid && tid !== actor.id && room.match.assignments[tid] && !room.match.assignments[tid].isInvestigator) {
            g.actingVotes[actor.id] = tid;
          }
        } else if (actType === 'radar-vote') {
          const tid = String(body.targetPlayerId || '');
          if (tid && room.match.assignments[tid] && !room.match.assignments[tid].isInvestigator) {
            g.radarVotes[actor.id] = tid;
          }
        } else if (actType === 'final-bet') {
          const tid = String(body.targetPlayerId || '');
          if (tid && tid !== actor.id && room.match.assignments[tid] && !room.match.assignments[tid].isInvestigator) {
            g.finalBets[actor.id] = tid;
          }
        }

        broadcastRoom(room);
        return sendJson(res, 200, {
          state: buildPlayerView(room, token),
          playerGamification: {
            ready: Boolean(g.readyByPlayer[actor.id]),
            alibi: g.alibiByPlayer[actor.id] || '',
            missionDone: Boolean(g.missionDoneByPlayer[actor.id]),
            actingVote: g.actingVotes[actor.id] || '',
            radarVote: g.radarVotes[actor.id] || '',
            finalBet: g.finalBets[actor.id] || ''
          }
        });
      }

      // Avanzar Etapa (1 -> 2 -> 3 -> 4) y desbloquear pistas correspondientes automáticamente
      if (req.method === 'POST' && action === 'advance-stage') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'No hay una partida activa.' });
        }
        const body = await readJsonBody(req);
        // Tanto El/La Juez (y Fiscal) como el Anfitrión de la sala pueden avanzar las etapas públicas (1 -> 2 -> 3 -> 4)
        const allowed =
          hasJudicialAuthority(room, token, body.localAuth) ||
          token === room.hostToken;
        if (!allowed) {
          return sendJson(res, 403, { error: 'Solo el Juez o la Juez (o el anfitrión de la sala) puede avanzar a la siguiente etapa.' });
        }

        const nextStage = Math.min(4, Math.max(1, Number(body.targetStage || room.match.stage + 1)));
        room.match.stage = nextStage;
        room.match.gamification.activeDuel = null;
        room.match.gamification.timerEndsAt = null;

        // Desbloqueo automático de Pista 1 en Etapa 3 y Pista 2 en Etapa 4
        if (nextStage >= 3) {
          const c1 = room.match.clues.find((c) => c.id === 1);
          if (c1) c1.unlocked = true;
        }
        if (nextStage >= 4) {
          const c2 = room.match.clues.find((c) => c.id === 2);
          if (c2) c2.unlocked = true;
        }

        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Cronómetro en vivo y Careos Cara a Cara (20s turno / 45s Careo VS)
      if (req.method === 'POST' && action === 'start-timer') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'No hay una partida activa.' });
        }
        const body = await readJsonBody(req);
        if (!hasJudicialAuthority(room, token, body.localAuth) && token !== room.hostToken) {
          return sendJson(res, 403, { error: 'Solo el Juez o la Juez o el anfitrión pueden iniciar el cronómetro.' });
        }
        const seconds = Math.min(300, Math.max(10, Number(body.seconds || 30)));
        room.match.gamification.timerEndsAt = Date.now() + seconds * 1000;
        room.match.gamification.timerLabel = String(body.label || 'Tiempo en marcha').slice(0, 80);

        if (body.duelP1 && body.duelP2 && body.duelP1 !== body.duelP2) {
          room.match.gamification.activeDuel = {
            p1Id: String(body.duelP1),
            p2Id: String(body.duelP2)
          };
        } else if (body.clearDuel) {
          room.match.gamification.activeDuel = null;
        }

        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Desbloquear Pista Judicial (EXCLUSIVO del Juez o la Juez / Fiscal, o Director no jugador)
      if (req.method === 'POST' && action === 'unlock-clue') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'No hay una partida activa.' });
        }
        const body = await readJsonBody(req);
        if (!hasJudicialAuthority(room, token, body.localAuth)) {
          return sendJson(res, 403, {
            error: 'Solo el Juez o la Juez (o el Fiscal Anticorrupción) tiene autoridad para desbloquear pistas judiciales.'
          });
        }
        const clue = room.match.clues.find((c) => c.id === Number(body.clueId));
        if (clue) {
          clue.unlocked = true;
          broadcastRoom(room);
        }
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Dictar Sentencia Final (EXCLUSIVO del Juez o la Juez / Fiscal, o Director no jugador)
      if (req.method === 'POST' && action === 'verdict') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'No hay una partida en curso.' });
        }
        const body = await readJsonBody(req);
        if (!hasJudicialAuthority(room, token, body.localAuth)) {
          return sendJson(res, 403, {
            error: 'Solo el Juez o la Juez tiene autoridad para dictar sentencia oficial.'
          });
        }

        const accusedCulpritPlayerId = String(body.accusedCulpritPlayerId || '');
        const accusedAccomplicePlayerId = body.accusedAccomplicePlayerId
          ? String(body.accusedAccomplicePlayerId)
          : null;

        if (!accusedCulpritPlayerId) {
          return sendJson(res, 400, { error: 'Selecciona al sospechoso acusado de tener las pruebas.' });
        }
        if (accusedAccomplicePlayerId && accusedAccomplicePlayerId === accusedCulpritPlayerId) {
          return sendJson(res, 400, {
            error: 'El autor principal y el cómplice no pueden ser la misma persona.'
          });
        }

        const culpritTarget = room.match.assignments[accusedCulpritPlayerId];
        if (!culpritTarget || culpritTarget.isInvestigator) {
          return sendJson(res, 400, { error: 'El acusado debe ser uno de los sospechosos de la sala.' });
        }
        if (accusedAccomplicePlayerId) {
          const accTarget = room.match.assignments[accusedAccomplicePlayerId];
          if (!accTarget || accTarget.isInvestigator) {
            return sendJson(res, 400, { error: 'El cómplice acusado debe ser uno de los sospechosos.' });
          }
        }

        const viewer =
          (body.localAuth && room.players.find((p) => p.id === body.localAuth.playerId)) ||
          room.players.find((p) => p.token === token);

        const sol = room.match.solution;
        const hitCulprit = accusedCulpritPlayerId === sol.culpritPlayerId;
        const hitAccomplice =
          sol.accomplicePlayerId !== null &&
          accusedAccomplicePlayerId === sol.accomplicePlayerId;

        room.match.verdict = {
          byName: viewer ? viewer.name : 'El Juzgado',
          accusedCulpritPlayerId,
          accusedAccomplicePlayerId,
          hitCulprit,
          hitAccomplice
        };
        room.match.stage = 5;
        room.status = 'ENDED';
        recalculateEndedRoundAndLeaderboard(room);
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }

      // Guardar apuntes detallados de la Libreta Privada (durante la partida, 100 % privado hasta Etapa 5)
      if (req.method === 'POST' && action === 'save-notebook') {
        if (!room.match || room.status !== 'PLAYING') {
          return sendJson(res, 400, { error: 'La libreta solo se edita mientras la partida está en curso.' });
        }
        const body = await readJsonBody(req);
        let actor = null;
        if (body.localAuth && token === room.hostToken) {
          const lp = room.players.find((p) => p.isLocalPass && p.id === body.localAuth.playerId);
          if (lp && lp.pin && lp.pin === String(body.localAuth.pin).trim()) actor = lp;
        } else {
          actor = room.players.find((p) => !p.isLocalPass && p.token === token) || null;
        }
        if (!actor) {
          return sendJson(res, 403, { error: 'Jugador no autenticado.' });
        }

        const validSuspectIds = room.match.publicRoster
          .filter((r) => !r.isInvestigator)
          .map((r) => r.playerId);

        if (!room.match.gamification.notebooksByPlayer) {
          room.match.gamification.notebooksByPlayer = {};
        }
        const cleanNb = sanitizeNotebookPayload(body.notebook, validSuspectIds);
        room.match.gamification.notebooksByPlayer[actor.id] = cleanNb;
        room.updatedAt = Date.now();
        scheduleSnapshotSave();
        // No hacemos broadcastRoom para no interrumpir al resto y mantener privacidad absoluta
        return sendJson(res, 200, { ok: true, detailUnits: cleanNb.detailUnits });
      }

      // Votar la «Libreta Más Elaborada» en Etapa 5 (status === 'ENDED')
      if (req.method === 'POST' && action === 'vote-notebook') {
        if (!room.match || room.status !== 'ENDED') {
          return sendJson(res, 400, { error: 'La votación de libretas se abre al dictarse sentencia en la Etapa 5.' });
        }
        const body = await readJsonBody(req);
        let actor = null;
        if (body.localAuth && token === room.hostToken) {
          const lp = room.players.find((p) => p.isLocalPass && p.id === body.localAuth.playerId);
          if (lp && lp.pin && lp.pin === String(body.localAuth.pin).trim()) actor = lp;
        } else {
          actor = room.players.find((p) => !p.isLocalPass && p.token === token) || null;
        }
        if (!actor) {
          return sendJson(res, 403, { error: 'Jugador no autenticado.' });
        }

        const targetId = String(body.targetPlayerId || '');
        if (!targetId || targetId === actor.id || !room.match.assignments[targetId]) {
          return sendJson(res, 400, { error: 'Elige la libreta de otro participante para votar.' });
        }

        if (!room.match.gamification.notebookVotes) {
          room.match.gamification.notebookVotes = {};
        }
        room.match.gamification.notebookVotes[actor.id] = targetId;
        recalculateEndedRoundAndLeaderboard(room);
        broadcastRoom(room);
        return sendJson(res, 200, buildPlayerView(room, token));
      }
    }

    // 3. Archivos estáticos
    let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
    if (!safePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403, SECURITY_HEADERS);
      return res.end('Forbidden');
    }

    fs.readFile(safePath, (err, content) => {
      if (err) {
        fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err2, idxContent) => {
          if (err2) {
            res.writeHead(404, SECURITY_HEADERS);
            return res.end('Not found');
          }
          res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
          res.end(idxContent);
        });
        return;
      }
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(content);
    });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Error interno del servidor' });
  }
});

function bodyForceAllowed(reqUrl) {
  return reqUrl.searchParams.get('force') === '1';
}

function gracefulShutdown() {
  saveRoomsSnapshotSync();
  process.exit(0);
}
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanAddresses();
  console.log(`\n========================================================`);
  console.log(`  EL CLAN DE LOS GARROCHOS - JUEGO WEB ACTIVO (BLINDADO)`);
  console.log(`  Local:   http://localhost:${PORT}`);
  if (ips.length > 0) {
    ips.forEach((n) => console.log(`  Wi-Fi:   http://${n.ip}:${PORT}  (${n.iface})`));
  }
  console.log(`========================================================\n`);
});
