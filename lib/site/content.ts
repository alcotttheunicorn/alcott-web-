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
export const FACEBOOK = 'https://www.facebook.com/alcottlogistics/'
export const LINKEDIN = 'https://ng.linkedin.com/company/alcott-courier-and-logistics-limited'
export const GOOGLE_PLACE_ID = 'ChIJV13eCH-MOxARwtD7vXUGEEA'
/** Opens Google's "write a review" box for Alcott's Business Profile. */
export const GOOGLE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`
export const GOOGLE_MAPS_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`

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
    name: 'Express and parcel shipping',
    short: 'Door-to-door express parcels and documents between almost any two countries.',
    title: 'Worldwide express and parcel shipping, door to door',
    description: 'Send express parcels and documents door to door between almost any two countries. Instant rates, online booking, customs paperwork and tracking with Alcott.',
    intro: 'Book a parcel online in minutes, from anywhere to anywhere. We arrange collection at origin, the customs paperwork and delivery to the door at destination, with tracking at every step.',
    points: [
      { title: 'Instant rates', text: 'Enter the pick-up and delivery addresses and the weight to see your price before you book.' },
      { title: 'Any origin, any destination', text: 'Collection and delivery worldwide through express carriers and our partner network.' },
      { title: 'One tracking number', text: 'Follow your parcel from collection to delivery on alcott.com.ng and in the Alcott app.' },
      { title: 'Customs handled', text: 'We prepare the export and import paperwork and tell you about any duty or tax before the parcel moves.' },
    ],
    forWho: ['Families sending items to relatives abroad', 'Students and travellers', 'Online sellers shipping orders to customers worldwide', 'Businesses sending documents and samples'],
    steps: ['Get a rate and book online', 'Pack your items (we can help)', 'We collect or you drop off', 'Track it to the door'],
    faqs: [
      { q: 'Which countries can you ship between?', a: 'Almost any. Collection and delivery are arranged through express carriers and our partners around the world. Enter the addresses to check.' },
      { q: 'How is the price worked out?', a: 'By the chargeable weight (the higher of the actual weight and the volume weight), the route and the type of item. The rate calculator shows the price before you book.' },
      { q: 'Do I pay duty at the destination?', a: 'Some countries charge duty or tax on arrival depending on the item and value. We tell you what to expect when you book.' },
    ],
    quoteMessage: 'Hello Alcott, I would like a quote to ship a parcel.',
  },
  {
    slug: 'air-freight',
    name: 'Air freight',
    short: 'Fast cargo by air between airports worldwide, door to door.',
    title: 'Worldwide air freight forwarding, door to door',
    description: 'Air freight for urgent, high-value and time-sensitive cargo between Europe, the Americas, Asia, the Middle East and Africa. Collection, airline booking, customs and delivery by Alcott.',
    intro: 'When it has to arrive quickly, air freight is the answer. We collect from the shipper, book space with the airline, prepare the air waybill and paperwork, clear customs at both ends and deliver to the door.',
    points: [
      { title: 'Door to door', text: 'Collection, airline booking, export and import customs clearance and delivery, handled as one job.' },
      { title: 'Global agent network', text: 'Partners at origin and destination airports collect, consolidate and deliver for us.' },
      { title: 'Clear quotes', text: 'Every quote shows the chargeable weight and the charges, so you can compare before you commit.' },
      { title: 'Tracked end to end', text: 'Your shipment is tracked from collection to delivery under one Alcott tracking number.' },
    ],
    forWho: ['Importers of spare parts, medical and electronic goods', 'Exporters of samples and finished goods', 'Businesses replacing urgent stock', 'Anyone who needs cargo faster than sea freight'],
    steps: ['Send us the origin, destination, weight, dimensions and contents', 'Get a quote and approve it', 'We collect and book the airline', 'Customs clearance and delivery to the door'],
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
    short: 'Full containers, shared containers and vehicles by sea, port to port or door to door.',
    title: 'Worldwide sea freight: FCL, LCL and RoRo',
    description: 'Ocean freight for full containers (FCL), shared containers (LCL) and vehicles (RoRo) between ports worldwide. Booking, documents, customs clearance and delivery by Alcott.',
    intro: 'For heavy or bulky cargo where cost matters more than speed, sea freight is the economical choice. We book the shipping line, manage the documents, clear the cargo and deliver it from the port to the door.',
    points: [
      { title: 'FCL and LCL', text: 'Book a whole 20ft or 40ft container, or share space in a consolidated container for smaller loads.' },
      { title: 'Vehicles by RoRo', text: 'Cars and other vehicles shipped roll-on/roll-off or in containers.' },
      { title: 'Documents and clearance', text: 'Bills of lading, export and import declarations (including Form M and PAAR for Nigeria) and duty assessment.' },
      { title: 'Door delivery', text: 'Haulage from the port to the warehouse, site or home at destination.' },
    ],
    forWho: ['Importers of machinery, building materials and stock', 'People shipping cars', 'Businesses relocating equipment', 'Exporters of agricultural and finished goods'],
    steps: ['Tell us the cargo, volume and route', 'Get a quote for FCL, LCL or RoRo', 'We book the line and manage documents', 'Clearance and delivery to the door'],
    faqs: [
      { q: 'Should I choose FCL or LCL?', a: 'If your cargo fills most of a container, or you want it sealed from origin, FCL usually makes sense. For smaller loads, LCL lets you pay only for the space you use.' },
      { q: 'Which ports do you ship between?', a: 'Main ports worldwide. Tell us the origin and destination and we will quote the best routing.' },
      { q: 'Can you ship my car?', a: 'Yes. Send us the make, model, year, pick-up location and destination and we will quote RoRo or container shipping, plus clearance.' },
    ],
    quoteMessage: 'Hello Alcott, I need a sea freight quote.',
  },
  {
    slug: 'road-freight',
    name: 'Road freight',
    short: 'Trucking within and across borders: full loads, part loads and pallets.',
    title: 'Road freight and cross-border trucking',
    description: 'Road freight for full truckloads, part loads and pallets, within a country or across borders, including collection to port or airport and final delivery. Arranged by Alcott.',
    intro: 'Road is often the simplest way to move goods over land, from one city to another or between neighbouring countries. We arrange the truck, the border paperwork and delivery, and connect road legs with air and sea freight.',
    points: [
      { title: 'Full and part loads', text: 'A whole truck for big consignments, or shared space for pallets and smaller loads.' },
      { title: 'Cross-border', text: 'Transit and customs documents for moving goods between neighbouring countries.' },
      { title: 'First and last leg', text: 'Haulage from the factory to the port or airport, and from arrival to the final door.' },
      { title: 'One booking', text: 'Road legs combined with air or sea freight under one quote and one tracking number.' },
    ],
    forWho: ['Manufacturers and distributors', 'Importers moving containers inland', 'Exporters sending goods to neighbouring countries', 'Businesses relocating stock or equipment'],
    steps: ['Tell us the pick-up and delivery points, weight and volume', 'Get a quote for a full or part load', 'We book the truck and the paperwork', 'Collection and delivery'],
    faqs: [
      { q: 'Can you combine road with air or sea freight?', a: 'Yes. Most door-to-door shipments use road for the first and last legs. We quote and manage the whole journey.' },
      { q: 'What details do you need?', a: 'Pick-up and delivery addresses, weight, volume or pallet count, what the goods are and when they must arrive.' },
    ],
    quoteMessage: 'Hello Alcott, I need a road freight quote.',
  },
  {
    slug: 'project-cargo',
    name: 'Project and heavy cargo',
    short: 'Out-of-gauge, breakbulk and heavy equipment, planned end to end.',
    title: 'Project cargo, out-of-gauge and breakbulk shipping worldwide',
    description: 'Heavy-lift, out-of-gauge (OOG) and breakbulk shipping for machinery, generators, vehicles and industrial equipment worldwide. Planned and managed by Alcott from factory to site.',
    intro: 'Some cargo does not fit in a standard container. We plan oversized and heavy shipments from the factory to the site, anywhere in the world: the right equipment, the right vessel, aircraft or truck, the permits and the escorts.',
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
    short: 'Export and import clearance at origin and destination, with duty estimated up front.',
    title: 'Customs clearance and brokerage, at origin and destination',
    description: 'Export and import customs clearance at airports, seaports and borders through Alcott and our partners worldwide, including Form M and PAAR in Nigeria. Know your duty before you ship.',
    intro: 'Every international shipment has to clear customs twice: on the way out and on the way in. We prepare the paperwork, estimate duty and charges up front, and get your goods released at both ends.',
    points: [
      { title: 'Duty estimate first', text: 'We estimate duty and charges from the HS code and value before the goods arrive, so there are no surprises.' },
      { title: 'Documents handled', text: 'Commercial invoice, packing list, export declarations, certificates and import documents such as Form M and PAAR in Nigeria.' },
      { title: 'Airports, seaports and borders', text: 'Clearance through our own team in Lagos and partners at origin and destination worldwide.' },
      { title: 'Delivery after release', text: 'Once released, we deliver the goods to the door.' },
    ],
    forWho: ['Importers and exporters', 'Manufacturers moving raw materials and parts', 'Individuals receiving personal effects', 'Businesses already using another forwarder'],
    steps: ['Send us the invoice, packing list and shipping document', 'We estimate duty and charges', 'We file and clear with customs', 'Release and delivery'],
    faqs: [
      { q: 'How is import duty worked out?', a: 'Customs uses the HS code of the goods and their value (often including freight and insurance) to apply duty and taxes. We estimate this for you before clearance.' },
      { q: 'Can you clear goods shipped by another company?', a: 'Yes. Send us the air waybill or bill of lading and the invoice, and we will arrange clearance and delivery.' },
    ],
    quoteMessage: 'Hello Alcott, I need help with customs clearance.',
  },
  {
    slug: 'last-mile-delivery',
    name: 'Last-mile delivery',
    short: 'Final delivery to the door at destination, with our own riders in Lagos.',
    title: 'Last-mile delivery to the door',
    description: 'Final delivery to homes and businesses at destination through Alcott partners worldwide, and by Alcott riders in Lagos. Book, pay and track every delivery online.',
    intro: 'The last mile is the part your customer sees. Our partners deliver to the door at destination around the world, and in Lagos our own riders collect and deliver. Every delivery is tracked.',
    points: [
      { title: 'Worldwide final delivery', text: 'Partners and carriers deliver to homes and businesses at destination.' },
      { title: 'Alcott riders in Lagos', text: 'Same-city collections and deliveries for parcels, documents and online orders.' },
      { title: 'Tracked', text: 'Every delivery is tracked, so you and your customer know where it is and when it arrived.' },
      { title: 'Business accounts', text: 'Regular senders can book in bulk and pay from a wallet.' },
    ],
    forWho: ['Online stores and social media sellers', 'Businesses delivering to customers', 'Individuals sending items across town'],
    steps: ['Book online with pick-up and delivery addresses', 'The item is collected', 'Track it', 'Delivered to the door'],
    faqs: [
      { q: 'Where do you deliver?', a: 'Door delivery is arranged worldwide through our partners. In Lagos, Alcott riders handle collections and deliveries.' },
      { q: 'Can I book many deliveries at once?', a: 'Yes. Business customers can book several deliveries and pay from their Alcott wallet. Contact us to set up a business account.' },
    ],
    quoteMessage: 'Hello Alcott, I would like to book a delivery.',
  },
  {
    slug: 'business-logistics',
    name: 'Logistics for business',
    short: 'Regular imports, exports and deliveries for companies and online sellers.',
    title: 'Logistics for businesses and online sellers',
    description: 'A logistics partner for businesses worldwide: regular imports and exports by express, air, sea and road, customs and customer deliveries, managed from one Alcott account.',
    intro: 'Hand your shipping to one team. Whether you import stock every month, export to customers abroad or deliver orders to your customers, we coordinate the logistics so you can focus on selling.',
    points: [
      { title: 'One account', text: 'Book, pay and track parcels, freight and deliveries from one Alcott account.' },
      { title: 'Wallet payments', text: 'Top up once and pay for shipments as you go, with receipts for your records.' },
      { title: 'A dedicated contact', text: 'A named Alcott contact for quotes, bookings and problems.' },
      { title: 'Every mode', text: 'Express, air, sea and road freight, customs clearance and delivery, end to end.' },
    ],
    forWho: ['Importers and distributors', 'E-commerce and social sellers', 'Exporters', 'Companies with regular document and sample shipments'],
    steps: ['Tell us what you ship, where and how often', 'We agree rates and a process', 'Book online or through your contact', 'Track everything in one place'],
    faqs: [
      { q: 'Do you offer business rates?', a: 'Yes. Tell us what you ship and how often and we will propose rates for your routes.' },
    ],
    quoteMessage: 'Hello Alcott, I would like to discuss logistics for my business.',
  },
]

