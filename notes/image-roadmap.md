# Storefront Image Realism Roadmap (simple-life-demo)

Last updated: 2026-12-22
Live repo baseline:
- `simple-life-demo`: `0fa7e1d` (5 replaced photos built & verified, `npm run verify` 0 failures / 0 theme-check errors)
- `prompt-guidelines`: `1b6c486` (NB3 consumer iPhone realism, single focal hierarchy, anti-slop strip rules; `65/65` tests pass)
- `ai-video-agents`: `8b05982` (shopper-first 4-criteria visual QA + 9 synced skill wrappers; `180/180` tests pass)

---

## Completed Baseline (Shipped in `0fa7e1d`)

- **Replaced (5 photos, 2K Google Flow NB3, visually checked + real crop verified):**
  - `brand-hero-wide.jpg` (v3) — everyday bathroom counter hero, plain unmarked matte-black cap, safe `4:5` & `4:3` crops
  - `step-rinse.jpg` (v3) — hands-only over porcelain sink, natural 5-finger grip, continuous water-to-drain physics
  - `pdp-ritual-kit.jpg` (v2) — exact 2 shipped SKUs only (no unshipped oil bottle), upturned dispensing tips visible
  - `about-ritual-table.jpg` (v5) — pure tabletop bathroom vanity still life, removed competing wooden comb, clean `4:3` & `1:1` crops
  - `pdp-hand-hold.jpg` (v3 — **temporary placeholder, queued for Priority 1 redo below**)
- **Kept v1 (5 photos):** `pdp-teeth-closeup.jpg`, `tie-hair-closeup.jpg`, `hero-vanity.jpg`, `step-refill.jpg`, `journal-towel-dry.jpg`
- **Raw sources (gitignored):** latest 10 `raw-images/*.jpg` + 3 OEM refs in `raw-images/refs/` (old v1/v2/v3/v4 backups and QA screenshots cleared)
- **Audit tooling:** `npm run images:audit` (`scripts/audit-images.mjs`, `scripts/image-specs.json`, `scripts/image-prompts.json`)

---

## Priority 1 — Redo `pdp-hand-hold.jpg` (Next Immediate Task)

### Feedback from Cyrus (2026-12-22)
- Current v3 feels **hunched / timid / self-conscious** ("khum num") because of the downward head tilt and stiff raised-arm pose.
- **Too much excess character/torso area** in frame (large empty chest/linen-shirt area distracts from the small 58mm comb instead of spotlighting the product in action).

### Direction for v4 Redo
1. **Tighter product-first framing:** Move closer so the **hand + champagne-gold applicator comb + clean scalp part line** dominate the frame (cut out lower chest/torso bloat).
2. **Relaxed, natural posture (never hunched):** Use a calm **3/4 side-profile or over-the-shoulder mirror angle** (or tight upper-head-and-hand closeup) with relaxed, upright shoulders — natural everyday self-care motion rather than ducking the head down.
3. **Keep hard constraints intact:**
   - True petite egg-sized scale (`@comb_gold` + `@comb_angle`), relaxed 5-finger adult hand, plain unmarked matte-black cap (2 vertical pegs, zero button/icon).
   - Casual iPhone 16 rear-camera deep focus, slightly flat ungraded overcast indoor bathroom daylight, plain white tile grout background, honest unretouched skin/hair texture.
   - Verify BOTH native `4:5` PDP hero AND `4:3` Journal / How-It-Works Step 2 crop (re-tune `.img-pos-top` in `scripts/preview-assets/dawn-storefront.css` and `scripts/image-specs.json` if a centered/tighter framing fits better than `50% 8%`).

---

## Priority 2 — Live Storefront Review & Visual Cohesion Pass

1. **Inspect deployed GitHub Pages build (`https://cyrus5x89.github.io/simple-life-demo/`):**
   - Check desktop (`1280x800`) and mobile (`390x844`) across Home, Comb PDP, Ritual Kit PDP, Hair Tie PDP, About, How It Works, and Journal cards.
   - Verify every card thumbnail & hover-swap feels cohesive (real iPhone everyday bathroom tone, no jarring shift between warm v1 keepers and overcast v3/v5 replacements).
2. **Tone-check kept v1 photos alongside new replacements:**
   - Compare `hero-vanity.jpg`, `step-refill.jpg`, `journal-towel-dry.jpg`, `pdp-teeth-closeup.jpg`, and `tie-hair-closeup.jpg` live on-page; only regenerate if any single shot stands out as overly staged/warm next to the rest.
3. **Optional minor polish on `about-ritual-table.jpg`:**
   - `4:3` and `1:1` are already roomy; only retry if the ~1% right edge touch on the blush scrunchie inside Hair Tie PDP gallery slide 3 (`4:5 Center`) bothers you on live inspection.

---

## Priority 3 — Scanner & Prompt Guideline Upgrades

1. **Upgrade `scripts/audit-images.mjs` for human demo shots (`hasHuman: true`):**
   - Add an explicit **posture & framing balance check** inside Stage 2A (`jev batch`) so awkward/hunched posture or excess torso/character framing that shrinks the handheld SKU gets flagged automatically (`TWEAK`/`REDO`) instead of passing on focus alone.
2. **Distill tight handheld-demo framing rule into `prompt-guidelines` & `ai-video-agents`:**
   - Document in `prompt-guidelines/image/nano-banana.md` and `rules/models/nano_banana_3.toml`: for small handheld tools (<80mm), prefer tight hands-and-target-zone or relaxed 3/4 closeups over waist-up/chest-up portraits that waste 50%+ frame area on torso clothing and trigger stiff/hunched poses.
3. **Separate housekeeping note (`ai-video-agents`):**
   - 5 pre-existing modified files (`Sales Value Anchor` in `skills/ai-script-writer/branches/sales.md`, `skills/ai-video/sales-ugc.md`, `src/sdk/intake.mjs`, `src/sdk/plan.mjs`, `test/sales-ugc.test.mjs`) were intentionally left uncommitted during `8b05982`; review and commit separately when ready.

---

## Quick Resume Commands

```bash
cd /Users/cyrus/Documents/shopify/simple-life-demo

# 1. Fast offline spec + prompt-gate check ($0)
npm run images:audit -- --fast --no-save

# 2. Audit a new Flow candidate for pdp-hand-hold
npm run images:audit -- --key pdp-hand-hold raw-images/v4-candidates/pdp-hand-hold.jpg --no-save

# 3. Compare candidate against current live raw image via jev --panel
npm run images:audit -- --compare raw-images/pdp-hand-hold.jpg raw-images/v4-candidates/pdp-hand-hold.jpg --key pdp-hand-hold --no-save

# 4. Install approved image, rebuild site + responsive WebP/JPG, and verify
cp raw-images/v4-candidates/pdp-hand-hold.jpg raw-images/pdp-hand-hold.jpg
npm run images -- --key pdp-hand-hold --force --build
npm run images:check && npm run package && npm run verify
```
