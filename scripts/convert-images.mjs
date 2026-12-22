#!/usr/bin/env node
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  IMAGE_RULES,
  IMAGE_SPECS,
  RESPONSIVE_WIDTHS,
  validateStorefrontImages
} from './image-meta.mjs';
import { articles, products } from './site-data.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const defaultInputDir = path.join(root, 'raw-images');
const themeAssetsDir = path.join(root, 'theme', 'assets');
const responsiveDir = path.join(__dirname, 'preview-assets', 'responsive');

const VALID_GRAVITIES = new Set([
  'Center',
  'North',
  'South',
  'East',
  'West',
  'NorthWest',
  'NorthEast',
  'SouthWest',
  'SouthEast'
]);

function printHelp() {
  const keys = Object.keys(IMAGE_SPECS.images)
    .map((k) => {
      const s = IMAGE_SPECS.images[k];
      return `  ${k.padEnd(20)} ${String(s.width).padStart(4)}x${String(s.height).padEnd(4)} (${s.ratio.padEnd(6)}) gravity=${s.gravity}`;
    })
    .join('\n');

  console.log(`Fast Storefront Image Converter (reads scripts/image-specs.json)

Usage:
  npm run images                                  Convert new/changed files from raw-images/
  npm run images -- --force                       Reconvert all matching files in raw-images/
  npm run images -- --key <key> <file>            Replace one key from any local image file
  npm run images -- <file1> [file2 ...]           Replace keys inferred from file basenames
  npm run images -- --check                       Validate dimensions, files, and KB budgets

Options:
  --key <name>         Target image key from scripts/image-specs.json
  --in <dir>           Input folder for batch mode (default: raw-images/)
  --gravity <pos>      Crop anchor override (${[...VALID_GRAVITIES].join('|')})
  --force, --all       Re-encode even if outputs are newer than input
  --no-og              Do not auto-regenerate og-share.jpg when brand-hero-wide updates
  --build              Run npm run build && npm run verify after conversion
  --dry-run            Inspect inputs and show planned outputs without writing files
  --check              Check existing theme/assets and responsive WebPs against specs
  -h, --help           Show this help message

Known image keys:
${keys}`);
}

