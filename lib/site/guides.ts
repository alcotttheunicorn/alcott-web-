// Shipping guides: plain-English articles that answer common shipping
// questions. General information only; never quote prices or promise transit
// times here (those come from a quote).

import type { Faq } from '@/lib/site/content'

export type GuideSection = { heading: string; paragraphs?: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } }

export type Guide = {
  slug: string
  title: string
  description: string
  summary: string
  minutes: number
  updated: string
  sections: GuideSection[]
  faqs: Faq[]
  services: string[]
}

export const GUIDES: Guide[] = [
  {
    slug: 'volumetric-weight',
    title: 'How to calculate volumetric (dimensional) weight',
    description: 'What volumetric weight is, the formulas couriers and airlines use, worked examples, and how to lower the chargeable weight of your shipment.',
    summary: 'Why a big, light box can cost more than a small, heavy one, and how to work out what you will be charged for.',
    minutes: 5,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'What volumetric weight is',
        paragraphs: [
          'Aircraft and vans run out of space before they run out of weight capacity. So carriers charge on whichever is higher: the actual weight of your package, or a weight worked out from its size. That size-based figure is the volumetric (or dimensional) weight, and the higher of the two is the chargeable weight.',
        ],
      },
      {
        heading: 'The formulas',
        paragraphs: ['Measure the length, width and height of the packed box at its widest points, in centimetres, then divide by the carrier\'s factor:'],
        table: {
          head: ['Service', 'Formula', 'Result'],
          rows: [
            ['Express parcels (most couriers)', 'L × W × H (cm) ÷ 5000', 'kg'],
            ['Air freight (most airlines)', 'L × W × H (cm) ÷ 6000', 'kg'],
            ['Sea freight LCL', 'L × W × H (m) = cubic metres (CBM)', '1 CBM is charged like 1,000 kg'],
          ],
        },
      },
      {
        heading: 'Worked example',
        paragraphs: [
          'A box measures 60 × 40 × 40 cm and weighs 12 kg. For express: 60 × 40 × 40 = 96,000, divided by 5000 = 19.2 kg. The volumetric weight (19.2 kg) is higher than the actual weight (12 kg), so you pay for 19.2 kg, usually rounded up to the next half kilo.',
          'The same box by air freight: 96,000 ÷ 6000 = 16 kg, so the chargeable weight is 16 kg.',
        ],
      },
      {
        heading: 'How to reduce your chargeable weight',
        list: [
          'Use the smallest strong box that fits, and cut down boxes that are too tall.',
          'Remove empty space and use light padding such as air pillows rather than extra cardboard.',
          'Combine several small parcels into one well-packed box.',
          'Vacuum-pack clothing and soft items.',
          'For big, light cargo, compare express with air freight, and consider sea freight if time allows.',
        ],
      },
    ],
    faqs: [
      { q: 'Do I measure the box or the items inside?', a: 'The packed box, at its widest points, including any bulges.' },
      { q: 'Does Alcott\'s rate calculator use volumetric weight?', a: 'Yes. Enter the dimensions and it works out the chargeable weight for you before showing the price.' },
    ],
    services: ['international-shipping', 'air-freight'],
  },
  {
    slug: 'air-freight-vs-sea-freight',
    title: 'Air freight vs sea freight: which should you choose?',
    description: 'Compare air and sea freight on speed, cost, cargo size and risk, and learn when express or road freight is the better option.',
    summary: 'A simple way to decide between flying and shipping your cargo, and when express or road makes more sense.',
    minutes: 6,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'The short answer',
        paragraphs: [
          'Air is fast and costs more per kilo. Sea is slow and costs much less per kilo, especially for heavy or bulky cargo. Most decisions come down to how soon you need the goods, how big and heavy they are, and what they are worth.',
        ],
      },
      {
        heading: 'Side by side',
        table: {
          head: ['', 'Air freight', 'Sea freight'],
          rows: [
            ['Speed', 'Days', 'Weeks'],
            ['Cost per kg', 'Higher', 'Much lower'],
            ['Best for', 'Urgent, high-value, small to medium cargo', 'Heavy, bulky, low-value-per-kg cargo'],
            ['Size limits', 'Limited by aircraft doors and floor loading', 'Containers, flat racks and breakbulk for very large items'],
            ['Charged on', 'Chargeable weight (actual or volumetric)', 'Volume (CBM) for LCL, per container for FCL'],
          ],
        },
      },
      {
        heading: 'Choose air freight when',
        list: ['The goods are needed urgently (spare parts, replacement stock, samples).', 'The cargo is valuable compared with its weight (electronics, medical supplies, documents).', 'The shipment is small enough that the price difference is modest.'],
      },
      {
        heading: 'Choose sea freight when',
        list: ['You are moving heavy or bulky goods such as machinery, building materials or furniture.', 'You can plan ahead and the extra weeks do not matter.', 'You are shipping a vehicle (RoRo or in a container).', 'You fill most of a container, or can share one (LCL).'],
      },
      {
        heading: 'What about express and road?',
        paragraphs: [
          'For parcels and documents up to a few tens of kilos, door-to-door express is usually simplest: one price covers collection, flight, customs paperwork and delivery. For goods moving overland, within a country or between neighbouring countries, road freight is often the cheapest and most flexible choice, and it is also how most air and sea shipments reach the door.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I split a shipment between air and sea?', a: 'Yes. Many importers fly the urgent part and send the rest by sea. We can quote both.' },
      { q: 'How do I get an exact comparison?', a: 'Send us the origin, destination, weight, dimensions and contents and we will quote air and sea side by side, with estimated transit times.' },
    ],
    services: ['air-freight', 'sea-freight', 'road-freight'],
  },
  {
    slug: 'fcl-vs-lcl',
    title: 'FCL vs LCL: full container or shared container?',
    description: 'The difference between full container load (FCL) and less than container load (LCL) sea freight, container sizes, and how to decide which is cheaper for you.',
    summary: 'When it pays to book a whole container, and when sharing one makes more sense.',
    minutes: 5,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'What the terms mean',
        paragraphs: [
          'FCL (full container load) means you book a whole container, whether you fill it or not. LCL (less than container load) means your cargo shares a container with other shippers\' goods, and you pay for the space you use, measured in cubic metres (CBM).',
        ],
      },
      {
        heading: 'Common container sizes',
        table: {
          head: ['Container', 'Approximate usable volume', 'Typical use'],
          rows: [
            ['20ft standard', 'About 33 CBM', 'Heavy goods, machinery, smaller loads'],
            ['40ft standard', 'About 67 CBM', 'Larger volumes of general cargo'],
            ['40ft high cube', 'About 76 CBM', 'Light, bulky goods that need extra height'],
          ],
        },
        paragraphs: ['Weight limits apply too, and the practical load is usually less than the full volume because of packing.'],
      },
      {
        heading: 'How to decide',
        list: [
          'Small loads (a few CBM): LCL is almost always cheaper.',
          'Medium loads: compare an LCL quote with the cost of a 20ft container. Past a certain volume, FCL becomes cheaper per CBM.',
          'Fragile or high-value goods: FCL means the container is sealed at origin and opened only at destination, with less handling.',
          'Speed: FCL often moves faster because LCL cargo waits to be consolidated and is unpacked at a warehouse on arrival.',
        ],
      },
    ],
    faqs: [
      { q: 'How is LCL charged?', a: 'By volume (CBM) or weight, whichever is greater, with 1 CBM treated as 1,000 kg. Port and handling charges are added at each end.' },
      { q: 'Can Alcott consolidate goods from several suppliers?', a: 'Yes. Send us the suppliers\' details and we can collect, consolidate and ship them together.' },
    ],
    services: ['sea-freight', 'customs-clearance'],
  },
  {
    slug: 'incoterms-explained',
    title: 'Incoterms explained: EXW, FOB, CIF, DAP, DDP and more',
    description: 'A plain-English guide to Incoterms 2020: who pays for freight, insurance and duty, and where risk passes from seller to buyer.',
    summary: 'The three-letter terms on your invoice decide who pays for what. Here is what each one means.',
    minutes: 7,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'What Incoterms are',
        paragraphs: [
          'Incoterms are standard trade terms published by the International Chamber of Commerce. The current version is Incoterms 2020. Each term tells the buyer and seller who arranges and pays for transport, insurance and customs, and the point at which risk passes from the seller to the buyer.',
        ],
      },
      {
        heading: 'The most common terms',
        table: {
          head: ['Term', 'Seller delivers / risk passes', 'Buyer pays for'],
          rows: [
            ['EXW (Ex Works)', 'At the seller\'s premises', 'Everything: collection, export clearance, freight, import, delivery'],
            ['FCA (Free Carrier)', 'To the buyer\'s carrier at a named place', 'Main freight onwards'],
            ['FOB (Free On Board, sea only)', 'Loaded on the vessel at the port of origin', 'Sea freight, insurance, import and delivery'],
            ['CFR (Cost and Freight, sea only)', 'On board at origin (seller pays freight)', 'Insurance, import and delivery'],
            ['CIF (Cost, Insurance and Freight, sea only)', 'On board at origin (seller pays freight and minimum insurance)', 'Import and delivery'],
            ['CPT / CIP', 'To the first carrier (seller pays carriage, and insurance for CIP)', 'Import and delivery'],
            ['DAP (Delivered at Place)', 'At the named destination, ready to unload', 'Import duty, taxes and clearance'],
            ['DDP (Delivered Duty Paid)', 'At the destination, duty paid', 'Nothing beyond unloading'],
          ],
        },
      },
      {
        heading: 'Which term should you use?',
        list: [
          'If you want control over freight costs and timing, buy on EXW or FCA and let your forwarder arrange the rest.',
          'If your supplier can get good freight rates, CFR/CIF or CPT/CIP keeps it simple, but check who handles charges at the destination port.',
          'If you want a delivered price with no surprises, ask for DAP or DDP. With DDP the seller must be able to pay duty in your country.',
          'Always name the place after the term, for example "FOB Shanghai" or "DAP Lagos warehouse".',
        ],
      },
    ],
    faqs: [
      { q: 'Does FOB include delivery to my door?', a: 'No. With FOB, the buyer pays sea freight, insurance, destination charges, import duty and delivery.' },
      { q: 'Can Alcott handle a shipment bought on EXW terms?', a: 'Yes. We can collect from the supplier, clear export, ship, clear import and deliver to your door.' },
    ],
    services: ['air-freight', 'sea-freight', 'customs-clearance'],
  },
  {
    slug: 'shipping-documents-checklist',
    title: 'International shipping documents: a checklist',
    description: 'The documents you need to ship goods abroad: commercial invoice, packing list, air waybill or bill of lading, certificate of origin and more.',
    summary: 'Have these ready before you ship and customs goes far more smoothly at both ends.',
    minutes: 5,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Needed for almost every shipment',
        list: [
          'Commercial invoice: what the goods are, their value, currency, HS codes if known, Incoterm, and the seller and buyer details. Customs uses it to assess duty.',
          'Packing list: how many packages, what is in each, and their weights and dimensions.',
          'Transport document: an air waybill (AWB) for air freight, a bill of lading (B/L) for sea freight, or a CMR consignment note for road. We issue or obtain this for you.',
        ],
      },
      {
        heading: 'Often needed',
        list: [
          'Certificate of origin: proves where the goods were made, and may lower duty under trade agreements.',
          'Import permits or licences: for controlled goods such as medicines, food, chemicals and some electronics.',
          'Export declaration: filed at origin, usually by the forwarder.',
          'Safety data sheet (SDS): for chemicals, batteries and other dangerous goods.',
          'Insurance certificate: if the goods are insured in transit.',
        ],
      },
      {
        heading: 'Importing into Nigeria',
        paragraphs: [
          'For goods imported into Nigeria for commercial use, the importer usually needs Form M registered through an authorised bank before shipping, and the goods are assessed for duty using a PAAR (Pre-Arrival Assessment Report). See our guide to Form M and PAAR.',
        ],
      },
      {
        heading: 'Tips',
        list: ['Describe goods clearly ("men\'s cotton T-shirts", not "clothes").', 'Make sure the invoice value matches what was paid.', 'Keep names and addresses identical on every document.'],
      },
    ],
    faqs: [
      { q: 'Do I need a commercial invoice for gifts?', a: 'Usually yes, often called a proforma invoice, stating that the goods are a gift and their value.' },
      { q: 'Who prepares the air waybill or bill of lading?', a: 'We do, as your forwarder, from the details on your invoice and packing list.' },
    ],
    services: ['customs-clearance', 'air-freight', 'sea-freight'],
  },
  {
    slug: 'form-m-and-paar-nigeria',
    title: 'Form M and PAAR explained: importing into Nigeria',
    description: 'What Form M and the PAAR are, when you need them, how the process works and what to prepare when importing goods into Nigeria.',
    summary: 'The two documents at the heart of importing into Nigeria, in plain English.',
    minutes: 6,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Form M',
        paragraphs: [
          'Form M is the mandatory import declaration for goods coming into Nigeria for commercial purposes. The importer applies through an authorised dealer bank on the Nigeria Trade Single Window. It records what is being imported, its value, the supplier and how it will be paid for. It should be in place before the goods are shipped.',
        ],
      },
      {
        heading: 'PAAR (Pre-Arrival Assessment Report)',
        paragraphs: [
          'Once Form M is approved and the shipping documents are available, Nigeria Customs Service issues a PAAR. It sets out the customs classification (HS code) and value of the goods and is the basis for working out import duty and other charges. Clearance at the port or airport is processed against it.',
        ],
      },
      {
        heading: 'What you will need',
        list: [
          'Proforma invoice from the supplier (for Form M), then the final commercial invoice',
          'Packing list',
          'Bill of lading or air waybill',
          'Product details, and any permits or certificates for regulated goods',
          'Your business registration and tax details',
        ],
      },
      {
        heading: 'How the process usually runs',
        list: [
          'Agree the order and get a proforma invoice.',
          'Apply for Form M through your bank.',
          'Ship the goods once Form M is approved.',
          'Submit the final documents and obtain the PAAR.',
          'Pay duty and charges, complete any inspection, and the goods are released for delivery.',
        ],
      },
      {
        heading: 'How Alcott helps',
        paragraphs: [
          'We guide you through Form M with your bank, prepare and check the documents, estimate duty and charges before the goods arrive, and handle clearance and delivery.',
        ],
      },
    ],
    faqs: [
      { q: 'Do personal effects need Form M?', a: 'Rules differ for personal and commercial goods. Tell us what you are importing and we will advise.' },
      { q: 'Can I ship before Form M is approved?', a: 'It is risky. Goods that arrive without the right Form M can face delays and extra costs, so we recommend getting it approved first.' },
    ],
    services: ['customs-clearance', 'sea-freight', 'air-freight'],
  },
  {
    slug: 'how-to-pack-for-shipping',
    title: 'How to pack parcels for international shipping',
    description: 'Step-by-step packing tips to protect your items in transit, avoid damage claims and keep the chargeable weight down.',
    summary: 'Good packing protects your goods and can lower your shipping cost.',
    minutes: 4,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Choose the right box',
        list: ['Use a new, strong double-wall box. Old boxes lose much of their strength.', 'Pick a size that leaves about 5 cm on each side for padding, and no more.', 'Use one larger box rather than taping several together.'],
      },
      {
        heading: 'Protect the contents',
        list: [
          'Wrap each item separately and keep items apart so they cannot rub or knock.',
          'Fill gaps so nothing moves when you shake the box.',
          'Put liquids in sealed containers inside a plastic bag.',
          'Pack heavy items at the bottom and light items on top.',
          'Pack electronics in their original box where possible, and declare any lithium batteries.',
        ],
      },
      {
        heading: 'Seal and label',
        list: [
          'Seal every seam with strong packing tape using the H method (along the middle and both edges).',
          'Remove or cover old labels and barcodes.',
          'Put the shipping label on the largest flat surface, and a copy of the address inside the box.',
        ],
      },
      {
        heading: 'Food and perishables',
        paragraphs: ['Food should be dry, sealed in its original or vacuum packaging and clearly labelled. Many countries restrict certain foods, so check with us before you pack.'],
      },
    ],
    faqs: [
      { q: 'Can Alcott pack for me?', a: 'Yes. Ask us when you book and we can arrange packing for you.' },
    ],
    services: ['international-shipping', 'last-mile-delivery'],
  },
  {
    slug: 'how-to-ship-a-car',
    title: 'How to ship a car internationally: RoRo or container',
    description: 'Compare roll-on/roll-off (RoRo) and container shipping for cars, the documents you need, and how to prepare your vehicle for shipping.',
    summary: 'The two ways to ship a vehicle overseas, and what you need to do before it goes.',
    minutes: 6,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'RoRo or container?',
        table: {
          head: ['', 'RoRo (roll-on/roll-off)', 'Container'],
          rows: [
            ['How it works', 'The car is driven onto a specialist vessel', 'The car is loaded and secured inside a container'],
            ['Cost', 'Usually lower for one running car', 'Higher for one car, can be shared between cars'],
            ['Protection', 'Car is inside the vessel but not enclosed individually', 'Enclosed and sealed'],
            ['Personal items', 'Generally not allowed in the car', 'Sometimes possible, check first'],
            ['Non-running cars', 'Often not accepted', 'Possible with loading equipment'],
          ],
        },
      },
      {
        heading: 'Documents you will usually need',
        list: ['Proof of ownership (title or registration document)', 'Purchase invoice or bill of sale', 'A copy of the owner\'s ID', 'Export documents from the country of origin', 'Import documents and duty payment at destination'],
      },
      {
        heading: 'Preparing the car',
        list: ['Clean the car inside and out, as some countries inspect for soil.', 'Leave about a quarter tank of fuel or less.', 'Remove personal belongings and accessories.', 'Note and photograph any existing damage.', 'Hand over a full set of keys.'],
      },
      {
        heading: 'Duty and age limits',
        paragraphs: ['Import duty on vehicles can be significant and depends on the country, vehicle type, value and age. Some countries restrict older vehicles. Ask us for an estimate before you buy.'],
      },
    ],
    faqs: [
      { q: 'Can you collect a car from a dealer or auction?', a: 'Yes. Send us the location and vehicle details and we will arrange collection, shipping and clearance.' },
    ],
    services: ['sea-freight', 'customs-clearance'],
  },
  {
    slug: 'what-is-door-to-door-shipping',
    title: 'What is door-to-door shipping, and what does it include?',
    description: 'What door-to-door shipping covers compared with port-to-port and airport-to-airport, and the questions to ask before you book.',
    summary: 'One price from the sender\'s door to the receiver\'s door. Here is what that should cover.',
    minutes: 4,
    updated: '2026-12-28',
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'Door-to-door shipping means one company takes responsibility for the whole journey: collection from the sender, the main transport by express, air, sea or road, customs at both ends, and delivery to the receiver. You deal with one contact and one tracking number.',
        ],
      },
      {
        heading: 'Door to door vs port to port',
        table: {
          head: ['Service', 'What is included'],
          rows: [
            ['Door to door', 'Collection, export clearance, main freight, import clearance, delivery'],
            ['Door to port / airport', 'Collection to arrival at the destination port or airport'],
            ['Port to port / airport to airport', 'The main freight leg only'],
          ],
        },
      },
      {
        heading: 'Questions to ask before you book',
        list: [
          'Are import duty and taxes included, or paid separately? (DDP or DAP)',
          'Are destination port, terminal and handling charges included?',
          'Is insurance included, and up to what value?',
          'How will I track the shipment?',
          'What happens if the receiver is not available?',
        ],
      },
    ],
    faqs: [
      { q: 'Does Alcott offer door-to-door shipping worldwide?', a: 'Yes. We coordinate door-to-door shipping between almost any two countries, by express, air, sea or road.' },
    ],
    services: ['international-shipping', 'air-freight', 'sea-freight', 'road-freight'],
  },
]
