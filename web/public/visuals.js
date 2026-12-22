// Librería Visual Vectorial (100 % SVG offline, cero imágenes externas):
// - Retratos Noir / Art Déco personalizados para los 20 personajes (Juez, Fiscal y 18 sospechosos)
// - Iconos ilustrados para los 10 escándalos / pruebas sustraídas
// - Sellos de lacre 3D y generador de Mapa de Conspiración con Hilos Rojos

'use strict';

function getPortraitSvg(codeOrTitle, accentOverride = null) {
  const key = String(codeOrTitle || '').toUpperCase();

  // Paleta por categoría / personaje
  let accent = accentOverride || '#d4af37';
  let bg1 = '#191d2e';
  let bg2 = '#0d0f18';
  let art = '';

  if (key === 'J1' || key.includes('JUEZ')) {
    accent = '#60a5fa';
    bg1 = '#152642';
    art = `
      <!-- Balanza, Toga y Mazo de El Juez / La Juez (neutro) -->
      <circle cx="60" cy="40" r="14.5" fill="${accent}" opacity="0.92"/>
      <path d="M32,94 C34,68 86,68 88,94 Z" fill="#1e3a8a" stroke="${accent}" stroke-width="2"/>
      <!-- Cuello toga judicial blanca -->
      <polygon points="52,69 60,85 68,69" fill="#fff"/>
      <!-- Balanza dorada a la izquierda -->
      <line x1="23" y1="52" x2="41" y2="52" stroke="#facc15" stroke-width="2"/>
      <line x1="32" y1="45" x2="32" y2="64" stroke="#facc15" stroke-width="2"/>
      <path d="M20,60 Q24,66 28,60 Z" fill="#facc15"/>
      <path d="M36,60 Q40,66 44,60 Z" fill="#facc15"/>
      <!-- Mazo judicial a la derecha -->
      <rect x="78" y="48" width="16" height="8" rx="2" transform="rotate(-25 86 52)" fill="#d97706" stroke="#fde68a" stroke-width="1.2"/>
      <line x1="83" y1="54" x2="93" y2="67" stroke="#fde68a" stroke-width="2.2"/>
    `;
  } else if (key === 'J2' || key.includes('FISCAL')) {
    accent = '#38bdf8';
    bg1 = '#132a3e';
    art = `
      <circle cx="60" cy="41" r="14" fill="${accent}"/>
      <rect x="47" y="37" width="11" height="6" rx="2" fill="#0c1322" stroke="#fff" stroke-width="1.4"/>
      <rect x="62" y="37" width="11" height="6" rx="2" fill="#0c1322" stroke="#fff" stroke-width="1.4"/>
      <line x1="58" y1="40" x2="62" y2="40" stroke="#fff" stroke-width="1.4"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#0f172a" stroke="${accent}" stroke-width="2"/>
      <polygon points="56,70 60,90 64,70" fill="${accent}"/>
      <!-- Expediente con lupa -->
      <rect x="73" y="54" width="16" height="20" rx="2" fill="#f8fafc"/>
      <circle cx="80" cy="63" r="5" fill="none" stroke="#0284c7" stroke-width="2"/>
    `;
  } else if (key === 'S1' || key.includes('POLÍTICO')) {
    accent = '#f59e0b';
    bg1 = '#2b1912';
    art = `
      <!-- Político Poderoso: traje, corbata dorada, puro y cúpula -->
      <path d="M44,18 L76,18 M50,18 C50,9 70,9 70,18" stroke="${accent}" stroke-width="1.8" fill="none" opacity="0.65"/>
      <circle cx="60" cy="41" r="15" fill="#e5c07b"/>
      <path d="M46,33 C50,23 72,24 75,34 C66,30 53,30 46,33 Z" fill="#f3f4f6"/>
      <path d="M28,94 C32,66 88,66 92,94 Z" fill="#1c1917" stroke="${accent}" stroke-width="2.2"/>
      <polygon points="54,68 60,75 66,68" fill="#fff"/>
      <polygon points="58,74 60,93 62,74" fill="#dc2626"/>
      <!-- Puro humeante -->
      <rect x="68" y="48" width="18" height="4" rx="1.5" fill="#92400e" stroke="#fbbf24" stroke-width="0.8"/>
      <circle cx="87" cy="50" r="2" fill="#ef4444"/>
      <path d="M89,45 Q93,39 88,33" stroke="#d1d5db" stroke-width="1.4" fill="none"/>
    `;
  } else if (key === 'S2' || key.includes('SOCIO')) {
    accent = '#d4af37';
    art = `
      <!-- Socio Traicionado: Fedora clásico + daga/cicatriz -->
      <path d="M34,31 C45,27 75,27 86,31 C90,33 85,36 60,36 C35,36 30,33 34,31 Z" fill="${accent}"/>
      <path d="M43,29 L48,15 C51,12 69,12 72,15 L77,29 Z" fill="${accent}"/>
      <rect x="44" y="25" width="32" height="3.5" fill="#111"/>
      <circle cx="60" cy="46" r="13" fill="#d6bc8b"/>
      <path d="M30,94 C34,69 86,69 90,94 Z" fill="#18181b" stroke="${accent}" stroke-width="2"/>
      <line x1="65" y1="41" x2="70" y2="51" stroke="#ef4444" stroke-width="2"/>
    `;
  } else if (key === 'S3' || key.includes('EXNOVIA')) {
    accent = '#f43f5e';
    bg1 = '#2a121f';
    art = `
      <!-- Exnovia del Jefe: sombrero pamela noir, labios carmesí y foto -->
      <ellipse cx="60" cy="27" rx="28" ry="6" fill="${accent}"/>
      <path d="M45,26 C47,14 73,14 75,26 Z" fill="${accent}"/>
      <circle cx="60" cy="43" r="13" fill="#f3d5b5"/>
      <path d="M46,38 C43,52 47,62 51,65" stroke="#1f2937" stroke-width="4" fill="none"/>
      <path d="M74,38 C77,52 73,62 69,65" stroke="#1f2937" stroke-width="4" fill="none"/>
      <path d="M56,49 Q60,52 64,49" stroke="#e11d48" stroke-width="2.4" fill="none"/>
      <path d="M33,94 C38,70 82,70 87,94 Z" fill="#881337" stroke="${accent}" stroke-width="2"/>
      <circle cx="53" cy="72" r="2" fill="#fff"/><circle cx="60" cy="74" r="2" fill="#fff"/><circle cx="67" cy="72" r="2" fill="#fff"/>
    `;
  } else if (key === 'S4' || key.includes('EMPRESARIO')) {
    accent = '#a3e635';
    art = `
      <!-- Empresario Arruinado: bolsillos vacíos / gráfico en caída -->
      <circle cx="60" cy="39" r="14" fill="#d4b483"/>
      <path d="M30,94 C34,68 86,68 90,94 Z" fill="#1e293b" stroke="${accent}" stroke-width="2"/>
      <polyline points="24,52 34,58 40,54 48,67" fill="none" stroke="#ef4444" stroke-width="2.5"/>
      <polygon points="48,67 43,66 48,61" fill="#ef4444"/>
      <text x="82" y="62" fill="${accent}" font-size="16" font-weight="900" text-anchor="middle">€?</text>
    `;
  } else if (key === 'S5' || key.includes('INFORMANTE')) {
    accent = '#2dd4bf';
    art = `
      <!-- Informante: gabardina con cuello subido y sombrero en sombra -->
      <path d="M33,30 L87,30 L76,16 L44,16 Z" fill="#334155"/>
      <ellipse cx="60" cy="30" rx="29" ry="4" fill="${accent}"/>
      <circle cx="60" cy="44" r="12" fill="#1e293b"/>
      <circle cx="55" cy="42" r="2.2" fill="${accent}"/>
      <circle cx="65" cy="42" r="2.2" fill="${accent}"/>
      <path d="M27,94 L40,56 L60,68 L80,56 L93,94 Z" fill="#0f172a" stroke="${accent}" stroke-width="2"/>
    `;
  } else if (key === 'S6' || key.includes('FAMILIAR')) {
    accent = '#c084fc';
    art = `
      <!-- Familiar Desconocido: árbol/carta lacrada con interrogación -->
      <circle cx="60" cy="40" r="14" fill="#d6bc8b"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#2e1065" stroke="${accent}" stroke-width="2"/>
      <rect x="70" y="52" width="22" height="15" rx="2" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/>
      <circle cx="81" cy="59.5" r="3" fill="#dc2626"/>
      <text x="33" y="61" fill="${accent}" font-size="18" font-weight="900">?</text>
    `;
  } else if (key === 'S19' || key.includes('HERMANÍSIMO') || key.includes('HERMANISIMO')) {
    accent = '#fcd34d';
    bg1 = '#2c2210';
    art = `
      <!-- El Hermanísimo del Político: enchufado inútil con sello VIP, corbata torcida y avioncito de papel -->
      <circle cx="60" cy="40" r="14.5" fill="#f3d5b5"/>
      <!-- Gafas torcidas -->
      <circle cx="54" cy="38" r="4.5" fill="none" stroke="#111" stroke-width="1.6"/>
      <circle cx="66" cy="41" r="4.5" fill="none" stroke="#111" stroke-width="1.6"/>
      <line x1="58.5" y1="39" x2="61.5" y2="40" stroke="#111" stroke-width="1.5"/>
      <!-- Sonrisa bobalicona -->
      <path d="M55,48 Q60,53 66,47" stroke="#92400e" stroke-width="2" fill="none"/>
      <path d="M30,94 C34,68 86,68 90,94 Z" fill="#1e293b" stroke="${accent}" stroke-width="2"/>
      <!-- Corbata mal puesta hacia un lado -->
      <polygon points="58,68 63,68 73,85 66,89" fill="#ef4444"/>
      <!-- Enchufe dorado literal + avioncito de papel oficial -->
      <rect x="20" y="52" width="13" height="10" rx="2" fill="${accent}"/>
      <line x1="15" y1="55" x2="20" y2="55" stroke="#fff" stroke-width="2.2"/>
      <line x1="15" y1="59" x2="20" y2="59" stroke="#fff" stroke-width="2.2"/>
      <polygon points="75,54 96,47 84,64 81,58" fill="#f8fafc" stroke="${accent}" stroke-width="1"/>
    `;
  } else if (key === 'S20' || key.includes('CONSTRUCTOR')) {
    accent = '#f97316';
    bg1 = '#2b180a';
    art = `
      <!-- El Constructor Corrupto: casco de obra amarillo sobre traje caro + fajo de billetes y plano -->
      <path d="M42,33 C43,17 77,17 78,33 Z" fill="#facc15" stroke="#b45309" stroke-width="1.5"/>
      <rect x="39" y="32" width="42" height="4" rx="2" fill="#eab308"/>
      <circle cx="60" cy="46" r="13" fill="#dfa978"/>
      <path d="M28,94 C32,68 88,68 92,94 Z" fill="#1c1917" stroke="${accent}" stroke-width="2.2"/>
      <!-- Fajo de billetes en mano/bolsillo -->
      <rect x="72" y="56" width="21" height="12" rx="2" fill="#16a34a" stroke="#bbf7d0" stroke-width="1.3"/>
      <text x="82.5" y="65" fill="#fff" font-size="8.5" font-weight="900" text-anchor="middle">€€€</text>
      <!-- Plano enrollado -->
      <rect x="21" y="50" width="9" height="24" rx="3" transform="rotate(-15 25 62)" fill="#bae6fd" stroke="#0284c7" stroke-width="1.3"/>
    `;
  } else if (key === 'S21' || (key.includes('GUARDAESPALDAS') && key.includes('POLÍTICO'))) {
    accent = '#ef4444';
    bg1 = '#261219';
    art = `
      <!-- Guardaespaldas del Político: gafas espejo rojas/negras, pinganillo oficial y maletín esposado -->
      <circle cx="60" cy="39" r="15" fill="#d8c3a5"/>
      <rect x="45" y="34" width="30" height="8" rx="2" fill="#090a0f" stroke="${accent}" stroke-width="1.5"/>
      <path d="M75,40 Q82,50 76,63" stroke="${accent}" stroke-width="2" fill="none"/>
      <path d="M23,94 C27,63 93,63 97,94 Z" fill="#0b0f19" stroke="${accent}" stroke-width="2.2"/>
      <!-- Pin oficial en la solapa -->
      <circle cx="48" cy="76" r="3" fill="#facc15"/>
      <!-- Maletín blindado -->
      <rect x="73" y="58" width="20" height="14" rx="2" fill="#1f2937" stroke="#facc15" stroke-width="1.4"/>
      <path d="M79,58 L79,55 L87,55 L87,58" fill="none" stroke="#facc15" stroke-width="1.4"/>
    `;
  } else if (key === 'S7' || key.includes('GUARDAESPALDAS')) {
    accent = '#94a3b8';
    art = `
      <!-- Guardaespaldas: gafas negras y cable de pinganillo -->
      <circle cx="60" cy="40" r="15" fill="#cbd5e1"/>
      <rect x="46" y="35" width="28" height="8" rx="2" fill="#020617" stroke="${accent}" stroke-width="1.2"/>
      <path d="M74,42 Q80,52 74,64" stroke="#38bdf8" stroke-width="1.8" fill="none"/>
      <path d="M24,94 C28,63 92,63 96,94 Z" fill="#090d16" stroke="${accent}" stroke-width="2.2"/>
      <!-- Llave antigua -->
      <circle cx="31" cy="58" r="4" fill="none" stroke="#facc15" stroke-width="2"/>
      <line x1="35" y1="58" x2="45" y2="58" stroke="#facc15" stroke-width="2"/>
    `;
  } else if (key === 'S8' || key.includes('APUESTA')) {
    accent = '#fb7185';
    art = `
      <!-- Apuesta Perdida: cartas de póker y dado -->
      <circle cx="60" cy="40" r="14" fill="#e2c290"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#3f1d2e" stroke="${accent}" stroke-width="2"/>
      <rect x="21" y="46" width="16" height="22" rx="2" transform="rotate(-14 29 57)" fill="#fff" stroke="#111"/>
      <text x="27" y="61" fill="#dc2626" font-size="12" font-weight="bold">♦</text>
      <rect x="81" y="50" width="15" height="15" rx="3" fill="#fff" stroke="#111"/>
      <circle cx="85" cy="54" r="1.6" fill="#111"/><circle cx="92" cy="61" r="1.6" fill="#111"/><circle cx="88.5" cy="57.5" r="1.6" fill="#dc2626"/>
    `;
  } else if (key === 'S9' || key.includes('PERIODISTA')) {
    accent = '#facc15';
    art = `
      <!-- Periodista: sombrero con tarjeta PRESS y cámara/grabadora -->
      <ellipse cx="60" cy="29" rx="25" ry="4" fill="#92400e"/>
      <path d="M44,28 L48,15 L72,15 L76,28 Z" fill="#b45309"/>
      <rect x="63" y="18" width="9" height="7" fill="#fff"/>
      <circle cx="60" cy="43" r="13" fill="#e5c07b"/>
      <path d="M31,94 C35,69 85,69 89,94 Z" fill="#292524" stroke="${accent}" stroke-width="2"/>
      <!-- Cámara flash -->
      <rect x="70" y="57" width="20" height="14" rx="2" fill="#111" stroke="${accent}" stroke-width="1.5"/>
      <circle cx="80" cy="64" r="4.5" fill="none" stroke="#fff" stroke-width="1.5"/>
    `;
  } else if (key === 'S10' || key.includes('HEREDERA')) {
    accent = '#f9a8d4';
    art = `
      <!-- Heredera: diadema/corona art déco y joya -->
      <polygon points="46,25 53,15 60,22 67,15 74,25" fill="#facc15"/>
      <circle cx="60" cy="41" r="13.5" fill="#f5d0fe"/>
      <path d="M32,94 C37,69 83,69 88,94 Z" fill="#3b0764" stroke="${accent}" stroke-width="2"/>
      <polygon points="60,67 66,74 60,81 54,74" fill="#38bdf8" stroke="#fff" stroke-width="1"/>
    `;
  } else if (key === 'S11' || key.includes('CAMARERO')) {
    accent = '#fbbf24';
    art = `
      <!-- Camarero de Confianza: pajarita y copa en bandeja -->
      <circle cx="60" cy="39" r="14" fill="#e2c290"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
      <polygon points="53,67 60,71 53,75" fill="#111"/>
      <polygon points="67,67 60,71 67,75" fill="#111"/>
      <line x1="74" y1="60" x2="96" y2="60" stroke="${accent}" stroke-width="2.5"/>
      <polygon points="80,48 90,48 85,55" fill="#ef4444"/>
      <line x1="85" y1="55" x2="85" y2="60" stroke="#fff" stroke-width="1.5"/>
    `;
  } else if (key === 'S12' || key.includes('DESCONOCIDO')) {
    accent = '#a78bfa';
    art = `
      <!-- El Desconocido: silueta enigmática con máscara/sombra y sobre -->
      <circle cx="60" cy="40" r="15" fill="#090a0f" stroke="${accent}" stroke-width="2"/>
      <text x="60" y="46" fill="${accent}" font-size="18" font-weight="900" text-anchor="middle">?</text>
      <path d="M29,94 C34,67 86,67 91,94 Z" fill="#111827" stroke="${accent}" stroke-width="2"/>
    `;
  } else if (key === 'S13' || key.includes('ABOGADA')) {
    accent = '#fb923c';
    art = `
      <circle cx="60" cy="39" r="14" fill="#eac096"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#1e1b4b" stroke="${accent}" stroke-width="2"/>
      <rect x="72" y="52" width="18" height="22" rx="2" fill="#7c2d12" stroke="${accent}" stroke-width="1.5"/>
      <text x="81" y="67" fill="#fff" font-size="11" font-weight="bold" text-anchor="middle">§</text>
    `;
  } else if (key === 'S14' || key.includes('CONTABLE')) {
    accent = '#4ade80';
    art = `
      <circle cx="60" cy="40" r="14" fill="#d6bc8b"/>
      <circle cx="54" cy="39" r="5" fill="none" stroke="#fff" stroke-width="1.6"/>
      <circle cx="66" cy="39" r="5" fill="none" stroke="#fff" stroke-width="1.6"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#064e3b" stroke="${accent}" stroke-width="2"/>
      <rect x="73" y="52" width="17" height="20" rx="2" fill="#111" stroke="${accent}" stroke-width="1.4"/>
      <text x="81.5" y="65" fill="${accent}" font-size="9" font-weight="bold" text-anchor="middle">00%</text>
    `;
  } else if (key === 'S15' || key.includes('GABINETE')) {
    accent = '#38bdf8';
    art = `
      <circle cx="60" cy="39" r="14" fill="#f1cfa0"/>
      <path d="M31,94 C35,68 85,68 89,94 Z" fill="#0c4a6e" stroke="${accent}" stroke-width="2"/>
      <rect x="73" y="50" width="16" height="22" rx="2" fill="#f8fafc" stroke="#0284c7"/>
      <line x1="76" y1="56" x2="86" y2="56" stroke="#ef4444" stroke-width="2"/>
      <line x1="76" y1="61" x2="86" y2="61" stroke="#0284c7" stroke-width="1.5"/>
    `;
  } else if (key === 'S16' || key.includes('CHÓFER')) {
    accent = '#93c5fd';
    art = `
      <!-- Chófer: gorra de plato y volante -->
      <path d="M41,28 L79,28 L74,17 L46,17 Z" fill="#1e293b" stroke="${accent}" stroke-width="1.4"/>
      <rect x="39" y="28" width="42" height="3.5" rx="1.5" fill="#000"/>
      <circle cx="60" cy="43" r="13" fill="#d6bc8b"/>
      <path d="M30,94 C34,69 86,69 90,94 Z" fill="#0f172a" stroke="${accent}" stroke-width="2"/>
      <circle cx="60" cy="84" r="13" fill="none" stroke="${accent}" stroke-width="2.5"/>
      <line x1="47" y1="84" x2="73" y2="84" stroke="${accent}" stroke-width="2"/>
      <line x1="60" y1="84" x2="60" y2="96" stroke="${accent}" stroke-width="2"/>
    `;
  } else if (key === 'S17' || key.includes('COMISARIO')) {
    accent = '#fbbf24';
    art = `
      <circle cx="60" cy="39" r="14" fill="#d1b38a"/>
      <path d="M51,47 C55,44 65,44 69,47" stroke="#f3f4f6" stroke-width="3.5" fill="none"/>
      <path d="M30,94 C34,68 86,68 90,94 Z" fill="#1e293b" stroke="${accent}" stroke-width="2"/>
      <!-- Estrella/placa -->
      <polygon points="78,52 81,58 88,59 83,63 84,70 78,66 72,70 73,63 68,59 75,58" fill="${accent}"/>
    `;
  } else {
    // S18 La Dueña del Club o genérico
    accent = '#e879f9';
    art = `
      <circle cx="60" cy="39" r="14" fill="#f3d5b5"/>
      <path d="M31,94 C36,68 84,68 89,94 Z" fill="#4a044e" stroke="${accent}" stroke-width="2"/>
      <polygon points="74,50 90,50 82,60" fill="${accent}"/>
      <line x1="82" y1="60" x2="82" y2="69" stroke="#fff" stroke-width="1.8"/>
      <line x1="77" y1="69" x2="87" y2="69" stroke="#fff" stroke-width="1.8"/>
    `;
  }

  return `
    <svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg" class="portrait-svg">
      <defs>
        <radialGradient id="bg_${key.replace(/[^A-Z0-9]/g, '')}" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </radialGradient>
      </defs>
      <rect width="120" height="100" rx="8" fill="url(#bg_${key.replace(/[^A-Z0-9]/g, '')})" stroke="${accent}" stroke-width="2"/>
      <circle cx="60" cy="42" r="32" fill="none" stroke="${accent}" stroke-width="0.6" stroke-dasharray="3,3" opacity="0.45"/>
      ${art}
    </svg>
  `;
}

