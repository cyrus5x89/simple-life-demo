#!/usr/bin/env node
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { IMAGE_RULES, IMAGE_SPECS, readImageDimensions } from './image-meta.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const rawDir = path.join(root, 'raw-images');
const promptsPath = path.join(__dirname, 'image-prompts.json');
const defaultOutPath = path.join(rawDir, 'qa-audit.json');
const promptGuidelinesEntry = process.env.AIV_PROMPT_GUIDELINES_REPO
  ? path.resolve(process.env.AIV_PROMPT_GUIDELINES_REPO, 'src', 'index.mjs')
  : '/Users/cyrus/Documents/git/prompt-guidelines/src/index.mjs';
const SYSTEM_FONT = ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/SFNS.ttf'].find((p) => fs.existsSync(p)) || null;

function printHelp() {
  console.log(`Fast Shopper-First Image Filter (Specs + Safe-Zone Crops + JEV 5 Criteria)

Evaluates images the way a real shopper experiences them in 1-2 seconds (no pixel-zoom nitpicking):
  1. Product Focus      — Does the hero product own attention (not drowned out by model/background/props)?
  2. First Glance       — What hits the shopper's eye first? Do they instantly get the product & experience?
  3. Emotional Feel     — Calm, honest, elevated everyday home feel (5000K quiet editorial, not sterile AI)?
  4. Physics & Layout   — Free of eye-catching physics/crop flaws (weird hands, broken water, clipped face/SKU)?
  5. True Product Scale — Matches real-world physical size (petite 58x58x60 mm hen-egg comb, ~100 mm scrunchie)?

Usage:
  npm run images:audit                                      Audit all raw images
  npm run images:audit -- <key1> [key2 ...]                 Audit specific image key(s)
  npm run images:audit -- --key <key> <candidate-file>      Filter a single fresh Flow candidate
  npm run images:audit -- --fast                            Offline spec + prompt-gate check only ($0)
  npm run images:audit -- --compare <imgA> <imgB> --key <k> Pick the better shopper photo via jev --panel

Options:
  --key <name>      Target key from scripts/image-specs.json
  --fast            Skip Stage 2 jev check (offline $0 mode)
  --panel           Add 3-model jev --panel vote on final decision
  --box             Locate rough defect area via jev --box when verdict != SHIP
  --compare <A> <B> Compare two candidates for --key using jev --panel
  --out <path>      Write JSON ledger here (default: raw-images/qa-audit.json)
  --no-save         Do not write JSON ledger
  --json            Print raw JSON report only
  -h, --help        Show help`);
}

function parseArgs(argv) {
  const opts = {
    key: null,
    fast: false,
    panel: false,
    box: false,
    compare: null,
    out: defaultOutPath,
    noSave: false,
    jsonOnly: false,
    help: false,
    positionals: []
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--fast') opts.fast = true;
    else if (a === '--panel') opts.panel = true;
    else if (a === '--box') opts.box = true;
    else if (a === '--no-save') opts.noSave = true;
    else if (a === '--json') opts.jsonOnly = true;
    else if (a === '--key') opts.key = argv[++i] || '';
    else if (a === '--out') opts.out = path.resolve(argv[++i] || '');
    else if (a === '--compare') {
      const aPath = argv[++i];
      const bPath = argv[++i];
      if (!aPath || !bPath) throw new Error('--compare requires two file paths');
      opts.compare = [path.resolve(aPath), path.resolve(bPath)];
    } else if (a.startsWith('-')) {
      throw new Error(`Unknown option: ${a} (run with --help)`);
    } else {
      opts.positionals.push(a);
    }
  }
  if (opts.key && !IMAGE_SPECS.images[opts.key]) {
    throw new Error(`Unknown --key "${opts.key}". Valid keys: ${Object.keys(IMAGE_SPECS.images).join(', ')}`);
  }
  if (opts.compare && !opts.key) {
    throw new Error('--compare requires --key <key>');
  }
  return opts;
}

