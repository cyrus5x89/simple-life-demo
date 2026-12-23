# Visual Brand & Photography Playbook — Simple Life LLC

> **Saved lessons from live A/B/C iterations (`v1` AI Slop -> `v3/v4/v5` Over-Corrected Motel Phone -> `v6` 5000K Quiet-Editorial Everyday) benchmarked against top minimalist haircare, beauty, and fashion editorial brands.**

---

## 1. Benchmark Comparison: Why Both Extremes Fail

Comparing `simple-life-demo` generations against real-world category benchmarks (**Crown Affair**, **Aesop**, **Merit**, **Oak Essentials**, and modern tactile fashion/beauty editorials) revealed a critical 3-way spectrum:

| Dimension | Extreme A: AI Ad Slop (`v1` failure) | Extreme B: Over-Corrected Drab Phone (`v3/v4/v5` failure) | **Target Standard: 5000K Quiet-Editorial Everyday (`v6` win)** |
| :--- | :--- | :--- | :--- |
| **Color Temp & Light** | Warm orange `3500K–4000K` sunset glow, artificial golden backlight, heavy caustic shine | Cold greenish-grey `6200K–6800K` fluorescent overcast look, muddy flat shadows | **Soft directional `5000K` morning window daylight** from camera-left, gentle natural shadow falloff, subtle organic grain |
| **UI Palette Harmony** | Orange/amber clashes with `#F7F5EF` ivory & `#2F3E39` slate olive | Cold blue-grey subway tiles feel clinical/cheap next to warm ivory `#F7F5EF` | **Seamless match** with `#F7F5EF` warm ivory, `#E5E4DA` stone, `#2F3E39` slate olive, and `#6A5035` warm bronze |
| **Surfaces & Props** | Floating travertine pedestal, eucalyptus vase, recycled blank amber bottle + waffle towel in every shot | Stark glossy white hospital/motel subway tile grid, cramped dead foreground | **Real tasteful home architecture:** matte warm-ivory ceramic tile with fine grout, honed cream-veined marble vanity, porcelain sink rim, brushed-nickel/bronze hardware, heavy white cotton terry/waffle |
| **Wardrobe (40–65 US)** | Recycled crinkled beige linen shirt in every shot OR cozy winter wool sweater | Cheap heather-grey gym tee or oversized baggy shirt filling 45% of frame | **Intentional fashion basics in brand neutrals:** muted slate-olive cotton crew-neck (`#2F3E39` echo), crisp off-white cotton poplin shirt, clean ivory cotton terry bath robe |
| **Human Posture & Gaze** | Airbrushed waxy skin, backlit fairy-dust hair halos, forced stock smile | Hunched/timid ("khum num") looking down at floor OR extreme clinical scalp macro | **Poised, upright, calm three-quarter profile** glancing softly toward side mirror; real unretouched 50+ skin pores, natural brown-and-silver stray hairs; aspirational yet attainable |
| **Lens & Depth** | Synthetic `f/1.2–f/1.4` creamy bokeh blur, impossible depth separation | Harsh over-sharpened flat phone HDR with zero tonal grace | **Split by slot role (Section 2 below):** `50mm f/4` candid documentary for Hero/Editorial slots; `35mm f/5.6` / iPhone deep focus for Hands-Only Proof slots |
| **Shopper Verdict** | *"Looks like an AI scam store"* | *"Looks real, like a $9 Amazon buyer review — why pay $44.95?"* | *"Calm, honest, elevated — worth $44.95 and feels like the woman I want to be"* |

---

## 2. The Editorial-vs-Proof Slot Architecture

Top modern DTC brands do **not** shoot every slot with the same lens or staging energy. They orchestrate two complementary registers glued together by one shared **`5000K` color science**:

1. **Emotional / Identity / Hero Slots (`50mm f/4` Candid Natural-Light Documentary):**
   - **Slots:** `pdp-hand-hold`, `tie-hair-closeup`, `hero-vanity`, `journal-towel-dry`, `brand-hero-wide`.
   - **Job:** Build quiet aspiration, tactile luxury, and brand identity (*"Does this brand have taste? Do I want my mornings to feel like this?"*).
   - **Rules:** Generous `30–45%` quiet negative space; poised upright posture; zero synthetic `f/1.4` blur (`f/4` keeps real bathroom tile/door trim recognizable while giving soft separation); fine organic grain; brand-harmonious wardrobe (`slate-olive`, `crisp off-white poplin`, `ivory terry robe`).
2. **Functional / Mechanics Proof Slots (`35mm f/5.6` or Everyday Smartphone Deep Focus):**
   - **Slots:** `step-refill`, `step-rinse`, `pdp-ritual-kit`, `pdp-teeth-closeup`.
   - **Job:** Kill skepticism and prove real hardware mechanics, exact scale, clean 20-second rinsing, and honest kit contents (*"Does this actually work cleanly in real hands?"*).
   - **Rules:** Hands-only or tabletop proof over real porcelain sink + marble counter; zero props stealing spotlight from the hero SKU; exact OEM fidelity (`2` vertical top pegs, plain unmarked matte-black cap, translucent frosted rim, `15` chrome roller tips + `6` black teeth).

---

## 3. Hard Prompting & Anatomy Lessons Learned (Do Not Repeat)

1. **Never over-correct from AI slop into "drab motel grey":** Stripping warm travertine/eucalyptus does NOT mean forcing cold hospital white tiles and cheap gym tees. Replace AI spa clichés with **real architectural materials at `5000K`** (matte warm-ivory ceramic tile, honed cream marble, brushed bronze/nickel fixtures).
2. **Always lock opposing hand entry sides on 2-hand close-ups:** Writing *"one hand steadies... while her other hand holds..."* without specifying screen sides caused Nano Banana 3 to enter **both arms from the right edge** (two right hands!). Always lock: `her left hand entering from camera-left ... while her right hand entering from camera-right ...`.
3. **Avoid both waist-up mugshots AND clinical scalp macros for `<80mm` hair tools:**
   - Waist-up front-facing portrait -> wastes `45%` frame on empty torso + hunched downward gaze (`v3` failure).
   - 15cm scalp macro -> makes a `58mm` comb look like a medical device + slices face in `4:3` crops (`v5` failure).
   - **Winner (`v6`):** Crown-to-upper-shoulders **three-quarter profile** turning calmly toward a side mirror in `50mm f/4` morning light — keeps poise, identity, safe `4:3`/`4:5` crops, and real hair-part contact together.
