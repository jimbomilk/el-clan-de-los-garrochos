// Frontend SPA Guiado y Gamificado (v4):
// EL CLAN DE LOS GARROCHOS · LOS TRAPOS SUCIOS DEL POLÍTICO
// Incluye historia explicada paso a paso, 5 etapas guiadas, puntos, misiones, votaciones, careos y ranking familiar.

'use strict';

const state = {
  roomCode: localStorage.getItem('rochos_room') || '',
  token: localStorage.getItem('rochos_token') || '',
  room: null,
  netInfo: null,
  activeTab: 'stage', // 'stage' (Guía y Acción de Etapa) | 'envelopes' | 'clues' | 'notebook' | 'ranking' | 'localpass'
  openedEnvA: false,
  openedEnvB: false,
  revealRoleC: false,
  modalRevealRoleC: false,
  showStoryGuide: true,
  selectedAlibi: '',
  duelP1: '',
  duelP2: '',
  clockOffsetMs: 0,
  needsJoinPin: false,
  pendingJoinCode: '',
  pendingJoinName: '',
  accusedCulprit: '',
  accusedAccomplice: '',
  confirmingVerdict: false,
  localModal: null,
  notebookFilter: 'all', // 'all' | 'prime' | 'unknown' | 'discarded'
  notebookSyncState: 'saved', // 'saved' | 'saving' | 'dirty'
  lastUnlockedCount: 0,
  lastStage: 0,
  copiedToast: false,
  errorMsg: '',
  sse: null
};

// Resincronización automática en redes móviles 4G/5G cuando el jugador desbloquea el móvil o recupera cobertura
async function resyncOnWake() {
  if (!state.roomCode || !state.token) return;
  try {
    const fresh = await api(`/api/rooms/${encodeURIComponent(state.roomCode)}/state`);
    syncServerClock(fresh);
    state.room = fresh;
    if (!state.sse || state.sse.readyState === 2) {
      connectSSE();
    }
    render();
  } catch (_) {}
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') resyncOnWake();
});
window.addEventListener('online', resyncOnWake);

function getPublicJoinUrl() {
  if (state.netInfo?.joinUrl) return state.netInfo.joinUrl;
  return `${window.location.origin}/?sala=${encodeURIComponent(state.roomCode)}`;
}

function shareOnWhatsApp() {
  const url = getPublicJoinUrl();
  const msg = `🎩⚖️ ¡Entra a nuestra partida de *EL CLAN DE LOS GARROCHOS*! Código de sala: *${state.roomCode}*\n👉 Pulsa aquí desde tu móvil: ${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
}

async function shareOrCopyJoinUrl() {
  const url = getPublicJoinUrl();
  if (navigator.share) {
    try {
      await navigator.share({
        title: `El Clan de los Garrochos · Sala ${state.roomCode}`,
        text: `Entra a nuestra partida (Sala ${state.roomCode}):`,
        url
      });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    state.copiedToast = true;
    render();
    setTimeout(() => {
      state.copiedToast = false;
      render();
    }, 2600);
  } catch (_) {
    window.prompt('Copia este enlace para invitar:', url);
  }
}

(function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const sala = (params.get('sala') || params.get('room') || '').toUpperCase().trim();
  if (sala && sala !== state.roomCode) {
    state.roomCode = sala;
    state.token = '';
    localStorage.setItem('rochos_room', sala);
    localStorage.removeItem('rochos_token');
  }
})();

// Reloj cada segundo para el cronómetro compartido en vivo (sin re-renderizar toda la página para no cortar inputs)
setInterval(() => {
  const el = document.getElementById('live-timer-digits');
  if (!el || !state.room?.gamificationPublic?.timerEndsAt) return;
  const nowServer = Date.now() + state.clockOffsetMs;
  const remSec = Math.max(
    0,
    Math.ceil((state.room.gamificationPublic.timerEndsAt - nowServer) / 1000)
  );
  const mins = Math.floor(remSec / 60);
  const secs = remSec % 60;
  el.textContent = mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;
  if (remSec === 0) {
    el.textContent = '¡TIEMPO!';
  }
}, 350);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showClueToast() {
  const el = document.getElementById('clue-toast');
  if (!el) return;
  el.classList.remove('hidden');
  setTimeout(() => {
    el.classList.add('hidden');
  }, 6000);
}

function toggleShield(show) {
  const el = document.getElementById('privacy-shield');
  if (show) {
    state.revealRoleC = false;
    closeLocalPassModal();
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
    render();
  }
}

async function api(path, method = 'GET', body = null) {
  const headers = {};
  if (state.token) headers['x-player-token'] = state.token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || 'Error de conexión');
    err.data = data;
    throw err;
  }
  return data;
}

function syncServerClock(room) {
  if (room?.gamificationPublic?.serverNow) {
    state.clockOffsetMs = room.gamificationPublic.serverNow - Date.now();
  }
}

function connectSSE() {
  if (state.sse) {
    state.sse.close();
    state.sse = null;
  }
  if (!state.roomCode) return;

  const es = new EventSource(
    `/api/rooms/${encodeURIComponent(state.roomCode)}/events?token=${encodeURIComponent(state.token)}`
  );
  es.onmessage = (ev) => {
    try {
      const nextRoom = JSON.parse(ev.data);
      syncServerClock(nextRoom);
      const prevRound = state.room ? state.room.roundNumber : 0;
      const prevStage = state.lastStage;
      const nextUnlocked = (nextRoom.clues || []).filter((c) => c.unlocked).length;

      if (nextRoom.roundNumber !== prevRound) {
        state.openedEnvA = false;
        state.openedEnvB = false;
        state.revealRoleC = false;
        state.selectedAlibi = nextRoom.myGamification?.alibi || (nextRoom.alibiOptions?.[0] || '');
        state.accusedCulprit = '';
        state.accusedAccomplice = '';
        state.confirmingVerdict = false;
        state.showStoryGuide = true;
        state.lastUnlockedCount = nextUnlocked;
        state.lastStage = nextRoom.stage || 1;
        closeLocalPassModal();
        state.activeTab = 'stage';
      } else {
        if (nextRoom.stage && nextRoom.stage !== prevStage) {
          state.lastStage = nextRoom.stage;
          state.activeTab = 'stage';
        }
        if (
          nextRoom.status === 'PLAYING' &&
          nextUnlocked > state.lastUnlockedCount &&
          state.activeTab !== 'clues' &&
          state.activeTab !== 'stage'
        ) {
          showClueToast();
        }
      }

      state.lastUnlockedCount = nextUnlocked;
      state.room = nextRoom;
      if (!state.selectedAlibi && nextRoom.alibiOptions?.length) {
        state.selectedAlibi = nextRoom.myGamification?.alibi || nextRoom.alibiOptions[0];
      }
      render();
    } catch (_) {}
  };
  state.sse = es;
}

async function refreshNetInfo() {
  if (!state.roomCode) return;
  try {
    state.netInfo = await api(
      `/api/net-info?room=${encodeURIComponent(state.roomCode)}&origin=${encodeURIComponent(window.location.origin)}`
    );
    render();
  } catch (_) {}
}

async function tryReconnect() {
  if (!state.roomCode || !state.token) {
    render();
    return;
  }
  try {
    state.room = await api(`/api/rooms/${encodeURIComponent(state.roomCode)}/state`);
    syncServerClock(state.room);
    if (state.room.roundNumber > 0) {
      state.openedEnvA = true;
      state.openedEnvB = true;
      state.lastStage = state.room.stage || 1;
      state.lastUnlockedCount = (state.room.clues || []).filter((c) => c.unlocked).length;
      state.selectedAlibi =
        state.room.myGamification?.alibi || (state.room.alibiOptions?.[0] || '');
    }
    connectSSE();
    refreshNetInfo();
    render();
  } catch (_) {
    state.token = '';
    localStorage.removeItem('rochos_token');
    render();
  }
}

// Acciones de sala
async function handleCreateRoom(ev) {
  ev.preventDefault();
  state.errorMsg = '';
  const hostName = document.getElementById('host-name').value.trim();
  const hostPlays = document.getElementById('host-plays').checked;
  const twoInvestigators = document.getElementById('two-inv').checked;
  if (hostPlays && !hostName) {
    state.errorMsg = 'Escribe tu nombre para participar (o desmarca «Yo también juego»).';
    return render();
  }
  try {
    const res = await api('/api/rooms', 'POST', { hostName, hostPlays, twoInvestigators });
    state.roomCode = res.code;
    state.token = res.token;
    state.room = res.state;
    localStorage.setItem('rochos_room', res.code);
    localStorage.setItem('rochos_token', res.token);
    window.history.replaceState({}, '', `/?sala=${res.code}`);
    connectSSE();
    refreshNetInfo();
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function handleJoinRoom(ev) {
  ev.preventDefault();
  state.errorMsg = '';
  const codeEl = document.getElementById('join-code');
  const nameEl = document.getElementById('join-name');
  const pinEl = document.getElementById('join-pin');

  const code = (codeEl ? codeEl.value : state.pendingJoinCode).trim().toUpperCase();
  const name = (nameEl ? nameEl.value : state.pendingJoinName).trim();
  const pin = pinEl ? pinEl.value.trim() : '';

  if (!code || !name) {
    state.errorMsg = 'Introduce el código de 4 letras de la sala y tu nombre.';
    return render();
  }
  state.pendingJoinCode = code;
  state.pendingJoinName = name;

  try {
    const res = await api(`/api/rooms/${encodeURIComponent(code)}/join`, 'POST', { name, pin });
    state.needsJoinPin = false;
    state.roomCode = res.code;
    state.token = res.token;
    state.room = res.state;
    localStorage.setItem('rochos_room', res.code);
    localStorage.setItem('rochos_token', res.token);
    window.history.replaceState({}, '', `/?sala=${res.code}`);
    connectSSE();
    refreshNetInfo();
    render();
  } catch (e) {
    if (e.data && e.data.needsPin) state.needsJoinPin = true;
    state.errorMsg = e.message;
    render();
  }
}

async function handleAddLocalPlayer(ev) {
  ev.preventDefault();
  const inp = document.getElementById('local-player-name');
  const name = inp ? inp.value.trim() : '';
  if (!name) return;
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/add-local`, 'POST', { name });
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function removePlayer(playerId) {
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/remove-player`, 'POST', { playerId });
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function toggleTwoInvestigators(checked) {
  try {
    state.room = await api(`/api/rooms/${state.roomCode}/options`, 'POST', {
      twoInvestigators: checked
    });
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function startOrReplay(endpoint) {
  try {
    state.errorMsg = '';
    state.openedEnvA = false;
    state.openedEnvB = false;
    state.revealRoleC = false;
    state.accusedCulprit = '';
    state.accusedAccomplice = '';
    state.confirmingVerdict = false;
    state.showStoryGuide = true;
    closeLocalPassModal();
    state.room = await api(`/api/rooms/${state.roomCode}/${endpoint}`, 'POST');
    syncServerClock(state.room);
    state.lastStage = state.room.stage || 1;
    state.selectedAlibi = state.room.alibiOptions?.[0] || '';
    state.activeTab = 'stage';
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

// Acciones de Gamificación
async function sendPlayerAction(payload, localAuth = null) {
  try {
    state.errorMsg = '';
    const res = await api(`/api/rooms/${state.roomCode}/player-action`, 'POST', {
      ...payload,
      localAuth
    });
    state.room = res.state;
    syncServerClock(state.room);
    if (state.localModal && res.playerGamification) {
      state.localModal.gamification = res.playerGamification;
      renderLocalModal();
    }
    render();
  } catch (e) {
    if (state.localModal) {
      state.localModal.error = e.message;
      renderLocalModal();
    } else {
      state.errorMsg = e.message;
      render();
    }
  }
}

async function advanceStage(targetStage, localAuth = null) {
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/advance-stage`, 'POST', {
      targetStage,
      localAuth
    });
    syncServerClock(state.room);
    state.lastStage = state.room.stage;
    state.activeTab = 'stage';
    if (state.localModal) renderLocalModal();
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function startSharedTimer(seconds, label, duelP1 = '', duelP2 = '', localAuth = null) {
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/start-timer`, 'POST', {
      seconds,
      label,
      duelP1,
      duelP2,
      clearDuel: !duelP1,
      localAuth
    });
    syncServerClock(state.room);
    render();
  } catch (e) {
    state.errorMsg = e.message;
    render();
  }
}

async function unlockClue(clueId, localAuth = null) {
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/unlock-clue`, 'POST', {
      clueId,
      localAuth
    });
    state.lastUnlockedCount = (state.room.clues || []).filter((c) => c.unlocked).length;
    if (state.localModal) renderLocalModal();
    render();
  } catch (e) {
    if (state.localModal) {
      state.localModal.error = e.message;
      renderLocalModal();
    } else {
      state.errorMsg = e.message;
      render();
    }
  }
}

