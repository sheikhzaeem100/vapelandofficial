import type { DB } from './db';
import { SETTINGS_DEFAULTS } from './resources';
import { hashPassword } from './auth';

/**
 * Idempotent seeding: each table is only populated when empty, so admin edits
 * are never overwritten by a restart.
 */

const CATEGORIES = [
  ['pod-systems', 'Pod Systems', 'Refillable pod devices engineered for daily use, with replaceable coils and precise airflow control.', 1],
  ['disposable-devices', 'Disposable Devices', 'Sealed, pre-filled devices for short-term use. Information only — available in store.', 2],
  ['box-mods', 'Box Mods', 'High-output regulated hardware for experienced adult users who want full control.', 3],
  ['e-liquids', 'E-Liquids', 'Botanical and dessert flavour profiles, documented with full ingredient and strength information.', 4],
  ['coils-and-pods', 'Coils & Pods', 'Replacement consumables matched to the devices we stock in store.', 5],
  ['accessories', 'Accessories', 'Cases, chargers, cables and care kits that extend the life of your device.', 6],
];

const BRANDS: [string, string, string, string, string, string, string, string, number][] = [
  [
    'nebula-labs',
    'Nebula Labs',
    'Engineering vapour, not noise.',
    'United States',
    '2016',
    'Nebula Labs builds precision hardware with aerospace-grade aluminium and in-house airflow design.',
    'Founded in Portland by two industrial designers, Nebula Labs treats a device as an instrument: every seam, seal and airflow channel is prototyped before production. The studio publishes full material declarations for each release and repairs rather than replaces wherever possible.',
    '/art/brand-nebula-labs.svg',
    1,
  ],
  [
    'aurora-vape-co',
    'Aurora Vape Co.',
    'British design, quietly confident.',
    'United Kingdom',
    '2013',
    'Aurora Vape Co. pairs restrained British design with rigorous safety testing and a lifetime support promise.',
    'Aurora began as a single workshop in Bristol and now supplies specialist retailers across Europe. Their pods use a leak-resistant ceramic core and every batch is pressure-tested before it leaves the facility. The brand is known for documentation as much as design.',
    '/art/brand-aurora-vape-co.svg',
    2,
  ],
  [
    'vanta-works',
    'Vanta Works',
    'Precision hardware for experienced users.',
    'Germany',
    '2018',
    'Vanta Works engineers regulated mods and mesh coils with a focus on thermal stability and repairability.',
    'Based in Leipzig, Vanta Works was formed by engineers from the medical device sector. Their boards are potted and shock-tested, and the company publishes firmware changelogs for every device revision — an unusual level of transparency in the category.',
    '/art/brand-vanta-works.svg',
    3,
  ],
  [
    'solstice-botanics',
    'Solstice Botanics',
    'Flavour, sourced and traced.',
    'Canada',
    '2015',
    'Solstice Botanics formulates small-batch e-liquids with fully traced botanical flavour sources.',
    'Solstice operates a 900 m² laboratory outside Vancouver where every flavour batch is traced from raw botanical source to finished bottle. The brand publishes batch numbers on the label and refuses to use colourings or sweetener overloads.',
    '/art/brand-solstice-botanics.svg',
    4,
  ],
  [
    'kaito-electronics',
    'Kaito Electronics',
    'Minimalism, manufactured precisely.',
    'Japan',
    '2011',
    'Kaito Electronics is a veteran Osaka manufacturer known for miniature pod systems and immaculate finish.',
    'Kaito has manufactured electronics since 2011 and moved into vapour hardware with the same tooling discipline. Their pod systems use a single-piece chassis with no visible fasteners, and the brand is widely regarded for consistency between units.',
    '/art/brand-kaito-electronics.svg',
    5,
  ],
];

interface SeedProduct {
  slug: string;
  name: string;
  category: string;
  brand: string;
  short: string;
  description: string;
  specs: [string, string][];
  features: string[];
  flavour: string;
  nicotine: string;
  puffs: string;
  featured: number;
  sort: number;
  status?: 'published' | 'draft';
}

