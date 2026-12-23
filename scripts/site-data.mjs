export const site = {
  brand_name: 'Simple Life',
  legal_name: 'Simple Life LLC',
  tagline: 'A calmer pre-wash ritual for scalp, hair, and real mornings.',
  support_email: 'support@simplelife-demo.example',
  origin: 'https://cyrus5x89.github.io/simple-life-demo',
  announcement: 'Small-batch hair and scalp rituals · Ships dry and empty · Tracked US shipping (4–8 business days)',
  last_updated: 'December 22, 2026',
  last_updated_iso: '2026-12-22'
};

export const products = [
  {
    id: 'ritual-kit',
    handle: 'no-mess-scalp-oiling-ritual-kit',
    sku: 'SL-KIT-01',
    title: 'No-Mess Scalp Oiling Ritual Kit',
    short_title: 'Complete Ritual Kit',
    type: 'Ritual Kit',
    ritual_stage: 'Complete Routine',
    price: 4495,
    price_display: '$44.95',
    compare_value: 5790,
    compare_display: '$57.90',
    savings_display: 'Save $12.95',
    grams: 79,
    card_summary: 'Applicator comb + gentle 22 mm satin-feel hair tie together.',
    best_for: 'Anyone ready for a tidy, complete pre-wash routine from part line to loose tie.',
    included: '1 Precision Applicator Comb (empty & dry) + 1 Blush 22 mm Satin-Feel Hair Tie',
    construction: '58 × 58 × 60 mm comb (63g, 30 ml) + ~100 mm hair tie (16g)',
    ritual_step: 'Steps 1–3: Section, apply, and protect lengths',
    primary_image: 'pdp-ritual-kit',
    secondary_image: 'brand-hero-wide',
    gallery: [
      { key: 'pdp-ritual-kit', ratio: '4/5', alt: 'No-Mess Scalp Oiling Ritual Kit on a stone bathroom vanity showing the compact applicator comb and blush 22 mm satin-feel hair tie' },
      { key: 'brand-hero-wide', ratio: '16/9', alt: 'Compact 58 mm scalp oil applicator comb resting on a veined marble bathroom counter beside an amber oil bottle and waffle towel' },
      { key: 'pdp-hand-hold', ratio: '4/5', alt: 'Woman gliding the compact 58 mm applicator comb gently along a center part line' },
      { key: 'tie-hair-closeup', ratio: '4/5', alt: 'Generous blush-champagne 22 mm satin-feel hair tie worn loosely in a low ponytail' }
    ],
    summary:
      'Two quiet everyday essentials paired to keep scalp oiling tidy from start to finish: our compact 58 × 58 × 60 mm refillable applicator comb plus our generous ~100 mm blush-champagne satin-feel hair tie.',
    highlights: [
      'Transparent kit value: Comb ($29.95) + Hair Tie ($27.95) = $57.90 combined value. Kit price is $44.95 (save $12.95).',
      'Clean, targeted root application: Guides lightweight oils and watery serums straight to your part lines instead of soaking hair lengths.',
      'Gentle hold while you wait: Loosely gathers lengths away from your neck and pillow during your pre-wash ritual.',
      'Battery-free and dry on arrival: No cords, no charging, and no pre-filled liquid—refill with the oil or serum you trust.'
    ],
    specs: [
      { label: 'Comb size', value: '58 × 58 × 60 mm (2.3 × 2.3 × 2.4 in)' },
      { label: 'Comb weight / tank', value: '63g · 30 ml max chamber · 16 mm port' },
      { label: 'Dispensing head', value: '15 chrome-finish stainless-steel roller-ball tips + 6 soft matte-black teeth' },
      { label: 'Hair tie size', value: '~100 mm (4 in) outer diameter · 22 mm width · 16g' },
      { label: 'Power', value: 'None (cordless, manual flow)' },
      { label: 'Ships as', value: 'Dry and empty; oil not included' }
    ],
    care_note:
      'Works best with lightweight oils (jojoba, diluted rosemary blends) or watery scalp serums. Dilute pure thick castor oil before filling for smooth flow.',
    tabs: {
      included:
        '1 Precision Scalp Oil Applicator Comb (champagne-gold dome, 58 × 58 × 60 mm, 63g, ships dry & empty) and 1 Gentle 22 mm Satin-Feel Hair Tie (blush champagne, ~100 mm / 4 in diameter, 16g). Botanical oil is not included.',
      care:
        'Draw lightweight oil into a dropper, fill the comb chamber, and press gently while gliding along four part lines. Gather hair lengths loosely with the hair tie while waiting per your oil label. After washing, rinse the comb 20 seconds under warm water with a drop of mild shampoo and air-dry upside down.',
      materials:
        'Comb shell is lightweight ABS with a frosted translucent chamber rim, chrome-finish stainless-steel roller-ball tips, and smooth tapered soft-touch teeth. The hair tie is transparently labeled satin-feel until supplier fiber documentation is verified.',
      shipping:
        'Orders process in 1–3 business days and ship via tracked US delivery in approximately 4–8 business days. Clean, dry, empty, unused returns are accepted within 30 days of delivery.'
    },
    related: ['precision-scalp-oil-applicator-comb', 'gentle-22mm-satin-feel-hair-tie'],
    tags: ['ritual kit', 'bundle', 'complete routine', 'scalp oil comb', 'hair tie']
  },
  {
    id: 'comb',
    handle: 'precision-scalp-oil-applicator-comb',
    sku: 'SL-COMB-01',
    title: 'Precision Scalp Oil Applicator Comb',
    short_title: 'Scalp Oil Applicator Comb',
    type: 'Applicator Comb',
    ritual_stage: 'Pre-Wash Apply',
    price: 2995,
    price_display: '$29.95',
    compare_value: null,
    compare_display: null,
    savings_display: null,
    grams: 63,
    card_summary: 'Compact 58 × 58 × 60 mm pre-wash applicator with 15 roller tips.',
    best_for: 'Cleaner, hands-free application of lightweight scalp oils and watery serums.',
    included: '1 Refillable Applicator Comb (dry & empty)',
    construction: '58 × 58 × 60 mm · 63g · 30 ml · 15 roller tips + 6 soft teeth',
    ritual_step: 'Step 2: Apply cleanly along part lines',
    primary_image: 'pdp-hand-hold',
    secondary_image: 'pdp-teeth-closeup',
    gallery: [
      { key: 'pdp-hand-hold', ratio: '4/5', alt: '52-year-old woman holding the compact 58 mm champagne-gold applicator comb and gliding it along a clean hair part' },
      { key: 'pdp-teeth-closeup', ratio: '4/5', alt: 'Macro daylight view showing 15 rounded chrome roller-ball dispensing tips and 6 smooth black massage teeth' },
      { key: 'hero-vanity', ratio: '4/3', alt: 'Compact champagne-gold applicator comb resting dry on a folded white cotton hand towel beside a porcelain sink on cream-veined marble' },
      { key: 'step-rinse', ratio: '4/3', alt: 'Hands rinsing the applicator comb under warm tap water at a home bathroom sink' }
    ],
    summary:
      'A petite, palm-sized applicator comb designed to place lightweight oils and watery serums directly onto your scalp—not across your hands or down your hair lengths. Zero batteries, zero cords, and easy to rinse clean in 20 seconds.',
    highlights: [
      'True compact scale: Egg-sized 58 × 58 × 60 mm (2.3 × 2.3 × 2.4 in) body sits easily between your fingertips without wrist strain.',
      'No-mess dispensing: 15 smooth chrome-finish stainless-steel roller-ball tips release measured oil only as they glide against your scalp.',
      'Gentle on fine & mature hair: 6 tapered matte-black soft teeth part hair smoothly with light pressure and zero snagging.',
      'Quick 20-second rinse: Open 16 mm refill port rinses cleanly under warm water with a drop of mild shampoo.'
    ],
    specs: [
      { label: 'Dimensions', value: '58 × 58 × 60 mm (2.3 × 2.3 × 2.4 in)' },
      { label: 'Weight', value: '63g (lightweight, cordless)' },
      { label: 'Chamber capacity', value: '30 ml max · 16 mm refill opening' },
      { label: 'Tips & teeth', value: '15 chrome-finish stainless-steel roller-ball tips + 6 soft matte-black teeth' },
      { label: 'Power', value: 'Zero batteries, zero charging' },
      { label: 'Ships as', value: 'Dry and empty; oil not included' }
    ],
    care_note:
      'Best with lightweight oils (jojoba, diluted rosemary blends) or watery scalp serums. Pure thick castor oil should be diluted first so the roller tips flow smoothly.',
    tabs: {
      included:
        '1 Precision Scalp Oil Applicator Comb (champagne-gold dome, frosted translucent chamber rim, matte-black collar, 15 chrome-finish stainless-steel roller-ball tips + 6 soft matte-black teeth). Ships dry and empty without oil.',
      care:
        'Fill with lightweight oil, glide gently across four part lines from front to crown, and wash per your oil label. Rinse the comb under warm tap water with a drop of mild shampoo for 20 seconds, shake gently, and air-dry upside down.',
      materials:
        'ABS champagne-gold outer shell, translucent chamber ring for easy level viewing, chrome-finish stainless-steel roller-ball tips, and smooth tapered soft-touch teeth. Not a medical device.',
      shipping:
        'Orders process in 1–3 business days and arrive in approximately 4–8 business days in the US with tracked delivery. 30-day return window for clean, dry, empty, unused returns.'
    },
    related: ['no-mess-scalp-oiling-ritual-kit', 'gentle-22mm-satin-feel-hair-tie'],
    tags: ['scalp oil comb', 'oil applicator', 'pre-wash', 'roller ball comb', 'fine hair']
  },
  {
    id: 'hair-tie',
    handle: 'gentle-22mm-satin-feel-hair-tie',
    sku: 'SL-TIE-01',
    title: 'Gentle 22 mm Satin-Feel Hair Tie',
    short_title: '22 mm Satin-Feel Hair Tie',
    type: 'Hair Accessory',
    ritual_stage: 'Protect & Hold',
    price: 2795,
    price_display: '$27.95',
    compare_value: null,
    compare_display: null,
    savings_display: null,
    grams: 16,
    card_summary: 'Generous ~100 mm blush-champagne ruched band for gentle low holds.',
    best_for: 'Holding hair loosely out of the way during pre-wash oiling, masking, or quiet evenings.',
    included: '1 Generous 22 mm Satin-Feel Hair Tie (blush champagne)',
    construction: '~100 mm (4 in) outer diameter · 22 mm ruched width · 16g',
    ritual_step: 'Step 1 & Daily Care: Hold hair softly without tight creases',
    primary_image: 'tie-hair-closeup',
    secondary_image: 'pdp-ritual-kit',
    gallery: [
      { key: 'tie-hair-closeup', ratio: '4/5', alt: 'Blush-champagne 22 mm satin-feel hair tie worn in a loose low ponytail near morning window light' },
      { key: 'pdp-ritual-kit', ratio: '4/5', alt: 'Scale comparison showing the ~100 mm hair tie next to the compact 58 mm applicator comb' },
      { key: 'about-ritual-table', ratio: '4/3', alt: 'Compact 58 mm applicator comb resting beside the much wider ~100 mm blush hair tie and a taller amber oil dropper bottle on cream-veined marble' }
    ],
    summary:
      'A generously sized blush-champagne ruched hair tie crafted for soft, relaxed holds while you oil your scalp, rest at home, or wind down for the night. Wide surface gathering avoids harsh elastic pinch.',
    highlights: [
      'Generous everyday scale: ~100 mm (4 in) outer diameter wraps softly around fine or medium-density hair.',
      'Smooth satin-feel surface: Glides off gently without snagging dry ends when you undo your ponytail.',
      'Made for pre-wash routines: Keeps oiled lengths neatly lifted off collars, shoulders, and linens.',
      'Honest labeling: Described transparently as satin-feel until supplier fiber documentation is completed.'
    ],
    specs: [
      { label: 'Outer diameter', value: '~100 mm (4 in)' },
      { label: 'Fabric band width', value: '22 mm ruched satin-feel finish' },
      { label: 'Weight', value: '16g' },
      { label: 'Color', value: 'Soft blush champagne' },
      { label: 'Recommended use', value: 'Dry or slightly damp hair; loose wraps' },
      { label: 'Care', value: 'Hand wash cool, mild soap, lay flat to dry' }
    ],
    care_note:
      'For best longevity, avoid twisting soaking-wet hair tightly. Hand wash gently in cool water with mild detergent and air-dry flat away from direct heat.',
    tabs: {
      included: '1 Blush-champagne Gentle 22 mm Satin-Feel Hair Tie (~100 mm / 4 in diameter, 16g).',
      care:
        'Use for loose low ponytails or relaxed buns during pre-wash oiling or daily wear. Hand wash in cool water with mild soap, gently squeeze water out in a towel, and lay flat to dry.',
      materials:
        'Soft satin-feel ruched exterior over a comfortable inner elastic band. We intentionally label this item satin-feel rather than making unverified fiber claims.',
      shipping:
        'Orders process in 1–3 business days and arrive in approximately 4–8 business days in the US with tracked delivery. 30-day return window for clean, dry, unused items.'
    },
    related: ['no-mess-scalp-oiling-ritual-kit', 'precision-scalp-oil-applicator-comb'],
    tags: ['hair tie', 'satin-feel tie', 'scrunchie', 'gentle hold', 'daily accessory']
  }
];

