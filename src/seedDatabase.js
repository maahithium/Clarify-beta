import {
  collection,
  getDocs,
  addDoc,
  doc,
  setDoc,
  query,
  limit,
} from "firebase/firestore";

const MATERIALS = [
  { slug: "pet-plastic",   name: "PET Plastic",    description: "Clear plastic bottles and trays" },
  { slug: "hdpe-plastic",  name: "HDPE Plastic",   description: "Milk bottles, detergent bottles" },
  { slug: "pp-plastic",    name: "PP Plastic",     description: "Yoghurt pots, bottle caps" },
  { slug: "ps-plastic",    name: "PS Plastic",     description: "Foam packaging" },
  { slug: "ldpe-plastic",  name: "LDPE Plastic",   description: "Plastic bags and film" },
  { slug: "mixed-plastic", name: "Mixed Plastic",  description: "Multi-layer packaging" },
  { slug: "aluminium",     name: "Aluminium",      description: "Cans and foil" },
  { slug: "steel",         name: "Steel",          description: "Tins and cans" },
  { slug: "cardboard",     name: "Cardboard",      description: "Boxes and packaging" },
  { slug: "paper",         name: "Paper",          description: "Newspapers and envelopes" },
  { slug: "glass",         name: "Glass",          description: "Bottles and jars" },
  { slug: "tetrapak",      name: "Tetra Pak",      description: "Juice and milk cartons" },
  { slug: "compostable",   name: "Compostable",    description: "Home compostable packaging" },
  { slug: "polystyrene",   name: "Polystyrene",    description: "Foam cups and packaging" },
  { slug: "wax-paper",     name: "Wax Paper",      description: "Wax-coated paper" },
];

const RECYCLING_RULES = [
  {
    materialSlug: "pet-plastic",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.95,
    notes: "Widely accepted kerbside",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "hdpe-plastic",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.95,
    notes: "Milk bottles, detergent bottles",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "pp-plastic",
    regionCode: "GB",
    status: "CHECK_LOCALLY",
    confidence: 0.70,
    notes: "Accepted by many but not all councils",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "ps-plastic",
    regionCode: "GB",
    status: "GENERAL_WASTE",
    confidence: 0.90,
    notes: "Not accepted kerbside in the UK",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "ldpe-plastic",
    regionCode: "GB",
    status: "CHECK_LOCALLY",
    confidence: 0.65,
    notes: "Plastic bags — supermarket drop-off only in most areas",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "mixed-plastic",
    regionCode: "GB",
    status: "GENERAL_WASTE",
    confidence: 0.80,
    notes: "Multi-layer packaging not recyclable kerbside",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "aluminium",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.98,
    notes: "Cans and foil — widely accepted",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "steel",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.97,
    notes: "Tins and cans — widely accepted",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "cardboard",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.97,
    notes: "Flatten and remove tape",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "paper",
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.96,
    notes: "Remove plastic windows from envelopes",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "glass",
    regionCode: "GB",
    status: "CHECK_LOCALLY",
    confidence: 0.85,
    notes: "Bottle banks or kerbside depending on council",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "tetrapak",
    regionCode: "GB",
    status: "CHECK_LOCALLY",
    confidence: 0.70,
    notes: "Accepted by around half of UK councils",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "compostable",
    regionCode: "GB",
    status: "GENERAL_WASTE",
    confidence: 0.80,
    notes: "Home compostable packaging cannot go in food waste bins in most areas",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "polystyrene",
    regionCode: "GB",
    status: "GENERAL_WASTE",
    confidence: 0.95,
    notes: "Not accepted kerbside",
    sourceUrl: "https://www.recyclenow.com",
  },
  {
    materialSlug: "wax-paper",
    regionCode: "GB",
    status: "GENERAL_WASTE",
    confidence: 0.90,
    notes: "Wax coating prevents recycling",
    sourceUrl: "https://www.recyclenow.com",
  },
];