const PRODUCTS: SeedProduct[] = [
  {
    slug: 'nebula-pro-12000',
    name: 'Nebula Pro 12000',
    category: 'disposable-devices',
    brand: 'nebula-labs',
    short: 'A sealed 12,000-puff device with dual mesh coils and a rechargeable USB-C cell.',
    description:
      'The Nebula Pro 12000 is the studio flagship from Nebula Labs: a sealed device with a transparent pod window, dual mesh coil architecture and USB-C fast charging. The chassis is machined from a single aluminium billet with a soft-touch finish and an airflow ring that can be tuned from a tight mouth-to-lung draw to an open direct-lung inhale.',
    specs: [
      ['Puff rating', 'Up to 12,000 puffs'],
      ['Nicotine strength', '20 mg/ml (2%)'],
      ['Coil architecture', 'Dual mesh, 0.8 Ω'],
      ['Battery', '850 mAh, rechargeable USB-C'],
      ['E-liquid capacity', '18 ml (sealed)'],
      ['Chassis', 'Machined aluminium, soft-touch finish'],
      ['Dimensions', '112 × 28 × 18 mm'],
    ],
    features: [
      'Dual mesh coil for consistent flavour across the full fill',
      'Adjustable airflow ring with six positions',
      'Transparent pod window with level indicator',
      'USB-C fast charging in under 40 minutes',
      'Battery and liquid status LEDs',
    ],
    flavour: 'Blackcurrant, cooling menthol, subtle anise',
    nicotine: '20 mg/ml',
    puffs: '12,000',
    featured: 1,
    sort: 1,
  },
  {
    slug: 'aurora-x-pod-kit',
    name: 'Aurora X Pod Kit',
    category: 'pod-systems',
    brand: 'aurora-vape-co',
    short: 'A refillable pod system with ceramic core, 1,100 mAh cell and magnetic pod seating.',
    description:
      'Aurora X is a refillable pod kit designed for people who want a device they can maintain rather than replace. The ceramic core resists dry hits, the pod seats magnetically with a satisfying click and the whole device can be stripped down for cleaning in under a minute.',
    specs: [
      ['Output', '5 – 22 W, auto-draw'],
      ['Battery', '1,100 mAh, USB-C'],
      ['Pod capacity', '2 ml, refillable top-fill'],
      ['Coil', 'Ceramic core, 0.6 Ω / 1.0 Ω options'],
      ['Chassis', 'Zinc alloy with vegan leather wrap'],
      ['Dimensions', '98 × 26 × 15 mm'],
      ['Charge time', '55 minutes'],
    ],
    features: [
      'Leak-resistant ceramic core pod',
      'Magnetic pod seating with click confirmation',
      'Three-stage airflow selector',
      'Full disassembly for cleaning and recycling',
      'Two-year manufacturer support programme',
    ],
    flavour: 'Not applicable — refillable device',
    nicotine: 'Refillable',
    puffs: 'Not applicable',
    featured: 1,
    sort: 2,
  },
  {
    slug: 'vanta-vertex-200w',
    name: 'Vanta Vertex 200W',
    category: 'box-mods',
    brand: 'vanta-works',
    short: 'A dual-18650 regulated mod with potted board, temperature control and 200 W output.',
    description:
      'The Vertex 200W is Vanta Works\' reference regulated mod. The board is potted and shock-tested, the 510 connector is spring-loaded and the full-colour display exposes every parameter the firmware tracks. It is intended for experienced adult users who understand battery safety and coil building.',
    specs: [
      ['Output', '5 – 200 W'],
      ['Batteries', 'Dual 18650 (sold separately)'],
      ['Modes', 'Wattage, voltage, TC (SS / Ti / Ni), bypass'],
      ['Display', '1.3" colour TFT'],
      ['Chassis', 'Anodised aluminium alloy'],
      ['Connector', 'Spring-loaded 510'],
      ['Protection', 'Over-discharge, short circuit, thermal cut-off'],
    ],
    features: [
      'Potted, shock-tested control board',
      'Firmware changelog published for every revision',
      'Balanced charging with per-cell voltage readout',
      'Repairable — serviceable 510 and board assembly',
      'Full temperature control suite',
    ],
    flavour: 'Not applicable — device only',
    nicotine: 'Not applicable',
    puffs: 'Not applicable',
    featured: 1,
    sort: 3,
  },
  {
    slug: 'solstice-mango-ice-60ml',
    name: 'Solstice Mango Ice 60 ml',
    category: 'e-liquids',
    brand: 'solstice-botanics',
    short: 'Alphonso mango with a clean cooling finish, batch-traced and colouring-free.',
    description:
      'Solstice Mango Ice is built on a single-origin Alphonso mango concentrate with a light cooling agent rather than a heavy menthol overlay. The bottle carries a batch number that traces back to the raw botanical source, and the formula is free from colourings and added sweetener.',
    specs: [
      ['Bottle size', '60 ml shortfill'],
      ['VG / PG ratio', '70 / 30'],
      ['Flavour profile', 'Alphonso mango, cooling finish'],
      ['Nicotine', 'Nicotine-free shortfill (shots available in store)'],
      ['Batch tracing', 'Batch number printed on label'],
      ['Additives', 'No colourings, no added sweetener'],
      ['Origin', 'Formulated and bottled in Canada'],
    ],
    features: [
      'Single-origin Alphonso mango concentrate',
      'Batch-traced from botanical source to bottle',
      'No colourings or added sweetener',
      'Child-resistant closure and tamper seal',
      'Suitable for sub-ohm and pod devices',
    ],
    flavour: 'Alphonso mango, light cooling',
    nicotine: 'Nicotine-free shortfill',
    puffs: 'Not applicable',
    featured: 1,
    sort: 4,
  },
  {
    slug: 'halo-blue-razz-8000',
    name: 'Halo Blue Razz 8000',
    category: 'disposable-devices',
    brand: 'aurora-vape-co',
    short: 'An 8,000-puff sealed device with a slim profile and a blue raspberry profile.',
    description:
      'Halo is Aurora\'s slim-format sealed device. The 8,000-puff cell is wrapped in a soft-touch shell with a mesh coil tuned for fruit profiles, and the draw-activated firing means there is nothing to configure.',
    specs: [
      ['Puff rating', 'Up to 8,000 puffs'],
      ['Nicotine strength', '20 mg/ml (2%)'],
      ['Coil', 'Mesh, 1.0 Ω'],
      ['Battery', '650 mAh, rechargeable USB-C'],
      ['E-liquid capacity', '12 ml (sealed)'],
      ['Dimensions', '104 × 24 × 16 mm'],
    ],
    features: [
      'Draw-activated firing',
      'Mesh coil tuned for fruit profiles',
      'USB-C charging port',
      'Soft-touch shell with grip texture',
      'Child-resistant packaging',
    ],
    flavour: 'Blue raspberry, candy finish',
    nicotine: '20 mg/ml',
    puffs: '8,000',
    featured: 0,
    sort: 5,
  },
  {
    slug: 'lumen-pod-system',
    name: 'Lumen Pod System',
    category: 'pod-systems',
    brand: 'kaito-electronics',
    short: 'A single-piece chassis pod system with no visible fasteners and a 2 ml refillable pod.',
    description:
      'Lumen is Kaito\'s minimalist pod system: a unibody aluminium chassis with no visible screws, a 2 ml top-fill pod and a single button that controls power and lock. Internally the device uses the same sealed connector assembly as Kaito\'s industrial sensor range.',
    specs: [
      ['Output', '8 – 18 W'],
      ['Battery', '900 mAh, USB-C'],
      ['Pod capacity', '2 ml, top-fill'],
      ['Coil', '0.9 Ω mesh'],
      ['Chassis', 'Unibody aluminium, anodised'],
      ['Dimensions', '94 × 24 × 14 mm'],
    ],
    features: [
      'Unibody chassis with no visible fasteners',
      'Single-button operation with child lock',
      'Sealed connector assembly',
      'Pod-level window on both sides',
      'Anodised finish in four colourways',
    ],
    flavour: 'Not applicable — refillable device',
    nicotine: 'Refillable',
    puffs: 'Not applicable',
    featured: 0,
    sort: 6,
  },
  {
    slug: 'cirrus-replacement-pods',
    name: 'Cirrus Replacement Pods (3-pack)',
    category: 'coils-and-pods',
    brand: 'aurora-vape-co',
    short: 'Three refillable ceramic pods for the Aurora X kit, in 0.6 Ω and 1.0 Ω variants.',
    description:
      'Genuine replacement pods for the Aurora X pod kit. Each pack contains three individually sealed pods with ceramic cores; the 0.6 Ω variant suits higher-output draws while the 1.0 Ω variant is tuned for mouth-to-lung use.',
    specs: [
      ['Pack size', '3 pods'],
      ['Compatibility', 'Aurora X Pod Kit'],
      ['Coil', 'Ceramic core'],
      ['Resistance', '0.6 Ω or 1.0 Ω'],
      ['Capacity', '2 ml each'],
      ['Filling', 'Top-fill with silicone seal'],
    ],
    features: [
      'Individually sealed genuine pods',
      'Ceramic core reduces dry hits',
      'Two resistance options',
      'Recyclable blister packaging',
      'Batch code for authenticity checks',
    ],
    flavour: 'Not applicable',
    nicotine: 'Not applicable',
    puffs: 'Not applicable',
    featured: 0,
    sort: 7,
  },
  {
    slug: 'vanta-mesh-coils',
    name: 'Vanta Mesh Coils (5-pack)',
    category: 'coils-and-pods',
    brand: 'vanta-works',
    short: 'Five Kanthal mesh coils rated for 40–80 W, with published material declarations.',
    description:
      'Vanta\'s mesh coils are produced in the same Leipzig facility as the Vertex mods and ship with a material declaration card. The 0.2 Ω mesh suits high-output wattage ranges, while the 0.35 Ω variant is tuned for flavour-first builds.',
    specs: [
      ['Pack size', '5 coils'],
      ['Material', 'Kanthal mesh'],
      ['Resistance', '0.2 Ω or 0.35 Ω'],
      ['Wattage range', '40 – 80 W'],
      ['Compatibility', 'Vanta Vertex and 510 mesh tanks'],
      ['Origin', 'Manufactured in Germany'],
    ],
    features: [
      'Material declaration included in every pack',
      'Consistent mesh geometry between batches',
      'Wide wattage range',
      'Designed for repairable hardware',
      'Batch-tested for resistance tolerance',
    ],
    flavour: 'Not applicable',
    nicotine: 'Not applicable',
    puffs: 'Not applicable',
    featured: 0,
    sort: 8,
  },
  {
    slug: 'midnight-orchard-60ml',
    name: 'Midnight Orchard 60 ml',
    category: 'e-liquids',
    brand: 'solstice-botanics',
    short: 'Blackcurrant, orchard apple and a dry anise finish in a 70/30 shortfill.',
    description:
      'Midnight Orchard layers blackcurrant and orchard apple over a dry anise base. Like every Solstice release it is batch-traced, colouring-free and mixed in small runs; the profile is deliberately less sweet than the category norm.',
    specs: [
      ['Bottle size', '60 ml shortfill'],
      ['VG / PG ratio', '70 / 30'],
      ['Flavour profile', 'Blackcurrant, apple, anise'],
      ['Nicotine', 'Nicotine-free shortfill'],
      ['Batch tracing', 'Batch number printed on label'],
      ['Additives', 'No colourings, no added sweetener'],
      ['Origin', 'Formulated and bottled in Canada'],
    ],
    features: [
      'Layered fruit profile with a dry finish',
      'Small-batch production runs',
      'Batch-traced botanical sources',
      'Child-resistant closure and tamper seal',
      'Suitable for sub-ohm devices',
    ],
    flavour: 'Blackcurrant, orchard apple, anise',
    nicotine: 'Nicotine-free shortfill',
    puffs: 'Not applicable',
    featured: 0,
    sort: 9,
  },
  {
    slug: 'eclipse-travel-case',
    name: 'Eclipse Travel Case',
    category: 'accessories',
    brand: 'vanta-works',
    short: 'A hard-shell case with moulded compartments for two devices, pods and a charging cable.',
    description:
      'The Eclipse case is a hard-shell travel organiser with moulded compartments for two devices, a pod wallet, spare coils and a USB-C cable. The exterior is water-resistant 900D fabric over an EVA shell, and the interior lining is wipe-clean.',
    specs: [
      ['Material', '900D fabric over EVA hard shell'],
      ['Compartments', '2 devices, pod wallet, coil slots, cable loop'],
      ['Dimensions', '190 × 120 × 60 mm'],
      ['Closure', 'YKK zip with pull loop'],
      ['Interior', 'Wipe-clean lining'],
      ['Water resistance', 'Exterior water-resistant coating'],
    ],
    features: [
      'Hard shell protects devices in transit',
      'Moulded compartments prevent movement',
      'Cable loop and mesh accessory pocket',
      'Water-resistant exterior',
      'Two-year stitching warranty',
    ],
    flavour: 'Not applicable',
    nicotine: 'Not applicable',
    puffs: 'Not applicable',
    featured: 0,
    sort: 10,
  },
  {
    slug: 'kaito-sakura-pod',
    name: 'Kaito Sakura Pod',
    category: 'pod-systems',
    brand: 'kaito-electronics',
    short: 'A limited sakura-finished pod system with a 2 ml pod and anodised rose-gold chassis.',
    description:
      'Sakura is a seasonal finish on Kaito\'s Lumen platform: the same unibody chassis and sealed connector assembly, anodised in a soft rose-gold with a laser-etched blossom pattern on the reverse. Produced in a single annual run.',
    specs: [
      ['Output', '8 – 18 W'],
      ['Battery', '900 mAh, USB-C'],
      ['Pod capacity', '2 ml, top-fill'],
      ['Coil', '0.9 Ω mesh'],
      ['Chassis', 'Anodised aluminium, rose-gold'],
      ['Edition', 'Annual limited run'],
    ],
    features: [
      'Laser-etched blossom pattern',
      'Limited annual production',
      'Shares Lumen pod ecosystem',
      'Single-button operation with child lock',
      'Presentation box with authenticity card',
    ],
    flavour: 'Not applicable — refillable device',
    nicotine: 'Refillable',
    puffs: 'Not applicable',
    featured: 0,
    sort: 11,
  },
  {
    slug: 'nebula-air-mini',
    name: 'Nebula Air Mini',
    category: 'disposable-devices',
    brand: 'nebula-labs',
    short: 'A pocket-sized 2,000-puff device for occasional adult use, in four flavour profiles.',
    description:
      'Air Mini is the smallest device Nebula makes: 2,000 puffs in a 12 mm profile with a draw-activated mesh coil. It exists for people who want a device for occasional use without maintaining hardware.',
    specs: [
      ['Puff rating', 'Up to 2,000 puffs'],
      ['Nicotine strength', '20 mg/ml (2%)'],
      ['Coil', 'Mesh, 1.2 Ω'],
      ['Battery', '450 mAh, non-rechargeable'],
      ['E-liquid capacity', '4 ml (sealed)'],
      ['Dimensions', '78 × 22 × 12 mm'],
    ],
    features: [
      'Pocket-sized 12 mm profile',
      'Draw-activated mesh coil',
      'Four flavour profiles',
      'Sealed, tamper-evident packaging',
      'Recyclable outer carton',
    ],
    flavour: 'Menthol, mango, blueberry, tobacco',
    nicotine: '20 mg/ml',
    puffs: '2,000',
    featured: 0,
    sort: 12,
  },
];

