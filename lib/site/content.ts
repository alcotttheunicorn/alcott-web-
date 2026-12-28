// Content for the public marketing pages: services, shipping routes and the
// company details used in page metadata and structured data (JSON-LD).
// Keep claims general: prices and transit times always come from a quote.

export const SITE_URL = 'https://www.alcott.com.ng'
export const SITE_NAME = 'Alcott Logistics'
export const LEGAL_NAME = 'Alcott Courier and Logistics Limited'
export const PHONE = '+234 906 000 7571'
export const PHONE_E164 = '+2349060007571'
export const EMAIL = 'info@alcott.com.ng'
export const WHATSAPP = '2349060007571'
export const INSTAGRAM = 'https://www.instagram.com/alcottlogistics'

export const HEAD_OFFICE = {
  name: 'Head office',
  street: 'Suite 13, Departure Hall, Mobolaji Johnson Train Station, Alagomeji',
  locality: 'Yaba',
  region: 'Lagos',
  country: 'NG',
}

export const OFFICES = [
  {
    name: 'Head office, Yaba',
    lines: ['Suite 13, Departure Hall', 'Mobolaji Johnson Train Station', 'Alagomeji, Yaba, Lagos'],
    note: 'Bookings, drop-offs and customer service.',
  },
  {
    name: 'Airport office, MMA2',
    lines: ['Murtala Muhammed Airport Terminal 2 (MMA2)', 'Ikeja, Lagos'],
    note: 'Pick-up point for outbound air shipments.',
  },
]