export const collections = [
  {
    handle: 'all',
    title: 'Hair & Scalp Rituals',
    description:
      'Calm, battery-free tools for fine, mature, and sensitive hair routines. Exact millimeter dimensions, honest materials, and simple care.',
    product_handles: [
      'no-mess-scalp-oiling-ritual-kit',
      'precision-scalp-oil-applicator-comb',
      'gentle-22mm-satin-feel-hair-tie'
    ]
  }
];

export const articles = [
  {
    slug: 'oil-fine-mature-hair-without-greasy-lengths',
    title: 'How to Oil Fine or Mature Hair Without Weighing It Down',
    date: 'December 18, 2026',
    date_iso: '2026-12-18',
    topic: 'Pre-Wash Routine',
    read_time: '4 min read',
    image: 'pdp-hand-hold',
    image_alt: 'Hand gently guiding a compact scalp oil applicator comb along a clean center hair part',
    excerpt:
      'Why dropper bottles so often soak the hair shaft instead of your scalp—and a calm four-line method that keeps ends light.',
    recommended_product: 'precision-scalp-oil-applicator-comb',
    sections: [
      {
        heading: 'Start with less oil than you think',
        body: [
          'Fine and mature hair shows heavy product quickly. With a dropper bottle, it is easy to squeeze out too much oil in one spot and watch it run down the mid-lengths before you finish parting your hair.',
          'Measured roller-ball tips help slow the pace down. You control light contact along the skin itself while leaving the rest of your hair untouched until wash day.'
        ]
      },
      {
        heading: 'Use four calm part lines before shampooing',
        body: [
          'Divide dry hair loosely into a center part, two side parts, and one quick crown pass. Lift lengths softly away from the neck using a wide, gentle satin-feel tie so collars stay clean.',
          'Glide from front to crown with feather-light pressure—never scrub or press hard. Two minutes is plenty before resting for the time listed on your chosen oil bottle.'
        ]
      },
      {
        heading: 'Shampoo at the roots, condition the ends',
        body: [
          'Emulsify a small amount of mild shampoo with warm water in your palms before massaging your scalp gently. Let the rinse foam travel down the lengths naturally, then apply conditioner only from mid-shaft to ends.'
        ]
      }
    ],
    caution:
      'Always follow the instructions and patch-test guidance printed on your chosen oil or serum bottle. Stop using any cosmetic oil if irritation occurs.'
  },
  {
    slug: 'lightweight-oils-vs-thick-castor-oil',
    title: 'Lightweight Scalp Oils vs. Castor Oil: What Flows Best Through Precision Tips',
    date: 'December 14, 2026',
    date_iso: '2026-12-14',
    topic: 'Oil Compatibility',
    read_time: '3 min read',
    image: 'step-refill',
    image_alt: 'Hands holding a glass dropper of clear lightweight botanical oil above the compact applicator comb on a cream marble bathroom counter',
    excerpt:
      'Not every bottle has the same viscosity. Here is an honest guide to oils that glide smoothly—and which ones need diluting first.',
    recommended_product: 'precision-scalp-oil-applicator-comb',
    sections: [
      {
        heading: 'Why texture affects roller-ball flow',
        body: [
          'Precision roller-ball applicators are calibrated to release thin, measured streams so oil does not drip down your forehead. Very thick syrupy oils sit slowly inside narrow channels and make you press harder than necessary.'
        ]
      },
      {
        heading: 'What pours and glides best',
        body: [
          'Watery scalp serums, lightweight jojoba oil, grapeseed oil, squalane, and pre-diluted botanical rosemary blends move evenly across all 15 chrome tips with minimal hand pressure.',
          'Pure unblended castor oil is much denser. If you already enjoy using castor oil in your personal routine, dilute a small portion with a lighter carrier oil according to your oil brand guidance before pouring it into the 30 ml chamber.'
        ]
      },
      {
        heading: 'Rinse immediately after thick blends',
        body: [
          'Whether you prefer watery serums or light oils, a 20-second rinse under warm tap water with a single drop of mild shampoo keeps the translucent rim clear and the roller tips moving freely for next time.'
        ]
      }
    ],
    caution:
      'The Precision Scalp Oil Applicator Comb ships completely dry and empty. It is an everyday application tool, not a medical treatment or serum.'
  },
  {
    slug: 'calm-pre-wash-oiling-and-gentle-drying-routine',
    title: 'A Calm 10-Minute Pre-Wash Oiling & Gentle Drying Routine',
    date: 'December 10, 2026',
    date_iso: '2026-12-10',
    topic: 'Gentle Drying',
    read_time: '5 min read',
    image: 'journal-towel-dry',
    image_alt: 'Hands gently blotting damp medium-brown hair with a soft folded oatmeal waffle-weave cotton towel',
    excerpt:
      'What happens after you rinse out oil matters just as much as how you apply it. How to blot, detangle, and dry softly on low heat.',
    recommended_product: 'no-mess-scalp-oiling-ritual-kit',
    sections: [
      {
        heading: '1. Before the shower (2 minutes)',
        body: [
          'Fill the compact 30 ml chamber with your lightweight oil or serum. Gather lower lengths softly with a wide satin-feel hair tie, then glide calmly across four part lines without rushing or pulling.'
        ]
      },
      {
        heading: '2. Cleanse gently in warm—not hot—water',
        body: [
          'Scalp-warm water loosens lightweight oils comfortably without drying out the surface of fine or mature hair. Focus your fingertips lightly on the scalp rather than piling lengths on top of your head.'
        ]
      },
      {
        heading: '3. Blot with a waffle towel instead of rubbing',
        body: [
          'Wet hair is more fragile and tangles easily under rough friction. Press excess water gently between folds of a soft waffle-weave cotton towel—patting and squeezing slowly from mid-length to ends.'
        ]
      },
      {
        heading: '4. Detangle slowly and finish on low heat',
        body: [
          'Work tangles out starting from the bottom up with a wide-tooth comb before reaching for a dryer. If you blow-dry, keep the dryer on a low or cool setting about six inches away from your hair and keep the nozzle moving steadily until hair feels lightly dry.'
        ]
      },
      {
        heading: '5. Rinse and store your comb upside down',
        body: [
          'Before leaving the bathroom, rinse the comb chamber and teeth under warm water with a drop of mild shampoo for 20 seconds, shake off water, and stand it upside down on a towel edge so it dries completely before the next ritual.'
        ]
      }
    ],
    caution:
      'Gentle blotting and low-heat drying are simple everyday comfort habits designed to reduce tugging—not a medical cure for hair shedding or scalp conditions.'
  }
];