const STORES: [string, string, string, string, string, string, string, string, number][] = [
  [
    'VAPELAND London — Soho',
    'London',
    'United Kingdom',
    '42 Wardour Street, Soho, London W1D 6QZ',
    '+44 20 7946 0912',
    'soho@vapeland.com',
    'Monday – Saturday: 10:00 – 20:00\nSunday: 12:00 – 18:00',
    '/art/store-london-soho.svg',
    1,
  ],
  [
    'VAPELAND Manchester — Northern Quarter',
    'Manchester',
    'United Kingdom',
    '18 Thomas Street, Northern Quarter, Manchester M4 1DH',
    '+44 161 496 0221',
    'manchester@vapeland.com',
    'Monday – Saturday: 10:00 – 19:00\nSunday: 12:00 – 17:00',
    '/art/store-manchester-northern-quarter.svg',
    2,
  ],
  [
    'VAPELAND Dubai — Marina',
    'Dubai',
    'United Arab Emirates',
    'Marina Walk, Unit 14, Dubai Marina, Dubai',
    '+971 4 555 0182',
    'dubai@vapeland.com',
    'Daily: 11:00 – 23:00',
    '/art/store-dubai-marina.svg',
    3,
  ],
  [
    'VAPELAND Berlin — Mitte',
    'Berlin',
    'Germany',
    'Torstraße 118, 10119 Berlin',
    '+49 30 5557 8120',
    'berlin@vapeland.com',
    'Monday – Saturday: 10:00 – 20:00\nSunday: closed',
    '/art/store-berlin-mitte.svg',
    4,
  ],
  [
    'VAPELAND Toronto — Queen West',
    'Toronto',
    'Canada',
    '478 Queen Street West, Toronto, ON M5V 2B3',
    '+1 416 555 0147',
    'toronto@vapeland.com',
    'Monday – Saturday: 10:00 – 20:00\nSunday: 11:00 – 17:00',
    '/art/store-toronto-queen-west.svg',
    5,
  ],
  [
    'VAPELAND Kuala Lumpur — Bukit Bintang',
    'Kuala Lumpur',
    'Malaysia',
    'Lot 2.14, Pavilion Kuala Lumpur, Bukit Bintang, 55100',
    '+60 3 2110 5588',
    'kualalumpur@vapeland.com',
    'Daily: 10:00 – 22:00',
    '/art/store-kuala-lumpur-bukit-bintang.svg',
    6,
  ],
];

