# Storefront Image Specifications & Fast Converter

Single source of truth for all image dimensions, aspect ratios, safe-zone framing, encoding rules, and automated conversion in `simple-life-demo`.

Machine-readable spec: [`scripts/image-specs.json`](scripts/image-specs.json) (consumed directly by `scripts/convert-images.mjs`, `scripts/build-static.mjs`, and `scripts/verify.mjs`).

## Fast Converter Commands

Requires `magick` (`brew install imagemagick`) and `cwebp` (`brew install webp`). Accepts `.jpg`, `.jpeg`, `.png`, `.webp`, `.heic`, `.heif`, `.tif`, `.tiff`, `.avif`.

```bash
# 1. Replace a single image from any path and rebuild + verify immediately
npm run images -- --key pdp-hand-hold ~/Downloads/new-photo.png --build

# 2. Replace one or more files whose filenames already match image keys
npm run images -- ~/Downloads/brand-hero-wide.png ~/Downloads/hero-vanity.jpg --build

# 3. Drop updated raw photos into raw-images/<key>.* and batch-convert changed ones
npm run images -- --build

# 4. Force reconvert all matching images in raw-images/
npm run images -- --force --build

# 5. Preview crop/upscale warnings without modifying files
npm run images -- --dry-run --key pdp-hand-hold ~/Downloads/new-photo.png

# 6. Override crop anchor for one image (Center|North|South|East|West|...)
npm run images -- --key pdp-hand-hold --gravity North ~/Downloads/new-photo.jpg

# 7. Audit all existing storefront images against scripts/image-specs.json (no conversion)
npm run images:check

# 8. Fast AI-slop, OEM fidelity, and multi-ratio safe-zone scanner (prompt-gate + magick + jev batch)
npm run images:audit
npm run images:audit -- --fast
npm run images:audit -- --key pdp-hand-hold ~/Downloads/candidate.jpg
npm run images:audit -- --compare candA.jpg candB.jpg --key brand-hero-wide
```

## Non-Negotiable Technical Rules

| Parameter | Value | Why |
| :--- | :--- | :--- |
| Key naming | `^[a-z0-9-]+$` (lowercase ASCII + hyphens) | Enforced by `SAFE_SLUG_RE` in `dawn-storefront.js` (cart thumbnails break otherwise) |
| Color space | `sRGB` | Prevents Display P3 / CMYK color shifts across Chrome and Safari |
| Orientation & EXIF | `-auto-orient` + `-strip` | Prevents rotated phone photos and strips 40-100 KB of EXIF/XMP/GPS bloat |
| Transparent PNGs | Flattened onto `#F7F5EF` (`--color-canvas`) | Prevents black matte halos in JPEG fallback |
| Full JPG | Progressive (`-interlace Plane`, `4:2:0`), Q `82 -> 68` | Target `<= 180 KB` (hard verify gate `<= 250 KB`), exported in `dist/shopify-products.csv` |
| Full WebP | `cwebp -mt -sharp_yuv`, Q `86 -> 70` | Target `<= 180 KB` (hard gate `<= 250 KB`), served on high-DPI desktop and Lightbox zoom |
| Responsive WebP | `760w` (`<= 90 KB`) & `240w` (`<= 20 KB`), Q `76 -> 62` | Keeps mobile Fast 3G LCP `< 2.3s` (`390px@2x` picks `760w`; gallery/cart thumbs pick `240w`) |
| `og-share.jpg` | `1200x630` JPG only (no WebP/responsive needed) | Auto-regenerated from `brand-hero-wide` unless `raw-images/og-share.*` exists or `--no-og` is passed |

## Image Key Matrix & Safe-Zone Framing

| Key | Target px | Ratio | Gravity | Outputs | Where Used & Framing Safe Zone |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `brand-hero-wide` | `1600x900` | `16:9` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Home hero (`100vw`, LCP), Collections card (`4:3`), Ritual Kit slide 2 & hover (`4:5`). Keep main product inside center `4:5`/`4:3` safe zone. |
| `og-share` | `1200x630` | `1.91:1` | `Center` | `.jpg` only | Open Graph / Twitter share card. Auto-derived from `brand-hero-wide` unless custom `raw-images/og-share.*` exists. |
| `about-ritual-table` | `1200x900` | `4:3` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | About hero (LCP), Home & Collection splits (`4:3`), Hair Tie slide 3 (`4:5`, `1:1` thumb). Keep tools inside center 80%. |
| `hero-vanity` | `1200x900` | `4:3` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Home Step 2 (`4:3`), How It Works Step 5 (`4:3`), Comb slide 3 (`4:5`, `1:1` thumb). Keep comb + bottle centered in `4:5` band. |
| `journal-towel-dry` | `1200x900` | `4:3` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Home Gentle Drying (`4:3`), How It Works Step 4 (`4:3`), Journal article hero & card (LCP). |
| `step-refill` | `1200x900` | `4:3` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Home Step 1 (`4:3`), How It Works Step 1 (LCP), Journal oil guide hero & card (LCP). |
| `step-rinse` | `1200x900` | `4:3` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Home Step 3 (`4:3`), How It Works Step 3 (`4:3`), Comb slide 4 (`4:5`, `1:1` thumb). Keep comb centered. |
| `pdp-hand-hold` | `1000x1250` | `4:5` | `North` | `.jpg`, `.webp`, `760w`, `240w` | Comb PDP hero & card (LCP), Ritual Kit slide 3 (`4:5`), How It Works Step 2 & Journal card (`4:3` with `.img-pos-top` at `50% 8%`). Keep face/part/comb in upper 70%. |
| `pdp-ritual-kit` | `1000x1250` | `4:5` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Ritual Kit PDP hero & Collection All first card (LCP), Hair Tie slide 2 & hover (`4:5`), Collections list (`4:3`). Keep both items inside center `4:3` band. |
| `pdp-teeth-closeup` | `1000x1250` | `4:5` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Comb slide 2 & hover (`4:5`), Home Honest Scale split (`4:3`). Keep tips/teeth inside center `4:3` band. |
| `tie-hair-closeup` | `1000x1250` | `4:5` | `Center` | `.jpg`, `.webp`, `760w`, `240w` | Hair Tie PDP hero & card (LCP), Ritual Kit slide 4 (`4:5`). Keep tie centered for `1:1` thumbnails. |

## Output Locations & Shopify Sync

- `theme/assets/<key>.jpg` and `<key>.webp` — master storefront assets committed to git.
- `scripts/preview-assets/responsive/<key>-{240,760}w.webp` — committed responsive WebP cache (built directly from the lossless cropped master PNG, avoiding double-JPEG loss).
- `docs/assets/` — regenerated automatically by `npm run build` from the two directories above.
- `dist/shopify-products.csv` — points Shopify product import rows to `${site.origin}/assets/<key>.jpg` (rebuild with `npm run package` after changing product galleries). `dist/simple-life-dawn-theme.zip` intentionally excludes raster images because Dawn serves media from Shopify Admin Products/Files.

## Adding a Brand-New Image Key

1. Add the key (`^[a-z0-9-]+$`), exact `width`/`height`, `ratio`, `gravity`, and `framing` to `scripts/image-specs.json`.
2. Convert the image: `npm run images -- --key <new-key> /path/to/photo.png`.
3. Reference `<new-key>` in `scripts/site-data.mjs` or `scripts/build-static.mjs` (ensure `lcpPreload.sizes` matches `<picture>` `sizes` if it is an LCP hero).
4. Run `npm run build && npm run package && npm run verify` to confirm zero dimension, budget, link, or schema regressions.
