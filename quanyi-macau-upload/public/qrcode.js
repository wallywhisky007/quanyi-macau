/**
 * 零依賴 ISO/IEC 18004 QR Code SVG 生成器（Byte 模式 / 糾錯等級 M / Version 1–10）
 * 支援 UTF-8 網址最高約 213 位元組，可直接輸出向量 SVG 供網頁與印刷使用。
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p, q) {
  const out = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

function rsGenerator(degree) {
  let g = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    g = polyMul(g, new Uint8Array([1, GF_EXP[i]]));
  }
  return g;
}

function rsComputeEc(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Level M specifications for versions 1..10: [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const VERSION_M = [
  null,
  [26, 10, 1, 16, 0, 0],
  [44, 16, 1, 28, 0, 0],
  [70, 26, 1, 44, 0, 0],
  [100, 18, 2, 32, 0, 0],
  [134, 24, 2, 43, 0, 0],
  [172, 16, 4, 27, 0, 0],
  [196, 18, 4, 31, 0, 0],
  [242, 22, 2, 38, 2, 39],
  [292, 22, 3, 36, 2, 37],
  [346, 26, 4, 43, 1, 44]
];

const ALIGNMENT_POS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
];

function encodeUtf8Bytes(str) {
  if (typeof TextEncoder !== "undefined") {
    return Array.from(new TextEncoder().encode(str));
  }
  return Array.from(Buffer.from(str, "utf8"));
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v++) {
    const [, , g1b, g1d, g2b, g2d] = VERSION_M[v];
    const dataCw = g1b * g1d + g2b * g2d;
    const countBits = v <= 9 ? 8 : 16;
    const maxBytes = Math.floor((dataCw * 8 - 4 - countBits) / 8);
    if (byteLen <= maxBytes) return v;
  }
  throw new Error("網址過長，請使用較短網址生成 QR 碼");
}

function buildCodewords(bytes, version) {
  const [, ecPerBlock, g1b, g1d, g2b, g2d] = VERSION_M[version];
  const dataCwCount = g1b * g1d + g2b * g2d;
  const countBits = version <= 9 ? 8 : 16;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, countBits);
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = dataCwCount * 8;
  const term = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    data.push(v);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (data.length < dataCwCount) {
    data.push(padBytes[pi % 2]);
    pi++;
  }

  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < g1b; i++) {
    const blk = new Uint8Array(data.slice(offset, offset + g1d));
    offset += g1d;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEc(blk, ecPerBlock));
  }
  for (let i = 0; i < g2b; i++) {
    const blk = new Uint8Array(data.slice(offset, offset + g2d));
    offset += g2d;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEc(blk, ecPerBlock));
  }

  const result = [];
  const maxDataLen = Math.max(g1d, g2d);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) result.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result.push(ec[i]);
    }
  }
  return result;
}

function makeEmptyMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
}

function placeFinder(mat, row, col) {
  const size = mat.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
      const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      mat[rr][cc] = inBox && (inOuter || inInner) ? 1 : 0;
    }
  }
}

function placeAlignment(mat, row, col) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const onBorder = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      mat[row + r][col + c] = onBorder || isCenter ? 1 : 0;
    }
  }
}

function reserveFormatAndVersion(mat, version) {
  const size = mat.length;
  for (let i = 0; i < 9; i++) {
    if (mat[8][i] === -1) mat[8][i] = 0;
    if (mat[i][8] === -1) mat[i][8] = 0;
  }
  for (let i = 0; i < 8; i++) {
    if (mat[8][size - 1 - i] === -1) mat[8][size - 1 - i] = 0;
    if (mat[size - 1 - i][8] === -1) mat[size - 1 - i][8] = 0;
  }
  mat[size - 8][8] = 1; // dark module
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        mat[r][size - 11 + c] = 0;
        mat[size - 11 + c][r] = 0;
      }
    }
  }
}

function buildBaseMatrix(version) {
  const size = 17 + version * 4;
  const mat = makeEmptyMatrix(size);
  placeFinder(mat, 0, 0);
  placeFinder(mat, 0, size - 7);
  placeFinder(mat, size - 7, 0);

  const pos = ALIGNMENT_POS[version];
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      const r = pos[i];
      const c = pos[j];
      const overlapsFinder =
        (r <= 8 && c <= 8) ||
        (r <= 8 && c >= size - 9) ||
        (r >= size - 9 && c <= 8);
      if (!overlapsFinder) placeAlignment(mat, r, c);
    }
  }

  for (let i = 8; i < size - 8; i++) {
    if (mat[6][i] === -1) mat[6][i] = i % 2 === 0 ? 1 : 0;
    if (mat[i][6] === -1) mat[i][6] = i % 2 === 0 ? 1 : 0;
  }

  reserveFormatAndVersion(mat, version);
  return mat;
}

function bchRemainder(val, poly, shift) {
  let d = val << shift;
  while (bitLength(d) >= bitLength(poly)) {
    d ^= poly << (bitLength(d) - bitLength(poly));
  }
  return d;
}

function bitLength(n) {
  let len = 0;
  while (n > 0) {
    len++;
    n >>>= 1;
  }
  return len;
}

function writeFormatInfo(mat, maskPattern) {
  const size = mat.length;
  const ecLevelM = 0b00; // Level M format indicator
  const data5 = (ecLevelM << 3) | maskPattern;
  const bits = ((data5 << 10) | bchRemainder(data5, 0x537, 10)) ^ 0x5412;

  const getBit = (i) => (bits >>> i) & 1;

  for (let i = 0; i <= 5; i++) mat[8][i] = getBit(14 - i);
  mat[8][7] = getBit(8);
  mat[8][8] = getBit(7);
  mat[7][8] = getBit(6);
  for (let i = 0; i <= 5; i++) mat[5 - i][8] = getBit(5 - i);

  for (let i = 0; i <= 7; i++) mat[8][size - 1 - i] = getBit(i);
  for (let i = 0; i <= 6; i++) mat[size - 7 + i][8] = getBit(14 - i);
  mat[size - 8][8] = 1;
}

function writeVersionInfo(mat, version) {
  if (version < 7) return;
  const size = mat.length;
  const bits = (version << 12) | bchRemainder(version, 0x1f25, 12);
  for (let i = 0; i < 18; i++) {
    const bit = (bits >>> i) & 1;
    const r = Math.floor(i / 3);
    const c = size - 11 + (i % 3);
    mat[r][c] = bit;
    mat[c][r] = bit;
  }
}

function maskCond(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function placeDataBits(baseMat, codewords, mask, version) {
  const size = baseMat.length;
  const mat = baseMat.map((row) => new Int8Array(row));
  const dataBits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) dataBits.push((cw >>> i) & 1);
  }
  let bi = 0;
  let goingUp = true;
  for (let col = size - 1; col >= 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = goingUp ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (mat[r][c] === -1) {
          let bit = bi < dataBits.length ? dataBits[bi++] : 0;
          if (maskCond(mask, r, c)) bit ^= 1;
          mat[r][c] = bit;
        }
      }
    }
    goingUp = !goingUp;
  }
  writeFormatInfo(mat, mask);
  writeVersionInfo(mat, version);
  return mat;
}

function penaltyScore(mat) {
  const size = mat.length;
  let score = 0;

  // Rule 1: runs of 5+
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (mat[r][c] === mat[r][c - 1]) {
        run++;
      } else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (mat[r][c] === mat[r - 1][c]) {
        run++;
      } else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mat[r][c];
      if (mat[r][c + 1] === v && mat[r + 1][c] === v && mat[r + 1][c + 1] === v) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like patterns
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true, m2 = true, c1 = true, c2 = true;
      for (let k = 0; k < 11; k++) {
        if (mat[r][c + k] !== p1[k]) m1 = false;
        if (mat[r][c + k] !== p2[k]) m2 = false;
        if (mat[c + k][r] !== p1[k]) c1 = false;
        if (mat[c + k][r] !== p2[k]) c2 = false;
      }
      if (m1 || m2) score += 40;
      if (c1 || c2) score += 40;
    }
  }

  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += mat[r][c];
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQrMatrix(text) {
  const bytes = encodeUtf8Bytes(String(text || ""));
  const version = chooseVersion(bytes.length);
  const codewords = buildCodewords(bytes, version);
  const base = buildBaseMatrix(version);

  let bestMat = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const candidate = placeDataBits(base, codewords, m, version);
    const s = penaltyScore(candidate);
    if (s < bestScore) {
      bestScore = s;
      bestMat = candidate;
    }
  }
  return { version, size: bestMat.length, matrix: bestMat };
}

export function renderQrSvg(text, opts = {}) {
  const quiet = opts.quiet !== undefined ? opts.quiet : 4;
  const fg = opts.fg || "#162436";
  const bg = opts.bg || "#FFFFFF";
  const label = opts.label || "QR Code";
  const { size, matrix } = encodeQrMatrix(text);
  const full = size + quiet * 2;
  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] === 1) {
        path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${full}" height="${full}" fill="${bg}"/><path d="${path}" fill="${fg}"/></svg>`;
}