const FAQS: [string, string, string][] = [
  [
    'Does VAPELAND sell products online?',
    'No. This website is an informational catalogue. VAPELAND does not offer online purchasing, carts, checkout or payment processing. Product information is published so that adult customers can research devices before visiting a store, where our staff handle every sale in person and verify age at the counter.',
    'Purchasing',
  ],
  [
    'What is the minimum age to browse this site?',
    'This site is intended for adults of legal vaping age in their jurisdiction — 18 or older in the United Kingdom, the European Union and most other markets, and 21 or older in the United States. An age confirmation notice appears on entry and store staff verify photo ID before any sale.',
    'Age policy',
  ],
  [
    'Are the nicotine strengths on this site accurate?',
    'Yes. Every strength listed is the manufacturer-declared value, and we re-check documentation each time a brand updates a batch. Nicotine is an addictive substance, and we publish strengths plainly so that adult customers can make an informed decision before visiting a store.',
    'Products',
  ],
  [
    'Can you tell me which device is right for me?',
    'We describe specifications and intended use rather than recommending a product. Our in-store specialists can explain the differences between pod systems, disposables and regulated mods, but the decision is always yours. We do not provide medical advice, and we do not claim that any product helps you stop smoking.',
    'Products',
  ],
  [
    'Do you publish ingredient information for e-liquids?',
    'Yes. Each e-liquid entry lists its VG/PG ratio, flavour profile, additive declarations and batch-tracing approach. Solstice Botanics, for example, publishes batch numbers on the label and excludes colourings and added sweeteners. Full manufacturer safety documentation is available in store on request.',
    'Products',
  ],
  [
    'Are replacement pods and coils guaranteed to fit my device?',
    'Each consumable entry lists its compatibility explicitly. We only document consumables we stock in store, and our staff will confirm compatibility against your device before purchase. Using a pod or coil that is not listed for your device can damage it and is not covered by any manufacturer support.',
    'Compatibility',
  ],
  [
    'What warranty support do you offer?',
    'Manufacturer warranties vary by brand: Nebula Labs and Aurora Vape Co. both offer two-year device support, while Vanta Works publishes repairable assemblies for its mods. Keep your in-store receipt — it is the document our staff use to raise a warranty claim on your behalf.',
    'Support',
  ],
  [
    'How do I visit a VAPELAND store?',
    'Our Store Locations page lists every address, phone number and opening hours for each market. No appointment is needed. Some markets require additional age verification or have local restrictions on the products we may display, and our staff will explain the rules that apply in that jurisdiction.',
    'Stores',
  ],
  [
    'Do you work with wholesale partners?',
    'VAPELAND supplies a limited number of licensed specialist retailers in the markets where we operate. Wholesale enquiries are handled through the contact form using the subject "Wholesale", and every application is reviewed for licensing and age-verification standards before approval.',
    'Business',
  ],
  [
    'How is my personal data handled?',
    'We collect only the information you submit through the contact form and the minimum needed to operate the site. Our Privacy Policy sets out the lawful basis, retention periods and your rights. We never sell personal data, and this website does not run advertising trackers.',
    'Privacy',
  ],
];