// Icono ilustrado para cada uno de los 10 escándalos
function getScandalSvg(scandalId) {
  const id = String(scandalId || '');
  let inner = '';
  if (id.includes('CINTAS')) {
    inner = `
      <rect x="8" y="14" width="48" height="34" rx="5" fill="#1e293b" stroke="#d4af37" stroke-width="2"/>
      <circle cx="22" cy="31" r="8" fill="none" stroke="#facc15" stroke-width="2"/>
      <circle cx="42" cy="31" r="8" fill="none" stroke="#facc15" stroke-width="2"/>
      <line x1="22" y1="23" x2="42" y2="23" stroke="#ef4444" stroke-width="1.6"/>
    `;
  } else if (id.includes('PENDRIVE')) {
    inner = `
      <rect x="16" y="20" width="24" height="24" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
      <rect x="40" y="25" width="11" height="14" fill="#d4af37"/>
      <circle cx="26" cy="32" r="3" fill="#ef4444"/>
    `;
  } else if (id.includes('MOVIL')) {
    inner = `
      <rect x="20" y="8" width="24" height="46" rx="4" fill="#0f172a" stroke="#d4af37" stroke-width="2"/>
      <circle cx="32" cy="28" r="6" fill="none" stroke="#ef4444" stroke-width="2"/>
      <rect x="29" y="27" width="6" height="6" fill="#facc15"/>
    `;
  } else if (id.includes('FOTOS')) {
    inner = `
      <rect x="10" y="14" width="44" height="34" rx="3" fill="#f8fafc" stroke="#d4af37" stroke-width="2"/>
      <rect x="15" y="18" width="34" height="22" fill="#111827"/>
      <circle cx="32" cy="29" r="6" fill="#ef4444"/>
    `;
  } else {
    // Carpeta Negra / Dossier / Actas / Libro Mayor
    inner = `
      <path d="M8,16 L24,16 L28,21 L56,21 L56,50 L8,50 Z" fill="#18181b" stroke="#d4af37" stroke-width="2"/>
      <rect x="18" y="29" width="28" height="11" rx="2" fill="#991b1b"/>
      <text x="32" y="37.5" fill="#fff" font-size="7" font-weight="900" text-anchor="middle">SECRETO</text>
    `;
  }
  return `<svg viewBox="0 0 64 64" class="scandal-svg" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

// Sello de lacre rojo 3D para sobres cerrados
function getWaxSealSvg(letter = 'A') {
  return `
    <svg viewBox="0 0 70 70" class="wax-seal-svg" xmlns="http://www.w3.org/2000/svg">
      <circle cx="35" cy="35" r="31" fill="#7f1d1d" stroke="#f59e0b" stroke-width="1.5"/>
      <circle cx="35" cy="35" r="25" fill="#b91c1c" stroke="#fca5a5" stroke-width="1" stroke-dasharray="3,2"/>
      <text x="35" y="24" fill="#fde68a" font-family="Georgia, serif" font-size="5.8" font-weight="bold" text-anchor="middle">GARROCHOS</text>
      <text x="35" y="46" fill="#ffffff" font-family="Georgia, serif" font-size="21" font-weight="900" text-anchor="middle">${letter}</text>
    </svg>
  `;
}

/**
 * Mini diagrama visual de Hilos Rojos de Detective para las relaciones del propio jugador (Sobre A):
 * Muestra al jugador en el centro unido con hilos carmesí y chinchetas a sus contactos de esta ronda.
 */
function renderMyConnectionsGraphSvg(myTitle, relations) {
  if (!relations || relations.length === 0) return '';
  const n = relations.length;
  const W = 380;
  const H = 175;
  const cx = W / 2;
  const cy = 40;

  let lines = '';
  let nodes = '';

  relations.forEach((rel, idx) => {
    const x = n === 1 ? cx : 48 + (idx * (W - 96)) / (n - 1);
    const y = 132;
    lines += `<line x1="${cx}" y1="${cy + 14}" x2="${x}" y2="${y - 16}" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5,3"/>`;
    const shortName = rel.withTitle.replace(/^EL |^LA /i, '');
    nodes += `
      <g>
        <rect x="${x - 42}" y="${y - 16}" width="84" height="32" rx="6" fill="#171a29" stroke="#d4af37" stroke-width="1.5"/>
        <circle cx="${x}" cy="${y - 16}" r="4" fill="#ef4444"/>
        <text x="${x}" y="${y + 3}" fill="#f3f4f6" font-size="8.2" font-weight="800" text-anchor="middle">${shortName.slice(0, 14)}</text>
      </g>
    `;
  });

  const myShort = String(myTitle).replace(/^EL |^LA /i, '').slice(0, 18);
  return `
    <svg viewBox="0 0 ${W} ${H}" class="red-string-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" rx="10" fill="#0d0f17" stroke="#2c3147" stroke-width="1"/>
      ${lines}
      <!-- Nodo central (TÚ) -->
      <rect x="${cx - 58}" y="${cy - 16}" width="116" height="32" rx="16" fill="#7f1d1d" stroke="#facc15" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy - 16}" r="4.5" fill="#facc15"/>
      <text x="${cx}" y="${cy + 4}" fill="#fff" font-size="9.5" font-weight="900" text-anchor="middle">TÚ: ${myShort}</text>
      ${nodes}
    </svg>
  `;
}