const PRODUCTS = [
  {
    name: "Coca-Cola 500ml Bottle",
    brand: "Coca-Cola",
    category: "Food & Drink",
    barcode: "5449000000996",
    components: [
      { name: "Bottle body", materialSlug: "pet-plastic",  prepNote: "Rinse and squash before recycling", sortOrder: 1 },
      { name: "Cap",         materialSlug: "pp-plastic",   prepNote: "Remove cap before recycling",       sortOrder: 2 },
      { name: "Label",       materialSlug: "ldpe-plastic", prepNote: "Remove label before recycling",     sortOrder: 3 },
    ],
  },
  {
    name: "Heinz Baked Beans 415g",
    brand: "Heinz",
    category: "Food & Drink",
    barcode: "5000157024876",
    components: [
      { name: "Tin",         materialSlug: "steel",  prepNote: "Rinse the tin",                          sortOrder: 1 },
      { name: "Lid",         materialSlug: "steel",  prepNote: "Leave attached or recycle separately",   sortOrder: 2 },
      { name: "Paper label", materialSlug: "paper",  prepNote: "Remove before recycling tin",            sortOrder: 3 },
    ],
  },
  {
    name: "Fairy Original Washing Up Liquid 433ml",
    brand: "Fairy",
    category: "Household Cleaning",
    barcode: "8001841446745",
    components: [
      { name: "Bottle", materialSlug: "hdpe-plastic", prepNote: "Rinse bottle", sortOrder: 1 },
      { name: "Cap",    materialSlug: "pp-plastic",   prepNote: null,           sortOrder: 2 },
    ],
  },
  {
    name: "Kellogg's Corn Flakes 500g",
    brand: "Kellogg's",
    category: "Food & Drink",
    barcode: "5010029209338",
    components: [
      { name: "Outer box", materialSlug: "cardboard",   prepNote: "Flatten and remove inner bag",          sortOrder: 1 },
      { name: "Inner bag", materialSlug: "ldpe-plastic", prepNote: "Supermarket plastic bag drop-off only", sortOrder: 2 },
    ],
  },
  {
    name: "Tropicana Orange Juice 1L",
    brand: "Tropicana",
    category: "Food & Drink",
    barcode: "0048500204283",
    components: [
      { name: "Carton", materialSlug: "tetrapak",   prepNote: "Rinse and flatten", sortOrder: 1 },
      { name: "Cap",    materialSlug: "pp-plastic", prepNote: null,                sortOrder: 2 },
    ],
  },
  {
    name: "Walkers Ready Salted Crisps 32.5g",
    brand: "Walkers",
    category: "Food & Drink",
    barcode: "5000168002048",
    components: [
      { name: "Crisp bag", materialSlug: "mixed-plastic", prepNote: "Supermarket soft-plastic recycling drop-off", sortOrder: 1 },
    ],
  },
  {
    name: "Cadbury Dairy Milk 95g",
    brand: "Cadbury",
    category: "Food & Drink",
    barcode: "7622210113344",
    components: [
      { name: "Outer wrapper",  materialSlug: "mixed-plastic", prepNote: "Soft-plastic drop-off at supermarket",       sortOrder: 1 },
      { name: "Inner foil wrap", materialSlug: "aluminium",    prepNote: "Rinse and scrunch into a ball before recycling", sortOrder: 2 },
    ],
  },
  {
    name: "Cravendale Whole Milk 2L",
    brand: "Cravendale",
    category: "Food & Drink",
    barcode: "5000152990047",
    components: [
      { name: "Bottle",  materialSlug: "hdpe-plastic", prepNote: "Rinse bottle", sortOrder: 1 },
      { name: "Cap",     materialSlug: "hdpe-plastic", prepNote: "Leave cap on",  sortOrder: 2 },
    ],
  },
  {
    name: "Persil Non-Bio Washing Powder 2.4kg",
    brand: "Persil",
    category: "Household Cleaning",
    barcode: "8710537100005",
    components: [
      { name: "Box",   materialSlug: "cardboard",    prepNote: "Flatten box", sortOrder: 1 },
      { name: "Liner", materialSlug: "ldpe-plastic", prepNote: "Soft-plastic drop-off", sortOrder: 2 },
      { name: "Scoop", materialSlug: "pp-plastic",   prepNote: "Check locally for acceptance", sortOrder: 3 },
    ],
  },
  {
    name: "Head & Shoulders Classic Clean Shampoo 400ml",
    brand: "Head & Shoulders",
    category: "Personal Care",
    barcode: "4015600018740",
    components: [
      { name: "Bottle", materialSlug: "hdpe-plastic", prepNote: "Rinse bottle before recycling", sortOrder: 1 },
      { name: "Cap",    materialSlug: "pp-plastic",   prepNote: "Leave cap on if possible",       sortOrder: 2 },
    ],
  },
  {
    name: "Pringles Original 165g",
    brand: "Pringles",
    category: "Food & Drink",
    barcode: "5053990103812",
    components: [
      { name: "Composite tube body", materialSlug: "mixed-plastic", prepNote: "Tube is not recyclable — general waste", sortOrder: 1 },
      { name: "Plastic lid",         materialSlug: "ldpe-plastic",  prepNote: "Soft-plastic drop-off",                 sortOrder: 2 },
      { name: "Foil base",           materialSlug: "aluminium",     prepNote: "Not recyclable — general waste",        sortOrder: 3 },
    ],
  },
  {
    name: "Müller Corner Strawberry Yoghurt 150g",
    brand: "Müller",
    category: "Food & Drink",
    barcode: "5010228002025",
    components: [
      { name: "Pot",       materialSlug: "pp-plastic", prepNote: "Rinse pot before recycling", sortOrder: 1 },
      { name: "Foil lid",  materialSlug: "aluminium",  prepNote: "Scrunch foil into a ball",   sortOrder: 2 },
    ],
  },
  {
    name: "Andrex Classic Clean Toilet Rolls 9 Pack",
    brand: "Andrex",
    category: "Household Cleaning",
    barcode: "5054200009405",
    components: [
      { name: "Plastic outer wrap", materialSlug: "ldpe-plastic", prepNote: "Soft-plastic drop-off at supermarket", sortOrder: 1 },
      { name: "Cardboard tubes",    materialSlug: "cardboard",    prepNote: "Recycle in paper/card bin",            sortOrder: 2 },
    ],
  },
  {
    name: "Innocent Smoothie Strawberry & Banana 750ml",
    brand: "Innocent",
    category: "Food & Drink",
    barcode: "5038862102438",
    components: [
      { name: "Plastic bottle", materialSlug: "pet-plastic", prepNote: "Rinse and squash",            sortOrder: 1 },
      { name: "Plastic cap",    materialSlug: "pp-plastic",  prepNote: "Leave cap on the bottle",     sortOrder: 2 },
      { name: "Sleeve label",   materialSlug: "ldpe-plastic", prepNote: "Remove before recycling",   sortOrder: 3 },
    ],
  },
  {
    name: "Heinz Cream of Tomato Soup 400g",
    brand: "Heinz",
    category: "Food & Drink",
    barcode: "5000157012552",
    components: [
      { name: "Can",        materialSlug: "steel", prepNote: "Rinse can", sortOrder: 1 },
      { name: "Paper label", materialSlug: "paper", prepNote: "Label detaches during recycling — no need to remove manually", sortOrder: 2 },
    ],
  },
  {
    name: "Lurpak Slightly Salted Butter 250g",
    brand: "Lurpak",
    category: "Food & Drink",
    barcode: "5740900210026",
    components: [
      { name: "Foil wrapper",  materialSlug: "aluminium",    prepNote: "Scrunch into a ball before recycling", sortOrder: 1 },
      { name: "Cardboard box", materialSlug: "cardboard",    prepNote: "Flatten before recycling",             sortOrder: 2 },
    ],
  },
  {
    name: "McVitie's Digestive Biscuits 400g",
    brand: "McVitie's",
    category: "Food & Drink",
    barcode: "5010239024467",
    components: [
      { name: "Plastic tray",  materialSlug: "pp-plastic",   prepNote: "Check locally for acceptance",     sortOrder: 1 },
      { name: "Outer sleeve",  materialSlug: "ldpe-plastic",  prepNote: "Soft-plastic drop-off at supermarket", sortOrder: 2 },
    ],
  },
  {
    name: "Heinz Tomato Ketchup 342g",
    brand: "Heinz",
    category: "Food & Drink",
    barcode: "8715700427128",
    components: [
      { name: "Glass bottle",  materialSlug: "glass",         prepNote: "Rinse before placing in glass recycling", sortOrder: 1 },
      { name: "Metal cap",     materialSlug: "steel",         prepNote: "Leave cap off or recycle separately",     sortOrder: 2 },
      { name: "Paper label",   materialSlug: "paper",         prepNote: "Label detaches during recycling — no need to remove", sortOrder: 3 },
    ],
  },
  {
    name: "Weetabix Original 24",
    brand: "Weetabix",
    category: "Food & Drink",
    barcode: "5000116029985",
    components: [
      { name: "Cardboard box",  materialSlug: "cardboard",    prepNote: "Flatten before recycling",              sortOrder: 1 },
      { name: "PE inner wrap",  materialSlug: "ldpe-plastic", prepNote: "Soft-plastic drop-off at supermarket",  sortOrder: 2 },
    ],
  },
  {
    name: "Marmite Yeast Extract 250g",
    brand: "Marmite",
    category: "Food & Drink",
    barcode: "5000168003816",
    components: [
      { name: "Glass jar",     materialSlug: "glass",         prepNote: "Rinse before placing in glass recycling", sortOrder: 1 },
      { name: "Plastic lid",   materialSlug: "pp-plastic",    prepNote: "Check locally — leave off jar",           sortOrder: 2 },
    ],
  },
  {
    name: "Warburtons Toastie White Bread 800g",
    brand: "Warburtons",
    category: "Food & Drink",
    barcode: "5000317000019",
    components: [
      { name: "Plastic bag",   materialSlug: "ldpe-plastic",  prepNote: "Soft-plastic drop-off at supermarket",  sortOrder: 1 },
      { name: "Plastic clip",  materialSlug: "pp-plastic",    prepNote: "General waste if not separated",        sortOrder: 2 },
    ],
  },
  {
    name: "Ribena Blackcurrant 500ml",
    brand: "Ribena",
    category: "Food & Drink",
    barcode: "5000252024065",
    components: [
      { name: "PET bottle",    materialSlug: "pet-plastic",   prepNote: "Rinse and squash before recycling",     sortOrder: 1 },
      { name: "Plastic cap",   materialSlug: "pp-plastic",    prepNote: "Leave cap on the bottle",               sortOrder: 2 },
      { name: "Sleeve label",  materialSlug: "ldpe-plastic",  prepNote: "Remove before recycling",               sortOrder: 3 },
    ],
  },
  {
    name: "Lucozade Energy Original 500ml",
    brand: "Lucozade",
    category: "Food & Drink",
    barcode: "5000128015256",
    components: [
      { name: "PET bottle",    materialSlug: "pet-plastic",   prepNote: "Rinse and squash before recycling",     sortOrder: 1 },
      { name: "Plastic cap",   materialSlug: "pp-plastic",    prepNote: "Leave cap on the bottle",               sortOrder: 2 },
      { name: "Outer sleeve",  materialSlug: "ldpe-plastic",  prepNote: "Remove sleeve — soft-plastic drop-off", sortOrder: 3 },
    ],
  },
  {
    name: "Nescafé Original Instant Coffee 100g",
    brand: "Nescafé",
    category: "Food & Drink",
    barcode: "5045356843003",
    components: [
      { name: "Glass jar",     materialSlug: "glass",         prepNote: "Rinse before placing in glass recycling", sortOrder: 1 },
      { name: "Plastic lid",   materialSlug: "pp-plastic",    prepNote: "Check locally — leave off jar",           sortOrder: 2 },
      { name: "Foil seal",     materialSlug: "aluminium",     prepNote: "Scrunch into a ball before recycling",    sortOrder: 3 },
    ],
  },
  {
    name: "Yorkshire Tea 80 Bags",
    brand: "Yorkshire Tea",
    category: "Food & Drink",
    barcode: "5010157007305",
    components: [
      { name: "Cardboard box",   materialSlug: "cardboard",    prepNote: "Flatten before recycling",             sortOrder: 1 },
      { name: "Plastic film",    materialSlug: "ldpe-plastic", prepNote: "Soft-plastic drop-off at supermarket", sortOrder: 2 },
      { name: "Paper tea bags",  materialSlug: "compostable",  prepNote: "Home compost or general waste",        sortOrder: 3 },
    ],
  },
  {
    name: "Bisto Gravy Granules 170g",
    brand: "Bisto",
    category: "Food & Drink",
    barcode: "5000237087309",
    components: [
      { name: "Cardboard canister", materialSlug: "cardboard",    prepNote: "Remove lid and base before recycling",     sortOrder: 1 },
      { name: "Plastic lid",        materialSlug: "pp-plastic",   prepNote: "Check locally for acceptance",              sortOrder: 2 },
      { name: "Foil inner seal",    materialSlug: "aluminium",    prepNote: "Scrunch into a ball if clean",              sortOrder: 3 },
    ],
  },
  {
    name: "Cathedral City Mature Cheddar 400g",
    brand: "Cathedral City",
    category: "Food & Drink",
    barcode: "5015022116059",
    components: [
      { name: "Plastic wrapper", materialSlug: "mixed-plastic", prepNote: "Soft-plastic drop-off at supermarket", sortOrder: 1 },
    ],
  },
  {
    name: "Hobnobs Oaty Biscuits 300g",
    brand: "McVitie's",
    category: "Food & Drink",
    barcode: "5010239001209",
    components: [
      { name: "Plastic tray",  materialSlug: "pp-plastic",    prepNote: "Check locally for acceptance",          sortOrder: 1 },
      { name: "Outer wrapper", materialSlug: "ldpe-plastic",  prepNote: "Soft-plastic drop-off at supermarket",  sortOrder: 2 },
    ],
  },
  {
    name: "Flora Original Spread 500g",
    brand: "Flora",
    category: "Food & Drink",
    barcode: "5701725004022",
    components: [
      { name: "PP tub",       materialSlug: "pp-plastic",   prepNote: "Rinse and check locally for acceptance",  sortOrder: 1 },
      { name: "Plastic lid",  materialSlug: "pp-plastic",   prepNote: "Check locally for acceptance",            sortOrder: 2 },
      { name: "Foil seal",    materialSlug: "aluminium",    prepNote: "Scrunch into a ball before recycling",    sortOrder: 3 },
    ],
  },
  {
    name: "Pringles Sour Cream & Onion 165g",
    brand: "Pringles",
    category: "Food & Drink",
    barcode: "5053990146316",
    components: [
      { name: "Composite tube body", materialSlug: "mixed-plastic", prepNote: "Tube is not recyclable — general waste", sortOrder: 1 },
      { name: "Plastic lid",         materialSlug: "ldpe-plastic",  prepNote: "Soft-plastic drop-off",                 sortOrder: 2 },
      { name: "Foil base",           materialSlug: "aluminium",     prepNote: "Not recyclable — general waste",        sortOrder: 3 },
    ],
  },
  {
    name: "Colgate Total Whitening Toothpaste 75ml",
    brand: "Colgate",
    category: "Personal Care",
    barcode: "8714789981215",
    components: [
      { name: "Plastic-aluminium tube", materialSlug: "mixed-plastic", prepNote: "General waste — laminate tube cannot be recycled kerbside", sortOrder: 1 },
      { name: "Cardboard box",          materialSlug: "cardboard",     prepNote: "Flatten before recycling",                                   sortOrder: 2 },
    ],
  },
  {
    name: "Dove Original Beauty Bar 100g",
    brand: "Dove",
    category: "Personal Care",
    barcode: "8717644545300",
    components: [
      { name: "Cardboard wrapper", materialSlug: "cardboard",    prepNote: "Recycle in paper/card bin",    sortOrder: 1 },
    ],
  },
  {
    name: "Lynx Africa Bodyspray 150ml",
    brand: "Lynx",
    category: "Personal Care",
    barcode: "8710447306963",
    components: [
      { name: "Aerosol can", materialSlug: "aluminium",    prepNote: "Empty completely before recycling — do not pierce", sortOrder: 1 },
      { name: "Plastic cap", materialSlug: "pp-plastic",   prepNote: "Check locally for acceptance",                      sortOrder: 2 },
    ],
  },
  {
    name: "Fairy Platinum Plus Dishwasher Tablets 30",
    brand: "Fairy",
    category: "Household Cleaning",
    barcode: "8001090878878",
    components: [
      { name: "Cardboard box",     materialSlug: "cardboard",    prepNote: "Flatten before recycling",                     sortOrder: 1 },
      { name: "Tablet film wrap",  materialSlug: "compostable",  prepNote: "PVA film dissolves in water — do not separate", sortOrder: 2 },
    ],
  },
  {
    name: "Flash All Purpose Spray 800ml",
    brand: "Flash",
    category: "Household Cleaning",
    barcode: "8001841300405",
    components: [
      { name: "HDPE bottle",   materialSlug: "hdpe-plastic",  prepNote: "Rinse bottle before recycling",      sortOrder: 1 },
      { name: "Trigger head",  materialSlug: "mixed-plastic", prepNote: "General waste — cannot be separated", sortOrder: 2 },
    ],
  },
];