function findRawFileForKey(key) {
  const exts = new Set(IMAGE_RULES.supportedInputExts);
  if (!fs.existsSync(rawDir)) return null;
  const matches = [];
  for (const entry of fs.readdirSync(rawDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const p = path.parse(entry.name);
    if (p.name === key && exts.has(p.ext.toLowerCase())) {
      const full = path.join(rawDir, entry.name);
      matches.push({ full, mtimeMs: fs.statSync(full).mtimeMs });
    }
  }
  if (!matches.length) return null;
  matches.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return matches[0].full;
}

function parseRatio(str) {
  const [a, b] = String(str).split(':').map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    throw new Error(`Invalid ratio "${str}"`);
  }
  return a / b;
}

function probeBasics(filePath) {
  const dims = readImageDimensions(filePath);
  if (!dims) throw new Error(`Cannot read dimensions for ${filePath}`);
  const kb = Number((fs.statSync(filePath).size / 1024).toFixed(1));
  return { width: dims.width, height: dims.height, kb };
}

async function normalizeForJev(filePath, tmpDir, label) {
  const dims = readImageDimensions(filePath);
  const maxSide = 896;
  let w = dims?.width || 800;
  let h = dims?.height || 800;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  w = Math.max(2, Math.floor((w * scale) / 2) * 2);
  h = Math.max(2, Math.floor((h * scale) / 2) * 2);
  const outPath = path.join(tmpDir, `jev-${label}.jpg`);
  await execFileAsync('magick', [
    `${filePath}[0]`,
    '-auto-orient',
    '-colorspace',
    'sRGB',
    '-resize',
    `${w}x${h}!`,
    '-sampling-factor',
    '4:2:0',
    '-quality',
    '86',
    outPath
  ]);
  return outPath;
}

async function buildSafeZoneStrip(filePath, width, height, safeCrops, tmpDir, key) {
  if (!Array.isArray(safeCrops) || safeCrops.length === 0) return null;
  const cropPaths = [];
  for (let idx = 0; idx < safeCrops.length; idx += 1) {
    const crop = safeCrops[idx];
    const targetAr = parseRatio(crop.ratio);
    const srcAr = width / height;
    let cw = width;
    let ch = height;
    let ox = 0;
    let oy = 0;
    if (srcAr > targetAr) {
      cw = Math.max(1, Math.round(height * targetAr));
      ox = Math.round((width - cw) * (crop.posX ?? 0.5));
    } else if (srcAr < targetAr) {
      ch = Math.max(1, Math.round(width / targetAr));
      oy = Math.round((height - ch) * (crop.posY ?? 0.5));
    }
    const tilePath = path.join(tmpDir, `${key}-crop-${idx}.png`);
    const labelArgs = SYSTEM_FONT
      ? ['-background', '#202A28', '-fill', '#FFFDF9', '-font', SYSTEM_FONT, '-gravity', 'North', '-splice', '0x26', '-pointsize', '15', '-annotate', '+0+5', crop.label]
      : [];
    await execFileAsync('magick', [
      `${filePath}[0]`,
      '-auto-orient',
      '-crop',
      `${cw}x${ch}+${ox}+${oy}`,
      '+repage',
      '-resize',
      'x420',
      ...labelArgs,
      '-bordercolor',
      '#202A28',
      '-border',
      '3x3',
      tilePath
    ]);
    cropPaths.push(tilePath);
  }
  const stripPath = path.join(tmpDir, `${key}-safezone-strip.jpg`);
  await execFileAsync('magick', [...cropPaths, '+append', '-quality', '86', stripPath]);
  return stripPath;
}

async function loadPromptGate() {
  if (!fs.existsSync(promptGuidelinesEntry)) return null;
  try {
    const mod = await import(promptGuidelinesEntry);
    return typeof mod.checkPrompt === 'function' ? mod.checkPrompt : null;
  } catch {
    return null;
  }
}

function loadPromptsFile() {
  if (!fs.existsSync(promptsPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(promptsPath, 'utf8'));
  } catch {
    return null;
  }
}

