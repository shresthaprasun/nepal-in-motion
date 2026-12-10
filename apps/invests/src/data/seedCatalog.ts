import type { SyndicateEntity, VentureDeal } from "../lib/types";

export const INITIAL_SYNDICATES: SyndicateEntity[] = [
  {
    id: "syn-eastern-agri",
    name: {
      en: "Koshi Hill & Tea Capital Collective",
      ne: "कोशी पहाडी चिया तथा कृषि लगानी समूह"
    },
    type: "SME Growth Collective",
    province: "Koshi",
    district: "Ilam",
    foundedYear: 2021,
    portfolioCount: 9,
    diasporaFriendly: true,
    focusAreas: ["Orthodox Tea Export", "Cold-Chain", "Cardamom Processing"],
    thesis: {
      en: "Revenue-based growth capital for export-oriented hill cooperatives and specialty tea processing facilities across Eastern Nepal.",
      ne: "पूर्वी नेपालका अर्गानिक चिया, अलैँची र कृषि सहकारीहरूमा निर्यातमूलक पूँजी लगानी गर्ने समूह।"
    }
  },
  {
    id: "syn-terai-solar",
    name: {
      en: "Madhesh Clean-Agri Impact Fund",
      ne: "मधेश स्वच्छ कृषि इम्प्याक्ट कोष"
    },
    type: "Local Impact Fund",
    province: "Madhesh",
    district: "Saptari",
    foundedYear: 2022,
    portfolioCount: 7,
    diasporaFriendly: true,
    focusAreas: ["Solar Micro-Irrigation", "Agri-Warehousing", "Women Co-ops"],
    thesis: {
      en: "Backing solar-powered irrigation networks and post-harvest grain storage reducing diesel dependency across the Terai.",
      ne: "तराईमा सौर्य सिँचाइ र आधुनिक कृषि भण्डारणमा केन्द्रित प्रभावकारी लगानी कोष।"
    }
  },
  {
    id: "syn-himalayan-diaspora",
    name: {
      en: "Himalayan Diaspora Angels Network",
      ne: "हिमालयन प्रवासी एन्जल नेटवर्क"
    },
    type: "Diaspora Angel Syndicate",
    province: "Bagmati",
    district: "Kathmandu",
    foundedYear: 2020,
    portfolioCount: 19,
    diasporaFriendly: true,
    focusAreas: ["FinTech", "SaaS Export", "HealthTech"],
    thesis: {
      en: "Connecting vetted Nepali founders with global diaspora operators across North America, Europe, Australia, and Japan.",
      ne: "विश्वभरका प्रवासी नेपाली लगानीकर्ताहरूलाई स्वदेशी प्रविधि र स्टार्टअपहरूसँग जोड्ने सिन्डिकेट।"
    }
  },
  {
    id: "syn-gandaki-climate",
    name: {
      en: "Annapurna Climate & Eco-Grid Studio",
      ne: "अन्नपूर्ण जलवायु र इको-ग्रिड स्टुडियो"
    },
    type: "Climate Venture Studio",
    province: "Gandaki",
    district: "Kaski",
    foundedYear: 2023,
    portfolioCount: 6,
    diasporaFriendly: true,
    focusAreas: ["Micro-Hydro", "EV Charging", "Eco-Lodges"],
    thesis: {
      en: "Co-investing in clean mountain mobility, micro-hydro modernization, and low-carbon hospitality infrastructure.",
      ne: "माइक्रो-हाइड्रो, विद्युतीय यातायात र हरित पर्यटन पूर्वाधारमा सह-लगानी गर्ने स्टुडियो।"
    }
  },
  {
    id: "syn-lumbini-makers",
    name: {
      en: "Lumbini Industrial & Export Syndicate",
      ne: "लुम्बिनी औद्योगिक तथा निर्यात सिन्डिकेट"
    },
    type: "SME Growth Collective",
    province: "Lumbini",
    district: "Rupandehi",
    foundedYear: 2019,
    portfolioCount: 12,
    diasporaFriendly: false,
    focusAreas: ["Packaging", "Organic Spices", "Light Manufacturing"],
    thesis: {
      en: "Local equity and working-capital partners for light manufacturing and food-processing SMEs along the Bhairahawa corridor.",
      ne: "भैरहवा-बुटवल करिडोरका साना तथा मझौला उद्योग र खाद्य प्रशोधनमा लगानी गर्ने स्थानीय सिन्डिकेट।"
    }
  },
  {
    id: "syn-karnali-botanicals",
    name: {
      en: "Karnali High-Altitude Value-Chain Pool",
      ne: "कर्णाली उच्च-हिमाली मूल्य शृङ्खला कोष"
    },
    type: "Cooperative Credit Pool",
    province: "Karnali",
    district: "Jumla",
    foundedYear: 2022,
    portfolioCount: 5,
    diasporaFriendly: true,
    focusAreas: ["Medicinal Herbs", "Apple Cold-Storage", "Organic Grading"],
    thesis: {
      en: "Patient capital for Jumla apple grading, Marsi rice traceability, and sustainable Himalayan botanicals.",
      ne: "जुम्लाको स्याउ, मार्सी धान र जडिबुटी प्रशोधनमा दीर्घकालीन पूँजी लगानी गर्ने कोष।"
    }
  },
  {
    id: "syn-farwest-venture",
    name: {
      en: "Sudurpashchim SME & Agri Partners",
      ne: "सुदूरपश्चिम एसएमई तथा कृषि पार्टनर्स"
    },
    type: "Local Impact Fund",
    province: "Sudurpashchim",
    district: "Kailali",
    foundedYear: 2023,
    portfolioCount: 4,
    diasporaFriendly: true,
    focusAreas: ["Dairy Cold-Chain", "Eco-Tourism", "Diagnostic Clinics"],
    thesis: {
      en: "Catalyzing founder-led agro-processing and regional healthcare diagnostics across Far-Western Nepal.",
      ne: "सुदूरपश्चिममा कृषि प्रशोधन, डेरी र क्षेत्रीय स्वास्थ्य सेवा उद्यममा लगानी गर्ने कोष।"
    }
  }
];