/** Link to the quote form with the service picked for a service page. */
export function quoteHrefForService(slug: string) {
  const map: Record<string, string> = { 'air-freight': 'air', 'sea-freight': 'sea', 'road-freight': 'road', 'international-shipping': 'express' }
  return `/quote?service=${map[slug] ?? 'unsure'}`
}

export type Lane = {
  slug: string
  from: string
  to: string
  direction: 'import' | 'export' | 'cross'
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
    { name: 'Express parcels', text: `Door-to-door express parcels and documents from ${from} to any address in Nigeria, with tracking.` },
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
      { name: 'Express parcels', text: `Door-to-door express parcels and documents from Nigeria to ${to} with instant rates online.` },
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

function crossLane(slug: string, from: string, to: string, flag: string, extra: { intro: string; popular: string[]; tips: string[]; faqs?: Faq[] }): Lane {
  return {
    slug,
    from,
    to,
    direction: 'cross',
    flag,
    title: `Shipping from ${from} to ${to}`,
    description: `Door-to-door shipping from ${from} to ${to} by express, air freight, sea freight and road. Collection, export and US import clearance and delivery, coordinated by Alcott.`,
    intro: extra.intro,
    modes: [
      { name: 'Express parcels', text: `Door-to-door express parcels and documents from ${from} to any address in ${to}.` },
      { name: 'Air freight', text: `Cargo flown from European airports to ${to}, cleared and delivered to the door.` },
      { name: 'Sea freight', text: `Full and shared containers from European ports to ${to} ports, with clearance and haulage.` },
      { name: 'Road legs', text: 'Collection by truck across Europe to the port or airport, and trucking to the final door.' },
    ],
    popular: extra.popular,
    tips: extra.tips,
    faqs: [
      { q: `How long does shipping from ${from} to ${to} take?`, a: 'Express and air are quickest, sea takes longer. Your quote includes an estimated transit time for your shipment.' },
      { q: `Will duty or tax be charged in ${to}?`, a: 'It depends on the goods, their value and origin. We tell you what to expect before you ship.' },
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
  crossLane('europe-to-usa', 'Europe', 'the USA', '🇪🇺', {
    intro: 'Ship from anywhere in Europe to anywhere in the USA with one company. Our partners collect across Europe, we arrange the express, air, sea or road legs and US customs clearance, and deliver to the door.',
    popular: ['Machinery and spare parts', 'Medical and laboratory supplies', 'Fashion, leather and luxury goods', 'Commercial samples and documents', 'E-commerce stock'],
    tips: [
      'Have a commercial invoice with a clear description, value and country of origin for each item.',
      'US Customs needs the receiver\'s details, and some goods need extra filings or permits (food, medical devices, chemicals). Tell us what you are shipping.',
      'For goods for resale, decide who pays US duty and fees (DAP or DDP) before you ship.',
    ],
    faqs: [{ q: 'Can you collect from several European suppliers?', a: 'Yes. We can collect from suppliers in different countries, consolidate the goods and ship them to the USA together.' }],
  }),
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
  '/quote',
  '/terms',
  '/policies',
]

/** Link to the quote form with a route's origin and destination filled in. */
export function quoteHrefForLane(lane: Lane) {
  const strip = (s: string) => s.replace(/^the /, '')
  return `/quote?from=${encodeURIComponent(strip(lane.from))}&to=${encodeURIComponent(strip(lane.to))}`
}

/** Short label for a route, e.g. "UK to Nigeria" or "Nigeria to the USA". */
export function routeLabel(lane: Lane) {
  const strip = (s: string) => s.replace(/^the /, '')
  return `${strip(lane.from)} to ${strip(lane.to)}`
}