/**
 * Mapa circular completo de la conspiración (se muestra al terminar la partida en la revelación final)
 */
function renderFullConspiracyMapSvg(allRoles, edges) {
  const suspects = (allRoles || []).filter((r) => !r.isInvestigator);
  if (suspects.length < 3) return '';
  const W = 420;
  const H = 320;
  const cx = W / 2;
  const cy = H / 2;
  const rx = 148;
  const ry = 112;

  const posByTitle = {};
  suspects.forEach((s, idx) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * idx) / suspects.length;
    posByTitle[s.characterTitle] = {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      roleKey: s.roleKey,
      playerName: s.playerName,
      title: s.characterTitle
    };
  });

  let lines = '';
  (edges || []).forEach(([tA, tB]) => {
    const pA = posByTitle[tA];
    const pB = posByTitle[tB];
    if (!pA || !pB) return;
    const touchesCulprit = pA.roleKey === 'CULPRIT' || pB.roleKey === 'CULPRIT';
    lines += `<line x1="${pA.x.toFixed(1)}" y1="${pA.y.toFixed(1)}" x2="${pB.x.toFixed(1)}" y2="${pB.y.toFixed(1)}" stroke="${touchesCulprit ? '#ef4444' : '#64748b'}" stroke-width="${touchesCulprit ? '2.3' : '1.2'}" ${touchesCulprit ? '' : 'stroke-dasharray="3,3"'} opacity="${touchesCulprit ? '0.95' : '0.55'}"/>`;
  });

  let nodes = '';
  Object.values(posByTitle).forEach((p) => {
    const isCulp = p.roleKey === 'CULPRIT';
    const isAcc = p.roleKey === 'ACCOMPLICE';
    const fill = isCulp ? '#7f1d1d' : isAcc ? '#78350f' : '#161927';
    const stroke = isCulp ? '#ef4444' : isAcc ? '#f59e0b' : '#475569';
    const shortChar = p.title.replace(/^EL |^LA /i, '').slice(0, 13);
    nodes += `
      <g>
        <rect x="${(p.x - 42).toFixed(1)}" y="${(p.y - 17).toFixed(1)}" width="84" height="34" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="${isCulp || isAcc ? '2.2' : '1.2'}"/>
        <text x="${p.x.toFixed(1)}" y="${(p.y - 3).toFixed(1)}" fill="#fff" font-size="7.6" font-weight="900" text-anchor="middle">${shortChar}</text>
        <text x="${p.x.toFixed(1)}" y="${(p.y + 9).toFixed(1)}" fill="#fde68a" font-size="7.2" font-weight="700" text-anchor="middle">${p.playerName.slice(0, 12)}</text>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" class="conspiracy-map-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" rx="12" fill="#0b0d15" stroke="#2c3147" stroke-width="1.2"/>
      ${lines}
      ${nodes}
    </svg>
  `;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getPortraitSvg,
    getScandalSvg,
    getWaxSealSvg,
    renderMyConnectionsGraphSvg,
    renderFullConspiracyMapSvg
  };
}