export const faqGroups = [
  {
    id: 'mechanics',
    title: 'Product Mechanics & Size',
    items: [
      {
        q: 'How big is the Precision Scalp Oil Applicator Comb?',
        a: 'It is compact and egg-sized: 58 × 58 × 60 mm (2.3 × 2.3 × 2.4 in), weighing 63g. It sits comfortably between your fingertips and stands roughly up to the shoulder of a standard 30 ml amber dropper bottle.'
      },
      {
        q: 'Does it require batteries or charging?',
        a: 'No. It operates completely manually with zero batteries, motors, LED lights, or charging cables.'
      },
      {
        q: 'How much liquid does the refill chamber hold?',
        a: 'The frosted translucent chamber holds up to 30 ml and features a 16 mm refill port for simple pouring and rinsing. A little lightweight oil goes a long way.'
      }
    ]
  },
  {
    id: 'oils',
    title: 'Oil Compatibility & Routine Use',
    items: [
      {
        q: 'Does the comb come filled with oil?',
        a: 'No. Every comb ships completely dry and empty so you can fill it with the lightweight oil or watery serum you already trust.'
      },
      {
        q: 'Will pure thick castor oil work?',
        a: 'Pure thick castor oil moves slowly through precision tips. For smooth, even flow across the 15 chrome-finish stainless-steel roller-ball tips, use lightweight oils (jojoba, diluted rosemary blends) or watery scalp serums.'
      },
      {
        q: 'How should I dry my hair after a pre-wash oil session?',
        a: 'After shampooing out your oil, blot excess moisture gently with a soft waffle towel instead of rubbing, detangle slowly from the ends up, and use a low or cool dryer setting if blow-drying.'
      }
    ]
  },
  {
    id: 'care',
    title: 'Cleaning & Storage',
    items: [
      {
        q: 'How do I clean the applicator comb?',
        a: 'Rinse the chamber and rounded teeth under warm tap water with a drop of mild shampoo for about 20 seconds, shake off excess droplets, and let it air-dry upside down on a clean towel.'
      },
      {
        q: 'Can I use the 22 mm hair tie on wet hair?',
        a: 'It is best for dry or lightly damp hair using a loose wrap. For longevity, hand wash gently in cool water with mild soap and lay flat to dry.'
      }
    ]
  },
  {
    id: 'shipping',
    title: 'Shipping, Returns & Orders',
    items: [
      {
        q: 'How long does US shipping take?',
        a: 'Orders process in 1–3 business days and arrive in approximately 4–8 business days within the United States with tracked delivery.'
      },
      {
        q: 'What is your return policy?',
        a: 'Clean, dry, empty, unused items may be returned within 30 days of delivery. Email support@simplelife-demo.example (preview placeholder inbox) with your order number to start a return.'
      }
    ]
  },
  {
    id: 'materials',
    title: 'Materials & Honest Disclosures',
    items: [
      {
        q: 'Is this a hair-loss or medical treatment?',
        a: 'No. Simple Life tools are everyday cosmetic application and comfort accessories designed for a calm routine—not medical devices, drugs, or cures. Please consult a dermatologist for medical concerns.'
      },
      {
        q: 'What does "satin-feel" mean on the hair tie?',
        a: 'We describe the generous ~100 mm blush-champagne hair tie accurately as satin-feel rather than publishing unverified fiber percentages. Once lab or supplier fiber documentation is confirmed, labels will be updated.'
      }
    ]
  }
];