function runJevCli(args, stdinText = null) {
  return new Promise((resolve, reject) => {
    const child = execFile('jev', args, { maxBuffer: 4 * 1024 * 1024, timeout: 60000 }, (err, stdout, stderr) => {
      const raw = (stdout || '').trim();
      if (raw) {
        try {
          resolve(JSON.parse(raw));
          return;
        } catch {}
      }
      if (err) {
        reject(new Error(`jev failed: ${stderr?.trim() || err.message}`));
        return;
      }
      reject(new Error(`jev returned non-JSON output: ${raw.slice(0, 200)}`));
    });
    if (stdinText != null) {
      child.stdin.write(stdinText);
      child.stdin.end();
    }
  });
}

function buildPhysicsQuestion(spec) {
  const c = spec.auditCriteria || {};
  if (c.hasHuman && c.hasWater) {
    return 'At normal storefront viewing size, do the hands, fingers, arm entry angles, water stream, and overall composition look physically believable (no missing/extra fingers, no two hands entering impossibly from the same edge, no disconnected mid-air water, no awkward framing)?';
  }
  if (c.hasHuman) {
    return 'At normal storefront viewing size, do the person hands, fingers, arm entry angles, posture, and composition look physically natural and believable (no extra/missing/fused fingers, no two arms entering impossibly from the same side, no stiff/hunched posture or awkward layout)?';
  }
  return 'At normal storefront viewing size, do the objects rest naturally and solidly on the counter with grounded shadows and clean balanced layout (the comb may intentionally rest tilted on its side to show its underside roller tips; flag only floating, melting, or colliding defects)?';
}