export const INITIAL_VENTURES: VentureDeal[] = [
  {
    id: "deal-ilam-coldchain",
    syndicateId: "syn-eastern-agri",
    title: {
      en: "Ilam Orthodox Tea Solar-Drying Co-op",
      ne: "इलाम अर्गानिक चिया सौर्य प्रशोधन सहकारी"
    },
    sector: "agritech",
    stage: "Revenue-Based",
    province: "Koshi",
    district: "Ilam",
    targetUsd: 180000,
    committedUsd: 132000,
    minTicketUsd: 2500,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["420 Smallholder Farms", "38% Higher Export Margin", "Zero Firewood"],
    summary: {
      en: "Expanding solar-thermal withering and vacuum packaging for EU and Japanese specialty tea buyers with full lot traceability.",
      ne: "युरोप र जापान निर्यातका लागि सौर्य प्रशोधन र प्याकेजिङ विस्तार गर्दै गरेको इलाम चिया सहकारी।"
    },
    useOfFunds:
      "60% solar drying tunnels, 25% EU organic certification & lab testing, 15% harvest working capital.",
    accentColor: "#2E6F40"
  },
  {
    id: "deal-madhesh-solar-pump",
    syndicateId: "syn-terai-solar",
    title: {
      en: "Janak Solar Micro-Irrigation Grid",
      ne: "जनक सौर्य सूक्ष्म सिँचाइ ग्रिड"
    },
    sector: "clean-energy",
    stage: "Seed",
    province: "Madhesh",
    district: "Saptari",
    targetUsd: 250000,
    committedUsd: 165000,
    minTicketUsd: 5000,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["1,100 Hectares Irrigated", "65% Lower Diesel Cost", "Pay-As-You-Irrigate"],
    summary: {
      en: "Shared solar water-pumping stations with mobile pay-as-you-go metering serving rice and vegetable farmers year-round.",
      ne: "मोबाइल भुक्तानी प्रणालीसहित वर्षैभरि सिँचाइ सुविधा दिने साझा सौर्य पम्प सञ्जाल।"
    },
    useOfFunds:
      "Install 18 new solar pump nodes across Saptari and Siraha plus smart IoT flow meters.",
    accentColor: "#D98A16"
  },
  {
    id: "deal-ktm-remit-rails",
    syndicateId: "syn-himalayan-diaspora",
    title: {
      en: "SetuPay SME Invoice & Remit Rail",
      ne: "सेतुपे एसएमई इनभ्वाइस र रेमिट्यान्स प्रविधि"
    },
    sector: "fintech",
    stage: "Seed",
    province: "Bagmati",
    district: "Kathmandu",
    targetUsd: 400000,
    committedUsd: 310000,
    minTicketUsd: 5000,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["1,800+ Nepali SMEs", "48h Settlement", "NRB Sandbox Ready"],
    summary: {
      en: "Automated B2B invoicing, QR reconciliation, and compliant export-receivables workflow built for Nepali software and craft exporters.",
      ne: "नेपाली निर्यातकर्ता र साना व्यवसायका लागि स्वचालित बिलिङ र भुक्तानी समन्वय प्लेटफर्म।"
    },
    useOfFunds:
      "Engineering expansion in Lalitpur, compliance audits, and bank API integrations.",
    accentColor: "#1F6E78"
  },
  {
    id: "deal-gandaki-ev-corridor",
    syndicateId: "syn-gandaki-climate",
    title: {
      en: "Pokhara–Mustang EV Fast-Charge Network",
      ne: "पोखरा–मुस्ताङ विद्युतीय चार्जिङ सञ्जाल"
    },
    sector: "tourism-infra",
    stage: "Growth SME",
    province: "Gandaki",
    district: "Kaski",
    targetUsd: 350000,
    committedUsd: 245000,
    minTicketUsd: 5000,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["12 Highway Stations", "100% Hydro Powered", "Tourist Fleet SLA"],
    summary: {
      en: "High-altitude DC fast chargers paired with rest-stop cafes enabling zero-emission electric microbuses along the Kali Gandaki corridor.",
      ne: "कालीगण्डकी करिडोरमा विद्युतीय यातायातका लागि जलविद्युतमा आधारित फास्ट-चार्जिङ नेटवर्क।"
    },
    useOfFunds:
      "Procure 120kW DC chargers, transformer upgrades, and battery-buffered mountain stations.",
    accentColor: "#0F766E"
  },
  {
    id: "deal-lumbini-spice-hub",
    syndicateId: "syn-lumbini-makers",
    title: {
      en: "Palpa & Lumbini Ginger-Turmeric Processing Hub",
      ne: "पाल्पा-लुम्बिनी अदुवा र बेसार प्रशोधन केन्द्र"
    },
    sector: "manufacturing",
    stage: "Growth SME",
    province: "Lumbini",
    district: "Rupandehi",
    targetUsd: 220000,
    committedUsd: 154000,
    minTicketUsd: 3000,
    diasporaEligible: false,
    vettedKyc: true,
    impactMetrics: ["85 Local Jobs", "ISO-22000 Line", "Direct Farmer Buyback"],
    summary: {
      en: "Modern washing, slicing, and essential-oil extraction facility turning raw hill ginger and turmeric into export-grade ingredients.",
      ne: "पहाडी अदुवा र बेसारलाई अन्तर्राष्ट्रिय स्तरको प्रशोधित उत्पादन बनाउने आधुनिक कारखाना।"
    },
    useOfFunds:
      "Stainless steel dehydration line and cold-storage warehouse expansion in Rupandehi.",
    accentColor: "#9E2A2B"
  },
  {
    id: "deal-karnali-apple-cold",
    syndicateId: "syn-karnali-botanicals",
    title: {
      en: "Jumla High-Altitude Apple & Herb Cold Store",
      ne: "जुम्ला स्याउ र जडिबुटी चिस्यान केन्द्र"
    },
    sector: "agritech",
    stage: "Pre-Seed",
    province: "Karnali",
    district: "Jumla",
    targetUsd: 140000,
    committedUsd: 98000,
    minTicketUsd: 1500,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["45% Less Post-Harvest Loss", "300 Farmer Households", "Solar Backup"],
    summary: {
      en: "Modular 200-metric-ton cold storage and grading station allowing Jumla orchards to supply Kathmandu and Pokhara through winter.",
      ne: "जुम्लाका किसानहरूको स्याउ र जडिबुटी सुरक्षित भण्डारण गरी वर्षभरि बजार पुर्‍याउने चिस्यान केन्द्र।"
    },
    useOfFunds:
      "Insulated cold-room panels, hybrid solar-microhydro refrigeration, and reusable crates.",
    accentColor: "#2E6F40"
  },
  {
    id: "deal-farwest-diagnostics",
    syndicateId: "syn-farwest-venture",
    title: {
      en: "Seti Tele-Diagnostics & Rural Lab Network",
      ne: "सेती टेलि-डायग्नोस्टिक्स र ग्रामीण ल्याब सञ्जाल"
    },
    sector: "healthtech",
    stage: "Pre-Seed",
    province: "Sudurpashchim",
    district: "Kailali",
    targetUsd: 160000,
    committedUsd: 112000,
    minTicketUsd: 2000,
    diasporaEligible: true,
    vettedKyc: true,
    impactMetrics: ["14 Rural Collection Hubs", "Same-Day Digital Reports", "Low-Cost Panels"],
    summary: {
      en: "Hub-and-spoke pathology and tele-radiology clinics bringing affordable preventive blood panels and specialist review to Kailali and Doti.",
      ne: "कैलाली र डोटीका ग्रामीण भेगमा सस्तो र छिटो प्रयोगशाला तथा टेलि-स्वास्थ्य सेवा पुर्‍याउने सञ्जाल।"
    },
    useOfFunds:
      "Automated hematology analyzers, solar sample cold-boxes, and Nepali-language patient SMS reports.",
    accentColor: "#7C3AED"
  }
];