export const policies = [
  {
    handle: 'shipping-policy',
    title: 'Shipping Policy',
    summary: 'Orders process in 1–3 business days and ship with tracked US delivery in approximately 4–8 business days.',
    description: 'Simple Life LLC US shipping processing windows, tracked transit times, and delivery help.',
    body: `
      <h2>Processing &amp; Transit Timeframes</h2>
      <ul>
        <li><strong>Processing time:</strong> 1&ndash;3 business days (Monday&ndash;Friday, excluding US federal holidays).</li>
        <li><strong>Estimated US delivery:</strong> 4&ndash;8 business days after dispatch with full tracking.</li>
        <li><strong>Condition on arrival:</strong> Every Precision Scalp Oil Applicator Comb ships completely dry and empty.</li>
      </ul>
      <h2>Tracking Updates</h2>
      <p>Once your parcel leaves our fulfillment facility, a tracking link is sent to the email used at checkout. Please allow 24&ndash;48 hours for the first carrier scan to appear.</p>
      <h2>Customer Action for Delayed or Damaged Parcels</h2>
      <p>If tracking has not updated for more than 5 business days, email <a href="mailto:${site.support_email}">${site.support_email}</a> (preview placeholder inbox) with your order number so we can check with the carrier. If an item arrives damaged, email us with your order number and photos within 7 days of delivery so we can send a replacement or full refund.</p>
    `
  },
  {
    handle: 'refund-policy',
    title: 'Refund & 30-Day Return Policy',
    summary: 'You may request a return within 30 days of delivery for clean, dry, empty, unused items in original packaging.',
    description: 'Simple Life LLC 30-day return eligibility, refund timelines, and exchange instructions.',
    body: `
      <h2>Eligibility &amp; Timeframe</h2>
      <ul>
        <li>Return requests must be submitted within <strong>30 days of delivery</strong>.</li>
        <li>Items must be clean, dry, empty of oil, unused, and returned in original packaging whenever possible.</li>
        <li>Damaged-on-arrival or incorrect items qualify for a replacement or full refund at no added cost.</li>
      </ul>
      <h2>How to Start a Return</h2>
      <p>Email <a href="mailto:${site.support_email}">${site.support_email}</a> (preview placeholder inbox) with your order number and brief reason for returning. We will reply with return instructions before you ship anything back.</p>
      <h2>Refund Processing</h2>
      <p>After the return is received and inspected, approved refunds go back to your original payment method. Most US banks post the credit within 5&ndash;10 business days.</p>
    `
  },
  {
    handle: 'privacy-policy',
    title: 'Privacy Policy',
    summary: 'Cart items and notes stay in your browser local storage, fonts are self-hosted with zero third-party trackers, and static hosting records standard HTTP access logs.',
    description: 'How Simple Life LLC handles visitor and customer privacy on this preview and live store.',
    body: `
      <h2>Storefront Preview Notice</h2>
      <p>While Simple Life LLC is in preview hosting, cart items, quantities, and optional order notes stay solely inside your browser&apos;s local storage. No payment details, analytics trackers, or form submissions leave your device from this static preview.</p>
      <h2>Self-Hosted Assets &amp; Hosting Logs</h2>
      <p>Typography (Assistant and Libre Baskerville) and all imagery are self-hosted directly alongside this storefront so pages do not contact third-party font CDNs. As with any website hosted on GitHub Pages, standard HTTP server access logs (such as IP address, requested URL, and user agent) are processed by the static hosting provider to deliver pages securely.</p>
      <h2>Live Store Data Use</h2>
      <p>When live checkout activates on Shopify, customer details (name, email, shipping address, and encrypted payment confirmation handled by Shopify Payments) will be used strictly to fulfill orders, share tracking updates, and assist with support inquiries. Simple Life LLC never sells personal information.</p>
      <h2>Questions</h2>
      <p>For privacy inquiries, email <a href="mailto:${site.support_email}">${site.support_email}</a> (preview placeholder inbox while our custom domain is being connected).</p>
    `
  },
  {
    handle: 'terms-of-service',
    title: 'Terms of Service',
    summary: 'Simple Life LLC sells everyday non-medical scalp and hair care tools with transparent sizing and clear care instructions.',
    description: 'Simple Life LLC terms of use, non-medical disclosure, and order policies.',
    body: `
      <h2>Non-Medical Everyday Tool Notice</h2>
      <p>Products offered by <strong>Simple Life LLC</strong> are everyday cosmetic application and gentle hair-care accessories intended to support a calm daily routine. They are <strong>not</strong> medical devices, drugs, or treatments for any scalp or health condition. Consult a licensed dermatologist for medical advice.</p>
      <h2>Oil Compatibility &amp; Product Care</h2>
      <p>The Precision Scalp Oil Applicator Comb ships dry and empty. Lightweight oils or watery serums provide the smoothest flow; thick castor oil should be diluted before filling.</p>
      <h2>Pricing &amp; Availability</h2>
      <p>All prices are shown in USD. Kit savings ($44.95 vs. $57.90 combined retail value of $29.95 + $27.95) reflect transparent everyday pricing without inflated compare-at figures.</p>
      <h2>Order Changes &amp; Cancellations</h2>
      <p>Email <a href="mailto:${site.support_email}">${site.support_email}</a> (preview placeholder inbox) as soon as possible if you need to update an address or cancel an order before processing finishes (within 1&ndash;3 business days).</p>
    `
  }
];