4. **Kill "AI Wellness Starter Pack" prop repetition:** Never repeat the exact same unlabeled amber bottle, oatmeal waffle towel, and beige crinkled linen shirt across `4+` images on one site. Rotate real home textiles (heavy white cotton hand towel, crisp white poplin, muted slate-olive tee, plush ivory terry robe) while keeping the `5000K` light temperature locked so the entire gallery feels shot in **one real home on one calm morning**.
5. **Audit script bias guard:** Automated shopper judges (`audit-images.mjs`) can accidentally punish poised editorial portraits if their rubric equates *"dull/unattractive"* with *"honest"*. Score both **calm trustworthy authenticity** AND **poised brand-appropriate taste**, plus explicit **two-hand entry, posture, and mandatory real-world scale** checks (`!scaleOk` = automatic `REDO`).
6. **True Real-World Scale Lock for Petite Tools (`58 × 58 × 60 mm` Comb vs. `~100 mm` Scrunchie):**
   - **NEVER write `"palm-span"` for `<=60 mm` tools:** An adult palm width is `~85–90 mm`, so `"palm-span small"` literally instructs Nano Banana 3 to inflate a `58 mm` comb by `1.5×` into a baseball/grapefruit!
   - **Defeat NB3's "Hero-Fill Reflex" & Category Size Prior:**
     - In tabletop shots without a clearly larger real-world anchor, NB3 enlarges the hero SKU to ~45% of frame width and shrinks the towel/faucet/bottle around it into doll-house miniatures.
     - In **hand-held scalp-tool shots**, NB3's training data prior is dominated by **`85–100 mm` electric scalp massagers**, which pulls `"clementine/egg-sized"` UP by ~25% to `~75–80 mm`. **Proven counter-anchor:** intentionally anchor **one notch smaller (`miniature golf-ball-sized`, `half her palm width`, `clearly smaller than her ear`, `stops below mid-bottle`)** whenever a human hand holds a `<=60 mm` dome tool -> NB3's upward prior lands dead-center on true **`58 mm`**!
   - **Mandatory visual anchors (without raw metric decimals that trigger `nb3_metric_math_scale`):**
     - **With a hand / face:** `compact small clementine-sized` (same height as an adult ear `~60 mm`, slightly smaller than a `67 mm` tennis ball), `clearly smaller than her palm`, `about the height of her ear` (keep `relaxed natural five-finger hand` so `nb3_partial_finger_count` never fails).
     - **With a 30 ml amber dropper bottle:** Bottle is `~102 mm` tall vs comb `60 mm` tall -> lock `standing beside a noticeably taller standard amber glass dropper bottle so the small comb stops well below the bottle shoulder` (and the full-length glass dropper pipette is longer than the comb height).
     - **On a folded hand towel / bathroom counter:** Pull camera back to a medium tabletop view so the small egg-sized comb takes **only a small corner (less than a quarter) of a wide full-size folded white cotton hand towel** and looks clearly smaller than the faucet base beside the sink.
     - **With the `~100 mm` blush scrunchie:** Lock `plush scrunchie clearly nearly twice as wide as the small egg-sized comb`.
   - **True-scale visual benchmarks in this repo:** `raw-images/pdp-teeth-closeup.jpg` (in-hand `~58 mm`) and `raw-images/pdp-ritual-kit.jpg` (`~58 mm` comb vs `~100 mm` scrunchie).

---

## 4. Next Evolution: Level 3 Signature Brand Art Direction (Post-`v1.1.0`)

`v1.1.0` moved the storefront cleanly out of AI slop and drab motel over-correction into **Level 2 (Clean `5000K` Realistic Editorial)** — deeper emotion, honest depth, and accurate `58 mm` real-world scale. However, evenly lit neutral realism can still feel slightly generic compared to flagship branding.

To cross from *realistic everyday ecommerce* into **unmistakable flagship branding** in upcoming iterations:
1. **Signature Brand Tonal Palette (Beyond Neutral `5000K`):** Introduce a consistent, proprietary Simple Life tonal fingerprint across Hero/Story imagery — soft warm bone-ivory highlights (`#F7F5EF`), subtle muted slate-olive shadow undertones (`#2F3E39`), and restrained warm bronze midtones (`#6A5035`) with gentle highlight roll-off (applied consistently across the set, not synthetic orange HDR).
2. **Selective Concealment & Shadow Restraint (Hide More to Elevate Mood):** Flagship beauty and fashion editorials deliberately *conceal* background detail rather than lighting every tile and corner evenly. Use narrower directional window light, richer natural shadow falloff, intentional quiet darkness/negative space, and partial framing/silhouettes on emotional Hero slots so the viewer feels atmosphere and restraint instead of an evenly-lit room catalog.
3. **Keep the Two-Register Split Intact:** Push Level-3 signature color and selective shadow concealment on **Hero / Emotional / Identity** slots (`brand-hero-wide`, `pdp-hand-hold`, `tie-hair-closeup`, `hero-vanity`, `journal-towel-dry`), while keeping **Functional Proof** slots (`step-refill`, `step-rinse`, `pdp-teeth-closeup`, `pdp-ritual-kit`) clear, well-lit, and zero-mystery for trust.
