/**
 * مولد سبک QR Code به فرمت SVG برای نمایش در پنل مدیریت
 * پشتیبانی از حالت Byte Mode (نسخه 1 تا 6، سطح تصحیح خطا L)
 */

// ظرفیت کاراکتر در Byte Mode برای Error Correction Level L (نسخه 1 تا 6)
const BYTE_CAPACITY_L = [0, 17, 32, 53, 78, 106, 134];

// جداول GF(256) برای Reed-Solomon
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a] + GF_LOG[b]) % 255];
}

function rsGeneratorPoly(ecLen: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly.slice(1);
}

function rsEncode(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const ecc = new Array(ecLen).fill(0);

  for (const byte of data) {
    const factor = byte ^ ecc[0];
    ecc.shift();
    ecc.push(0);
    for (let i = 0; i < ecLen; i++) {
      ecc[i] ^= gfMul(gen[i], factor);
    }
  }
  return ecc;
}

const EC_CODEWORDS_PER_BLOCK_L = [0, 7, 10, 15, 20, 26, 18];
const NUM_BLOCKS_L = [0, 1, 1, 1, 1, 1, 2];

function getVersionForLength(byteLen: number): number {
  for (let v = 1; v <= 6; v++) {
    if (byteLen <= BYTE_CAPACITY_L[v]) {
      return v;
    }
  }
  return -1;
}

function createMatrix(text: string): { size: number; modules: boolean[][] } | null {
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = getVersionForLength(bytes.length);
  if (version === -1) return null;

  const size = version * 4 + 17;
  const modules: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array(size).fill(null)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inBox =
          r >= 0 &&
          r <= 6 &&
          c >= 0 &&
          c <= 6 &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        modules[rr][cc] = Boolean(inBox);
        isFunction[rr][cc] = true;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(size - 7, 0);
  placeFinder(0, size - 7);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const bit = i % 2 === 0;
    if (!isFunction[6][i]) {
      modules[6][i] = bit;
      isFunction[6][i] = true;
    }
    if (!isFunction[i][6]) {
      modules[i][6] = bit;
      isFunction[i][6] = true;
    }
  }

  // Dark module
  modules[size - 8][8] = true;
  isFunction[size - 8][8] = true;

  // Reserve format info area
  for (let i = 0; i < 8; i++) {
    if (i < size) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
    if (size - 1 - i >= 0) {
      isFunction[8][size - 1 - i] = true;
      isFunction[size - 1 - i][8] = true;
    }
  }

  // Build bit stream (Byte mode = 0100)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  const countBitsLen = version < 10 ? 8 : 16;
  pushBits(bytes.length, countBitsLen);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const totalDataCodewords =
    BYTE_CAPACITY_L[version] + Math.ceil((countBitsLen + 4) / 8);
  const maxDataBits = totalDataCodewords * 8;

  const terminatorLen = Math.min(4, maxDataBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < maxDataBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i + j];
    }
    dataCodewords.push(byte);
  }

  const ecPerBlock = EC_CODEWORDS_PER_BLOCK_L[version];
  const numBlocks = NUM_BLOCKS_L[version];
  const blocks: number[][] = [];
  const eccBlocks: number[][] = [];

  const chunkSize = Math.floor(dataCodewords.length / numBlocks);
  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const currentLen = chunkSize + (b < dataCodewords.length % numBlocks ? 1 : 0);
    const slice = dataCodewords.slice(offset, offset + currentLen);
    offset += currentLen;
    blocks.push(slice);
    eccBlocks.push(rsEncode(slice, ecPerBlock));
  }

  const finalCodewords: number[] = [];
  const maxBlockLen = Math.max(...blocks.map((bl) => bl.length));
  for (let i = 0; i < maxBlockLen; i++) {
    for (const bl of blocks) {
      if (i < bl.length) finalCodewords.push(bl[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const eb of eccBlocks) {
      if (i < eb.length) finalCodewords.push(eb[i]);
    }
  }

  // Place data bits in zig-zag
  let bitIndex = 0;
  const totalBits = finalCodewords.length * 8;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--; // skip timing column
    for (let count = 0; count < size; count++) {
      const row = upward ? size - 1 - count : count;
      for (let cOffset = 0; cOffset < 2; cOffset++) {
        const c = col - cOffset;
        if (!isFunction[row][c]) {
          const cwIndex = Math.floor(bitIndex / 8);
          const bitOffset = 7 - (bitIndex % 8);
          const dark =
            cwIndex < finalCodewords.length
              ? ((finalCodewords[cwIndex] >>> bitOffset) & 1) === 1
              : false;
          modules[row][c] = dark;
          bitIndex++;
        }
      }
    }
    upward = !upward;
    if (bitIndex >= totalBits) break;
  }

  // Mask 0: (row + col) % 2 === 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunction[r][c] && (r + c) % 2 === 0) {
        modules[r][c] = !modules[r][c];
      }
    }
  }

  // Format info for ECC Level L (01) and Mask 0 (000) -> 01000 -> BCH value 0x77c0
  const formatBits = 0x77c0;
  for (let i = 0; i < 15; i++) {
    const dark = ((formatBits >>> (14 - i)) & 1) === 1;
    if (i < 6) {
      modules[8][i] = dark;
    } else if (i === 6) {
      modules[8][7] = dark;
    } else if (i === 7) {
      modules[8][8] = dark;
    } else if (i === 8) {
      modules[7][8] = dark;
    } else {
      modules[14 - i][8] = dark;
    }

    if (i < 8) {
      modules[size - 1 - i][8] = dark;
    } else {
      modules[8][size - 15 + i] = dark;
    }
  }

  return {
    size,
    modules: modules.map((row) => row.map((cell) => Boolean(cell))),
  };
}

export function generateQrSvg(text: string, cellSize = 6, margin = 4): string {
  const matrix = createMatrix(text);
  if (!matrix) {
    return `<div style="padding:12px;border:1px dashed #666;border-radius:8px;font-size:12px;">لینک برای QR کوتاه/فشرده نیست؛ از دکمه کپی استفاده کنید.</div>`;
  }

  const totalUnits = matrix.size + margin * 2;
  const pxSize = totalUnits * cellSize;
  const rects: string[] = [];

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.modules[r][c]) {
        const x = (c + margin) * cellSize;
        const y = (r + margin) * cellSize;
        rects.push(`<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="#000"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pxSize} ${pxSize}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/>${rects.join("")}</svg>`;
}