export function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`
}

export type Faq = { q: string; a: string }

export type Service = {
  slug: string
  name: string
  short: string
  title: string
  description: string
  intro: string
  points: { title: string; text: string }[]
  forWho: string[]
  steps: string[]
  faqs: Faq[]
  quoteMessage: string
}

export const SERVICES: Service[] = [
  {
    slug: 'international-shipping',
    name: 'International parcel shipping',
    short: 'Door-to-door parcels and documents between Nigeria and the rest of the world.',
    title: 'International parcel shipping to and from Nigeria',
    description: 'Send parcels and documents from Nigeria abroad, or bring them in from overseas, door to door. Instant rates, online booking and live tracking with Alcott.',
    intro: 'Book a parcel online in minutes. We collect it, handle the paperwork and customs, and deliver it to the door, with tracking at every step.',
    points: [
      { title: 'Instant rates', text: 'Enter the pick-up and delivery addresses and the weight to see your price before you book.' },
      { title: 'Pick-up or drop-off', text: 'We collect from your address, or you drop off at our Yaba office.' },
      { title: 'One tracking number', text: 'Follow your parcel from collection to delivery on alcott.com.ng and in the Alcott app.' },
      { title: 'Customs handled', text: 'We prepare the export and import paperwork and tell you about any duty before the parcel moves.' },
    ],
    forWho: ['Families sending items to relatives abroad', 'Students and travellers', 'Online sellers shipping orders', 'Businesses sending documents and samples'],
    steps: ['Get a rate and book online', 'Pack your items (we can help)', 'We collect or you drop off', 'Track it to delivery'],
    faqs: [
      { q: 'How is the price worked out?', a: 'By the chargeable weight (the higher of the actual weight and the volume weight), the route and the type of item. The rate calculator shows the price before you book.' },
      { q: 'Can I ship foodstuff?', a: 'Many dry, sealed and labelled foods can travel, but every destination has its own rules. Send us the list of items and we will confirm before you ship.' },
      { q: 'Do I pay duty at the destination?', a: 'Some countries charge duty or tax on arrival depending on the item and value. We tell you what to expect when you book.' },
    ],
    quoteMessage: 'Hello Alcott, I would like a quote to ship a parcel.',
  },
  {
    slug: 'air-freight',
    name: 'Air freight',
    short: 'Fast cargo by air for urgent and high-value goods, to and from Lagos.',
    title: 'Air freight forwarding to and from Lagos',
    description: 'Air freight for urgent, high-value and time-sensitive cargo between Lagos and Europe, the Americas, Asia and Africa. Airline booking, customs and delivery by Alcott.',
    intro: 'When it has to arrive quickly, air freight is the answer. We book space with the airlines, prepare the air waybill and paperwork, clear customs and deliver to your door or warehouse.',
    points: [
      { title: 'Airport to door', text: 'Collection from the shipper, airline booking, customs clearance and delivery, handled as one job.' },
      { title: 'Global agent network', text: 'Partners at origin and destination airports collect, consolidate and deliver for us.' },
      { title: 'Clear quotes', text: 'Every quote shows the chargeable weight and the charges, so you can compare before you commit.' },
      { title: 'Tracked end to end', text: 'Your shipment is tracked from collection to delivery under one Alcott tracking number.' },
    ],
    forWho: ['Importers of spare parts, medical and electronic goods', 'Exporters of samples and finished goods', 'Businesses replacing urgent stock', 'Anyone who needs cargo faster than sea freight'],
    steps: ['Send us the origin, destination, weight, dimensions and contents', 'Get a quote and approve it', 'We collect and book the airline', 'Customs clearance and delivery'],
    faqs: [
      { q: 'What details do you need for an air freight quote?', a: 'Pick-up and delivery addresses, number of pieces, weight, dimensions of each piece and what the goods are. An invoice and packing list help too.' },
      { q: 'What is chargeable weight?', a: 'Airlines charge on the higher of the actual weight and the volume weight (length × width × height in cm ÷ 6000 for most airlines).' },
      { q: 'Can you handle dangerous goods?', a: 'Some dangerous goods can fly with the right packing and documents. Tell us what the goods are and we will confirm.' },
    ],
    quoteMessage: 'Hello Alcott, I need an air freight quote.',
  },
  {
    slug: 'sea-freight',
    name: 'Sea freight',
    short: 'Full containers, shared containers and vehicles by sea, at lower cost.',
    title: 'Sea freight to and from Nigeria: FCL, LCL and RoRo',
    description: 'Ocean freight for full containers (FCL), shared containers (LCL) and vehicles (RoRo) into and out of Lagos ports. Booking, documentation, clearance and delivery by Alcott.',
    intro: 'For heavy or bulky cargo where cost matters more than speed, sea freight is the economical choice. We book the shipping line, manage the documents and clear the cargo at the port.',
    points: [
      { title: 'FCL and LCL', text: 'Book a whole 20ft or 40ft container, or share space in a consolidated container for smaller loads.' },
      { title: 'Vehicles by RoRo', text: 'Cars and other vehicles shipped roll-on/roll-off or in containers.' },
      { title: 'Port clearance', text: 'We handle the bill of lading, Form M and PAAR process, duty assessment and terminal charges.' },
      { title: 'Delivery inland', text: 'Haulage from the port to your warehouse, site or home anywhere in Nigeria.' },
    ],
    forWho: ['Importers of machinery, building materials and stock', 'People importing cars', 'Businesses relocating equipment', 'Exporters of agricultural and finished goods'],
    steps: ['Tell us the cargo, volume and route', 'Get a quote for FCL, LCL or RoRo', 'We book the line and manage documents', 'Clearance at the port and delivery'],
    faqs: [
      { q: 'Should I choose FCL or LCL?', a: 'If your cargo fills most of a container, or you want it sealed from origin, FCL usually makes sense. For smaller loads, LCL lets you pay only for the space you use.' },
      { q: 'What is Form M and PAAR?', a: 'Form M is the import declaration registered with an authorised bank before goods are shipped to Nigeria. PAAR is the customs document that sets out how the goods will be assessed for duty. We guide you through both.' },
      { q: 'Can you ship my car to Nigeria?', a: 'Yes. Send us the make, model, year and pick-up location and we will quote RoRo or container shipping, plus clearance.' },
    ],
    quoteMessage: 'Hello Alcott, I need a sea freight quote.',
  },
  {
    slug: 'project-cargo',
    name: 'Project and heavy cargo',
    short: 'Out-of-gauge, breakbulk and heavy equipment, planned end to end.',
    title: 'Project cargo, out-of-gauge and breakbulk shipping',
    description: 'Heavy-lift, out-of-gauge (OOG) and breakbulk shipping for machinery, generators, vehicles and industrial equipment into and out of Nigeria. Planned and managed by Alcott.',
    intro: 'Some cargo does not fit in a standard container. We plan oversized and heavy shipments from the factory to the site: the right equipment, the right vessel or aircraft, the permits and the escorts.',
    points: [
      { title: 'Out-of-gauge cargo', text: 'Flat racks, open tops and breakbulk vessels for cargo that is too long, wide or tall for a box.' },
      { title: 'Heavy equipment', text: 'Generators, transformers, plant machinery and vehicles moved with the right lifting and lashing.' },
      { title: 'Route planning', text: 'Load calculations, route surveys and permits planned before anything moves.' },
      { title: 'One point of contact', text: 'A single Alcott contact for the whole move, from origin to final placement.' },
    ],
    forWho: ['Oil, gas and energy projects', 'Construction and manufacturing companies', 'Equipment suppliers and dealers', 'Engineering and EPC contractors'],
    steps: ['Share drawings, dimensions and weights', 'We plan the route and equipment', 'Agree the quote and timeline', 'We manage the move to site'],
    faqs: [
      { q: 'What counts as out-of-gauge (OOG)?', a: 'Cargo that exceeds the inside dimensions of a standard container, so it travels on a flat rack, open top or as breakbulk.' },
      { q: 'What information do you need?', a: 'Dimensions and weight of each piece, lifting points if known, pick-up and delivery locations and the date it must arrive.' },
    ],
    quoteMessage: 'Hello Alcott, I need a quote for project / heavy cargo.',
  },
  {
    slug: 'customs-clearance',
    name: 'Customs clearance',
    short: 'Duty assessment, documents and clearance at Lagos airport and seaports.',
    title: 'Customs clearance in Lagos: airport and seaports',
    description: 'Customs clearance at Murtala Muhammed Airport and Lagos ports: Form M, PAAR, duty assessment, inspections and release. Know your duty before you ship with Alcott.',
    intro: 'Clearing goods through Nigerian customs takes the right documents and experience. We prepare the paperwork, estimate your duty and charges up front, and get your goods released.',
    points: [
      { title: 'Duty estimate first', text: 'We estimate duty and charges from the HS code and value before the goods arrive, so there are no surprises.' },
      { title: 'Documents handled', text: 'Form M, PAAR, commercial invoice, packing list and the other documents customs asks for.' },
      { title: 'Airport and seaport', text: 'Clearance at MMA cargo terminals and the Lagos seaports.' },
      { title: 'Delivery after release', text: 'Once released, we deliver the goods to your address.' },
    ],
    forWho: ['Importers bringing in goods for resale', 'Manufacturers importing raw materials and parts', 'Individuals receiving personal effects', 'Businesses already using another forwarder abroad'],
    steps: ['Send us the invoice, packing list and shipping document', 'We estimate duty and charges', 'We file and clear with customs', 'Release and delivery'],
    faqs: [
      { q: 'How is import duty worked out?', a: 'Customs uses the HS code of the goods and their value (usually including freight and insurance) to apply duty and other levies. We estimate this for you before clearance.' },
      { q: 'Can you clear goods shipped by another company?', a: 'Yes. Send us the air waybill or bill of lading and the invoice, and we will handle clearance and delivery.' },
    ],
    quoteMessage: 'Hello Alcott, I need help with customs clearance.',
  },
  {
    slug: 'last-mile-delivery',
    name: 'Last-mile delivery',
    short: 'Deliveries across Lagos, with other Nigerian cities on request.',
    title: 'Last-mile delivery in Lagos and Nigeria',
    description: 'Delivery within Lagos by Alcott riders, with delivery to other Nigerian cities on request. Book, pay and track every delivery online.',
    intro: 'From our hub to the customer\'s door. Alcott riders deliver across Lagos, and we can arrange delivery to other cities in Nigeria. Every delivery is tracked.',
    points: [
      { title: 'Lagos delivery', text: 'Riders across Lagos for parcels, documents and online orders.' },
      { title: 'Other cities', text: 'Delivery to other states can be arranged. Ask us for a price.' },
      { title: 'Tracked', text: 'Every delivery is tracked, so you and your customer know where it is and when it arrived.' },
      { title: 'Business accounts', text: 'Regular senders can book in bulk and pay from a wallet.' },
    ],
    forWho: ['Online stores and social media sellers', 'Businesses delivering to customers', 'Individuals sending items across town'],
    steps: ['Book online with pick-up and delivery addresses', 'A rider collects the item', 'Track it', 'Delivered to the door'],
    faqs: [
      { q: 'Do you deliver outside Lagos?', a: 'It can be arranged. Send us the pick-up and delivery addresses and we will give you a price.' },
      { q: 'Can I book many deliveries at once?', a: 'Yes. Business customers can book several deliveries and pay from their Alcott wallet. Contact us to set up a business account.' },
    ],
    quoteMessage: 'Hello Alcott, I would like to book a delivery.',
  },
  {
    slug: 'business-logistics',
    name: 'Logistics for business',
    short: 'Regular shipping, imports and deliveries for companies and online sellers.',
    title: 'Logistics for businesses and online sellers in Nigeria',
    description: 'A logistics partner for Nigerian businesses: regular imports and exports, freight, customs and customer deliveries, managed from one account with Alcott.',
    intro: 'Hand your shipping to one team. Whether you import stock every month, export to customers abroad or deliver orders across Lagos, we handle the logistics so you can focus on selling.',
    points: [
      { title: 'One account', text: 'Book, pay and track parcels, freight and deliveries from one Alcott account.' },
      { title: 'Wallet payments', text: 'Top up once and pay for shipments as you go, with receipts for your records.' },
      { title: 'A dedicated contact', text: 'A named Alcott contact for quotes, bookings and problems.' },
      { title: 'Imports and exports', text: 'Freight, customs clearance and delivery, end to end.' },
    ],
    forWho: ['Importers and distributors', 'E-commerce and social sellers', 'Exporters', 'Companies with regular document and sample shipments'],
    steps: ['Tell us what you ship and how often', 'We agree rates and a process', 'Book online or through your contact', 'Track everything in one place'],
    faqs: [
      { q: 'Do you offer business rates?', a: 'Yes. Tell us what you ship and how often and we will propose rates for your lanes.' },
    ],
    quoteMessage: 'Hello Alcott, I would like to discuss logistics for my business.',
  },
]

export type Lane = {
  slug: string
  from: string
  to: string
  direction: 'import' | 'export'
  flag: string
  title: string
  description: string
  intro: string
  modes: { name: string; text: string }[]
  popular: string[]
  tips: string[]
  faqs: Faq[]
}

function importLane(slug: string, from: string, flag: string, extra: { popular: string[]; tips?: string[]; sea?: boolean; faqs?: Faq[] }): Lane {
  const modes = [
    { name: 'Parcels and documents', text: `Door-to-door parcels from ${from} to any address in Nigeria, with tracking.` },
    { name: 'Air freight', text: `Cargo flown from ${from} to Lagos, cleared by us and delivered.` },
  ]
  if (extra.sea !== false) modes.push({ name: 'Sea freight', text: `Full and shared containers from ${from} to Lagos ports, plus clearance and haulage.` })
  modes.push({ name: 'Shop & Ship', text: `Buy from online stores in ${from} and we bring it home to Nigeria.` })
  return {
    slug,
    from,
    to: 'Nigeria',
    direction: 'import',
    flag,
    title: `Shipping from ${from} to Nigeria`,
    description: `Ship parcels and cargo from ${from} to Lagos and anywhere in Nigeria. Air freight, sea freight, customs clearance and delivery by Alcott. Get a quote today.`,
    intro: `Bring parcels, goods and cargo from ${from} to Nigeria with one company. Our partners collect in ${from}, we handle the freight and Nigerian customs, and deliver to the door.`,
    modes,
    popular: extra.popular,
    tips: extra.tips ?? [
      'Ask the seller for a commercial invoice showing what the goods are and what they cost.',
      'Have the delivery address and phone number in Nigeria ready.',
      'For goods for resale, Form M may be needed before shipping. We will tell you.',
    ],
    faqs: [
      { q: `How long does shipping from ${from} to Nigeria take?`, a: 'It depends on the service. Air is quicker than sea. Your quote includes an estimated transit time for your shipment.' },
      { q: 'Will I pay customs duty in Nigeria?', a: 'Duty depends on what the goods are and their value. We estimate duty and charges for you before the goods arrive.' },
      ...(extra.faqs ?? []),
    ],
  }
}

function exportLane(slug: string, to: string, flag: string, extra: { popular: string[]; tips?: string[]; faqs?: Faq[] }): Lane {
  return {
    slug,
    from: 'Nigeria',
    to,
    direction: 'export',
    flag,
    title: `Shipping from Nigeria to ${to}`,
    description: `Send parcels, foodstuff and cargo from Lagos and Nigeria to ${to}. Door-to-door delivery, export paperwork and tracking by Alcott. Check rates online.`,
    intro: `Send parcels to family, customers or your business in ${to}. We collect anywhere in Lagos, prepare the export paperwork and deliver to the door in ${to}, with tracking all the way.`,
    modes: [
      { name: 'Parcels and documents', text: `Door-to-door parcels from Nigeria to ${to} with instant rates online.` },
      { name: 'Air freight', text: `Larger shipments flown from Lagos to ${to}, booked and documented by us.` },
      { name: 'Sea freight', text: `Containers and bulky cargo from Lagos ports to ${to}.` },
    ],
    popular: extra.popular,
    tips: extra.tips ?? [
      'List every item with its value. It speeds up customs at the destination.',
      `Foodstuff must be dry, sealed and labelled. Some items are restricted in ${to}, so check with us first.`,
      'Pack firmly in a strong box. We can pack for you at our office.',
    ],
    faqs: [
      { q: `How much does it cost to ship from Nigeria to ${to}?`, a: 'The price depends on the chargeable weight and the service. Use the rate calculator for an instant parcel price, or ask us for a freight quote.' },
      { q: `Can I send foodstuff to ${to}?`, a: `Many dry, sealed and labelled foods can be sent, but ${to} restricts some items. Send us the list and we will confirm before you ship.` },
      ...(extra.faqs ?? []),
    ],
  }
}

export const LANES: Lane[] = [
  importLane('uk-to-nigeria', 'the UK', '🇬🇧', { popular: ['Clothing and shoes', 'Electronics and phones', 'Car parts', 'Cosmetics', 'Personal effects'] }),
  importLane('usa-to-nigeria', 'the USA', '🇺🇸', { popular: ['Online orders from US stores', 'Laptops and phones', 'Car parts', 'Medical supplies', 'Personal effects'] }),
  importLane('china-to-nigeria', 'China', '🇨🇳', {
    popular: ['Stock for resale', 'Machinery and parts', 'Electronics', 'Building materials', 'Vehicles'],
    tips: [
      'Ask the supplier for a proforma invoice and packing list early.',
      'For goods for resale, register Form M before the goods are shipped. We can guide you.',
      'Shared containers (LCL) can cut costs for smaller orders.',
    ],
    faqs: [{ q: 'Can you collect from my supplier in China?', a: 'Yes. Send us the supplier\'s details and we will arrange collection, consolidation and shipping to Nigeria.' }],
  }),
  importLane('canada-to-nigeria', 'Canada', '🇨🇦', { popular: ['Personal effects', 'Clothing', 'Electronics', 'Gifts for family'] }),
  importLane('italy-to-nigeria', 'Italy', '🇮🇹', { popular: ['Medical and surgical supplies', 'Glass and industrial goods', 'Fashion and leather', 'Machinery parts'] }),
  importLane('netherlands-to-nigeria', 'the Netherlands', '🇳🇱', { popular: ['Industrial parts', 'Agricultural equipment', 'Electronics', 'Personal effects'] }),
  exportLane('nigeria-to-uk', 'the UK', '🇬🇧', { popular: ['Foodstuff', 'Clothing and fabrics', 'Documents', 'Hair and beauty products', 'Gifts'] }),
  exportLane('nigeria-to-usa', 'the USA', '🇺🇸', { popular: ['Foodstuff', 'Documents', 'Fabrics and clothing', 'Art and crafts'] }),
  exportLane('nigeria-to-canada', 'Canada', '🇨🇦', { popular: ['Foodstuff', 'Documents', 'Clothing', 'Gifts for family'] }),
  exportLane('nigeria-to-europe', 'Europe', '🇪🇺', { popular: ['Parcels to Germany, France, Italy, Poland and more', 'Documents', 'Clothing', 'Commercial samples'] }),
]

export const PUBLIC_PATHS = [
  '/',
  '/services',
  ...SERVICES.map((s) => `/services/${s.slug}`),
  '/ship',
  ...LANES.map((l) => `/ship/${l.slug}`),
  '/shop-and-ship',
  '/search',
  '/help',
  '/about',
  '/contact',
  '/terms',
  '/policies',
]

/** Short label for a route, e.g. "UK to Nigeria" or "Nigeria to the USA". */
export function routeLabel(lane: Lane) {
  const strip = (s: string) => s.replace(/^the /, '')
  return lane.direction === 'import' ? `${strip(lane.from)} to Nigeria` : `Nigeria to ${strip(lane.to)}`
}