const PAGES: [string, string, string, string, string, string, string][] = [
  [
    'about',
    'About VAPELAND',
    'A specialist retailer built on documentation, not hype.',
    'VAPELAND opened its first store in Soho in 2019 with a simple premise: adults deserve accurate product information and a specialist to talk to. Today we operate in six cities across four countries, and the premise has not changed.',
    `## Our approach
We publish specifications, material declarations and compatibility notes for every product we stock. Where a manufacturer will not disclose something, we say so rather than filling the gap with marketing language. Our staff are trained on the hardware we sell, not on sales targets.

## What we are not
VAPELAND is not a clinic and we do not make health claims. We do not market to non-smokers, we do not sell to anyone under the legal vaping age, and we do not operate an online shop. This site is a catalogue: it exists so that adult customers can arrive at a store already informed.

## Where we operate
Our stores are in London, Manchester, Dubai, Berlin, Toronto and Kuala Lumpur. Each market has its own regulatory framework, and our local teams operate within it — including restrictions on what may be displayed or sold. If a product cannot be sold in your market, our staff will tell you before you travel.

## The catalogue
Every entry in the catalogue is written and maintained by our product team using manufacturer documentation, with a visible last-updated date on the admin side so that stale information is easy to find and correct.`,
    'About VAPELAND — specialist vapour retail',
    'VAPELAND is an international specialist vape retailer built on accurate product information, documented specifications and in-store expertise across six cities.',
  ],
  [
    'brand-information',
    'Brand Information',
    'The manufacturers we stock, and what each one stands for.',
    'We work with a small number of manufacturers. Each brand in this catalogue has been reviewed for documentation standards, material declarations and after-sales support before we agreed to stock it.',
    `## How we choose brands
A brand enters the catalogue only after we review its technical documentation, safety testing and warranty process. We re-review every brand annually, and we remove products when documentation stops being available.

## Documentation standards
We ask three questions of every manufacturer: can you declare your materials, can you trace your batches, and can you repair rather than replace? Brands that answer all three well earn more shelf space.

## Regional availability
Not every brand is available in every market. Local regulation determines what may be sold and displayed, so the catalogue lists global information while availability is confirmed in store.`,
    'VAPELAND Brand Information — the manufacturers we stock',
    'Read about the manufacturers stocked by VAPELAND, our documentation standards and how we review brands before they enter the catalogue.',
  ],
  [
    'privacy',
    'Privacy Policy',
    'How VAPELAND collects, uses and protects your information.',
    'This policy explains what we collect when you use this website, why we collect it, and the rights you have over it. It applies to vapeland.com and to any VAPELAND-operated store page.',
    `## Information we collect
We collect the details you submit through the contact form: your name, email address, subject and message. We also record a server-side log of page requests for security purposes, which includes IP address and user agent. We do not run advertising trackers and we do not build behavioural profiles.

## How we use it
Contact messages are used solely to respond to your enquiry. Security logs are used to detect abuse and to keep the service available. We do not sell, rent or trade personal data with third parties for marketing purposes.

## Lawful basis
Where you submit an enquiry, we process your data on the basis of legitimate interests in responding to you. Security logging is processed on the basis of legitimate interests in protecting the service. Where local law requires consent, we ask for it explicitly.

## Retention
Contact messages are retained for 24 months from the date of the last reply, after which they are deleted. Security logs are retained for 90 days. Age-verification preferences are stored in your browser, not on our servers.

## Your rights
You may request access to, correction of, or deletion of your personal data at any time by contacting hello@vapeland.com. You may also object to processing or request restriction. We respond to verified requests within 30 days.

## Cookies
This site uses a single first-party cookie for administrator sessions and browser storage for the age confirmation. No third-party cookies are set.`,
    'Privacy Policy — VAPELAND',
    'How VAPELAND collects, uses, retains and protects personal information, including cookies, retention periods and your data rights.',
  ],
  [
    'terms',
    'Terms & Conditions',
    'The terms that apply to your use of this website.',
    'By accessing this website you agree to these terms. If you do not agree, please do not use the site. These terms do not affect any statutory rights you may have.',
    `## Informational purpose
This website is an informational catalogue. No products are offered for sale online, and nothing on this site constitutes an offer to sell. Prices, availability and specifications are confirmed in store and may differ by market.

## Eligibility
You must be of legal vaping age in your jurisdiction to use this site. An age confirmation notice is presented on entry. Providing false information about your age is a breach of these terms.

## Accuracy of information
We take care to keep product information accurate and current, and each entry is maintained by our product team. Specifications are supplied by manufacturers and may change without notice. Where an error is identified, we correct it as soon as reasonably practicable.

## Intellectual property
The VAPELAND name, visual identity and site content are owned by VAPELAND Retail Group or licensed to it. Manufacturer names and marks belong to their respective owners and are used for identification only.

## Health notice
Nicotine is an addictive substance. Vapour products are intended for adult smokers and existing adult nicotine users, not for non-smokers, pregnant or breastfeeding people, or anyone under the legal vaping age. Nothing on this site is medical advice.

## Limitation of liability
To the fullest extent permitted by law, VAPELAND is not liable for indirect or consequential loss arising from use of this website. Nothing in these terms limits liability that cannot be limited by law.

## Governing law
These terms are governed by the laws of England and Wales. Disputes are subject to the exclusive jurisdiction of the courts of England and Wales, without prejudice to consumer rights in your country of residence.`,
    'Terms & Conditions — VAPELAND',
    'The terms governing use of the VAPELAND website, including eligibility, accuracy of information, intellectual property and liability.',
  ],
];