function handlePrepareVerdict(ev) {
  ev.preventDefault();
  const artifactLabel = state.room?.scandal ? state.room.scandal.artifact : 'las pruebas';
  if (!state.accusedCulprit) {
    state.errorMsg = `Selecciona a quién acusas de tener ${artifactLabel}.`;
    return render();
  }
  if (state.accusedAccomplice && state.accusedAccomplice === state.accusedCulprit) {
    state.errorMsg = 'El acusado principal y el cómplice no pueden ser la misma persona.';
    return render();
  }
  state.errorMsg = '';
  state.confirmingVerdict = true;
  render();
}

async function confirmAndSendVerdict(localAuth = null) {
  try {
    state.errorMsg = '';
    await flushNotebookSyncNow();
    state.room = await api(`/api/rooms/${state.roomCode}/verdict`, 'POST', {
      accusedCulpritPlayerId: state.accusedCulprit,
      accusedAccomplicePlayerId: state.accusedAccomplice || null,
      localAuth
    });
    state.confirmingVerdict = false;
    closeLocalPassModal();
    state.activeTab = 'stage';
    render();
  } catch (e) {
    if (state.localModal) {
      state.localModal.error = e.message;
      renderLocalModal();
    } else {
      state.errorMsg = e.message;
      render();
    }
  }
}

function leaveRoom() {
  if (state.sse) state.sse.close();
  closeLocalPassModal();
  state.room = null;
  state.token = '';
  state.roomCode = '';
  state.needsJoinPin = false;
  localStorage.removeItem('rochos_room');
  localStorage.removeItem('rochos_token');
  window.history.replaceState({}, '', '/');
  render();
}

// === LIBRETA DE INVESTIGACIÓN ESTRUCTURADA Y VOTACIÓN DE LA MÁS ELABORADA ===
let notebookSyncTimer = null;

function getNotebookStorageKey() {
  return `rochos_nb_v2_${state.roomCode}_r${state.room?.roundNumber || 1}`;
}

function emptyNotebook() {
  return {
    generalNotes: '',
    clueNotes: '',
    entries: {}
  };
}

function normalizeEntry(raw) {
  const e = raw && typeof raw === 'object' ? raw : {};
  return {
    status: ['unknown', 'prime', 'discarded'].includes(e.status)
      ? e.status
      : e.discarded
      ? 'discarded'
      : 'unknown',
    quirk: String(e.quirk || ''),
    alibiVerdict: ['neutral', 'credible', 'lie'].includes(e.alibiVerdict)
      ? e.alibiVerdict
      : 'neutral',
    linkedIds: Array.isArray(e.linkedIds) ? e.linkedIds.slice() : [],
    details: String(e.details !== undefined ? e.details : e.text || '')
  };
}

function computeLocalDetailUnits(nb) {
  let units = 0;
  const g = String(nb.generalNotes || '').trim();
  const c = String(nb.clueNotes || '').trim();
  if (g.length >= 15) units += Math.min(4, Math.ceil(g.length / 40));
  if (c.length >= 10) units += Math.min(3, Math.ceil(c.length / 35));

  for (const rawE of Object.values(nb.entries || {})) {
    const e = normalizeEntry(rawE);
    if (e.status !== 'unknown') units += 1;
    if (e.quirk.trim().length >= 3) units += 1;
    if (e.alibiVerdict !== 'neutral') units += 1;
    if (e.linkedIds.length > 0) units += Math.min(2, e.linkedIds.length);
    if (e.details.trim().length >= 8) units += Math.min(3, Math.ceil(e.details.trim().length / 30));
  }
  return units;
}

function getDetailRankLabel(units) {
  if (units >= 15) return { label: '🏆 Nivel Sherlock · Candidata al Premio (+160 pts)', pct: 100 };
  if (units >= 8) return { label: '🔎 Expediente muy detallado', pct: Math.min(95, 50 + units * 3) };
  if (units >= 3) return { label: '🕵️ Apuntes en marcha', pct: 22 + units * 6 };
  return { label: '📝 Libreta recién abierta', pct: Math.max(6, units * 8) };
}

function loadNotebook() {
  let local = null;
  try {
    const raw = localStorage.getItem(getNotebookStorageKey());
    if (raw) local = JSON.parse(raw);
  } catch (_) {}

  // Si no hay copia local (por ejemplo si cambió de navegador y reconectó con PIN), hidratar desde myNotebook del servidor
  const srv = state.room?.myNotebook;
  const base = local && typeof local === 'object' ? local : srv && typeof srv === 'object' ? srv : emptyNotebook();

  const entries = {};
  if (base.entries && typeof base.entries === 'object') {
    for (const [sid, val] of Object.entries(base.entries)) {
      entries[sid] = normalizeEntry(val);
    }
  }
  return {
    generalNotes: String(base.generalNotes || ''),
    clueNotes: String(base.clueNotes || ''),
    entries
  };
}

function writeNotebookLocal(nb) {
  try {
    localStorage.setItem(getNotebookStorageKey(), JSON.stringify(nb));
  } catch (_) {}
}

function updateNotebookSyncBadgeDom() {
  const el = document.getElementById('nb-sync-indicator');
  if (!el) return;
  if (state.notebookSyncState === 'saving') {
    el.textContent = '⏳ Guardando apuntes…';
  } else if (state.notebookSyncState === 'dirty') {
    el.textContent = '✍️ Editando…';
  } else {
    el.textContent = '☁️ Libreta guardada en privado';
  }

  const meterFill = document.getElementById('nb-meter-fill');
  const meterText = document.getElementById('nb-meter-label');
  const meterCount = document.getElementById('nb-meter-count');
  if (meterFill && meterText && meterCount) {
    const units = computeLocalDetailUnits(loadNotebook());
    const info = getDetailRankLabel(units);
    meterFill.style.width = `${info.pct}%`;
    meterText.textContent = info.label;
    meterCount.textContent = `${units} detalles anotados`;
  }
}

async function flushNotebookSyncNow() {
  if (notebookSyncTimer) {
    clearTimeout(notebookSyncTimer);
    notebookSyncTimer = null;
  }
  if (!state.roomCode || !state.token || state.room?.status !== 'PLAYING' || !state.room?.me) {
    return;
  }
  try {
    state.notebookSyncState = 'saving';
    updateNotebookSyncBadgeDom();
    const nb = loadNotebook();
    await api(`/api/rooms/${state.roomCode}/save-notebook`, 'POST', { notebook: nb });
    state.notebookSyncState = 'saved';
    updateNotebookSyncBadgeDom();
  } catch (_) {
    state.notebookSyncState = 'dirty';
    updateNotebookSyncBadgeDom();
  }
}

function scheduleNotebookSync() {
  state.notebookSyncState = 'dirty';
  updateNotebookSyncBadgeDom();
  if (notebookSyncTimer) clearTimeout(notebookSyncTimer);
  notebookSyncTimer = setTimeout(() => {
    flushNotebookSyncNow();
  }, 450);
}

function updateNotebookGeneral(field, value) {
  const nb = loadNotebook();
  nb[field] = value;
  writeNotebookLocal(nb);
  scheduleNotebookSync();
}

function updateSuspectNoteText(suspectId, field, value) {
  const nb = loadNotebook();
  const cur = normalizeEntry(nb.entries[suspectId]);
  cur[field] = value;
  nb.entries[suspectId] = cur;
  writeNotebookLocal(nb);
  scheduleNotebookSync();
}

function setSuspectNoteField(suspectId, field, value) {
  const nb = loadNotebook();
  const cur = normalizeEntry(nb.entries[suspectId]);
  cur[field] = cur[field] === value && field === 'alibiVerdict' ? 'neutral' : value;
  nb.entries[suspectId] = cur;
  writeNotebookLocal(nb);
  scheduleNotebookSync();
  render();
}

function toggleSuspectLink(suspectId, targetSuspectId) {
  const nb = loadNotebook();
  const cur = normalizeEntry(nb.entries[suspectId]);
  const idx = cur.linkedIds.indexOf(targetSuspectId);
  if (idx >= 0) {
    cur.linkedIds.splice(idx, 1);
  } else {
    cur.linkedIds.push(targetSuspectId);
  }
  nb.entries[suspectId] = cur;
  writeNotebookLocal(nb);
  scheduleNotebookSync();
  render();
}

async function voteNotebook(targetPlayerId, localAuth = null) {
  try {
    state.errorMsg = '';
    state.room = await api(`/api/rooms/${state.roomCode}/vote-notebook`, 'POST', {
      targetPlayerId,
      localAuth
    });
    if (state.localModal) {
      state.localModal.gamification = {
        ...(state.localModal.gamification || {}),
        notebookVote: targetPlayerId
      };
      renderLocalModal();
    }
    render();
  } catch (e) {
    if (state.localModal) {
      state.localModal.error = e.message;
      renderLocalModal();
    } else {
      state.errorMsg = e.message;
      render();
    }
  }
}

