import type { MadeGood, NepaliEntity } from "../lib/types";

export const INITIAL_ENTITIES: NepaliEntity[] = [
  {
    id: "ent-ilam-tea",
    name: {
      en: "Ilam Mist Orthodox Tea Collective",
      ne: "इलाम मिस्ट अर्थोडक्स चिया सहकारी"
    },
    type: "Artisan Cooperative",
    province: "Koshi",
    district: "Ilam",
    foundedYear: 2012,
    teamSize: "140 smallholder farmers",
    verifiedMadeInNepal: true,
    certifications: ["Nepal Tea Collective Trademark", "Organic Himalayan"],
    story: {
      en: "High-elevation smallholder growers hand-plucking first-flush orthodox leaves at 1,800m–2,200m across eastern Ilam ridges.",
      ne: "पूर्वी इलामको १,८००–२,२०० मिटर उचाइमा साना किसानहरूले हातले टिपेको अर्गानिक अर्थोडक्स चिया।"
    },
    website: "https://nepalinvites.com"
  },
  {
    id: "ent-patan-bronze",
    name: {
      en: "Patan Shakya Lost-Wax Foundry",
      ne: "पाटन शाक्य ढलोट कलाशाला"
    },
    type: "Family Workshop",
    province: "Bagmati",
    district: "Lalitpur",
    foundedYear: 1968,
    teamSize: "18 master artisans",
    verifiedMadeInNepal: true,
    certifications: ["UNESCO Craft Heritage", "Fair Trade Nepal"],
    story: {
      en: "Fourth-generation Newar metalcasters practicing traditional beeswax lost-wax casting and hand-chased repoussé in Okubahal, Patan.",
      ne: "पाटनको ओकुबहालमा चार पुस्तादेखि परम्परागत मैन-ढलोट र हातले कुँदिने धातुकला अभ्यास गरिरहेको परिवार।"
    }
  },
  {
    id: "ent-palpa-dhaka",
    name: {
      en: "Tansen Looms Dhaka Guild",
      ne: "तानसेन लुम्स ढाका संघ"
    },
    type: "Social Enterprise",
    province: "Lumbini",
    district: "Palpa",
    foundedYear: 2015,
    teamSize: "65 women weavers",
    verifiedMadeInNepal: true,
    certifications: ["Women-Led Cooperative", "Handloom Verified"],
    story: {
      en: "Preserving intricate geometric Palpali Dhaka motifs woven exclusively on wooden pit looms with natural cotton yarns.",
      ne: "काठको तानमा शुद्ध कपासको धागोबाट परम्परागत पाल्पाली ढाका बुन्ने महिला उद्यमीहरूको समूह।"
    }
  },
  {
    id: "ent-mustang-botanicals",
    name: {
      en: "Marpha Highland Botanicals",
      ne: "मार्फा उच्च पहाडी जडिबुटी"
    },
    type: "Independent Brand",
    province: "Gandaki",
    district: "Mustang",
    foundedYear: 2019,
    teamSize: "24 growers & processors",
    verifiedMadeInNepal: true,
    certifications: ["Wild-Harvested Trans-Himalaya", "Zero Additive"],
    story: {
      en: "Cold-pressed sea buckthorn elixirs, sun-dried Marpha apples, and botanical oils harvested sustainably in Lower Mustang.",
      ne: "मुस्ताङको मार्फामा संकलित सिबकथर्न जुस, सुकाइएको स्याउ र प्राकृतिक जडिबुटी उत्पादन।"
    }
  },
  {
    id: "ent-karnali-allo",
    name: {
      en: "Jumla & Sankhuwasabha Allo Fibre Studio",
      ne: "कर्णाली अल्लो रेशा स्टुडियो"
    },
    type: "Social Enterprise",
    province: "Karnali",
    district: "Jumla",
    foundedYear: 2018,
    teamSize: "48 rural spinners",
    verifiedMadeInNepal: true,
    certifications: ["Wild Himalayan Nettle", "Carbon-Light Craft"],
    story: {
      en: "Transforming wild Himalayan giant nettle (Allo) and heritage Jumli Marsi grain value chains into resilient mountain livelihoods.",
      ne: "जंगली हिमाली अल्लो र जुम्ली मार्सी चामलमार्फत स्थानीय पहाडी जीविकोपार्जन प्रवर्द्धन गर्ने उद्यम।"
    }
  },
  {
    id: "ent-mithila-art",
    name: {
      en: "Janakpur Mithila Craft House",
      ne: "जनकपुर मिथिला कला गृह"
    },
    type: "Artisan Cooperative",
    province: "Madhesh",
    district: "Dhanusha",
    foundedYear: 2009,
    teamSize: "52 Mithila artists",
    verifiedMadeInNepal: true,
    certifications: ["Handmade Lokta Paper", "Fair Trade Verified"],
    story: {
      en: "Women artists painting vibrant Mithila narratives with natural pigments on hand-beaten Nepali Lokta paper and ceramics.",
      ne: "हाते नेपाली लोक्ता कागजमा प्राकृतिक रङले जीवन्त मिथिला चित्रकला सिर्जना गर्ने महिला कलाकारहरू।"
    }
  },
  {
    id: "ent-himalayan-tech",
    name: {
      en: "Ktm Craft & Climate Hardware Lab",
      ne: "काठमाडौं क्लाइमेट हार्डवेयर ल्याब"
    },
    type: "Tech Studio",
    province: "Bagmati",
    district: "Kathmandu",
    foundedYear: 2021,
    teamSize: "14 engineers & designers",
    verifiedMadeInNepal: true,
    certifications: ["Designed & Assembled in Nepal", "Open Hardware"],
    story: {
      en: "Nepali engineers designing solar-powered micro-weather stations and trail telemetry beacons built for Himalayan terrain.",
      ne: "हिमाली भूभागका लागि सौर्य ऊर्जाबाट चल्ने मौसम र पदमार्ग सुरक्षा सेन्सर निर्माण गर्ने नेपाली इन्जिनियरहरूको टोली।"
    }
  },
  {
    id: "ent-farwest-copper",
    name: {
      en: "Doti & Dadeldhura Copperware Guild",
      ne: "डोटी तामा शिल्प संघ"
    },
    type: "Family Workshop",
    province: "Sudurpashchim",
    district: "Doti",
    foundedYear: 1994,
    teamSize: "16 metalsmiths",
    verifiedMadeInNepal: true,
    certifications: ["Hand-Hammered Pure Copper", "Heritage Craft"],
    story: {
      en: "Hand-hammered copper water vessels (Gagri & Kalash) forged in Sudurpashchim using centuries-old annealing techniques.",
      ne: "सुदूरपश्चिममा परम्परागत प्रविधिबाट हातले पिटेर बनाइने शुद्ध तामाको गाग्री र कलश।"
    }
  }
];

