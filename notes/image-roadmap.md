# Storefront Image Realism Roadmap (simple-life-demo)

Last updated: 2026-12-23
Visual brand playbook: [`notes/visual-brand-playbook.md`](visual-brand-playbook.md)
Repos updated:
- `simple-life-demo`: 6 upgraded `5000K` Quiet-Editorial + true-scale (`58 × 58 × 60 mm`) photos converted, built, packaged & verified (`npm run verify` 0 failures / 0 theme-check errors)
- `prompt-guidelines`: `image/nano-banana.md` updated with Brand-Benchmarked `5000K` Quiet-Editorial calibration, editorial-vs-proof lens split, small-tool ergonomics, opposing 2-hand entry lock, and anti-inflation `<=65 mm` scale-prior counter-anchoring (`65/65` tests pass)

---

## Completed Passes

### Pass 1 Baseline (`0fa7e1d`, 2026-12-22)
- Kept from Pass 1: `brand-hero-wide.jpg` (v3), `step-rinse.jpg` (v3), `pdp-ritual-kit.jpg` (v2), `pdp-teeth-closeup.jpg` (v1)

### Pass 2 — Brand-Benchmarked `5000K` Quiet-Editorial Upgrade (2026-12-23)
Benchmarked against quiet-luxury minimalist haircare/beauty/fashion editorial references (see [`notes/visual-brand-playbook.md`](visual-brand-playbook.md)) to fix BOTH extremes: fake golden Kinfolk/AI spa slop (`v1`) AND cold greenish motel-tile over-correction (`v3/v4/v5`).
- Kept from Pass 2:
  - `tie-hair-closeup.jpg` (v4) — candid `50mm f/4` `5000K` morning doorway shot in crisp off-white cotton poplin shirt, natural brown-and-silver low ponytail, accurate `~100 mm` blush scrunchie (`SHIP`).
  - `journal-towel-dry.jpg` (v2) — tactile rear-3/4 hands-and-hair close-up in off-white cotton terry bath robe blotting damp waves in one folded stone-white waffle towel (`SHIP`).

### Pass 3 — True Real-World Scale Lock (`58 × 58 × 60 mm` Comb Fix, 2026-12-23)
Caught and fixed physical scale inflation (`~80–110 mm` grapefruit-sized combs) in Pass 2 + Pass 1 `about-ritual-table`, wired mandatory `scale_accurate` QA directly into `scripts/audit-images.mjs` (`!scaleOk` = automatic `REDO`), and replaced `"palm-span"` prompts with pulled-back counter cues + anti-prior `golf-ball-sized` anchors on hand-held shots.

- **Replaced (4 photos, 2K Google Flow Nano Banana 3, all `prompt-gate` `0` fails / `0` warns):**
  - `hero-vanity.jpg` (v5) — pulled-back `5000K` honed cream-veined marble vanity beside full-scale porcelain sink + brushed-nickel widespread faucet; true `~58 mm` comb sits compactly on one corner of a full-size folded white cotton hand towel (`SHIP`, `scale=ok(0.62)`, `focus=0.77`, `crop=0.93`).
  - `about-ritual-table.jpg` (v6) — upgraded from Pass 1 cool grey + oversized comb to unified `5000K` honed marble + warm-ivory tile; true `~58 mm` comb stops well below the shoulder of the taller standard 30 ml amber dropper bottle beside the `~1.7×` wider blush scrunchie (`SHIP`, `scale=ok(0.60)`, `focus=0.71`, `crop=0.87`).
  - `step-refill.jpg` (v4 / scale-fix v2) — pulled-back `5000K` opposing-hand refill with anti-prior `golf-ball-sized` lock; true `~58 mm` comb sits comfortably smaller than her left palm and clearly below the shoulder of the standard 30 ml amber bottle beside it (`SHIP`, `scale=ok(0.56)`, `focus=0.88`, `posture=0.86`, `phys=clean`).
  - `pdp-hand-hold.jpg` (v8 / scale-fix v2) — tighter head-and-collar `5000K` muted slate-olive portrait with true `~58 mm` ear-height comb (`scale=ok(0.63)`, beat old oversized `v6` `2/3` on panel, 2/3 models voted `SHIP`; optional polish later if Cyrus wants a tighter closed-thumb grip).
- **Upgraded `scripts/audit-images.mjs`:** Wired `spec.auditCriteria.scaleCheck` into Stage 2A `scale_accurate` (`noul >= 0.55`, hard `REDO` on failure) calibrated to true `58 × 58 × 60 mm` comb vs `~100 mm` scrunchie / `~102 mm` 30 ml bottle / `~60 mm` adult ear height.
- **Synced alt texts & specs:** Updated `scripts/site-data.mjs`, `scripts/build-static.mjs`, `scripts/image-specs.json`, `scripts/image-prompts.json`, `notes/visual-brand-playbook.md`, and `prompt-guidelines/image/nano-banana.md`.

---

## Remaining Optional Polish (Next Pass — Post-`v1.1.0`)

1. **Level-3 Signature Brand Art Direction (gradual upgrade, see [`notes/visual-brand-playbook.md`](visual-brand-playbook.md#4-next-evolution-level-3-signature-brand-art-direction-post-v110)):**
   - Current `v1.1.0` imagery has strong depth, calmer emotion, and honest `58 mm` scale, yet stays slightly generic because details are evenly lit in neutral `5000K`. Next creative pass will introduce Simple Life's signature tonal palette (warm ivory highlights + muted slate-olive shadow bias + bronze midtones) and selective shadow/detail concealment on Hero/Identity slots while keeping functional proof slots clear.
2. **Optional `pdp-hand-hold.jpg` grip polish (only if Cyrus notices the slight open thumb gap):** Scale is now dead-accurate (`~58 mm` ear height), lighting and skin texture are editorial-grade; one extra `flow_image` / `flow_image_edit` pass after Flow cooldown can close the thumb slightly tighter onto the lower black collar so both top pegs stay visible.
3. **Optional `5000K` warmth-harmonization on remaining Pass-1 cool-overcast tabletops:**
   - `brand-hero-wide.jpg` (v3) and `pdp-ritual-kit.jpg` (v2) already pass true scale (`pdp-ritual-kit` `scale=ok(0.61)`), but use cooler grey overcast stone compared to the new `5000K` warm-ivory marble bathroom set.
4. **Live Browser Check (`npm run dev` or GitHub Pages after push):**
   - Inspect desktop (`1280x800`) and mobile (`390x844`) across Home, Comb PDP, Ritual Kit PDP, Hair Tie PDP, How It Works, and Journal to verify card cohesion and hover swaps side by side.
5. **Separate housekeeping note (`ai-video-agents`):**
   - 5 pre-existing modified files (`Sales Value Anchor` in `skills/ai-script-writer/branches/sales.md`, `skills/ai-video/sales-ugc.md`, `src/sdk/intake.mjs`, `src/sdk/plan.mjs`, `test/sales-ugc.test.mjs`) remain untouched from earlier session.