function renderNotebooksGalleryCard(room) {
  const gallery = room.reveal?.notebooksGallery || [];
  if (!gallery.length) return '';

  const myId = room.me?.id || '';
  const myVote = room.myGamification?.notebookVote || '';
  const rosterById = {};
  for (const r of room.publicRoster || []) {
    rosterById[r.playerId] = r;
  }

  let maxVotes = 0;
  for (const item of gallery) {
    if (item.votesReceived > maxVotes) maxVotes = item.votesReceived;
  }

  // Ordenar mostrando primero las libretas con más detalles y votos para facilitar la lectura
  const sortedGallery = gallery
    .slice()
    .sort(
      (a, b) =>
        b.votesReceived - a.votesReceived ||
        b.detailUnits - a.detailUnits ||
        a.playerName.localeCompare(b.playerName, 'es')
    );

  const cardsHtml = sortedGallery
    .map((nb) => {
      const isMe = nb.playerId === myId;
      const isMyVote = myVote === nb.playerId;
      const isLeader = maxVotes > 0 && nb.votesReceived === maxVotes;

      const entryRows = Object.entries(nb.entries || {})
        .map(([sid, rawE]) => {
          const e = normalizeEntry(rawE);
          const hasAnything =
            e.status !== 'unknown' ||
            e.quirk.trim() ||
            e.alibiVerdict !== 'neutral' ||
            e.linkedIds.length > 0 ||
            e.details.trim();
          if (!hasAnything) return '';

          const target = rosterById[sid];
          const targetName = target ? `${target.playerName} (${target.characterTitle})` : sid;
          const statusBadge =
            e.status === 'prime'
              ? '<span class="badge badge-crimson" style="font-size:0.62rem;">🔥 Sospechoso</span>'
              : e.status === 'discarded'
              ? '<span class="badge" style="font-size:0.62rem; background:#374151; color:#e5e7eb;">❌ Descartado</span>'
              : '';
          const alibiBadge =
            e.alibiVerdict === 'credible'
              ? '<span style="color:#6ee7b7; font-size:0.72rem; font-weight:700;"> · ✅ Coartada creíble</span>'
              : e.alibiVerdict === 'lie'
              ? '<span style="color:#fde68a; font-size:0.72rem; font-weight:700;"> · 🤥 Coartada falsa</span>'
              : '';
          const linkNames = e.linkedIds
            .map((lid) => rosterById[lid]?.playerName)
            .filter(Boolean)
            .join(', ');

          return `
            <div class="nb-showcase-entry ${e.status === 'prime' ? 'entry-prime' : e.status === 'discarded' ? 'entry-discarded' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                <strong>👤 ${esc(targetName)}</strong>
                ${statusBadge}
              </div>
              ${alibiBadge ? `<div>${alibiBadge}</div>` : ''}
              ${e.quirk.trim() ? `<div style="color:#f5df93;">🎭 Rasgo anotado: <em>${esc(e.quirk)}</em></div>` : ''}
              ${linkNames ? `<div style="color:#93c5fd;">🕸️ Vínculos: ${esc(linkNames)}</div>` : ''}
              ${e.details.trim() ? `<div style="color:#e5e7eb; margin-top:2px;">📝 ${esc(e.details)}</div>` : ''}
            </div>
          `;
        })
        .filter(Boolean)
        .join('');

      const hasContent =
        nb.generalNotes.trim() || nb.clueNotes.trim() || entryRows.length > 0;

      const bodyContent = hasContent
        ? `
          ${
            nb.generalNotes.trim()
              ? `<div class="lore-banner" style="margin:4px 0; padding:7px 10px; font-size:0.81rem;"><strong>🧩 Hipótesis:</strong> ${esc(nb.generalNotes)}</div>`
              : ''
          }
          ${
            nb.clueNotes.trim()
              ? `<div class="lore-banner" style="margin:4px 0; padding:7px 10px; font-size:0.81rem; border-left-color:#3b82f6; background:rgba(59,130,246,0.1);"><strong>🔎 Pistas:</strong> ${esc(nb.clueNotes)}</div>`
              : ''
          }
          ${entryRows ? `<div class="nb-showcase-entries">${entryRows}</div>` : ''}
        `
        : `<p class="muted" style="font-size:0.8rem; font-style:italic; margin:4px 0;">No tomó apuntes en su libreta durante esta ronda.</p>`;

      let actionBtn = '';
      if (!room.me) {
        actionBtn = `<div class="muted" style="font-size:0.76rem; text-align:center;">Modo espectador / director</div>`;
      } else if (isMe) {
        actionBtn = `<div class="muted" style="font-size:0.78rem; text-align:center; padding:6px; border:1px dashed var(--border); border-radius:8px;">✍️ Esta es tu libreta (${nb.votesReceived} ${nb.votesReceived === 1 ? 'voto recibido' : 'votos recibidos'})</div>`;
      } else {
        actionBtn = `
          <button class="btn ${isMyVote ? 'btn-gold' : 'btn-outline'} btn-block" type="button" style="padding:8px 10px; font-size:0.83rem;" onclick="voteNotebook('${esc(nb.playerId)}')">
            ${isMyVote ? `✅ Votada por ti (+30 pts)` : `📓 Votar Libreta de ${esc(nb.playerName)} (+30 pts)`}
          </button>
        `;
      }

      return `
        <div class="nb-showcase-card ${isMyVote ? 'voted-by-me' : ''} ${isLeader ? 'top-voted' : ''}">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:9px;">
                <div style="width:52px; height:44px; flex-shrink:0;">${getPortraitSvg(nb.characterCode)}</div>
                <div>
                  <strong class="gold-text" style="font-size:0.95rem;">${esc(nb.playerName)}</strong>
                  <div class="muted" style="font-size:0.75rem;">${esc(nb.characterTitle)}</div>
                </div>
              </div>
              <div style="text-align:right;">
                ${isLeader ? `<span class="badge badge-gold" style="display:inline-block; margin-bottom:3px;">🏆 LÍDER</span><br/>` : ''}
                <span class="points-chip" style="font-size:0.72rem;">🗳️ ${nb.votesReceived} ${nb.votesReceived === 1 ? 'voto' : 'votos'}</span>
              </div>
            </div>
            <div style="font-size:0.74rem; color:#9ca3af; margin-bottom:6px;">
              📑 Nivel de detalle registrado: <strong class="gold-text">${nb.detailUnits}</strong> apuntes
            </div>
            ${bodyContent}
          </div>
          <div>${actionBtn}</div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="card card-gold">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
        <h3 class="gold-text" style="margin:0;">📓 Premio a «La Libreta Más Elaborada»</h3>
        <span class="points-chip">${
          myVote
            ? '✅ +30 pts por votar'
            : '🎁 ¡Vota y gana +30 pts! (Ganador: +120 pts + 40/voto)'
        }</span>
      </div>
      <p class="muted" style="margin-bottom:8px;">
        Ahora todas las libretas privadas se desclasifican. Revisa las deducciones, rasgos y vínculos que apuntó cada jugador y vota la libreta más trabajada (${room.reveal?.totalNotebookVotes || 0} votos emitidos; el marcador se actualiza al instante):
      </p>
      <div class="nb-gallery-grid">${cardsHtml}</div>
    </div>
  `;
}

function renderPrivateNotebookTab(room) {
  const nb = loadNotebook();
  const units = computeLocalDetailUnits(nb);
  const rankInfo = getDetailRankLabel(units);
  const suspectsOnly = room.publicRoster.filter((r) => !r.isInvestigator);
  const unlockedClues = (room.clues || []).filter((c) => c.unlocked && c.text);

  const countPrime = suspectsOnly.filter((s) => normalizeEntry(nb.entries[s.playerId]).status === 'prime').length;
  const countDiscarded = suspectsOnly.filter((s) => normalizeEntry(nb.entries[s.playerId]).status === 'discarded').length;
  const countUnknown = suspectsOnly.length - countPrime - countDiscarded;

  const filteredSuspects = suspectsOnly.filter((s) => {
    if (state.notebookFilter === 'all') return true;
    return normalizeEntry(nb.entries[s.playerId]).status === state.notebookFilter;
  });

  const cluesQuickRef = unlockedClues.length
    ? `
      <div class="nb-clues-ref">
        <strong style="color:#93c5fd; display:block; margin-bottom:4px;">🔎 Pistas Judiciales Abiertas (Referencia rápida para cruzar datos):</strong>
        ${unlockedClues.map((c) => `<div style="margin-bottom:3px;">• <strong>${esc(c.title)}:</strong> ${esc(c.text)}</div>`).join('')}
      </div>
    `
    : '';

  const suspectCards = filteredSuspects
    .map((s) => {
      const e = normalizeEntry(nb.entries[s.playerId]);
      const cardStatusCls =
        e.status === 'prime'
          ? 'status-prime'
          : e.status === 'discarded'
          ? 'status-discarded'
          : '';
      const stampHtml =
        e.status === 'prime'
          ? '<div class="nb-stamp-prime">¡SOSPECHOSO!</div>'
          : e.status === 'discarded'
          ? '<div class="nb-stamp-discarded">DESCARTADO</div>'
          : '';

      const linkChips = suspectsOnly
        .filter((other) => other.playerId !== s.playerId)
        .map((other) => {
          const isLinked = e.linkedIds.includes(other.playerId);
          return `<button type="button" class="nb-link-chip ${isLinked ? 'linked' : ''}" onclick="toggleSuspectLink('${esc(s.playerId)}', '${esc(other.playerId)}')">${isLinked ? '🔗 ' : ''}${esc(other.playerName)}</button>`;
        })
        .join('');

      return `
        <div class="nb-dossier-card ${cardStatusCls}">
          ${stampHtml}
          <div class="nb-card-top">
            <div class="nb-mini-portrait">${getPortraitSvg(s.characterCode)}</div>
            <div style="padding-right:42px;">
              <strong style="font-size:0.88rem; display:block;">${esc(s.characterTitle)}</strong>
              <span class="gold-text" style="font-size:0.85rem; font-weight:800;">👤 ${esc(s.playerName)}</span>
              <div class="muted" style="font-size:0.71rem;">${esc(s.characterIdentity)}</div>
            </div>
          </div>

          ${
            s.publicAlibi
              ? `<div style="font-size:0.75rem; color:#fde68a; background:rgba(245,158,11,0.1); border-radius:6px; padding:4px 8px; margin-bottom:7px;">🗣️ Coartada declarada: «${esc(s.publicAlibi)}»</div>`
              : ''
          }

          <span class="nb-field-label">1. Nivel de sospecha</span>
          <div class="nb-seg-group">
            <button type="button" class="nb-seg-btn ${e.status === 'unknown' ? 'active-unknown' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'status', 'unknown')">❓ En duda</button>
            <button type="button" class="nb-seg-btn ${e.status === 'prime' ? 'active-prime' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'status', 'prime')">🔥 Sospechoso</button>
            <button type="button" class="nb-seg-btn ${e.status === 'discarded' ? 'active-discarded' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'status', 'discarded')">❌ Descartado</button>
          </div>

          <span class="nb-field-label">2. Veracidad de su coartada / versión</span>
          <div class="nb-seg-group">
            <button type="button" class="nb-seg-btn ${e.alibiVerdict === 'neutral' ? 'active-unknown' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'alibiVerdict', 'neutral')">⚖️ Sin juzgar</button>
            <button type="button" class="nb-seg-btn ${e.alibiVerdict === 'credible' ? 'active-credible' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'alibiVerdict', 'credible')">✅ Creíble</button>
            <button type="button" class="nb-seg-btn ${e.alibiVerdict === 'lie' ? 'active-lie' : ''}" onclick="setSuspectNoteField('${esc(s.playerId)}', 'alibiVerdict', 'lie')">🤥 Miente</button>
          </div>

          <label class="nb-field-label" for="nb-quirk-${esc(s.playerId)}">3. Rasgo / manía detectada (Sobre B)</label>
          <input
            id="nb-quirk-${esc(s.playerId)}"
            class="nb-compact-input"
            type="text"
            maxlength="120"
            placeholder="Ej: Conspiranoico, colecciona servilletas, rima…"
            value="${esc(e.quirk)}"
            oninput="updateSuspectNoteText('${esc(s.playerId)}', 'quirk', this.value)"
          />

          <span class="nb-field-label">4. Contactos que menciona o con quienes se cruza</span>
          <div class="nb-links-wrap">${linkChips}</div>

          <label class="nb-field-label" for="nb-details-${esc(s.playerId)}">5. Apuntes detallados, secretos y contradicciones</label>
          <textarea
            id="nb-details-${esc(s.playerId)}"
            class="nb-compact-textarea"
            rows="2"
            maxlength="500"
            placeholder="Qué dijo en su turno, con quién se contradijo en el careo, rumores…"
            oninput="updateSuspectNoteText('${esc(s.playerId)}', 'details', this.value)"
          >${esc(e.details)}</textarea>
        </div>
      `;
    })
    .join('');

  return `
    ${room.status === 'ENDED' ? renderNotebooksGalleryCard(room) : ''}

    <div class="card card-gold">
      <div class="nb-header-bar">
        <div>
          <h3 class="gold-text" style="margin:0;">📓 Mi Libreta de Investigación</h3>
          <div class="muted" style="font-size:0.79rem;">
            🔒 100 % privada durante la partida · En la Etapa 5 se expone para votar <strong>«La Libreta Más Elaborada» (+160 pts)</strong>
          </div>
        </div>
        <span id="nb-sync-indicator" class="points-chip" style="font-size:0.73rem;">☁️ Libreta guardada en privado</span>
      </div>

      <div class="nb-meter-box">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; font-size:0.81rem;">
          <strong id="nb-meter-label" class="gold-text">${esc(rankInfo.label)}</strong>
          <span id="nb-meter-count" class="muted">${units} detalles anotados</span>
        </div>
        <div class="progress-bar-bg"><div id="nb-meter-fill" class="progress-bar-fill" style="width:${rankInfo.pct}%;"></div></div>
      </div>

      ${cluesQuickRef}

      <div class="grid-2" style="gap:10px;">
        <div>
          <label class="nb-field-label" for="nb-general">🧩 Mi Hipótesis General de la Trama (Autor + Cómplice)</label>
          <textarea
            id="nb-general"
            class="nb-compact-textarea"
            rows="3"
            maxlength="1200"
            placeholder="Escribe tu teoría del robo: quién tiene la prueba, quién le cubre las espaldas y por qué…"
            oninput="updateNotebookGeneral('generalNotes', this.value)"
          >${esc(nb.generalNotes)}</textarea>
        </div>
        <div>
          <label class="nb-field-label" for="nb-clues">🔎 Cruce de Pistas Judiciales y Contradicciones Clave</label>
          <textarea
            id="nb-clues"
            class="nb-compact-textarea"
            rows="3"
            maxlength="800"
            placeholder="Qué sospechosos encajan con la Pista 1 y Pista 2, quién mintió en los careos…"
            oninput="updateNotebookGeneral('clueNotes', this.value)"
          >${esc(nb.clueNotes)}</textarea>
        </div>
      </div>

      <div class="nb-filter-row">
        <button type="button" class="nb-filter-pill ${state.notebookFilter === 'all' ? 'active' : ''}" onclick="state.notebookFilter='all'; render();">
          Todos (${suspectsOnly.length})
        </button>
        <button type="button" class="nb-filter-pill ${state.notebookFilter === 'prime' ? 'active' : ''}" onclick="state.notebookFilter='prime'; render();">
          🔥 Sospechosos (${countPrime})
        </button>
        <button type="button" class="nb-filter-pill ${state.notebookFilter === 'unknown' ? 'active' : ''}" onclick="state.notebookFilter='unknown'; render();">
          ❓ En duda (${countUnknown})
        </button>
        <button type="button" class="nb-filter-pill ${state.notebookFilter === 'discarded' ? 'active' : ''}" onclick="state.notebookFilter='discarded'; render();">
          ❌ Descartados (${countDiscarded})
        </button>
      </div>

      <div class="nb-grid">
        ${suspectCards || '<p class="muted">No hay sospechosos en este filtro.</p>'}
      </div>
    </div>
  `;
}

// Podio de Clasificación General Familiar
function renderLeaderboardCard(room, title = '🏆 Clasificación General del Torneo Familiar') {
  const lb = room.leaderboard || [];
  if (lb.length === 0) return '';
  const rows = lb
    .map((entry, idx) => {
      const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
      const medalsHtml = (entry.medals || [])
        .map((m) => `<span class="badge badge-gold" style="font-size:0.65rem; margin-right:4px;">${esc(m)}</span>`)
        .join('');
      return `
        <div class="podium-row ${idx === 0 && entry.totalPoints > 0 ? 'rank-1' : ''}">
          <div>
            <strong style="font-size:0.96rem;">${rankIcon} ${esc(entry.playerName)}</strong>
            ${medalsHtml ? `<div style="margin-top:4px;">${medalsHtml}</div>` : ''}
          </div>
          <div class="podium-pts">${entry.totalPoints} pts</div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="card card-gold">
      <h3>${esc(title)}</h3>
      <p class="muted" style="margin-bottom:10px;">Los puntos y medallas se acumulan partida tras partida:</p>
      ${rows}
    </div>
  `;
}

// Sobres A, B y C
function renderAssignmentCards(assignment, isModal = false) {
  if (!assignment) {
    return `<div class="card"><p class="muted">Estás en modo Director Externo de Sala (sin personaje). Conduce las 5 etapas desde la pestaña principal.</p></div>`;
  }

  const a = assignment.envelopeA;
  const pinFooter =
    !isModal && state.room?.me?.recoveryPin
      ? `<div class="muted" style="font-size:0.77rem; text-align:center; margin-top:8px;">🔑 Tu PIN privado de recuperación: <strong>${esc(state.room.me.recoveryPin)}</strong></div>`
      : '';

  const envAOpened = isModal ? true : state.openedEnvA;
  const envBOpened = isModal ? true : state.openedEnvB;

  if (assignment.isInvestigator) {
    if (!envAOpened) {
      return `
        <div class="sealed-envelope" onclick="state.openedEnvA=true; render();">
          ${getWaxSealSvg('J')}
          <h3 class="gold-text">SOBRE JUDICIAL LACRADO</h3>
          <p class="muted" style="margin:0;">Toca el sello de lacre para abrir tu credencial oficial</p>
        </div>
        ${pinFooter}
      `;
    }
    const powersHtml = a.powers.map((p) => `<li>${esc(p)}</li>`).join('');
    return `
      <div class="card card-justice">
        <div class="env-header">
          <span class="badge badge-justice">⚖️ CREDENCIAL · ${esc(a.badge)}</span>
          <span class="muted">Jugador: <strong>${esc(assignment.playerName)}</strong></span>
        </div>
        <div class="hero-profile" style="border-color:rgba(59,130,246,0.5);">
          <div class="portrait-frame">${getPortraitSvg(a.code)}</div>
          <div>
            <h2 style="color:#93c5fd; margin-bottom:2px;">${esc(a.title)}</h2>
            <div class="muted" style="font-size:0.86rem;"><strong>${esc(a.identity)}</strong></div>
          </div>
        </div>
        <div class="sec-heading">Tu Historia en este Caso</div>
        <p style="font-size:0.93rem;">${esc(a.history)}</p>
        <div class="sec-heading">Tus Poderes como Autoridad Judicial</div>
        <ul class="clean-list">${powersHtml}</ul>
        <div class="lore-banner" style="margin-top:12px;">
          <strong>🎯 OBJETIVO (+400 a +750 pts):</strong> ${esc(a.goal)}
        </div>
      </div>
      ${pinFooter}
    `;
  }

  let cardAHtml = '';
  if (!envAOpened) {
    cardAHtml = `
      <div class="sealed-envelope" onclick="state.openedEnvA=true; render();">
        ${getWaxSealSvg('A')}
        <h3 class="gold-text">SOBRE A · TU PERSONAJE Y TRAPOS SUCIOS</h3>
        <p class="muted" style="margin:0;">Toca el lacre rojo para descubrir quién eres en esta trama</p>
      </div>
    `;
  } else {
    const relsHtml = a.relations.map((r) => `<li>${esc(r.text)}</li>`).join('');
    const secsHtml = a.secrets.map((s) => `<li>${esc(s)}</li>`).join('');
    const miniGraph = renderMyConnectionsGraphSvg(a.title, a.relations);

    cardAHtml = `
      <div class="card card-gold">
        <div class="env-header">
          <span class="badge badge-gold">📩 SOBRE A · PERSONAJE</span>
          <span class="muted">Jugador: <strong>${esc(assignment.playerName)}</strong></span>
        </div>
        <div class="hero-profile">
          <div class="portrait-frame">${getPortraitSvg(a.code)}</div>
          <div>
            <h2 class="gold-text" style="margin-bottom:3px;">${esc(a.title)}</h2>
            <div class="muted" style="font-size:0.86rem;"><strong>${esc(a.identity)}</strong></div>
          </div>
        </div>

        <div class="sec-heading">Tu Historia con el Político y los Garrochos</div>
        <p style="font-size:0.92rem;">${esc(a.history)}</p>

        <div class="sec-heading">🕸️ Tus Contactos Reales en esta Sala</div>
        ${miniGraph}
        <ul class="clean-list">${relsHtml}</ul>

        <div class="sec-heading">Tus Trapos Sucios Personales</div>
        <ul class="clean-list">${secsHtml}</ul>

        <div class="lore-banner">
          <strong>💬 RUMOR QUE PUEDES FILTRAR:</strong> ${esc(a.reveal)}
        </div>
        <p style="font-size:0.88rem; margin:0;"><strong>🎯 OBJETIVO:</strong> ${esc(a.goal)}</p>
      </div>
    `;
  }

  const b = assignment.envelopeB;
  let cardBHtml = '';
  if (!envBOpened) {
    cardBHtml = `
      <div class="sealed-envelope" onclick="state.openedEnvB=true; render();">
        ${getWaxSealSvg('B')}
        <h3 class="gold-text">SOBRE B · TU RASGO DE PERSONALIDAD PECULIAR</h3>
        <p class="muted" style="margin:0;">Toca el lacre para ver tu manía obligatoria (¡da hasta +200 pts!)</p>
      </div>
    `;
  } else {
    const traitPills = b.traits
      .map(
        (t, idx) => `
        <div class="trait-pill">
          <span class="trait-num">${idx + 1}</span>
          <span>${esc(t)}</span>
        </div>
      `
      )
      .join('');
    cardBHtml = `
      <div class="card">
        <div class="env-header">
          <span class="badge badge-gold">🎭 SOBRE B · RASGO DE PERSONALIDAD</span>
          <span class="points-chip">🎭 Compite por el Óscar (+200 pts)</span>
        </div>
        <h3 class="gold-text" style="font-size:1.2rem;">🎭 ${esc(b.title)}</h3>
        <p class="muted" style="margin-bottom:6px;">Manía / Peculiaridad: <strong>${esc(b.job)}</strong></p>
        <div class="trait-cards">${traitPills}</div>
      </div>
    `;
  }

  const c = assignment.envelopeC;
  const cObjHtml = c.objectives.map((o) => `<li>${esc(o)}</li>`).join('');
  const showC = isModal ? state.modalRevealRoleC : state.revealRoleC;
  const toggleFn = isModal
    ? 'state.modalRevealRoleC = !state.modalRevealRoleC; renderLocalModal();'
    : 'state.revealRoleC = !state.revealRoleC; render();';

  const roleBadgeClass =
    c.key === 'CULPRIT'
      ? 'badge-crimson'
      : c.key === 'ACCOMPLICE'
      ? 'badge-gold'
      : 'badge-justice';

  const cardCHtml = !showC
    ? `
      <div class="sealed-envelope" onclick="${toggleFn}">
        ${getWaxSealSvg('C')}
        <h3 class="gold-text">🔒 SOBRE C · TU ROL SECRETO</h3>
        <p class="muted" style="margin:0; font-size:0.84rem;">
          Mira a tu alrededor antes de tocar · Léelo en privado y vuelve a lacrarlo
        </p>
      </div>
    `
    : `
      <div class="card ${c.key === 'CULPRIT' ? 'card-crimson' : 'card-gold'}">
        <div class="env-header">
          <span class="badge ${roleBadgeClass}">🔒 SOBRE C · CONFIDENCIAL</span>
          <button class="btn btn-outline" type="button" style="padding:4px 10px; font-size:0.78rem;" onclick="${toggleFn}">
            🔒 Volver a Lacrar Sobre C
          </button>
        </div>
        <h3>${esc(c.title)}</h3>
        <p style="font-weight:700; font-size:0.93rem;">${esc(c.summary)}</p>
        <div class="sec-heading">Cómo ganas puntos con este rol</div>
        <ul class="clean-list">${cObjHtml}</ul>
        <p class="muted" style="margin-top:8px; font-style:italic;">${esc(c.canLie)}</p>
      </div>
    `;

  return `${cardAHtml}${cardBHtml}${cardCHtml}${pinFooter}`;
}

// Renderiza la PESTAÑA PRINCIPAL GUIADA DE LA ETAPA ACTUAL (1..5) con toda la gamificación
function renderGuidedStagePanel(room) {
  const st = room.stage || 1;
  const gp = room.gamificationPublic || {};
  const myG = room.myGamification || {};
  const myA = room.myAssignment;
  const artifactLabel = room.scandal ? room.scandal.artifact : 'las pruebas';
  const suspectsOnly = room.publicRoster.filter((r) => !r.isInvestigator);

  // Cronómetro o Duelo VS activo en vivo
  let liveTimerHtml = '';
  if (gp.timerEndsAt && gp.timerEndsAt > Date.now() + state.clockOffsetMs - 3000) {
    liveTimerHtml += `
      <div class="live-timer-banner">
        <div>
          <div style="font-size:0.75rem; text-transform:uppercase; color:#fca5a5; font-weight:900;">⏱️ CRONÓMETRO DE SALA EN VIVO</div>
          <strong style="font-size:0.95rem;">${esc(gp.timerLabel || 'Tiempo en marcha')}</strong>
        </div>
        <div id="live-timer-digits" class="timer-digits">--s</div>
      </div>
    `;
  }

  if (gp.activeDuel) {
    const p1 = room.publicRoster.find((r) => r.playerId === gp.activeDuel.p1Id);
    const p2 = room.publicRoster.find((r) => r.playerId === gp.activeDuel.p2Id);
    if (p1 && p2) {
      liveTimerHtml += `
        <div class="duel-arena">
          <div>
            <div style="width:78px; height:65px; margin:0 auto 4px;">${getPortraitSvg(p1.characterCode)}</div>
            <strong class="gold-text" style="font-size:0.86rem;">${esc(p1.playerName)}</strong>
            <div class="muted" style="font-size:0.74rem;">${esc(p1.characterTitle)}</div>
          </div>
          <div class="vs-bolt">⚡<br/>CAREO<br/>VS</div>
          <div>
            <div style="width:78px; height:65px; margin:0 auto 4px;">${getPortraitSvg(p2.characterCode)}</div>
            <strong class="gold-text" style="font-size:0.86rem;">${esc(p2.playerName)}</strong>
            <div class="muted" style="font-size:0.74rem;">${esc(p2.characterTitle)}</div>
          </div>
        </div>
      `;
    }
  }

  // === ETAPA 1: HISTORIA EXPLICADA + LECTURA DE SOBRES + ELEGIR COARTADA (+50 pts) ===
  if (st === 1) {
    const pct = gp.totalPlayers ? Math.round((gp.readyCount / gp.totalPlayers) * 100) : 0;
    const prologueSteps = (room.prologue?.steps || [])
      .map((s) => `<div class="story-step-card">${esc(s)}</div>`)
      .join('');

    const alibiOpts = (room.alibiOptions || [])
      .map(
        (opt) =>
          `<option value="${esc(opt)}" ${state.selectedAlibi === opt ? 'selected' : ''}>${esc(opt)}</option>`
      )
      .join('');

    const readyWidget = myA
      ? myG.ready
        ? `
          <div class="mission-box" style="text-align:center;">
            <strong style="color:#6ee7b7; font-size:1rem;">✅ ¡ESTÁS LISTO! (+50 pts asegurados)</strong>
            ${myG.alibi ? `<div class="muted" style="margin-top:4px;">Tu coartada pública: «${esc(myG.alibi)}»</div>` : ''}
            <div style="margin-top:8px;">
              <button class="btn btn-outline" type="button" onclick="state.activeTab='envelopes'; render();">✉️ Repasar mis Sobres A, B y C</button>
            </div>
          </div>
        `
        : `
          <div class="card card-gold">
            <h3>🎯 Paso 1: Abre tus Sobres y Elige tu Coartada (+50 pts)</h3>
            <p class="muted" style="margin-bottom:10px;">
              Primero abre tus sobres abajo o en la pestaña <strong>✉️ Mis Sobres</strong>. Luego elige qué coartada vas a defender en público y pulsa Listo:
            </p>
            ${
              !myA.isInvestigator
                ? `
                <label for="alibi-select">¿Dónde dirás que estabas cuando robaron ${esc(artifactLabel)}?</label>
                <select id="alibi-select" onchange="state.selectedAlibi=this.value;">${alibiOpts}</select>
              `
                : ''
            }
            <button class="btn btn-gold btn-block" type="button" onclick="state.openedEnvA=true; state.openedEnvB=true; sendPlayerAction({ type: 'ready', alibi: state.selectedAlibi });">
              ✅ ¡Ya leí mis Sobres y Estoy Listo! (+50 pts)
            </button>
          </div>
        `
      : '';

    const canAdvance1 = room.canControlJustice || room.isHost;

    return `
      ${liveTimerHtml}
      <!-- HISTORIA EXPLICADA PARA LEER EN VOZ ALTA -->
      <div class="card card-gold">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <h3 class="gold-text" style="margin:0;">📖 LA HISTORIA DE ESTA NOCHE ( Léela en voz alta )</h3>
          <button class="btn btn-outline" type="button" style="padding:4px 10px; font-size:0.76rem;" onclick="state.showStoryGuide=!state.showStoryGuide; render();">
            ${state.showStoryGuide ? 'Ocultar historia' : 'Mostrar historia'}
          </button>
        </div>
        ${
          state.showStoryGuide
            ? `<div class="story-steps">${prologueSteps}</div>`
            : ''
        }
      </div>

      <!-- BARRA DE JUGADORES LISTOS -->
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>👥 Familiares preparados</strong>
          <span class="gold-text" style="font-weight:900;">${gp.readyCount} / ${gp.totalPlayers} listos</span>
        </div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;"></div></div>
        ${
          canAdvance1
            ? `
            <button class="btn btn-justice btn-block" type="button" style="margin-top:10px; padding:12px;" onclick="advanceStage(2)">
              ➡️ Pasar Todos a la ETAPA 2: Presentaciones y Personalidades
            </button>
          `
            : `<p class="muted" style="margin:6px 0 0; font-size:0.83rem;">Cuando estéis listos, el Juez o la Juez iniciará la Etapa 2.</p>`
        }
      </div>

      ${readyWidget}
      ${renderAssignmentCards(myA)}
    `;
  }

  // === ETAPA 2: RUEDA DE PRESENTACIONES (20s) + VOTO AL ÓSCAR A LA MEJOR INTERPRETACIÓN ===
  if (st === 2) {
    const voteTiles = suspectsOnly
      .filter((s) => s.playerId !== room.me?.id)
      .map(
        (s) => `
        <div class="vote-tile ${myG.actingVote === s.playerId ? 'selected' : ''}" onclick="sendPlayerAction({ type: 'acting-vote', targetPlayerId: '${esc(s.playerId)}' })">
          <div style="width:68px; height:56px; margin:0 auto 4px;">${getPortraitSvg(s.characterCode)}</div>
          <strong style="font-size:0.84rem; display:block;">${esc(s.playerName)}</strong>
          <span class="muted" style="font-size:0.72rem;">${esc(s.characterTitle)}</span>
          ${s.publicAlibi ? `<div style="font-size:0.68rem; color:#fde68a; margin-top:3px;">«${esc(s.publicAlibi)}»</div>` : ''}
        </div>
      `
      )
      .join('');

    return `
      ${liveTimerHtml}
      ${
        room.canControlJustice || room.isHost
          ? `
          <div class="card card-justice">
            <h4>⚖️ Panel de Ritmo del Juez o la Juez (Etapa 2)</h4>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-outline" type="button" style="flex:1;" onclick="startSharedTimer(25, 'Turno de presentación con Rasgo Peculiar (25 s)')">
                ⏱️ Lanzar Turno de 25 s
              </button>
              <button class="btn btn-justice" type="button" style="flex:2;" onclick="advanceStage(3)">
                ➡️ Terminar Presentaciones y Abrir PISTA 1 (Etapa 3)
              </button>
            </div>
          </div>
        `
          : ''
      }

      ${
        myA && !myA.isInvestigator
          ? `
          <div class="card card-gold">
            <span class="badge badge-gold">🗣️ LO QUE TIENES QUE DECIR EN TU TURNO</span>
            <p style="margin:8px 0 4px; font-size:0.95rem;">
              «Señoría, soy <strong>${esc(myA.envelopeA.title)}</strong> (${esc(myA.envelopeA.identity)}) y cuando desapareció ${esc(artifactLabel)}: <strong>${esc(myG.alibi || 'estaba en el salón')}</strong>».
            </p>
            <p class="gold-text" style="margin:0; font-size:0.88rem;">
              🎭 <strong>¡Dilo con tu rasgo «${esc(myA.envelopeB.title)}»!</strong> (${esc(myA.envelopeB.traits[0])})
            </p>
          </div>
        `
          : ''
      }

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <h3>🎭 Vota al Óscar a la Mejor Interpretación</h3>
          <span class="points-chip">${myG.actingVote ? '✅ +30 pts ganados' : '🎁 +30 pts por votar'}</span>
        </div>
        <p class="muted" style="margin-bottom:6px;">
          Toca al familiar que más te esté haciendo reír con su rasgo de personalidad (${gp.actingVotesCount} votos emitidos; puedes cambiar tu voto en cualquier momento):
        </p>
        <div class="vote-grid">${voteTiles}</div>
      </div>
    `;
  }

  // === ETAPA 3: PISTA JUDICIAL 1 + MISIÓN SECRETA (+100 pts) + RADAR DE SOSPECHA ===
  if (st === 3) {
    const clue1 = room.clues.find((c) => c.id === 1);
    const radarTiles = suspectsOnly
      .map(
        (s) => `
        <div class="vote-tile ${myG.radarVote === s.playerId ? 'selected' : ''}" onclick="sendPlayerAction({ type: 'radar-vote', targetPlayerId: '${esc(s.playerId)}' })">
          <div style="width:68px; height:56px; margin:0 auto 4px;">${getPortraitSvg(s.characterCode)}</div>
          <strong style="font-size:0.84rem; display:block;">${esc(s.playerName)}</strong>
          <span class="muted" style="font-size:0.72rem;">${esc(s.characterTitle)}</span>
        </div>
      `
      )
      .join('');

    const radarBars = (gp.radarTop || [])
      .map((item) => {
        const s = room.publicRoster.find((r) => r.playerId === item.playerId);
        if (!s) return '';
        const pct = gp.radarVotesCount ? Math.round((item.votes / gp.radarVotesCount) * 100) : 0;
        return `
          <div style="margin-bottom:7px;">
            <div style="display:flex; justify-content:space-between; font-size:0.83rem;">
              <span>🔥 <strong>${esc(s.playerName)}</strong> (${esc(s.characterTitle)})</span>
              <span class="gold-text">${item.votes} votos (${pct}%)</span>
            </div>
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%; background:linear-gradient(90deg,#f59e0b,#ef4444);"></div></div>
          </div>
        `;
      })
      .join('');

    return `
      ${liveTimerHtml}
      ${
        clue1 && clue1.text
          ? `
          <div class="card card-gold">
            <div class="env-header">
              <span class="badge badge-gold">🔎 ${esc(clue1.title)}</span>
              <span class="rubber-stamp-inline" style="font-size:0.65rem; padding:1px 7px;">ABIERTA</span>
            </div>
            <p style="font-size:0.98rem; font-weight:700; margin:0;">${esc(clue1.text)}</p>
          </div>
        `
          : ''
      }

      ${
        myA
          ? `
          <div class="mission-box">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <strong style="color:#6ee7b7;">🎯 TU MISIÓN SECRETA DE MESA</strong>
              <span class="points-chip">${myG.missionDone ? '✅ +100 pts conseguidos' : '🎁 +100 pts'}</span>
            </div>
            <p style="font-size:0.92rem; margin:0 0 10px;">${esc(myA.mission)}</p>
            <button class="btn ${myG.missionDone ? 'btn-outline' : 'btn-gold'} btn-block" type="button" onclick="sendPlayerAction({ type: 'mission', done: ${!myG.missionDone} })">
              ${myG.missionDone ? '✅ ¡Misión Cumplida! (Toca si quieres desmarcar)' : '🎯 Marcar Misión como Cumplida (+100 pts)'}
            </button>
          </div>
        `
          : ''
      }

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <h3>🌡️ Radar Secreto de Sospecha</h3>
          <span class="points-chip">${myG.radarVote ? '✅ Voto registrado (+30 pts)' : '🎁 +30 a +150 pts'}</span>
        </div>
        <p class="muted" style="margin-bottom:8px;">
          Según las declaraciones y la Pista 1, ¿quién te huele más culpable ahora mismo? (${gp.radarVotesCount} votos):
        </p>
        ${radarBars ? `<div style="margin-bottom:12px;">${radarBars}</div>` : ''}
        <div class="vote-grid">${radarTiles}</div>
      </div>

      ${
        room.canControlJustice || room.isHost
          ? `
          <div class="card card-justice">
            <h4>⚖️ Control de Etapa (Juez / Anfitrión)</h4>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-outline" type="button" style="flex:1;" onclick="startSharedTimer(90, 'Ronda libre de preguntas (90 s)')">
                ⏱️ Debate 90 s
              </button>
              <button class="btn btn-justice" type="button" style="flex:2;" onclick="advanceStage(4)">
                ➡️ Abrir PISTA 2 y Pasar a Careos Finales (Etapa 4)
              </button>
            </div>
          </div>
        `
          : ''
      }
    `;
  }

  // === ETAPA 4: PISTA 2 + CAREO CARA A CARA 45s + APUESTA SECRETA FINAL + SENTENCIA ===
  if (st === 4) {
    const clue1 = room.clues.find((c) => c.id === 1);
    const clue2 = room.clues.find((c) => c.id === 2);
    const clue3 = room.clues.find((c) => c.id === 3);

    // Panel de Careo y Sentencia paral Juez o la Juez
    let judgeStage4Html = '';
    if (room.canControlJustice) {
      const opts = suspectsOnly
        .map((s) => `<option value="${esc(s.playerId)}">${esc(s.playerName)} (${esc(s.characterTitle)})</option>`)
        .join('');
      const optsCulprit = suspectsOnly
        .map(
          (s) =>
            `<option value="${esc(s.playerId)}" ${state.accusedCulprit === s.playerId ? 'selected' : ''}>${esc(s.characterTitle)} — ${esc(s.playerName)}</option>`
        )
        .join('');
      const optsAcc = suspectsOnly
        .filter((s) => s.playerId !== state.accusedCulprit)
        .map(
          (s) =>
            `<option value="${esc(s.playerId)}" ${state.accusedAccomplice === s.playerId ? 'selected' : ''}>${esc(s.characterTitle)} — ${esc(s.playerName)}</option>`
        )
        .join('');

      const culpritObj = suspectsOnly.find((s) => s.playerId === state.accusedCulprit);
      const accObj = suspectsOnly.find((s) => s.playerId === state.accusedAccomplice);

      judgeStage4Html = `
        <div class="card card-justice">
          <h3>⚡ Lanzar Careo Cara a Cara (45 segundos)</h3>
          <p class="muted" style="margin-bottom:8px;">Enfrenta a dos sospechosos que se contradigan:</p>
          <div class="grid-2" style="gap:8px;">
            <select onchange="state.duelP1=this.value;"><option value="">— Sospechoso 1 —</option>${opts}</select>
            <select onchange="state.duelP2=this.value;"><option value="">— Sospechoso 2 —</option>${opts}</select>
          </div>
          <button class="btn btn-outline btn-block" type="button" onclick="if(state.duelP1 && state.duelP2 && state.duelP1!==state.duelP2) startSharedTimer(45, '¡Careo Cara a Cara! (45 s)', state.duelP1, state.duelP2);">
            ⚡ Iniciar Careo de 45 s en todas las pantallas
          </button>

          ${
            clue3 && !clue3.unlocked
              ? `
              <hr style="border:none; border-top:1px solid var(--border); margin:12px 0;" />
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="muted" style="font-size:0.82rem;">💡 Si sentencias <strong>sin abrir la Pista 3</strong> ganas <strong>+150 pts extra</strong> de Brillantez.</span>
                <button class="btn btn-outline" type="button" style="font-size:0.78rem; padding:6px 10px;" onclick="unlockClue(3)">Abrir Pista 3 de todos modos</button>
              </div>
            `
              : ''
          }
        </div>

        <form class="card card-justice" onsubmit="handlePrepareVerdict(event)">
          <h3>🔨 Dictar Sentencia Final (${gp.finalBetsCount} apuestas del jurado listas)</h3>
          <label for="accuse-culprit">1. ¿Quién tiene ${esc(artifactLabel)}?</label>
          <select id="accuse-culprit" onchange="state.accusedCulprit=this.value; if(state.accusedAccomplice===this.value) state.accusedAccomplice=''; state.confirmingVerdict=false; render();">
            <option value="">— Selecciona al acusado principal —</option>
            ${optsCulprit}
          </select>
          ${
            room.hasAccomplice
              ? `
              <label for="accuse-accomplice">2. ¿Quién fue su Cómplice en la Sombra? (+200 pts extra si aciertas)</label>
              <select id="accuse-accomplice" onchange="state.accusedAccomplice=this.value; state.confirmingVerdict=false; render();">
                <option value="">— Sin acusación de cómplice —</option>
                ${optsAcc}
              </select>
            `
              : ''
          }
          ${
            !state.confirmingVerdict
              ? `<button class="btn btn-crimson btn-block" type="submit" style="padding:12px;">🔨 Preparar Golpe de Mazo</button>`
              : `
              <div class="card card-crimson" style="margin-top:10px; margin-bottom:0;">
                <strong>⚠️ ¿Confirmas acusar a ${culpritObj ? esc(culpritObj.playerName) : ''}${accObj ? ` y cómplice ${esc(accObj.playerName)}` : ''}?</strong>
                <div style="display:flex; gap:8px; margin-top:10px;">
                  <button class="btn btn-crimson" type="button" style="flex:2;" onclick="confirmAndSendVerdict()">🔨 Sí, Dictar Sentencia y Ver Puntos</button>
                  <button class="btn btn-outline" type="button" style="flex:1;" onclick="state.confirmingVerdict=false; render();">Cancelar</button>
                </div>
              </div>
            `
          }
        </form>
      `;
    }

    // Apuesta secreta final para todos los sospechosos (Inocentes, Cómplice y Autor)
    let juryBetHtml = '';
    if (myA && !myA.isInvestigator) {
      const roleKey = myA.envelopeC?.key;
      let betTitle = '🗳️ Apuesta Secreta del Jurado Familiar (+250 pts)';
      let betDesc = `Antes de que hable el Juez o la Juez: ¿quién crees tú que tiene ${artifactLabel}? Si aciertas te llevas +250 pts y medalla de Sabueso:`;
      if (roleKey === 'ACCOMPLICE') {
        betTitle = '🤝 Misión Final de Cómplice (+300 pts)';
        betDesc = '¿Quién has deducido que es tu Jefe oculto (el Autor Principal)? Si lo identificas aquí ganas +300 pts:';
      } else if (roleKey === 'CULPRIT') {
        betTitle = '🧠 Intuición de Capo (+200 pts)';
        betDesc = '¿Quién crees que ha estado ayudándote como Cómplice en la Sombra? Si aciertas ganas +200 pts extra:';
      }

      const betTiles = suspectsOnly
        .filter((s) => s.playerId !== room.me?.id)
        .map(
          (s) => `
          <div class="vote-tile ${myG.finalBet === s.playerId ? 'selected' : ''}" onclick="sendPlayerAction({ type: 'final-bet', targetPlayerId: '${esc(s.playerId)}' })">
            <div style="width:68px; height:56px; margin:0 auto 4px;">${getPortraitSvg(s.characterCode)}</div>
            <strong style="font-size:0.84rem; display:block;">${esc(s.playerName)}</strong>
            <span class="muted" style="font-size:0.72rem;">${esc(s.characterTitle)}</span>
          </div>
        `
        )
        .join('');

      juryBetHtml = `
        <div class="card card-gold">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <h3>${esc(betTitle)}</h3>
            <span class="points-chip">${myG.finalBet ? '✅ Apuesta sellada' : '🔒 Secreta'}</span>
          </div>
          <p class="muted" style="margin-bottom:6px;">${esc(betDesc)}</p>
          <div class="vote-grid">${betTiles}</div>
        </div>
      `;
    }

    // Si el Juez es otra persona (o es un jugador "Sin Móvil"), indicarlo claramente en Etapa 4 para que nadie se quede sin saber quién dicta sentencia
    let judgeReminderHtml = '';
    if (!room.canControlJustice) {
      const judges = room.publicRoster.filter((r) => r.isInvestigator);
      const judgeNames = judges.map((j) => j.playerName).join(' y ');
      const localJudge = (room.localPassPlayers || []).find((lp) => lp.isInvestigator);
      judgeReminderHtml = `
        <div class="card card-justice" style="margin-top:12px;">
          <h4>⚖️ Esperando la Sentencia Oficial</h4>
          <p class="muted" style="margin:0;">
            En esta ronda el mazo lo tiene <strong>${esc(judgeNames)}</strong> (<em>EL JUEZ / LA JUEZ</em>). Cuando terminen los careos, dictará sentencia desde su pantalla.
          </p>
          ${
            localJudge
              ? `<button class="btn btn-justice btn-block" type="button" style="margin-top:10px;" onclick="openLocalPassPrompt('${esc(localJudge.id)}')">
                  📱 Abrir Panel de Sentencia de ${esc(localJudge.name)} (Juez sin móvil)
                </button>`
              : ''
          }
        </div>
      `;
    }

    return `
      ${liveTimerHtml}
      <div class="grid-2">
        ${
          clue1 && clue1.text
            ? `<div class="card card-gold" style="margin-bottom:0;"><span class="badge badge-gold">🔎 PISTA 1</span><p style="margin:6px 0 0; font-size:0.91rem;">${esc(clue1.text)}</p></div>`
            : ''
        }
        ${
          clue2 && clue2.text
            ? `<div class="card card-gold" style="margin-bottom:0;"><span class="badge badge-gold">🔎 PISTA 2</span><p style="margin:6px 0 0; font-size:0.91rem; font-weight:700;">${esc(clue2.text)}</p></div>`
            : ''
        }
      </div>
      ${
        clue3 && clue3.unlocked && clue3.text
          ? `<div class="card card-gold" style="margin-top:12px;"><span class="badge badge-gold">🔎 PISTA 3</span><p style="margin:6px 0 0; font-size:0.91rem;">${esc(clue3.text)}</p></div>`
          : ''
      }
      <div style="margin-top:12px;">${juryBetHtml}</div>
      ${judgeStage4Html}
      ${judgeReminderHtml}
    `;
  }

  // === ETAPA 5 (ENDED): PODIO FAMILIAR, DESGLOSE DE PUNTOS, MEDALLAS Y MAPA ===
  if (room.status === 'ENDED' && room.reveal && room.verdict) {
    const v = room.verdict;
    const culpritRow = room.reveal.allRoles.find((r) => r.roleKey === 'CULPRIT');
    const accRow = room.reveal.allRoles.find((r) => r.roleKey === 'ACCOMPLICE');
    const culpritRoster = room.publicRoster.find((r) => r.playerId === culpritRow?.playerId);
    const accRoster = room.publicRoster.find((r) => r.playerId === accRow?.playerId);

    const conspiracySvg = renderFullConspiracyMapSvg(
      room.reveal.allRoles,
      room.reveal.solution.edges || []
    );

    const sortedRound = room.reveal.allRoles
      .slice()
      .sort((a, b) => (b.roundPoints || 0) - (a.roundPoints || 0));

    const scoreBreakdownHtml = sortedRound
      .map((r) => {
        const ros = room.publicRoster.find((x) => x.playerId === r.playerId);
        const code = ros ? ros.characterCode : r.characterTitle;
        const borderCol =
          r.roleKey === 'CULPRIT'
            ? '#ef4444'
            : r.roleKey === 'ACCOMPLICE'
            ? '#f59e0b'
            : r.isInvestigator
            ? '#3b82f6'
            : '#334155';
        const lines = (r.breakdown || []).map((b) => `<li>${esc(b)}</li>`).join('');
        const meds = (r.medals || [])
          .map((m) => `<span class="badge badge-gold" style="margin-right:4px;">${esc(m)}</span>`)
          .join('');
        return `
          <div class="card" style="border-color:${borderCol}; padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <div style="width:60px; height:50px; flex-shrink:0;">${getPortraitSvg(code)}</div>
                <div>
                  <strong class="gold-text" style="font-size:1rem;">${esc(r.playerName)}</strong>
                  <div style="font-size:0.8rem;">${esc(r.characterTitle)} · 🎭 ${esc(r.jobTitle)}</div>
                  <div class="muted" style="font-size:0.76rem;">${esc(r.roleTitle)}</div>
                </div>
              </div>
              <div class="podium-pts">+${r.roundPoints || 0} pts</div>
            </div>
            ${meds ? `<div style="margin-top:7px;">${meds}</div>` : ''}
            ${lines ? `<ul class="clean-list" style="margin-top:6px; font-size:0.8rem; color:#d1d5db;">${lines}</ul>` : ''}
          </div>
        `;
      })
      .join('');

    return `
      <div class="card ${v.hitCulprit ? 'card-justice' : 'card-crimson'}">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h2 style="margin:0;">${v.hitCulprit ? '⚖️ ¡TRIUNFA LA JUSTICIA (EL / LA JUEZ)!' : '🕶️ ¡GOLPE MAESTRO DEL TRAIDOR!'}</h2>
          <span class="rubber-stamp-inline">${v.hitCulprit ? 'CASO RESUELTO' : 'FUGA IMPUNE'}</span>
        </div>
        <p style="font-size:0.94rem;">
          ${
            v.hitCulprit
              ? `¡Sentencia implacable de <strong>${esc(v.byName)}</strong>! Se recupera ${esc(artifactLabel)} y caen los trapos sucios del Político.`
              : `¡Engaño perfecto! La sentencia de <strong>${esc(v.byName)}</strong> falló y quien tenía ${esc(artifactLabel)} escapa con el botín.`
          }
        </p>

        <div class="grid-2" style="margin:12px 0;">
          ${
            culpritRow
              ? `
              <div class="hero-profile" style="margin-bottom:0; border-color:#ef4444; background:rgba(127,29,29,0.28);">
                <div class="portrait-frame">${getPortraitSvg(culpritRoster?.characterCode || culpritRow.characterTitle)}</div>
                <div>
                  <span class="badge badge-crimson">🔴 AUTOR PRINCIPAL</span>
                  <h3 style="margin:5px 0 2px;">${esc(culpritRow.playerName)}</h3>
                  <div class="muted" style="font-size:0.82rem;">${esc(culpritRow.characterTitle)}</div>
                </div>
              </div>
            `
              : ''
          }
          ${
            accRow
              ? `
              <div class="hero-profile" style="margin-bottom:0; border-color:#f59e0b; background:rgba(120,53,15,0.26);">
                <div class="portrait-frame">${getPortraitSvg(accRoster?.characterCode || accRow.characterTitle)}</div>
                <div>
                  <span class="badge badge-gold">🟠 CÓMPLICE EN LA SOMBRA</span>
                  <h3 style="margin:5px 0 2px;">${esc(accRow.playerName)}</h3>
                  <div class="muted" style="font-size:0.82rem;">${esc(accRow.characterTitle)}</div>
                </div>
              </div>
            `
              : ''
          }
        </div>

        ${
          room.isHost
            ? `
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;">
              <button class="btn btn-gold" type="button" style="flex:2; padding:13px; font-size:1rem;" onclick="startOrReplay('new-round')">
                🔄 Siguiente Ronda del Torneo (Partida #${room.roundNumber + 1} Nueva)
              </button>
              <button class="btn btn-outline" type="button" style="flex:1;" onclick="startOrReplay('back-to-lobby')">
                👥 Editar Jugadores
              </button>
            </div>
          `
            : ''
        }
      </div>

      ${renderNotebooksGalleryCard(room)}

      ${renderLeaderboardCard(room)}

      <div class="card">
        <h3>📊 Puntos y Medallas Ganados en la Partida #${room.roundNumber}</h3>
        ${scoreBreakdownHtml}
      </div>

      <div class="card">
        <h3>🕸️ Mapa Real de Contactos de esta Ronda</h3>
        ${conspiracySvg}
      </div>
    `;
  }

  return '';
}

// Modal con PIN de jugadores "Sin Móvil" (incluye también acciones gamificadas!)
function openLocalPassPrompt(playerId) {
  const lp = (state.room?.localPassPlayers || []).find((x) => x.id === playerId);
  if (!lp) return;
  state.modalRevealRoleC = false;
  state.localModal = {
    playerId: lp.id,
    playerName: lp.name,
    hasPin: lp.hasPin,
    pin: '',
    assignment: null,
    gamification: null,
    error: ''
  };
  renderLocalModal();
  document.getElementById('local-pass-modal').classList.remove('hidden');
}

async function submitLocalPin(ev) {
  ev.preventDefault();
  if (!state.localModal) return;
  const pinInput = document.getElementById('local-pin-input');
  const pin = pinInput ? pinInput.value.trim() : '';
  if (!/^\d{4}$/.test(pin)) {
    state.localModal.error = 'Introduce exactamente 4 números (ej: 2580).';
    return renderLocalModal();
  }
  try {
    state.localModal.error = '';
    const res = await api(`/api/rooms/${state.roomCode}/local-envelope`, 'POST', {
      playerId: state.localModal.playerId,
      pin
    });
    state.localModal.pin = pin;
    state.localModal.hasPin = true;
    state.localModal.assignment = res.assignment;
    state.localModal.gamification = res.playerGamification || {};
    renderLocalModal();
  } catch (e) {
    state.localModal.error = e.message;
    renderLocalModal();
  }
}

function renderLocalModal() {
  const modal = document.getElementById('local-pass-modal');
  const box = document.getElementById('local-pass-content');
  if (!state.localModal) {
    modal.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  const m = state.localModal;
  if (!m.assignment) {
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <strong class="gold-text">🔐 SOBRE PRIVADO DE ${esc(m.playerName.toUpperCase())}</strong>
        <button class="btn btn-outline" type="button" style="padding:5px 10px; font-size:0.8rem;" onclick="closeLocalPassModal()">Cancelar</button>
      </div>
      <div style="text-align:center; margin:8px 0;">${getWaxSealSvg('?')}</div>
      <p class="muted" style="margin-bottom:12px;">
        ${
          m.hasPin
            ? `Pasa el dispositivo a <strong>${esc(m.playerName)}</strong> e introduce tu PIN de 4 cifras:`
            : `Pasa el dispositivo a <strong>${esc(m.playerName)}</strong>. Crea tu <strong>PIN secreto de 4 cifras</strong>:`
        }
      </p>
      ${m.error ? `<div class="error-toast">${esc(m.error)}</div>` : ''}
      <form onsubmit="submitLocalPin(event)">
        <input id="local-pin-input" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="••••" autofocus style="text-align:center; font-size:1.5rem; letter-spacing:0.4em; border-color:var(--gold);" />
        <button class="btn btn-gold btn-block" type="submit">🔓 Abrir Mis Sobres y Acciones</button>
      </form>
    `;
    return;
  }

  const localAuthJson = `{ playerId: '${esc(m.playerId)}', pin: '${esc(m.pin)}' }`;
  const lg = m.gamification || {};
  const suspectsOnly = (state.room?.publicRoster || []).filter((r) => !r.isInvestigator);

  // Controles rápidos de puntos/votos para este jugador sin móvil
  const suspectOpts = suspectsOnly
    .filter((s) => s.playerId !== m.playerId)
    .map((s) => `<option value="${esc(s.playerId)}">${esc(s.playerName)} (${esc(s.characterTitle)})</option>`)
    .join('');

  let localGamificationHtml = '';
  if (state.room?.status === 'PLAYING') {
    localGamificationHtml = `
      <div class="mission-box">
        <strong style="color:#6ee7b7;">🎯 Acciones y Puntos de ${esc(m.playerName)}</strong>
        <p style="font-size:0.85rem; margin:6px 0;">Misión (+100 pts): ${esc(m.assignment.mission)}</p>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
          ${
            !lg.ready
              ? `<button class="btn btn-gold" type="button" style="font-size:0.8rem;" onclick="sendPlayerAction({ type:'ready', alibi: '${esc(state.room.alibiOptions?.[0] || '')}' }, ${localAuthJson})">✅ Marcar Listo (+50 pts)</button>`
              : `<span class="points-chip">✅ Listo (+50 pts)</span>`
          }
          <button class="btn btn-outline" type="button" style="font-size:0.8rem;" onclick="sendPlayerAction({ type:'mission', done: ${!lg.missionDone} }, ${localAuthJson})">
            ${lg.missionDone ? '✅ Misión cumplida (+100)' : '🎯 Marcar Misión (+100 pts)'}
          </button>
        </div>
        ${
          !m.assignment.isInvestigator
            ? `
            <label style="font-size:0.78rem;">🗳️ Mi Apuesta Final Secreta (+250/+300 pts):</label>
            <select onchange="if(this.value) sendPlayerAction({ type:'final-bet', targetPlayerId:this.value }, ${localAuthJson})">
              <option value="">— Elegir sospechoso —</option>
              ${suspectOpts}
            </select>
          `
            : ''
        }
      </div>
    `;
  } else if (state.room?.status === 'ENDED') {
    const nbOpts = (state.room.publicRoster || [])
      .filter((r) => r.playerId !== m.playerId)
      .map(
        (r) =>
          `<option value="${esc(r.playerId)}" ${lg.notebookVote === r.playerId ? 'selected' : ''}>${esc(r.playerName)} (${esc(r.characterTitle)})</option>`
      )
      .join('');
    localGamificationHtml = `
      <div class="mission-box">
        <strong style="color:#6ee7b7;">📓 Voto de ${esc(m.playerName)} a la Libreta Más Elaborada (+30 pts)</strong>
        <select style="margin-top:6px;" onchange="if(this.value) voteNotebook(this.value, ${localAuthJson})">
          <option value="">— Elegir la mejor libreta —</option>
          ${nbOpts}
        </select>
      </div>
    `;
  }

  let localJusticePanel = '';
  if (m.assignment.isInvestigator && state.room && state.room.status === 'PLAYING') {
    const st = state.room.stage || 1;
    const optsCulprit = suspectsOnly
      .map(
        (s) =>
          `<option value="${esc(s.playerId)}" ${state.accusedCulprit === s.playerId ? 'selected' : ''}>${esc(s.characterTitle)} — ${esc(s.playerName)}</option>`
      )
      .join('');

    localJusticePanel = `
      <div class="card card-justice">
        <h4>⚖️ Controles de ${esc(m.assignment.envelopeA.title)}</h4>
        ${
          st < 4
            ? `<button class="btn btn-justice btn-block" type="button" style="margin-bottom:8px;" onclick="advanceStage(${st + 1}, ${localAuthJson})">➡️ Avanzar Sala a Etapa ${st + 1}</button>`
            : ''
        }
        <label>Dictar Sentencia Final:</label>
        <select onchange="state.accusedCulprit=this.value; renderLocalModal();">
          <option value="">— Selecciona acusado principal —</option>
          ${optsCulprit}
        </select>
        ${
          state.accusedCulprit
            ? `<button class="btn btn-crimson btn-block" type="button" onclick="confirmAndSendVerdict(${localAuthJson})">🔨 Golpear el Mazo Ahora</button>`
            : ''
        }
      </div>
    `;
  }

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
      <strong class="gold-text">📱 SOBRES DE ${esc(m.playerName.toUpperCase())}</strong>
      <button class="btn btn-crimson" type="button" style="padding:6px 12px; font-size:0.82rem;" onclick="closeLocalPassModal()">🔒 Bloquear y Salir</button>
    </div>
    ${m.error ? `<div class="error-toast">${esc(m.error)}</div>` : ''}
    ${localGamificationHtml}
    ${localJusticePanel}
    ${renderAssignmentCards(m.assignment, true)}
    <button class="btn btn-crimson btn-block" type="button" onclick="closeLocalPassModal()">🔒 Ya lo he leído · Bloquear pantalla</button>
  `;
}

function closeLocalPassModal() {
  state.localModal = null;
  state.modalRevealRoleC = false;
  const modal = document.getElementById('local-pass-modal');
  const box = document.getElementById('local-pass-content');
  if (modal) modal.classList.add('hidden');
  if (box) box.innerHTML = '';
}

// Portada con explicación clarísima de la historia y de las 5 etapas gamificadas
function renderHome() {
  document.getElementById('topbar-actions').classList.add('hidden');
  return `
    ${state.errorMsg ? `<div class="error-toast">${esc(state.errorMsg)}</div>` : ''}

    <div class="card card-gold">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <h2 class="gold-text" style="margin:0;">🎬 LA HISTORIA EN 4 VIÑETAS</h2>
        <button class="btn btn-outline" type="button" style="padding:5px 11px; font-size:0.8rem;" onclick="document.getElementById('howto-modal').classList.remove('hidden')">
          📖 ¿Cómo se juega? (Presencial u Online)
        </button>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="story-step-card">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:60px; height:50px; flex-shrink:0;">${getPortraitSvg('S1')}</div>
            <div>
              <strong class="gold-text">1. El Político, su Hermanísimo y el Clan</strong>
              <div class="muted" style="font-size:0.82rem;">Un Político corrupto (rodeado de su inútil Hermanísimo enchufado, su Constructor Corrupto y su Guardaespaldas) protege al Clan de los Garrochos a cambio de que escondan sus trapos sucios.</div>
            </div>
          </div>
        </div>
        <div class="story-step-card">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:60px; height:50px; flex-shrink:0;">${getPortraitSvg('S5')}</div>
            <div>
              <strong style="color:#fca5a5;">2. El Robo Interno y el Cómplice</strong>
              <div class="muted" style="font-size:0.82rem;">Anoche alguien de la mesa robó esas pruebas en secreto (con ayuda de un Cómplice que aún no sabe quién fue su jefe).</div>
            </div>
          </div>
        </div>
        <div class="story-step-card">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:60px; height:50px; flex-shrink:0;">${getPortraitSvg('J1')}</div>
            <div>
              <strong style="color:#93c5fd;">3. Irrumpe El Juez o La Juez</strong>
              <div class="muted" style="font-size:0.82rem;">Incorruptible, cierra las puertas con llave e interroga a todos usando Pistas Judiciales y Careos de 45 s para cazar al culpable.</div>
            </div>
          </div>
        </div>
        <div class="story-step-card">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:60px; height:50px; flex-shrink:0;">${getPortraitSvg('S9')}</div>
            <div>
              <strong style="color:#6ee7b7;">4. Manías Locas + Torneo de Puntos</strong>
              <div class="muted" style="font-size:0.82rem;">A cada sospechoso le aflora un rasgo de personalidad peculiar y gracioso toda la partida. ¡En las 5 etapas ganáis puntos y medallas para el Ranking!</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <form class="card" onsubmit="handleJoinRoom(event)">
        <h3>📱 Unirse desde mi Móvil</h3>
        <p class="muted" style="margin-bottom:10px;">Escanea el QR o introduce el código:</p>
        <label for="join-code">Código de Sala (4 letras)</label>
        <input id="join-code" type="text" maxlength="6" placeholder="Ej: GARR" value="${esc(state.pendingJoinCode || state.roomCode)}" style="text-transform:uppercase; font-weight:800; letter-spacing:0.12em;" />
        <label for="join-name">Tu Nombre</label>
        <input id="join-name" type="text" maxlength="28" placeholder="Ej: Lucía" value="${esc(state.pendingJoinName)}" />
        ${
          state.needsJoinPin
            ? `
            <label for="join-pin" style="color:#fca5a5;">🔐 Tu PIN de recuperación (4 cifras)</label>
            <input id="join-pin" type="password" inputmode="numeric" maxlength="4" placeholder="PIN de 4 números" style="border-color:#ef4444;" />
          `
            : ''
        }
        <button class="btn btn-gold btn-block" type="submit">Entrar al Torneo Familiar</button>
      </form>

      <form class="card" onsubmit="handleCreateRoom(event)">
        <h3>🎩 Crear Nueva Sala Familiar</h3>
        <p class="muted" style="margin-bottom:10px;">Crea la sala y muestra el QR en pantalla:</p>
        <label for="host-name">Tu Nombre</label>
        <input id="host-name" type="text" maxlength="28" placeholder="Ej: Carlos" />
        <label class="checkbox-row">
          <input id="host-plays" type="checkbox" checked />
          <span>Yo también juego (reparto 100 % a ciegas, sin spoilers)</span>
        </label>
        <label class="checkbox-row">
          <input id="two-inv" type="checkbox" />
          <span>Incluir también al <strong>Fiscal Anticorrupción</strong> junto al Juez o la Juez (si sois 10 o más)</span>
        </label>
        <button class="btn btn-justice btn-block" type="submit">Crear Sala Nueva</button>
      </form>
    </div>
  `;
}

function renderLobby(room) {
  document.getElementById('topbar-actions').classList.remove('hidden');
  document.getElementById('room-pill').textContent = `SALA ${room.code}`;

  const chips = room.players
    .map(
      (p) => `
      <span class="chip">
        ${p.isLocalPass ? '📱' : '🟢'} ${esc(p.name)}
        ${
          room.isHost && !p.isHostPlayer
            ? `<button class="chip-remove" type="button" onclick="removePlayer('${esc(p.id)}')" title="Quitar">&times;</button>`
            : ''
        }
      </span>
    `
    )
    .join('');

  const joinUrlDisplay = state.netInfo ? state.netInfo.joinUrl : getPublicJoinUrl();
  const qrBlock = `
      <div style="text-align:center; margin: 12px 0 8px;">
        ${state.netInfo?.qrSvg ? `<div class="qr-box">${state.netInfo.qrSvg}</div>` : ''}
        <div style="font-size:0.88rem; color:var(--gold-soft); font-weight:800; word-break:break-all;">
          ${esc(joinUrlDisplay)}
        </div>
        <div class="muted" style="font-size:0.78rem; margin-top:3px;">
          ${
            state.netInfo?.isCloud
              ? 'Escanea el QR o comparte el enlace con cualquier móvil del mundo (4G, 5G o Wi-Fi)'
              : 'Escanea el QR en el mismo Wi-Fi o comparte el enlace de la sala'
          }
        </div>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:10px;">
          <button class="btn btn-gold" type="button" style="padding:8px 13px; font-size:0.84rem;" onclick="shareOnWhatsApp()">
            📲 Invitar por WhatsApp
          </button>
          <button class="btn btn-outline" type="button" style="padding:8px 13px; font-size:0.84rem;" onclick="shareOrCopyJoinUrl()">
            ${state.copiedToast ? '✅ ¡Enlace Copiado!' : '🔗 Copiar / Compartir Enlace'}
          </button>
        </div>
      </div>
    `;

  return `
    ${state.errorMsg ? `<div class="error-toast">${esc(state.errorMsg)}</div>` : ''}

    <div class="card card-gold">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span class="muted" style="font-size:0.78rem;">CÓDIGO DE SALA</span>
          <h1 class="gold-text" style="letter-spacing:0.16em; font-size:2.1rem; margin:0;">${esc(room.code)}</h1>
        </div>
        <button class="btn btn-outline" type="button" onclick="leaveRoom()" style="font-size:0.8rem;">Salir de sala</button>
      </div>
      ${qrBlock}
      ${
        room.me?.recoveryPin
          ? `<div class="muted" style="text-align:center; font-size:0.78rem; margin-top:6px;">🔑 Tu PIN privado de reconexión: <strong>${esc(room.me.recoveryPin)}</strong></div>`
          : ''
      }
    </div>

    <div class="card">
      <h3>👥 Familiares en la Sala (${room.players.length} / 15)</h3>
      <p class="muted">Mínimo 4 jugadores. La web os guiará paso a paso por las <strong>5 etapas</strong> con puntos y votaciones.</p>
      <div class="player-chips">${chips || '<span class="muted">Esperando jugadores…</span>'}</div>

      ${
        room.isHost
          ? `
          <hr style="border:none; border-top:1px solid var(--border); margin:16px 0;" />
          <form onsubmit="handleAddLocalPlayer(event)" style="display:flex; gap:8px; flex-wrap:wrap;">
            <input id="local-player-name" type="text" maxlength="28" placeholder="Añadir familiar sin móvil (con PIN propio)" style="flex:1; min-width:200px; margin-bottom:0;" />
            <button class="btn btn-outline" type="submit">➕ Añadir</button>
          </form>

          <label class="checkbox-row" style="margin-top:14px;">
            <input type="checkbox" ${room.twoInvestigators ? 'checked' : ''} onchange="toggleTwoInvestigators(this.checked)" />
            <span>Activar 2 investigadores: <strong>El / La Juez + El Fiscal Anticorrupción</strong> (si sois ≥ 6)</span>
          </label>

          <button class="btn btn-gold btn-block" type="button" style="margin-top:10px; padding:13px; font-size:1rem;" onclick="startOrReplay('start')">
            🎬 Empezar Partida Guiada (Etapa 1 de 5)
          </button>
        `
          : `<p class="muted" style="margin-top:14px; text-align:center;">⏳ Esperando a que el anfitrión inicie la Etapa 1…</p>`
      }
    </div>

    ${room.leaderboard?.some((x) => x.totalPoints > 0) ? renderLeaderboardCard(room) : ''}
  `;
}

function renderPlayingOrEnded(room) {
  document.getElementById('topbar-actions').classList.remove('hidden');
  document.getElementById('room-pill').textContent = `SALA ${room.code} · RONDA #${room.roundNumber}`;

  const curStage = room.stage || 1;
  const stagesMeta = room.stagesMeta || [];
  const curMeta = stagesMeta.find((s) => s.stage === curStage) || stagesMeta[0] || {};

  // 1. Barra visual de las 5 etapas
  const stepperHtml = `
    <div class="stage-stepper">
      ${stagesMeta
        .map((sm) => {
          const cls = sm.stage < curStage ? 'done' : sm.stage === curStage ? 'current' : '';
          return `<div class="stage-pill ${cls}">${esc(sm.shortName)}</div>`;
        })
        .join('')}
    </div>
  `;

  // 2. Caja guía: QUÉ HACER AHORA EN LA MESA + PUNTOS EN JUEGO
  const judgesList = (room.publicRoster || []).filter((r) => r.isInvestigator).map((r) => r.playerName).join(' y ');
  const stageGuideHtml = `
    <div class="stage-guide-box">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:5px;">
        <strong class="gold-text" style="font-size:0.95rem;">🎬 ${esc(curMeta.title || '')}</strong>
        ${curMeta.pointsTip ? `<span class="points-chip">${esc(curMeta.pointsTip)}</span>` : ''}
      </div>
      <p style="margin:0; font-size:0.9rem;">🗣️ <strong>Qué hacer ahora:</strong> ${esc(curMeta.speakAloud || '')}</p>
      ${judgesList ? `<div class="muted" style="font-size:0.8rem; margin-top:6px;">⚖️ <strong>El / La Juez en esta ronda:</strong> <span class="gold-text">${esc(judgesList)}</span></div>` : ''}
    </div>
  `;

  // 3. Carpeta compacta del Caso y Giro
  const scandalBanner = room.scandal
    ? `
      <div class="dossier-folder">
        <div class="dossier-tab">📁 CASO #${room.roundNumber} · ${esc(room.scandal.name)}</div>
        <div class="dossier-row">
          ${getScandalSvg(room.scandal.id)}
          <div>
            <div style="font-size:0.79rem; color:var(--gold-soft); font-weight:800; text-transform:uppercase;">
              Prueba robada: ${esc(room.scandal.artifact)}
            </div>
            <p style="font-size:0.86rem; margin:2px 0 0;">${esc(room.scandal.synopsis)}</p>
          </div>
        </div>
        ${
          room.twist
            ? `<div style="background:rgba(59,130,246,0.14); border-left:3px solid var(--justice); padding:6px 10px; border-radius:0 7px 7px 0; font-size:0.81rem; margin-top:8px;">
                <strong style="color:#93c5fd;">⚖️ ${esc(room.twist.title)}:</strong> ${esc(room.twist.rule)}
              </div>`
            : ''
        }
      </div>
    `
    : '';

  const unlockedCount = room.clues.filter((c) => c.unlocked).length;
  const hasLocalPass = room.isHost && room.localPassPlayers && room.localPassPlayers.length > 0;

  const tabsHtml = `
    <div class="tabs">
      <button class="tab-btn ${state.activeTab === 'stage' ? 'active' : ''}" type="button" onclick="state.activeTab='stage'; render();">
        🎯 Etapa ${curStage}/5
      </button>
      <button class="tab-btn ${state.activeTab === 'envelopes' ? 'active' : ''}" type="button" onclick="state.activeTab='envelopes'; render();">
        ✉️ Mis Sobres
      </button>
      <button class="tab-btn ${state.activeTab === 'clues' ? 'active' : ''}" type="button" onclick="state.activeTab='clues'; render();">
        🔎 Pistas (${unlockedCount}/3) y Muro
      </button>
      <button class="tab-btn ${state.activeTab === 'notebook' ? 'active' : ''}" type="button" onclick="state.activeTab='notebook'; render();">
        📓 Libreta${room.status === 'ENDED' ? 's (Votar)' : ''}
      </button>
      <button class="tab-btn ${state.activeTab === 'ranking' ? 'active' : ''}" type="button" onclick="state.activeTab='ranking'; render();">
        🏆 Ranking
      </button>
      ${
        hasLocalPass
          ? `<button class="tab-btn ${state.activeTab === 'localpass' ? 'active' : ''}" type="button" onclick="state.activeTab='localpass'; render();">
              📱 Sin Móvil (${room.localPassPlayers.length})
            </button>`
          : ''
      }
    </div>
  `;

  let bodyHtml = '';
  if (state.activeTab === 'stage') {
    bodyHtml = renderGuidedStagePanel(room);
  } else if (state.activeTab === 'envelopes') {
    bodyHtml = renderAssignmentCards(room.myAssignment);
  } else if (state.activeTab === 'clues') {
    const cluesHtml = room.clues
      .map((c) => {
        if (c.unlocked || room.status === 'ENDED') {
          return `
            <div class="card card-gold">
              <div class="env-header">
                <span class="badge badge-gold">🔎 ${esc(c.title)}</span>
                <span class="rubber-stamp-inline" style="font-size:0.65rem; padding:1px 7px; border-color:#d4af37; color:#fde68a;">DESCLASIFICADA</span>
              </div>
              <p style="font-size:0.96rem; margin:0;">${esc(c.text)}</p>
            </div>
          `;
        }
        return `
          <div class="card" style="background:repeating-linear-gradient(135deg,#121521,#121521 12px,#161a29 12px,#161a29 24px);">
            <div class="env-header">
              <span class="badge badge-justice">⛓️🔒 ${esc(c.title)}</span>
              <span class="muted">${c.id === 1 ? 'Se abre en Etapa 3' : c.id === 2 ? 'Se abre en Etapa 4' : 'Opcional'}</span>
            </div>
            ${
              room.canControlJustice
                ? `<button class="btn btn-justice btn-block" type="button" onclick="unlockClue(${c.id})">⚖️ Abrir Pista ${c.id} Ahora</button>`
                : `<p class="muted" style="margin:0; font-size:0.85rem;">Custodiada en el juzgado.</p>`
            }
          </div>
        `;
      })
      .join('');

    const wallCards = room.publicRoster
      .map(
        (r) => `
        <div class="polaroid-card ${r.isInvestigator ? 'is-justice' : ''}">
          <div class="pushpin"></div>
          <div class="polaroid-portrait">${getPortraitSvg(r.characterCode)}</div>
          <span class="badge ${r.isInvestigator ? 'badge-justice' : 'badge-gold'}" style="margin-bottom:5px;">
            ${r.isInvestigator ? '⚖️ JUSTICIA' : r.isReady ? '✅ LISTO' : '🎩 SOSPECHOSO'}
          </span>
          <strong style="font-size:0.88rem;">${esc(r.characterTitle)}</strong>
          <div class="gold-text" style="font-size:0.86rem; font-weight:800; margin-top:2px;">👤 ${esc(r.playerName)}</div>
          ${r.publicAlibi ? `<div style="font-size:0.72rem; color:#fde68a; margin-top:4px;">Coartada: «${esc(r.publicAlibi)}»</div>` : ''}
          <div class="muted" style="font-size:0.73rem; margin-top:4px;">${esc(r.characterIdentity)}</div>
        </div>
      `
      )
      .join('');

    bodyHtml = `
      ${cluesHtml}
      <div class="card">
        <h3>📌 Muro Policial (Quién es Quién y sus Coartadas)</h3>
        <div class="polaroid-grid">${wallCards}</div>
      </div>
    `;
  } else if (state.activeTab === 'notebook') {
    bodyHtml = renderPrivateNotebookTab(room);
  } else if (state.activeTab === 'ranking') {
    bodyHtml = renderLeaderboardCard(room);
  } else if (state.activeTab === 'localpass') {
    const cards = (room.localPassPlayers || [])
      .map(
        (lp) => `
        <div class="polaroid-card" style="cursor:pointer;" onclick="openLocalPassPrompt('${esc(lp.id)}')">
          <div class="pushpin"></div>
          <div style="width:62px; height:62px; margin-bottom:6px;">${getWaxSealSvg(lp.hasPin ? '🔒' : '✉️')}</div>
          <strong class="gold-text">${esc(lp.name)}</strong>
          <div class="muted" style="font-size:0.78rem; margin:2px 0 8px;">${esc(lp.characterTitle)}</div>
          <span class="btn btn-outline btn-block" style="padding:6px; font-size:0.78rem;">
            ${lp.hasPin ? '🔐 Abrir con PIN' : '🆕 Crear PIN y Abrir'}
          </span>
        </div>
      `
      )
      .join('');

    bodyHtml = `
      <div class="card">
        <h3>📱 Sobres y Votos de Familiares sin Móvil</h3>
        <div class="polaroid-grid">${cards}</div>
      </div>
    `;
  }

  return `
    <div class="golden-rule-strip">
      🚫 REGLA DE ORO: PROHIBIDO ENSEÑAR TU PANTALLA A NADIE (NI SIQUIERA AL JUEZ O LA JUEZ)
    </div>
    ${state.errorMsg ? `<div class="error-toast">${esc(state.errorMsg)}</div>` : ''}
    ${stepperHtml}
    ${stageGuideHtml}
    ${scandalBanner}
    ${tabsHtml}
    ${bodyHtml}
  `;
}

function render() {
  const active = document.activeElement;
  const activeId = active && active.id ? active.id : null;
  let selStart = null;
  let selEnd = null;
  let prevVal = null;
  if (activeId && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
    try {
      selStart = active.selectionStart;
      selEnd = active.selectionEnd;
      prevVal = active.value;
    } catch (_) {}
  }

  const root = document.getElementById('app');
  if (!state.room) {
    root.innerHTML = renderHome();
  } else if (state.room.status === 'LOBBY') {
    root.innerHTML = renderLobby(state.room);
  } else {
    root.innerHTML = renderPlayingOrEnded(state.room);
  }

  if (activeId && activeId !== 'local-pin-input') {
    const restored = document.getElementById(activeId);
    if (restored) {
      if (prevVal !== null && activeId !== 'local-player-name') {
        restored.value = prevVal;
      }
      restored.focus();
      if (selStart !== null && selEnd !== null) {
        try {
          restored.setSelectionRange(selStart, selEnd);
        } catch (_) {}
      }
    }
  }
}

tryReconnect();