async function runStage2Jev(key, spec, candidatePath, stripPath, tmpDir, opts) {
  const normCand = await normalizeForJev(candidatePath, tmpDir, `${key}-cand`);
  const criteria = spec.auditCriteria || {};
  const slotRole = (spec.usage && spec.usage[0]) || spec.framing || key;
  const photoKind = criteria.hasHuman ? 'everyday lifestyle / hands-in-use photo' : 'quiet tabletop product photo on a real home counter';

  // Stage 2A: Pure shopper-first evaluation on Image 1 ONLY (exactly what a customer sees — no montage strips or studio cutouts polluting emotion/first-glance).
  const questions = {
    product_focus: {
      type: 'noul',
      instructions: 'At normal viewing size, does the hero product (or the hair-care routine action using it) clearly hold the shopper focus instead of a pretty model face, busy background decor, or competing props stealing attention?',
      criteria: {
        true: 'The hero product or gentle routine action clearly anchors attention; background and props stay quiet and supportive.',
        false: 'Attention splits or gets pulled away by a distracting model face, overly styled decor, or competing props.'
      }
    },
    first_glance: {
      type: 'choice',
      instructions: 'In the very first 1 second, what hits the shopper eye FIRST?',
      criteria: {
        hero_product_or_routine: 'The hero hair tool (scalp oil applicator comb or blush hair tie) or the gentle hair-care action grabs the eye first.',
        model_or_background: 'The model face/pose or bathroom/room scenery grabs the eye before the product or routine.',
        clutter_or_unrelated_prop: 'An unrelated prop (such as a large bottle, stray tool, or empty space) dominates the first glance instead of the hero item.'
      }
    },
    emotional_feel: {
      type: 'choice',
      instructions: `For this ${photoKind}, what emotional impression does it create for a US 40-65 shopper considering a $30-$45 calm wellness brand? (Natural 5000K morning-light quiet editorial or honest lived-in home photography with real unretouched skin/textures is GREAT; sterile 3D plaster/eucalyptus AI ad slop OR dreary cold hospital-tile lighting is BAD.)`,
      criteria: {
        calm_and_trustworthy: 'Calm, warm-neutral, elevated yet honest everyday-home feel (real architectural bathroom textures, natural unretouched person, tasteful lighting) that builds both trust and quiet desire.',
        slightly_staged: 'Usable and pleasant, though a bit neat/polished or slightly cold/flat.',
        fake_or_sterile_ai: 'Feels cold, sterile, plasticky, overly smooth/airbrushed, synthetic golden bokeh, or staged like generic 3D/AI ad slop.'
      }
    },
    physics_layout: {
      type: 'choice',
      instructions: buildPhysicsQuestion(spec),
      criteria: {
        clean: 'Looks naturally believable and well composed at normal viewing size (normal product parts like metal roller tips, black applicator teeth, frosted middle rim, and 2 small top pegs are expected design features, NOT defects).',
        minor_quirk: 'Has a small framing, prop, or hand quirk a careful eye might notice, though not deal-breaking.',
        obvious_defect: 'Has a genuinely broken visual glitch a shopper would spot right away (missing/extra/fused fingers, two arms entering impossibly from the same side, disconnected mid-air water, sliced face, or grotesque object melting/distortion).'
      }
    }
  };

  if (criteria.hasHuman) {
    questions.posture_framing = {
      type: 'noul',
      instructions: `Check posture and framing balance for this slot (${slotRole}): does the person or hands look naturally poised, relaxed, and comfortable (NOT hunched/timid looking awkwardly down at the floor, NOT wasting excess empty torso/dead space that overwhelms the subject)?`,
      criteria: {
        true: 'Natural, relaxed, poised posture and balanced framing where the featured item or routine action reads clearly.',
        false: 'Awkward hunched/timid posture, stiff posed arms, or excess empty torso bloat distracting from the featured item or routine.'
      }
    };
  }

  if (criteria.scaleCheck) {
    questions.scale_accurate = {
      type: 'noul',
      instructions: `REAL-WORLD SIZE CHECK: ${criteria.scaleCheck} Reference true physical sizes carefully: the comb is 58x58x60 mm (2.3 in — size of a small clementine/mandarin orange, slightly smaller than a 67 mm tennis ball, about the height of an adult ear ~60 mm, ~70-75% of a woman palm width, clearly shorter than a ~102 mm tall 30 ml dropper bottle, occupying ~1/4 or less of a folded hand towel, and ~60% the width of the ~100 mm blush scrunchie). Slight 10-15% perspective generosity is fine; FAIL only when the comb looks genuinely inflated/oversized (>75-80 mm baseball/grapefruit-sized, bigger than a palm, matching/towering over a 30 ml bottle, filling half a washcloth, or nearly as wide as the scrunchie).`,
      criteria: {
        true: 'Believably compact true-to-life scale (~55-68 mm clementine-sized comb or ~100 mm scrunchie) that looks honest next to hands, ear/face, sink hardware, towel, bottle, or scrunchie.',
        false: 'Visibly inflated/oversized (>75-80 mm baseball/grapefruit-sized comb: fills or exceeds an adult palm, dwarfs or matches a 30 ml dropper bottle, covers half of a folded washcloth, rivals a faucet base, or looks nearly as wide as the 100 mm scrunchie).'
      }
    };
  }

  if (criteria.bundleOnly) {
    questions.bundle_honest = {
      type: 'noul',
      instructions: 'This product bundle ships ONLY the scalp comb and blush hair tie (NO oil bottle included). Does the photo honestly show only the comb and hair tie without placing an unincluded oil/dropper bottle next to them?',
      criteria: {
        true: 'Shows only the comb and hair tie (no oil bottle).',
        false: 'Includes an unincluded oil/dropper bottle that could mislead the buyer.'
      }
    };
  }

  const payload = {
    state: {
      brand_context: 'Simple Life — a quiet, battery-free, manual pre-wash scalp oil applicator comb (compact clementine-sized 58x58x60 mm / 2.3 in champagne-gold dome, matte-black top cap with 2 small vertical pegs, translucent frosted middle rim, and 15 silver roller-ball tips + 6 black soft teeth on the underside — all intentional real OEM hardware) and a plush blush satin-feel scrunchie hair tie (~100 mm / 4 in diameter, ~1.7x wider than the comb) for US women ages 40-65.',
      true_product_dimensions: 'Comb = 58x58x60 mm (size of a small clementine/mandarin orange, slightly smaller than a 67 mm tennis ball, same height as an adult ear ~60 mm, ~70-75% of an adult palm width, stopping below the shoulder of a ~102 mm tall 30 ml amber dropper bottle, taking ~1/4 or less of a folded hand towel). Scrunchie = ~100 mm outer diameter (~1.6-1.7x comb width).',
      slot: key,
      slot_usage: slotRole,
      review_mindset: 'Judge like a real shopper glancing for 1-2 seconds on a phone or laptop — NOT a 200%-zoom pixel inspector. Warm-neutral 5000K natural morning-light editorial with honest unretouched skin and real home textures feels BOTH trustworthy and worth $45, BUT oversized/inflated product dimensions are a serious defect that causes returns.'
    },
    questions
  };

  const batchRes = await runJevCli(
    ['batch', '--session', 'simple-life-shopper-v2', '--image', normCand],
    JSON.stringify(payload)
  );
  if (!batchRes?.ok) {
    throw new Error(batchRes?.error || 'jev batch returned ok:false');
  }

  let totalCost = batchRes.usage?.cost ?? batchRes.cost ?? 0;
  const answers = { ...batchRes.answers };

  // Stage 2B: Separate downstream crop check ONLY on the labelled crop strip so black collage borders never pollute Image 1's shopper feel.
  if (stripPath) {
    const normStrip = await normalizeForJev(stripPath, tmpDir, `${key}-strip`);
    const cropLabels = (spec.safeCrops || []).map((c) => c.label).join(' | ');
    const cropSubject = criteria.cropSubject || 'the main hero product and focal subject';
    const cropPayload = {
      state: {
        slot: key,
        crop_tiles: cropLabels,
        subject_to_keep_intact: cropSubject
      },
      questions: {
        crop_safe: {
          type: 'noul',
          instructions: `Each panel shows how the storefront automatically crops this photo (${cropLabels}). Is ${cropSubject} comfortably intact across every panel (NOT sliced in half at an edge, NOT amputating eyes/nose/mouth/chin, NOT hiding the hero product in a corner)?`,
          criteria: {
            true: 'Every crop panel keeps the main subject comfortably intact and legible.',
            false: 'At least one crop panel slices off a large chunk of the hero product or cuts across a person face.'
          }
        }
      }
    };
    const cropRes = await runJevCli(
      ['batch', '--session', 'simple-life-crop-v2', '--image', normStrip],
      JSON.stringify(cropPayload)
    );
    if (cropRes?.ok && cropRes.answers?.crop_safe) {
      answers.crop_safe = cropRes.answers.crop_safe;
      totalCost += cropRes.usage?.cost ?? cropRes.cost ?? 0;
    }
  }

  const out = {
    provider: batchRes.provider || 'openrouter',
    cost: Number(totalCost.toFixed(6)),
    answers
  };

  if (opts.panel) {
    const panelArgs = [
      'ask',
      `As a real US 40-65 shopper glancing for 1-2 seconds at "${key}" (${slotRole}): judge (1) product focus, (2) what hits the eye first, (3) calm honest 5000K everyday home emotion, (4) absence of obvious physics/layout glitches, and (5) accurate petite real-world scale (comb is only 58x58x60 mm hen-egg-sized, NOT baseball/grapefruit-sized).`,
      '-o', 'SHIP',
      '-o', 'TWEAK',
      '-o', 'REDO',
      '--panel',
      '--image', normCand,
      '--tag', 'shopper_audit_panel',
      '--project', 'simple-life-demo'
    ];
    out.panel = await runJevCli(panelArgs);
    out.cost = Number((out.cost + (out.panel?.cost ?? 0)).toFixed(6));
  }

  const preSummary = summarizeJev(out);
  if (opts.box && preSummary && preSummary.verdict !== 'SHIP') {
    const boxRes = await runJevCli([
      'ask',
      `Locate the main distracting area or obvious physics/layout flaw in this storefront photo (${slotRole})`,
      '--box',
      '--image', normCand,
      '--tag', 'shopper_audit_box',
      '--project', 'simple-life-demo'
    ]);
    if (boxRes?.ok && boxRes.box) {
      out.defectBox = boxRes.box;
      out.cost = Number((out.cost + (boxRes.cost ?? 0)).toFixed(6));
    }
  }

  return out;
}

