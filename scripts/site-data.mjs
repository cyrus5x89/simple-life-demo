export const site = {
  brand_name: 'Simple Life',
  legal_name: 'Simple Life LLC',
  brand_tagline: 'Calm, effortless daily scalp and hair care rituals.',
  support_email: 'support@simplelife-demo.example',
  origin: 'https://cyrus5x89.github.io/simple-life-demo'
};

export const product = {
  id: 1,
  handle: 'precision-scalp-oil-applicator-comb',
  title: 'Precision Scalp Oil Applicator Comb — Mess-Free Root Tool',
  seo_description:
    'Apply lightweight scalp oils and serums straight to your roots—not your hands. Gentle refillable comb tip glides cleanly through fine or thinning hair.',
  vendor: 'Simple Life',
  type: 'Scalp Care Tool',
  tags: 'scalp care, oil applicator comb, daily ritual, cordless, refillable',
  featured_image: { src: 'pdp-ritual-kit.jpg' },
  variants: [
    {
      id: 'kit',
      option1: 'No-Mess Scalp Oiling Ritual Kit (Comb + 22mm Hair Tie)',
      title: 'No-Mess Scalp Oiling Ritual Kit (Comb + 22mm Hair Tie)',
      sku: 'SL-RITUAL-KIT-01',
      price: 4495,
      price_decimal: '44.95',
      grams: 79,
      image: 'pdp-ritual-kit.jpg'
    },
    {
      id: 'single',
      option1: 'Applicator Comb Only',
      title: 'Applicator Comb Only',
      sku: 'SL-COMB-ONLY-01',
      price: 2995,
      price_decimal: '29.95',
      grams: 63,
      image: 'pdp-hand-hold.jpg'
    }
  ]
};

export const pages = [
  {
    handle: 'shipping-policy',
    template: 'page',
    title: 'Shipping Policy',
    description: 'Simple Life LLC US shipping timelines, processing windows, and tracked delivery details.',
    content: `
      <p>Simple Life LLC ships orders directly to customers within the United States with tracked delivery on every parcel.</p>
      <h2>Processing &amp; Transit Times</h2>
      <ul>
        <li><strong>Processing time:</strong> 1&ndash;3 business days (Monday&ndash;Friday, excluding US federal holidays).</li>
        <li><strong>Estimated US delivery:</strong> 4&ndash;8 business days after dispatch with tracking.</li>
        <li><strong>Condition on arrival:</strong> Our Precision Scalp Oil Applicator Comb ships completely dry and empty so you can fill it with the lightweight oil or serum you prefer.</li>
      </ul>
      <h2>Tracking Your Order</h2>
      <p>Once your order ships, you will receive a tracking link by email. Please allow up to 24&ndash;48 hours for the first carrier scan to update.</p>
      <h2>Questions or Delivery Issues</h2>
      <p>If a tracked parcel appears stalled or arrives damaged, please contact <a href="mailto:support@simplelife-demo.example">support@simplelife-demo.example</a> with your order number within 7 days of delivery so we can help.</p>
    `
  },
  {
    handle: 'refund-policy',
    template: 'page',
    title: 'Refund & 30-Day Return Policy',
    description: 'Simple Life LLC 30-day return window and refund steps for everyday scalp care tools.',
    content: `
      <p>We want your daily routine to feel calm and straightforward. If your order from Simple Life LLC is not the right fit, you may request a return within <strong>30 days of delivery</strong>.</p>
      <h2>Eligibility</h2>
      <ul>
        <li>Items must be returned clean, dry, empty of oil, and in original packaging whenever possible.</li>
        <li>Damaged-on-arrival or incorrect orders are eligible for a replacement or full refund at no added cost.</li>
      </ul>
      <h2>How to Start a Return</h2>
      <p>Email <a href="mailto:support@simplelife-demo.example">support@simplelife-demo.example</a> with your order number and the reason for return. Our support team will reply with return instructions.</p>
      <h2>Refund Timing</h2>
      <p>Once your return is received and inspected, approved refunds are issued back to your original payment method. Banks and card issuers typically post the credit within 5&ndash;10 business days.</p>
    `
  },
  {
    handle: 'privacy-policy',
    template: 'page',
    title: 'Privacy Policy',
    description: 'How Simple Life LLC handles customer information and demo storefront storage.',
    content: `
      <p>Simple Life LLC respects your privacy. This policy outlines what information is used when you browse or contact our store.</p>
      <h2>Storefront Preview Notice</h2>
      <p>This preview site stores shopping cart selections only inside your browser&apos;s local storage so you can test adding items and switching options. No payment details, addresses, or personal data are transmitted to a server on this preview.</p>
      <h2>Live Store Information</h2>
      <p>When Simple Life LLC launches on Shopify, order details (name, shipping address, email, and payment confirmation handled securely by Shopify Payments) will be used strictly to fulfill orders, provide tracking updates, and respond to customer support requests. We never sell personal information.</p>
      <h2>Contact</h2>
      <p>For privacy questions, email <a href="mailto:support@simplelife-demo.example">support@simplelife-demo.example</a>.</p>
    `
  },
  {
    handle: 'terms-of-service',
    template: 'page',
    title: 'Terms of Service',
    description: 'Simple Life LLC storefront terms, product use disclosure, and customer care policies.',
    content: `
      <p>By visiting this website operated by <strong>Simple Life LLC</strong>, you agree to these terms of service and all policies linked in the footer.</p>
      <h2>Everyday Cosmetic &amp; Comfort Tool Notice</h2>
      <p>The Precision Scalp Oil Applicator Comb is an everyday cosmetic application and gentle massage tool designed for a clean daily routine. It is <strong>not</strong> a medical device, drug, or treatment for any scalp or medical condition. Please consult a qualified dermatologist for medical concerns.</p>
      <h2>Product Care &amp; Oil Compatibility</h2>
      <p>The comb ships dry and empty. For smooth flow through precision roller tips, use lightweight oils (such as jojoba or diluted botanical blends) or watery serums. Pure thick castor oil should be diluted before filling.</p>
      <h2>Pricing &amp; Availability</h2>
      <p>Prices are listed in USD. We reserve the right to update product details, availability, or shipping timelines as inventory changes.</p>
      <h2>Contact</h2>
      <p>Questions about these terms may be sent to <a href="mailto:support@simplelife-demo.example">support@simplelife-demo.example</a>.</p>
    `
  },
  {
    handle: 'contact',
    template: 'page.contact',
    title: 'Contact Simple Life LLC',
    description: 'Reach Simple Life LLC customer support for order, product care, or return questions.',
    content: `
      <p>Have a question about oil compatibility, cleaning, or shipping timelines? Reach out to Simple Life LLC anytime using the form below or email <a href="mailto:support@simplelife-demo.example">support@simplelife-demo.example</a>.</p>
      <p><em>Note: This is a placeholder domain email while our custom domain is being configured.</em></p>
    `
  }
];
