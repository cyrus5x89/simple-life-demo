import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const IMAGE_SPECS_PATH = path.join(__dirname, 'image-specs.json');
export const IMAGE_SPECS = JSON.parse(fs.readFileSync(IMAGE_SPECS_PATH, 'utf8'));
export const IMAGE_RULES = IMAGE_SPECS.rules;
export const RESPONSIVE_WIDTHS = IMAGE_RULES.responsiveWidths;
export const IMAGE_DIMS = Object.fromEntries(
  Object.entries(IMAGE_SPECS.images).map(([key, spec]) => [key, [spec.width, spec.height]])
);

export function expectedResponsiveHeight(spec, width) {
  return Math.round((width * spec.height) / spec.width);
}

/**
 * Pure-Node pixel dimension reader for JPEG, WebP (VP8/VP8L/VP8X), and PNG.
 * Avoids spawning external binaries during verify and --check runs.
 */
export function readImageDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at offsets 16 and 20
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  // WebP: RIFF....WEBP
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { format: 'webp', width, height };
    }
    if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      return { format: 'webp', width, height };
    }
    if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
      const bits = buf.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return { format: 'webp', width, height };
    }
    return null;
  }

  // JPEG: FF D8
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < buf.length) {
      while (offset < buf.length && buf[offset] !== 0xff) offset += 1;
      while (offset < buf.length && buf[offset] === 0xff) offset += 1;
      if (offset >= buf.length) break;
      const marker = buf[offset];
      offset += 1;
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
      if (offset + 2 > buf.length) break;
      const segLen = buf.readUInt16BE(offset);
      if (segLen < 2 || offset + segLen > buf.length) break;
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && segLen >= 7) {
        return {
          format: 'jpeg',
          height: buf.readUInt16BE(offset + 3),
          width: buf.readUInt16BE(offset + 5)
        };
      }
      offset += segLen;
    }
  }

  return null;
}

export function validateStorefrontImages({
  themeAssetsDir,
  responsiveDir,
  docsAssetsDir = null,
  referencedKeys = []
}) {
  const errors = [];
  const keyRe = new RegExp(IMAGE_RULES.keyPattern);
  const maxKb = IMAGE_RULES.maxFileSizeKb;

  for (const key of Object.keys(IMAGE_SPECS.images)) {
    if (!keyRe.test(key)) {
      errors.push({ check: 'image-key', key, message: `Key does not match ${IMAGE_RULES.keyPattern}` });
    }
  }

  for (const refKey of new Set(referencedKeys)) {
    if (!IMAGE_SPECS.images[refKey]) {
      errors.push({ check: 'image-spec-missing', key: refKey, message: 'Referenced in site-data.mjs but missing from scripts/image-specs.json' });
    }
  }

  const checkFile = (filePath, expectedW, expectedH, label, toleranceH = 0) => {
    if (!fs.existsSync(filePath)) {
      errors.push({ check: 'image-missing', file: label, expected: `${expectedW}x${expectedH}` });
      return;
    }
    const kb = Number((fs.statSync(filePath).size / 1024).toFixed(1));
    if (kb > maxKb) {
      errors.push({ check: 'image-budget', file: label, kb, maxKb });
    }
    const dims = readImageDimensions(filePath);
    if (!dims) {
      errors.push({ check: 'image-corrupt', file: label, message: 'Could not read image dimensions' });
      return;
    }
    if (dims.width !== expectedW || Math.abs(dims.height - expectedH) > toleranceH) {
      errors.push({
        check: 'image-dims',
        file: label,
        got: `${dims.width}x${dims.height}`,
        expected: `${expectedW}x${expectedH}`
      });
    }
  };

  for (const [key, spec] of Object.entries(IMAGE_SPECS.images)) {
    checkFile(path.join(themeAssetsDir, `${key}.jpg`), spec.width, spec.height, `theme/assets/${key}.jpg`);
    if (spec.webpFull) {
      checkFile(path.join(themeAssetsDir, `${key}.webp`), spec.width, spec.height, `theme/assets/${key}.webp`);
    }
    if (docsAssetsDir) {
      checkFile(path.join(docsAssetsDir, `${key}.jpg`), spec.width, spec.height, `docs/assets/${key}.jpg`);
      if (spec.webpFull) {
        checkFile(path.join(docsAssetsDir, `${key}.webp`), spec.width, spec.height, `docs/assets/${key}.webp`);
      }
    }
    if (spec.responsive) {
      for (const rw of RESPONSIVE_WIDTHS) {
        const rh = expectedResponsiveHeight(spec, rw);
        checkFile(
          path.join(responsiveDir, `${key}-${rw}w.webp`),
          rw,
          rh,
          `scripts/preview-assets/responsive/${key}-${rw}w.webp`,
          1
        );
        if (docsAssetsDir) {
          checkFile(path.join(docsAssetsDir, `${key}-${rw}w.webp`), rw, rh, `docs/assets/${key}-${rw}w.webp`, 1);
        }
      }
    }
  }

  return errors;
}