/**
 * Seed the Firestore database with starter data if the materials collection is empty.
 * @param {import('firebase/firestore').Firestore} db
 */
export async function seedDatabase(db) {
  try {
    // Check if materials collection already has data
    const materialsSnap = await getDocs(query(collection(db, "materials"), limit(1)));
    if (!materialsSnap.empty) {
      // Already seeded
      return;
    }

    // --- Seed materials ---
    for (const mat of MATERIALS) {
      await setDoc(doc(db, "materials", mat.slug), {
        slug: mat.slug,
        name: mat.name,
        description: mat.description,
      });
    }

    // --- Seed recycling rules ---
    for (const rule of RECYCLING_RULES) {
      await addDoc(collection(db, "recycling_rules"), rule);
    }

    // --- Seed products + barcodes + components ---
    for (const product of PRODUCTS) {
      const { components, barcode, ...productData } = product;

      const productRef = await addDoc(collection(db, "products"), {
        ...productData,
        nameLower: productData.name.toLowerCase(),
        createdAt: new Date(),
      });

      // Write barcode lookup
      await setDoc(doc(db, "barcodes", barcode), {
        productId: productRef.id,
        barcode,
      });

      // Write packaging components
      for (const component of components) {
        await addDoc(collection(db, "packaging_components"), {
          productId: productRef.id,
          ...component,
        });
      }
    }

    console.log("Clarify: database seeded successfully.");
  } catch (err) {
    // Seed failures are non-fatal — the app should still work
    console.warn("Clarify: database seeding skipped or failed.", err);
  }
}