const SECTIONS: [string, string, string, string, number][] = [
  [
    'catalogue-intro',
    'A catalogue, not a shop',
    'Everything we stock, documented properly.',
    'VAPELAND publishes specifications, materials and compatibility notes for every product we carry. There is no cart and no checkout — products are available in store, where our team can answer questions and verify age.',
    1,
  ],
  [
    'standards',
    'The standards behind the shelf',
    'Three questions we ask every manufacturer.',
    'Can you declare your materials, can you trace your batches, and can you repair rather than replace? Brands that answer all three well earn more shelf space at VAPELAND.',
    2,
  ],
  [
    'stores-teaser',
    'Six cities, one standard',
    'Specialists, not sales assistants.',
    'Our store teams are trained on the hardware they sell. Visit us in London, Manchester, Dubai, Berlin, Toronto or Kuala Lumpur.',
    3,
  ],
  [
    'brands-teaser',
    'The makers we work with',
    'A deliberately short list.',
    'We stock a small number of manufacturers, each reviewed annually for documentation and after-sales support.',
    4,
  ],
];

export async function seed(db: DB): Promise<void> {
  const count = async (table: string) =>
    (await db.first<{ c: number }>(`SELECT COUNT(*) as c FROM ${table}`))?.c ?? 0;

  // Settings: fill in any missing keys so new keys appear without wiping edits.
  for (const [key, value] of Object.entries(SETTINGS_DEFAULTS)) {
    await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  }

  if ((await count('categories')) === 0) {
    for (const [slug, name, description, sort] of CATEGORIES) {
      await db.run(
        'INSERT INTO categories (slug, name, description, sort_order) VALUES (?, ?, ?, ?)',
        [slug, name, description, sort],
      );
    }
  }

  if ((await count('brands')) === 0) {
    for (const [slug, name, tagline, country, founded, description, story, image, sort] of BRANDS) {
      await db.run(
        `INSERT INTO brands (slug, name, tagline, country, founded_year, description, story, image_url, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [slug, name, tagline, country, founded, description, story, image, sort],
      );
    }
  }

  if ((await count('products')) === 0) {
    const categories = await db.all<{ id: number; slug: string }>('SELECT id, slug FROM categories');
    const brands = await db.all<{ id: number; slug: string }>('SELECT id, slug FROM brands');
    const catId = (slug: string) => categories.find((c) => c.slug === slug)?.id ?? null;
    const brandId = (slug: string) => brands.find((b) => b.slug === slug)?.id ?? null;

    for (const product of PRODUCTS) {
      await db.run(
        `INSERT INTO products
          (slug, name, category_id, brand_id, short_description, description, specs, features,
           flavor_notes, nicotine_strength, puff_count, image_url, gallery, status, featured, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.slug,
          product.name,
          catId(product.category),
          brandId(product.brand),
          product.short,
          product.description,
          JSON.stringify(product.specs.map(([label, value]) => ({ label, value }))),
          JSON.stringify(product.features),
          product.flavour,
          product.nicotine,
          product.puffs,
          `/art/product-${product.slug}.svg`,
          JSON.stringify([]),
          product.status ?? 'published',
          product.featured,
          product.sort,
        ],
      );
    }
  }

  if ((await count('banners')) === 0) {
    const banners: [string, string, string, string, string, string, number][] = [
      [
        'New for 2026',
        'The new standard in vapour retail',
        'Documented hardware, specialist staff and a catalogue you can actually read. Available in store across six cities.',
        'Explore the catalogue',
        '/products',
        '/art/banner-1.svg',
        1,
      ],
      [
        'Curated devices',
        'Twelve products. No filler.',
        'Every device in the VAPELAND catalogue has been reviewed for documentation, materials and after-sales support.',
        'Browse by category',
        '/products',
        '/art/banner-2.svg',
        2,
      ],
      [
        'In-store expertise',
        'Talk to someone who knows the hardware',
        'Our teams are trained on the devices they sell — no scripts, no sales targets, no guesswork.',
        'Find a store',
        '/stores',
        '/art/banner-3.svg',
        3,
      ],
    ];
    for (const [eyebrow, title, subtitle, cta, url, image, sort] of banners) {
      await db.run(
        `INSERT INTO banners (eyebrow, title, subtitle, cta_label, cta_url, image_url, active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [eyebrow, title, subtitle, cta, url, image, sort],
      );
    }
  }

  if ((await count('sections')) === 0) {
    for (const [key, title, subtitle, body, sort] of SECTIONS) {
      await db.run(
        'INSERT INTO sections (key, title, subtitle, body, active, sort_order) VALUES (?, ?, ?, ?, 1, ?)',
        [key, title, subtitle, body, sort],
      );
    }
  }

  if ((await count('faqs')) === 0) {
    let sort = 1;
    for (const [question, answer, category] of FAQS) {
      await db.run(
        'INSERT INTO faqs (question, answer, category, active, sort_order) VALUES (?, ?, ?, 1, ?)',
        [question, answer, category, sort++],
      );
    }
  }

  if ((await count('stores')) === 0) {
    for (const [name, city, country, address, phone, email, hours, image, sort] of STORES) {
      await db.run(
        `INSERT INTO stores (name, city, country, address, phone, email, hours, map_url, image_url, active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [name, city, country, address, phone, email, hours, '', image, sort],
      );
    }
  }

  if ((await count('pages')) === 0) {
    for (const [slug, title, tagline, lead, body, metaTitle, metaDescription] of PAGES) {
      await db.run(
        `INSERT INTO pages (slug, title, intro, body, meta_title, meta_description)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [slug, title, tagline, `${lead}\n\n${body}`, metaTitle, metaDescription],
      );
    }
  }

  if ((await count('users')) === 0) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@vapeland.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'VapelandAdmin2026!';
    const editorEmail = process.env.EDITOR_EMAIL || 'editor@vapeland.com';
    const editorPassword = process.env.EDITOR_PASSWORD || 'VapelandEditor2026!';

    await db.run(
      'INSERT INTO users (email, name, password_hash, role, active) VALUES (?, ?, ?, ?, 1)',
      [adminEmail.toLowerCase(), 'VAPELAND Administrator', await hashPassword(adminPassword), 'admin'],
    );
    await db.run(
      'INSERT INTO users (email, name, password_hash, role, active) VALUES (?, ?, ?, ?, 1)',
      [editorEmail.toLowerCase(), 'Content Editor', await hashPassword(editorPassword), 'editor'],
    );
  }
}