function parseArgs(argv) {
  const opts = {
    key: null,
    inputDir: defaultInputDir,
    gravity: null,
    force: false,
    noOg: false,
    build: false,
    dryRun: false,
    check: false,
    help: false,
    files: []
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--force' || arg === '--all') opts.force = true;
    else if (arg === '--no-og') opts.noOg = true;
    else if (arg === '--build') opts.build = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--check') opts.check = true;
    else if (arg === '--key') opts.key = argv[++i] || '';
    else if (arg === '--in') opts.inputDir = path.resolve(argv[++i] || '');
    else if (arg === '--gravity') opts.gravity = argv[++i] || '';
    else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg} (run with --help)`);
    else opts.files.push(path.resolve(arg));
  }

  if (opts.gravity && !VALID_GRAVITIES.has(opts.gravity)) {
    throw new Error(`Invalid --gravity "${opts.gravity}". Allowed: ${[...VALID_GRAVITIES].join(', ')}`);
  }
  if (opts.key && !IMAGE_SPECS.images[opts.key]) {
    throw new Error(
      `Unknown --key "${opts.key}". Add it to scripts/image-specs.json first, or choose one of: ${Object.keys(IMAGE_SPECS.images).join(', ')}`
    );
  }
  if (opts.key && opts.files.length > 1) {
    throw new Error('--key accepts at most one input file path');
  }
  return opts;
}

function referencedSiteKeys() {
  return [
    ...products.flatMap((p) => [p.primary_image, p.secondary_image, ...p.gallery.map((g) => g.key)]),
    ...articles.map((a) => a.image)
  ];
}

async function ensureBinaries() {
  for (const [bin, checkArg, installHint] of [
    ['magick', '-version', 'brew install imagemagick'],
    ['cwebp', '-version', 'brew install webp']
  ]) {
    try {
      await execFileAsync(bin, [checkArg]);
    } catch {
      throw new Error(`Required CLI "${bin}" is missing. Install via: ${installHint}`);
    }
  }
}

function findBestInputForKey(dir, key) {
  if (!fs.existsSync(dir)) return null;
  const exts = new Set(IMAGE_RULES.supportedInputExts);
  const matches = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const parsed = path.parse(entry.name);
    if (parsed.name !== key) continue;
    if (!exts.has(parsed.ext.toLowerCase())) continue;
    const fullPath = path.join(dir, entry.name);
    matches.push({ fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs });
  }
  if (!matches.length) return null;
  matches.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return { file: matches[0].fullPath, duplicates: matches.length };
}

function expectedOutputs(key, spec) {
  const list = [path.join(themeAssetsDir, `${key}.jpg`)];
  if (spec.webpFull) list.push(path.join(themeAssetsDir, `${key}.webp`));
  if (spec.responsive) {
    for (const rw of RESPONSIVE_WIDTHS) {
      list.push(path.join(responsiveDir, `${key}-${rw}w.webp`));
    }
  }
  return list;
}

function isOutputStale(srcFile, key, spec) {
  const srcMtime = fs.statSync(srcFile).mtimeMs;
  for (const outPath of expectedOutputs(key, spec)) {
    if (!fs.existsSync(outPath)) return true;
    if (fs.statSync(outPath).mtimeMs < srcMtime) return true;
  }
  return false;
}

const MACOS_SRGB_ICC = '/System/Library/ColorSync/Profiles/sRGB Profile.icc';
const HAS_SRGB_ICC = fs.existsSync(MACOS_SRGB_ICC);

const ROTATED_ORIENTATIONS = new Set(['LeftTop', 'RightTop', 'RightBottom', 'LeftBottom']);

async function probeSourceMeta(inputPath) {
  const { stdout } = await execFileAsync('magick', [
    'identify',
    '-ping',
    '-format',
    '%w|%h|%[colorspace]|%[orientation]|%[profiles]',
    `${inputPath}[0]`
  ]);
  const [wStr, hStr, colorspace = '', orientation = '', profiles = ''] = stdout.trim().split('|');
  let width = Number(wStr);
  let height = Number(hStr);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(`Could not read source dimensions for ${inputPath}`);
  }
  if (ROTATED_ORIENTATIONS.has(orientation)) {
    [width, height] = [height, width];
  }
  return {
    width,
    height,
    colorspace,
    hasIcc: /\bicc\b/i.test(profiles)
  };
}

async function atomicEncodeWithinBudget({
  destPath,
  targetKb,
  maxKb,
  qSpec,
  encodeFn
}) {
  const dir = path.dirname(destPath);
  const base = path.basename(destPath);
  const tmpPath = path.join(dir, `.tmp-${process.pid}-${Math.random().toString(36).slice(2, 8)}-${base}`);
  let chosenQ = qSpec.default;
  let sizeBytes = 0;

  try {
    for (let q = qSpec.default; q >= qSpec.floor; q -= qSpec.step) {
      chosenQ = q;
      await encodeFn(q, tmpPath);
      sizeBytes = fs.statSync(tmpPath).size;
      const kb = sizeBytes / 1024;
      if (kb <= targetKb) break;
      if (q <= qSpec.min && kb <= maxKb) break;
    }
    const finalKb = Number((sizeBytes / 1024).toFixed(1));
    if (finalKb > maxKb) {
      throw new Error(`${base} is ${finalKb} KB at q=${chosenQ}, exceeding hard limit ${maxKb} KB`);
    }
    fs.renameSync(tmpPath, destPath);
    return { kb: finalKb, q: chosenQ };
  } catch (err) {
    fs.rmSync(tmpPath, { force: true });
    throw err;
  }
}

async function convertOneJob(job, dryRun) {
  const { key, inputPath, spec, gravity, duplicateCount } = job;
  const warnings = [];
  if (duplicateCount > 1) {
    warnings.push(`multiple raw files for "${key}" — used newest (${path.basename(inputPath)})`);
  }

  const src = await probeSourceMeta(inputPath);
  if (src.width < spec.width || src.height < spec.height) {
    warnings.push(`upscale (${src.width}x${src.height} < ${spec.width}x${spec.height})`);
  }
  const srcRatio = src.width / src.height;
  const dstRatio = spec.width / spec.height;
  const ratioDrift = Math.max(srcRatio / dstRatio, dstRatio / srcRatio);
  if (ratioDrift > 1.55) {
    warnings.push(`heavy crop (${src.width}x${src.height} -> ${spec.width}x${spec.height}, gravity=${gravity})`);
  }

  if (dryRun) {
    return {
      key,
      source: path.relative(root, inputPath),
      dims: `${spec.width}x${spec.height}`,
      gravity,
      dryRun: true,
      warnings
    };
  }

  fs.mkdirSync(themeAssetsDir, { recursive: true });
  fs.mkdirSync(responsiveDir, { recursive: true });

  const masterTmp = path.join(
    os.tmpdir(),
    `sl-img-${process.pid}-${key}-${Math.random().toString(36).slice(2, 8)}.png`
  );

  try {
    // Stage 1: Exact cover crop + Lanczos downscale + sRGB (ICC-aware) + EXIF auto-orient + alpha flatten to canvas ivory
    const colorArgs =
      HAS_SRGB_ICC && src.hasIcc && !/gray/i.test(src.colorspace)
        ? ['-profile', MACOS_SRGB_ICC, '-colorspace', IMAGE_RULES.colorSpace]
        : ['-colorspace', IMAGE_RULES.colorSpace];

    await execFileAsync('magick', [
      `${inputPath}[0]`,
      '-auto-orient',
      ...colorArgs,
      '-filter',
      'Lanczos',
      '-background',
      IMAGE_RULES.backgroundHex,
      '-alpha',
      'remove',
      '-alpha',
      'off',
      '-resize',
      `${spec.width}x${spec.height}^`,
      '-gravity',
      gravity,
      '-extent',
      `${spec.width}x${spec.height}`,
      '-strip',
      `PNG24:${masterTmp}`
    ]);

    const maxKb = IMAGE_RULES.maxFileSizeKb;
    const jpgDest = path.join(themeAssetsDir, `${key}.jpg`);

    // Stage 2: Encode JPG + WebP variants concurrently from the single lossless master PNG
    const tasks = {
      jpg: atomicEncodeWithinBudget({
        destPath: jpgDest,
        targetKb: IMAGE_RULES.targetFullKb,
        maxKb,
        qSpec: IMAGE_RULES.quality.jpg,
        encodeFn: (q, outPath) =>
          execFileAsync('magick', [
            masterTmp,
            '-strip',
            '-colorspace',
            IMAGE_RULES.colorSpace,
            '-sampling-factor',
            '4:2:0',
            '-interlace',
            'Plane',
            '-quality',
            String(q),
            outPath
          ])
      })
    };

    if (spec.webpFull) {
      tasks.webpFull = atomicEncodeWithinBudget({
        destPath: path.join(themeAssetsDir, `${key}.webp`),
        targetKb: IMAGE_RULES.targetFullKb,
        maxKb,
        qSpec: IMAGE_RULES.quality.webpFull,
        encodeFn: (q, outPath) =>
          execFileAsync('cwebp', ['-quiet', '-mt', '-sharp_yuv', '-q', String(q), masterTmp, '-o', outPath])
      });
    }

    if (spec.responsive) {
      for (const rw of RESPONSIVE_WIDTHS) {
        tasks[`w${rw}`] = atomicEncodeWithinBudget({
          destPath: path.join(responsiveDir, `${key}-${rw}w.webp`),
          targetKb: IMAGE_RULES.targetResponsiveKb[String(rw)] || maxKb,
          maxKb,
          qSpec: IMAGE_RULES.quality.webpResponsive,
          encodeFn: (q, outPath) =>
            execFileAsync('cwebp', [
              '-quiet',
              '-mt',
              '-sharp_yuv',
              '-q',
              String(q),
              '-resize',
              String(rw),
              '0',
              masterTmp,
              '-o',
              outPath
            ])
        });
      }
    }

    const keys = Object.keys(tasks);
    const settled = await Promise.all(keys.map((k) => tasks[k]));
    const results = Object.fromEntries(keys.map((k, idx) => [k, settled[idx]]));

    // Ensure responsive WebP mtimes >= jpg mtime so build-static.mjs preserves PNG-sourced WebPs
    if (spec.responsive) {
      const jpgTime = Math.max(Date.now(), fs.statSync(jpgDest).mtimeMs + 5) / 1000;
      for (const rw of RESPONSIVE_WIDTHS) {
        fs.utimesSync(path.join(responsiveDir, `${key}-${rw}w.webp`), jpgTime, jpgTime);
      }
    }

    return {
      key,
      source: path.relative(root, inputPath),
      dims: `${spec.width}x${spec.height}`,
      gravity,
      results,
      warnings
    };
  } finally {
    fs.rmSync(masterTmp, { force: true });
  }
}

async function runPool(items, concurrency, worker) {
  const out = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const idx = next;
      next += 1;
      out[idx] = await worker(items[idx]);
    }
  });
  await Promise.all(runners);
  return out;
}

function buildJobs(opts) {
  const jobs = [];
  const plannedKeys = new Set();

  if (opts.key && opts.files.length === 1) {
    const file = opts.files[0];
    if (!fs.existsSync(file)) throw new Error(`Input file not found: ${file}`);
    const spec = IMAGE_SPECS.images[opts.key];
    jobs.push({
      key: opts.key,
      inputPath: file,
      spec,
      gravity: opts.gravity || spec.gravity,
      duplicateCount: 1
    });
    plannedKeys.add(opts.key);
  } else if (opts.files.length > 0) {
    for (const file of opts.files) {
      if (!fs.existsSync(file)) throw new Error(`Input file not found: ${file}`);
      const key = path.parse(file).name;
      const spec = IMAGE_SPECS.images[key];
      if (!spec) {
        throw new Error(
          `File "${path.basename(file)}" does not match any key in scripts/image-specs.json. Pass --key <key> or rename to one of: ${Object.keys(IMAGE_SPECS.images).join(', ')}`
        );
      }
      jobs.push({
        key,
        inputPath: file,
        spec,
        gravity: opts.gravity || spec.gravity,
        duplicateCount: 1
      });
      plannedKeys.add(key);
    }
  } else {
    const targetKeys = opts.key ? [opts.key] : Object.keys(IMAGE_SPECS.images);
    for (const key of targetKeys) {
      const spec = IMAGE_SPECS.images[key];
      const found = findBestInputForKey(opts.inputDir, key);
      if (!found) {
        if (opts.key) {
          throw new Error(`No source image found for "${key}" in ${path.relative(root, opts.inputDir) || opts.inputDir}`);
        }
        continue;
      }
      const shouldRun = opts.force || Boolean(opts.key) || isOutputStale(found.file, key, spec);
      if (!shouldRun) continue;
      jobs.push({
        key,
        inputPath: found.file,
        spec,
        gravity: opts.gravity || spec.gravity,
        duplicateCount: found.duplicates
      });
      plannedKeys.add(key);
    }
  }

  // Auto-derive og-share when brand-hero-wide is updated (unless custom og-share raw file exists or --no-og)
  if (!opts.noOg && plannedKeys.has('brand-hero-wide') && !plannedKeys.has('og-share')) {
    const ogSpec = IMAGE_SPECS.images['og-share'];
    const customOg = findBestInputForKey(opts.inputDir, 'og-share');
    const heroJob = jobs.find((j) => j.key === 'brand-hero-wide');
    if (ogSpec && heroJob && !customOg) {
      jobs.push({
        key: 'og-share',
        inputPath: heroJob.inputPath,
        spec: ogSpec,
        gravity: ogSpec.gravity,
        duplicateCount: 1
      });
    }
  }

  return jobs;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.check) {
    const errors = validateStorefrontImages({
      themeAssetsDir,
      responsiveDir,
      referencedKeys: referencedSiteKeys()
    });
    const totalSpecs = Object.keys(IMAGE_SPECS.images).length;
    if (errors.length) {
      console.error(JSON.stringify({ ok: false, checkedKeys: totalSpecs, errors }, null, 2));
      process.exit(1);
    }
    console.log(JSON.stringify({ ok: true, checkedKeys: totalSpecs, errors: [] }, null, 2));
    return;
  }

  await ensureBinaries();
  const jobs = buildJobs(opts);
  if (!jobs.length) {
    console.log('All images are up to date (pass --force to reconvert, or pass a file path / --key).');
    return;
  }

  const startedAt = Date.now();
  const concurrency = Math.max(1, Math.min(4, os.cpus().length));
  const summary = await runPool(jobs, concurrency, (job) => convertOneJob(job, opts.dryRun));
  const elapsedMs = Date.now() - startedAt;

  for (const item of summary) {
    if (item.dryRun) {
      console.log(`[dry-run] ${item.key.padEnd(20)} ${item.dims.padEnd(10)} gravity=${item.gravity.padEnd(6)} <- ${item.source}`);
    } else {
      const parts = [
        `jpg:${item.results.jpg.kb}KB(q${item.results.jpg.q})`,
        item.results.webpFull ? `webp:${item.results.webpFull.kb}KB(q${item.results.webpFull.q})` : null,
        item.results.w760 ? `760w:${item.results.w760.kb}KB(q${item.results.w760.q})` : null,
        item.results.w240 ? `240w:${item.results.w240.kb}KB(q${item.results.w240.q})` : null
      ].filter(Boolean);
      console.log(`${item.key.padEnd(20)} ${item.dims.padEnd(10)} ${parts.join('  ')}`);
    }
    for (const w of item.warnings) {
      console.warn(`  ! WARN [${item.key}]: ${w}`);
    }
  }

  console.log(
    `${opts.dryRun ? 'Planned' : 'Converted'} ${summary.length} image key(s) in ${(elapsedMs / 1000).toFixed(2)}s.`
  );

  if (!opts.dryRun) {
    const postErrors = validateStorefrontImages({
      themeAssetsDir,
      responsiveDir,
      referencedKeys: referencedSiteKeys()
    });
    if (postErrors.length) {
      console.error('Post-conversion spec check failed:', JSON.stringify(postErrors, null, 2));
      process.exit(1);
    }
    if (opts.build) {
      console.log('Running build + verify...');
      await execFileAsync('npm', ['run', 'build'], { cwd: root });
      const { stdout } = await execFileAsync('npm', ['run', 'verify'], { cwd: root });
      console.log(stdout.trim());
    } else {
      console.log('Next step: npm run build && npm run verify');
    }
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
