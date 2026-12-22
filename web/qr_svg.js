// Pure-JS offline QR Code SVG generator (ISO/IEC 18004, Byte mode, ECC Level L, Versions 1..6)
'use strict';

// Versions 1..6, ECC Level L parameters: [totalCodewords, ecCodewordsPerBlock, numBlocks]
const VERSION_L = [
  null,
  [26, 7, 1],   // v1: 21x21, max 17 bytes
  [44, 10, 1],  // v2: 25x25, max 32 bytes
  [70, 15, 1],  // v3: 29x29, max 53 bytes
  [100, 20, 1], // v4: 33x33, max 78 bytes
  [134, 26, 1], // v5: 37x37, max 106 bytes
  [172, 18, 2]  // v6: 41x41, max 134 bytes (2 blocks of 68 data + 18 ec)
];

const ALIGN_POS = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

// GF(256) tables with primitive polynomial 0x11d
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(dataBytes, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < dataBytes.length; i++) {
    const factor = dataBytes[i] ^ rem[0];
    for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function generateQrSvg(text) {
  const utf8 = Buffer.from(text, 'utf8');
  let ver = 1;
  while (ver <= 6) {
    const [total, ecPerBlock, blocks] = VERSION_L[ver];
    const dataCap = total - ecPerBlock * blocks - 2; // 4-bit mode + 8-bit len + terminator
    if (utf8.length <= dataCap) break;
    ver++;
  }
  if (ver > 6) return ''; // URL too long

  const [totalCw, ecCw, numBlocks] = VERSION_L[ver];
  const totalDataCw = totalCw - ecCw * numBlocks;

  // Build bit buffer
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(utf8.length, 8);
  for (const b of utf8) pushBits(b, 8);
  const maxBits = totalDataCw * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCw.push(byte);
  }
  let padIdx = 0;
  while (dataCw.length < totalDataCw) {
    dataCw.push(padIdx % 2 === 0 ? 0xec : 0x11);
    padIdx++;
  }

  // Split blocks & compute RS ECC
  const blockSize = Math.floor(totalDataCw / numBlocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < numBlocks; b++) {
    const slice = dataCw.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(Array.from(rsEncode(slice, ecCw)));
  }

  const finalCw = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < numBlocks; b++) finalCw.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecCw; i++) {
    for (let b = 0; b < numBlocks; b++) finalCw.push(ecBlocks[b][i]);
  }

  const size = ver * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFunc = (r, c, dark) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = dark;
      isFunc[r][c] = true;
    }
  };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r0 + dr, c0 + dc, inOuter && (onBorder || inCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const apos = ALIGN_POS[ver];
  for (const r of apos) {
    for (const c of apos) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Place data bits (zigzag from bottom-right)
  const allBits = [];
  for (const cw of finalCw) {
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  }
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          const dark = bitIdx < allBits.length ? allBits[bitIdx] === 1 : false;
          bitIdx++;
          // Mask 0: (r + c) % 2 === 0
          modules[r][c] = (r + c) % 2 === 0 ? !dark : dark;
        }
      }
    }
    upward = !upward;
  }

  // Format info for ECC Level L (01) + Mask 0 (000) -> data = 0b01000 -> BCH(15,5) masked with 0x5412 = 0x77c4
  const fmt = 0x77c4;
  const fmtBit = (i) => ((fmt >> i) & 1) === 1;
  // Around top-left
  const tlCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    modules[tlCoords[i][0]][tlCoords[i][1]] = fmtBit(14 - i); // Wait: standard order bit 0 at [0,8]
  }
  // Correct standard ISO format bit placement (bit 14 MSB .. bit 0 LSB):
  // Bit 14 at (8,0), 13 at (8,1)... 0 at (0,8)
  for (let i = 0; i <= 5; i++) modules[8][i] = fmtBit(14 - i);
  modules[8][7] = fmtBit(8);
  modules[8][8] = fmtBit(7);
  modules[7][8] = fmtBit(6);
  for (let i = 0; i <= 5; i++) modules[5 - i][8] = fmtBit(5 - i);

  // Second copy: bottom-left (bits 14..8) and top-right (bits 7..0)
  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = fmtBit(14 - i);
  for (let i = 0; i < 8; i++) modules[8][size - 8 + i] = fmtBit(7 - i);

  // Build compact SVG path
  const quiet = 3;
  const totalDim = size + quiet * 2;
  let path = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) {
        path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalDim} ${totalDim}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

module.exports = { generateQrSvg };