function deriveLocalFlags(spec, basics, promptReport) {
  const flags = [];
  if (basics.width < spec.width || basics.height < spec.height) {
    flags.push(`UPSCALE_RISK (${basics.width}x${basics.height} < ${spec.width}x${spec.height})`);
  }
  const srcAr = basics.width / basics.height;
  const dstAr = spec.width / spec.height;
  const drift = Math.max(srcAr / dstAr, dstAr / srcAr);
  if (drift > 1.35) {
    flags.push(`RATIO_DRIFT (${drift.toFixed(2)}x)`);
  }
  if (promptReport) {
    if (promptReport.hard_fails > 0) {
      flags.push(`PROMPT_GATE_FAIL (${promptReport.findings.filter((f) => f.severity === 'hard_fail').map((f) => f.rule_id).join(',')})`);
    } else if (promptReport.warnings > 0) {
      flags.push(`PROMPT_GATE_WARN (${promptReport.findings.map((f) => f.rule_id).join(',')})`);
    }
  }
  return flags;
}

function summarizeJev(jevData) {
  if (!jevData?.answers) return null;
  const a = jevData.answers;
  const focusP = Number((a.product_focus?.noul ?? 1).toFixed(2));
  const focusOk = focusP >= 0.55;
  const glance = a.first_glance?.choice ?? 'unknown';
  const glanceOk = glance === 'hero_product_or_routine';
  const feel = a.emotional_feel?.choice ?? 'unknown';
  const feelOk = feel === 'calm_and_trustworthy';
  const feelHardFail = feel === 'fake_or_sterile_ai';
  const physics = a.physics_layout?.choice ?? 'unknown';
  const physicsOk = physics === 'clean';
  const physicsHardFail = physics === 'obvious_defect';
  const cropP = a.crop_safe ? Number((a.crop_safe.noul ?? 1).toFixed(2)) : null;
  const cropOk = cropP === null ? true : cropP >= 0.5;
  const postureP = a.posture_framing ? Number((a.posture_framing.noul ?? 1).toFixed(2)) : null;
  const postureOk = postureP === null ? true : postureP >= 0.55;
  const scaleP = a.scale_accurate ? Number((a.scale_accurate.noul ?? 1).toFixed(2)) : null;
  const scaleOk = scaleP === null ? true : scaleP >= 0.55;
  const bundleP = a.bundle_honest ? Number((a.bundle_honest.noul ?? 1).toFixed(2)) : null;
  const bundleOk = bundleP === null ? true : bundleP >= 0.5;

  const failedAxes = [];
  if (!focusOk) failedAxes.push(`focus(${focusP})`);
  if (!glanceOk) failedAxes.push(`glance(${glance})`);
  if (!feelOk) failedAxes.push(`feel(${feel})`);
  if (!physicsOk) failedAxes.push(`phys(${physics})`);
  if (!postureOk) failedAxes.push(`posture(${postureP})`);
  if (!scaleOk) failedAxes.push(`scale(${scaleP})`);
  if (!cropOk) failedAxes.push(`crop(${cropP})`);
  if (!bundleOk) failedAxes.push(`bundle(${bundleP})`);

  let verdict = 'SHIP';
  if (!bundleOk || !scaleOk || feelHardFail || physicsHardFail || (!cropOk && cropP < 0.4) || failedAxes.length >= 2) {
    verdict = 'REDO';
  } else if (failedAxes.length === 1) {
    verdict = 'TWEAK';
  }

  if (jevData.panel?.ok && jevData.panel.settled && jevData.panel.decision !== 'SHIP' && verdict === 'SHIP') {
    verdict = jevData.panel.decision;
  }

  return {
    verdict,
    panelAgreed: jevData.panel?.ok ? `${jevData.panel.decision} ${jevData.panel.agree} (settled=${jevData.panel.settled})` : null,
    focusOk, focusP,
    glance, glanceOk,
    feel, feelOk,
    physics, physicsOk,
    postureOk, postureP,
    scaleOk, scaleP,
    cropOk, cropP,
    bundleOk, bundleP,
    failedAxes,
    defectBox: jevData.defectBox || null,
    costUsd: Number((jevData.cost || 0).toFixed(6))
  };
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

async function runCompareMode(opts) {
  const spec = IMAGE_SPECS.images[opts.key];
  const [imgA, imgB] = opts.compare;
  for (const p of [imgA, imgB]) {
    if (!fs.existsSync(p)) throw new Error(`File not found: ${p}`);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-cmp-'));
  try {
    const normA = await normalizeForJev(imgA, tmpDir, 'opt-a');
    const normB = await normalizeForJev(imgB, tmpDir, 'opt-b');
    const oemRaw = (spec.oemRefs || []).map((r) => path.join(root, r)).find((p) => fs.existsSync(p));
    const normOem = oemRaw ? await normalizeForJev(oemRaw, tmpDir, 'oem') : null;
    const legend = normOem
      ? `Image 1 = Option A (${path.basename(imgA)}), Image 2 = Option B (${path.basename(imgB)}), Image 3 = product reference (${path.basename(oemRaw)}).`
      : `Image 1 = Option A (${path.basename(imgA)}), Image 2 = Option B (${path.basename(imgB)}).`;
    const args = [
      'ask',
      `Judge like a real US 40-65 shopper glancing for 1-2 seconds at "${opts.key}" (NO pixel-zoom nitpicking): which image better (1) focuses attention on the hero product without distracting backgrounds/props, (2) makes the benefit clear at first glance, (3) feels calm, genuine, slightly flat everyday iPhone real (not over-perfected AI), and (4) avoids obvious physics or crop glitches? ${legend} Slot goal: ${spec.auditCriteria?.notes || spec.framing}`,
      '-o', `Option A (${path.basename(imgA)})`,
      '-o', `Option B (${path.basename(imgB)})`,
      '--panel',
      '--image', normA,
      '--image', normB,
      '--tag', 'shopper_compare',
      '--project', 'simple-life-demo'
    ];
    if (normOem) args.push('--image', normOem);
    const res = await runJevCli(args);
    console.log(JSON.stringify({ key: opts.key, compare: opts.compare, result: res }, null, 2));
    if (!res?.ok) process.exit(1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.compare) {
    await runCompareMode(opts);
    return;
  }

  const checkPrompt = await loadPromptGate();
  const promptsDoc = loadPromptsFile();

  const targets = [];
  if (opts.key && opts.positionals.length === 1) {
    const candidate = path.resolve(opts.positionals[0]);
    if (!fs.existsSync(candidate)) throw new Error(`Candidate file not found: ${candidate}`);
    targets.push({ key: opts.key, file: candidate, spec: IMAGE_SPECS.images[opts.key] });
  } else {
    const keys = opts.key
      ? [opts.key]
      : opts.positionals.length > 0
        ? opts.positionals
        : Object.keys(IMAGE_SPECS.images).filter((k) => k !== 'og-share');
    for (const k of keys) {
      const spec = IMAGE_SPECS.images[k];
      if (!spec) throw new Error(`Unknown key "${k}". Valid: ${Object.keys(IMAGE_SPECS.images).join(', ')}`);
      const file = findRawFileForKey(k);
      if (!file) {
        if (opts.key || opts.positionals.length > 0) throw new Error(`No raw image found for "${k}" in raw-images/`);
        continue;
      }
      targets.push({ key: k, file, spec });
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-audit-'));
  const startedAt = Date.now();
  try {
    const results = await runPool(targets, opts.fast ? 4 : 2, async ({ key, file, spec }) => {
      const basics = probeBasics(file);
      const stripPath = opts.fast
        ? null
        : await buildSafeZoneStrip(file, basics.width, basics.height, spec.safeCrops, tmpDir, key);

      let promptReport = null;
      const pEntry = promptsDoc?.prompts?.[key];
      if (checkPrompt && pEntry?.prompt) {
        const refsCsv = (pEntry.refs || []).map((r) => `@${r}:prod`).join(',');
        promptReport = checkPrompt({
          prompt: pEntry.prompt,
          asset: 'image',
          model: promptsDoc.model || 'nano_banana_3',
          format: promptsDoc.format || 'nb3_freeform',
          surface: promptsDoc.surface || 'flow',
          refs: refsCsv,
          standalone: true
        });
      }

      const localFlags = deriveLocalFlags(spec, basics, promptReport);
      let jevSummary = null;
      let jevError = null;
      if (!opts.fast) {
        try {
          const jevRaw = await runStage2Jev(key, spec, file, stripPath, tmpDir, opts);
          jevSummary = summarizeJev(jevRaw);
        } catch (err) {
          jevError = err.message;
        }
      }

      const finalVerdict = opts.fast
        ? (localFlags.some((f) => f.startsWith('PROMPT_GATE_FAIL') || f.startsWith('UPSCALE_RISK')) ? 'FAIL_LOCAL' : 'PASS_LOCAL')
        : (jevSummary?.verdict || 'ERROR');

      return {
        key,
        file: path.relative(root, file),
        target: `${spec.width}x${spec.height} (${spec.ratio})`,
        basics,
        promptGate: promptReport
          ? {
              verdict: promptReport.verdict,
              words: promptReport.word_count,
              hardFails: promptReport.hard_fails,
              warnings: promptReport.warnings,
              rules: promptReport.findings.map((f) => `${f.severity}:${f.rule_id}`)
            }
          : null,
        localFlags,
        jev: jevSummary,
        jevError,
        finalVerdict
      };
    });

    const elapsedSec = Number(((Date.now() - startedAt) / 1000).toFixed(2));
    const totalCostUsd = Number(results.reduce((acc, r) => acc + (r.jev?.costUsd || 0), 0).toFixed(6));
    const passCount = results.filter((r) => r.finalVerdict === 'SHIP' || r.finalVerdict === 'PASS_LOCAL').length;
    const summary = {
      checkedAt: new Date().toISOString(),
      mode: opts.fast ? 'fast_local' : (opts.panel ? 'shopper_jev_panel' : 'shopper_jev'),
      elapsedSec,
      totalCostUsd,
      total: results.length,
      shipReady: passCount,
      needsWork: results.length - passCount,
      results
    };

    if (!opts.noSave && !opts.key && opts.positionals.length === 0) {
      fs.writeFileSync(opts.out, `${JSON.stringify(summary, null, 2)}\n`);
    }

    if (opts.jsonOnly) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      for (const r of results) {
        const pg = r.promptGate ? `pg=${r.promptGate.verdict}(${r.promptGate.words}w,f${r.promptGate.hardFails}/w${r.promptGate.warnings})` : 'pg=none';
        const jv = r.jev
          ? [
              `focus=${r.jev.focusOk ? 'ok' : 'NO'}(${r.jev.focusP})`,
              `glance=${r.jev.glance}`,
              `feel=${r.jev.feel}`,
              `phys=${r.jev.physics}`,
              r.jev.scaleP !== null ? `scale=${r.jev.scaleOk ? 'ok' : 'NO'}(${r.jev.scaleP})` : null,
              r.jev.postureP !== null ? `posture=${r.jev.postureOk ? 'ok' : 'NO'}(${r.jev.postureP})` : null,
              r.jev.cropP !== null ? `crop=${r.jev.cropOk ? 'ok' : 'NO'}(${r.jev.cropP})` : null,
              r.jev.bundleP !== null ? `bundle=${r.jev.bundleOk ? 'ok' : 'NO'}(${r.jev.bundleP})` : null
            ].filter(Boolean).join(' ')
          : (r.jevError ? `jevErr=${r.jevError}` : 'stage1-only');
        console.log(`${r.key.padEnd(20)} ${r.finalVerdict.padEnd(10)} ${r.basics.width}x${r.basics.height} ${pg} | ${jv}`);
        if (r.localFlags.length) console.log(`  flags: ${r.localFlags.join('; ')}`);
        if (r.jev?.defectBox) console.log(`  defectBox: ${JSON.stringify(r.jev.defectBox)}`);
      }
      console.log(`\nAudited ${summary.total} image(s) in ${elapsedSec}s (ship=${passCount}, needsWork=${summary.needsWork}, jevCost=$${totalCostUsd}).`);
    }

    if (summary.needsWork > 0) process.exit(1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