export const INITIAL_GOODS: MadeGood[] = [
  {
    id: "good-ilam-silver-tips",
    entityId: "ent-ilam-tea",
    title: {
      en: "Ilam First-Flush Silver Tips Tea",
      ne: "इलाम फर्स्ट-फ्लस सिल्भर टिप्स चिया"
    },
    category: "food-tea",
    province: "Koshi",
    district: "Ilam",
    priceNpr: 1850,
    materials: ["Single-origin Camellia sinensis buds", "Handmade Lokta tea tin"],
    originBadges: ["GI Heritage", "Organic", "Single Origin"],
    exportReady: true,
    summary: {
      en: "Delicate floral spring harvest buds sun-withered in Ilam's morning mist.",
      ne: "इलामको बिहानी हुस्सुमा टिपिएको सुगन्धित वसन्तकालीन सिल्भर टिप्स चिया।"
    },
    craftStory:
      "Plucked only during a 3-week April window above 2,000 meters, each bud is hand-rolled in small bamboo trays to preserve honey-apricot aromatics.",
    accentColor: "#1F6E78"
  },
  {
    id: "good-palpali-dhaka-shawl",
    entityId: "ent-palpa-dhaka",
    title: {
      en: "Handloom Palpali Dhaka Heritage Shawl",
      ne: "हाते तानको पाल्पाली ढाका शल"
    },
    category: "textiles",
    province: "Lumbini",
    district: "Palpa",
    priceNpr: 4200,
    materials: ["100% combed cotton", "Natural madder & indigo dyes"],
    originBadges: ["Handloom Verified", "Women-Led"],
    exportReady: true,
    summary: {
      en: "Double-sided geometric Dhaka weave taking 9 days per shawl on a wooden pit loom.",
      ne: "काठको तानमा ९ दिन लगाएर बुनिएको आकर्षक ज्यामितीय पाल्पाली ढाका शल।"
    },
    craftStory:
      "Every motif is inlaid thread-by-thread by hand without automated jacquards, honoring traditional Magar and Newar geometric patterns of Tansen.",
    accentColor: "#9E2A2B"
  },
  {
    id: "good-patan-singing-bowl",
    entityId: "ent-patan-bronze",
    title: {
      en: "Patan Seven-Metal Hand-Beaten Singing Bowl",
      ne: "पाटन सप्तधातु हाते सिङ्गिङ बाउल"
    },
    category: "handicraft",
    province: "Bagmati",
    district: "Lalitpur",
    priceNpr: 7800,
    materials: ["Bell bronze alloy", "Hand-turned walnut striker"],
    originBadges: ["Heritage Craft", "Lost-Wax & Hammered"],
    exportReady: true,
    summary: {
      en: "Tuned harmonic bronze vessel forged by 3 artisans in synchronized hammer rounds.",
      ne: "तीन कालिगडले मिलेर हातले पिटेर बनाएको मधुर ध्वनि भएको सप्तधातु सिङ्गिङ बाउल।"
    },
    craftStory:
      "Heated in charcoal kilns and hand-hammered over 40 cycles in Okubahal, each bowl carries a distinct resonant overtone tested before engraving.",
    accentColor: "#D98A16"
  },
  {
    id: "good-mustang-seabuckthorn",
    entityId: "ent-mustang-botanicals",
    title: {
      en: "Mustang Wild Sea Buckthorn Concentrate",
      ne: "मुस्ताङ जंगली सिबकथर्न अर्क"
    },
    category: "wellness",
    province: "Gandaki",
    district: "Mustang",
    priceNpr: 1450,
    materials: ["Wild Hippophae salicifolia berries", "Glass UV bottle"],
    originBadges: ["Trans-Himalayan", "Zero Added Sugar"],
    exportReady: true,
    summary: {
      en: "Cold-pressed Vitamin-C & Omega-7 rich Himalayan berry concentrate from Marpha.",
      ne: "मार्फाको उच्च पहाडबाट संकलित भिटामिन-सी र ओमेगा-७ युक्त शुद्ध सिबकथर्न जुस।"
    },
    craftStory:
      "Harvested by hand in late autumn along the Kali Gandaki valley floor and cold-pressed within 12 hours to retain bright citrus tang and nutrients.",
    accentColor: "#C86D14"
  },
  {
    id: "good-karnali-allo-pack",
    entityId: "ent-karnali-allo",
    title: {
      en: "Himalayan Allo Nettle & Hemp Daypack",
      ne: "हिमाली अल्लो र भाँगो डेप्याक झोला"
    },
    category: "apparel",
    province: "Karnali",
    district: "Jumla",
    priceNpr: 3600,
    materials: ["Wild Himalayan Allo nettle fiber", "Vegetable-tanned trim", "Brass buckles"],
    originBadges: ["Wild Fiber", "Biodegradable"],
    exportReady: true,
    summary: {
      en: "Ultra-durable woven nettle-fiber backpack engineered for daily city & trail use.",
      ne: "दैनिक र पदमार्ग यात्राका लागि टिकाउ र वातावरणमैत्री हिमाली अल्लोको झोला।"
    },
    craftStory:
      "Bark fibers are boiled in wood ash, beaten in mountain streams, spun on drop spindles, and woven into a naturally water-resistant canvas.",
    accentColor: "#3D6B4F"
  },
  {
    id: "good-mithila-lokta-journal",
    entityId: "ent-mithila-art",
    title: {
      en: "Hand-Painted Mithila Lokta Art Journal",
      ne: "मिथिला चित्रकलाले सज्जित लोक्ता डायरी"
    },
    category: "handicraft",
    province: "Madhesh",
    district: "Dhanusha",
    priceNpr: 1250,
    materials: ["Tree-free Daphne Lokta paper", "Natural mineral pigments"],
    originBadges: ["Tree-Free Paper", "Fair Trade"],
    exportReady: true,
    summary: {
      en: "Archival-grade handmade Lokta paper notebook with original Janakpur Mithila cover art.",
      ne: "जनकपुरका कलाकारले हातले कोरेको मिथिला कला र टिकाउ नेपाली लोक्ता कागजको डायरी।"
    },
    craftStory:
      "Lokta bark regenerates after sustainable pruning, creating insect-resistant paper that lasts centuries—paired with original Mithila motifs.",
    accentColor: "#9E2A2B"
  },
  {
    id: "good-himal-weather-node",
    entityId: "ent-himalayan-tech",
    title: {
      en: "Sagarmatha Solar Micro-Weather Beacon",
      ne: "सगरमाथा सोलार मौसम सेन्सर उपकरण"
    },
    category: "tech-design",
    province: "Bagmati",
    district: "Kathmandu",
    priceNpr: 18500,
    materials: ["LoRaWAN radio module", "Monocrystalline solar panel", "Weatherproof enclosure"],
    originBadges: ["Designed in Nepal", "Open Hardware"],
    exportReady: false,
    summary: {
      en: "Off-grid LoRaWAN weather & landslide-rainfall sensor built for rural trails and farms.",
      ne: "ग्रामीण पदमार्ग र कृषि क्षेत्रका लागि नेपालमै डिजाइन गरिएको सौर्य मौसम सेन्सर।"
    },
    craftStory:
      "Engineered in Kathmandu to survive -15°C alpine nights and monsoon downpours, transmitting barometric and rainfall alerts over low-power LoRa.",
    accentColor: "#1F6E78"
  },
  {
    id: "good-doti-copper-kalash",
    entityId: "ent-farwest-copper",
    title: {
      en: "Hand-Hammered Sudurpashchim Copper Water Vessel",
      ne: "सुदूरपश्चिम हाते तामाको पानी भाँडो"
    },
    category: "handicraft",
    province: "Sudurpashchim",
    district: "Doti",
    priceNpr: 5400,
    materials: ["99.9% pure hammered copper"],
    originBadges: ["Heritage Craft", "Handmade in Doti"],
    exportReady: true,
    summary: {
      en: "Seamless hand-forged copper pitcher crafted for traditional Ayurvedic water storage.",
      ne: "आयुर्वेदिक स्वास्थ्य लाभका लागि डोटीमा हातले पिटेर बनाइएको शुद्ध तामाको भाँडो।"
    },
    craftStory:
      "Shaped from a single copper sheet through repeated firing and hand-planishing, leaving a fine dimpled patina unique to Far-West metalsmiths.",
    accentColor: "#B3541E"
  }
];
