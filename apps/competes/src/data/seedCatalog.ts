import type { Competition, OrganizerEntity } from "../lib/types";

export const INITIAL_ORGANIZERS: OrganizerEntity[] = [
  {
    id: "org-khumbu-sky",
    name: {
      en: "Khumbu High-Altitude Athletics Club",
      ne: "खुम्बु उच्च-हिमाली एथलेटिक्स क्लब"
    },
    type: "Mountain Club",
    province: "Koshi",
    district: "Solukhumbu",
    foundedYear: 2016,
    eventsHosted: 18,
    verifiedTiming: true,
    certifications: ["ITRA Certified", "GPS Chip Timing", "High-Altitude Medic"],
    story: {
      en: "Sherpa-led mountain running club organizing high-altitude sky races with verified checkpoint telemetry across the Everest region.",
      ne: "सगरमाथा क्षेत्रमा प्रमाणित टाइम चिप र स्वास्थ्य सुरक्षासहित उच्च-हिमाली दौड आयोजना गर्ने क्लब।"
    }
  },
  {
    id: "org-mithila-run",
    name: {
      en: "Mithila Heritage Runners Guild",
      ne: "मिथिला सम्पदा धावक संघ"
    },
    type: "Athletics Federation",
    province: "Madhesh",
    district: "Dhanusha",
    foundedYear: 2019,
    eventsHosted: 11,
    verifiedTiming: true,
    certifications: ["AIMS Measured Route", "Youth Scholarship Pool"],
    story: {
      en: "Community athletics federation hosting flat-course marathons and inter-district youth relays through historic Janakpurdham.",
      ne: "जनकपुरधाममा म्याराथन र अन्तर-जिल्ला युवा दौड प्रतियोगिता सञ्चालन गर्ने सामुदायिक संस्था।"
    }
  },
  {
    id: "org-ktm-civic-guild",
    name: {
      en: "Kathmandu Civic & AI Builders Guild",
      ne: "काठमाडौं सिभिक र एआई बिल्डर्स गिल्ड"
    },
    type: "Tech Guild",
    province: "Bagmati",
    district: "Lalitpur",
    foundedYear: 2021,
    eventsHosted: 24,
    verifiedTiming: true,
    certifications: ["Open-Source Judging", "Escrow Prize Pool"],
    story: {
      en: "Engineers, designers, and university mentors running 48-hour civic tech hackathons, Nepali NLP sprints, and student robotics cups.",
      ne: "४८ घण्टे सिभिक टेक ह्याकाथन, नेपाली एनएलपी र रोबोटिक्स प्रतियोगिता सञ्चालन गर्ने प्राविधिक समूह।"
    }
  },
  {
    id: "org-annapurna-trail",
    name: {
      en: "Annapurna Trail & Endurance Collective",
      ne: "अन्नपूर्ण ट्रेल र सहनशीलता समूह"
    },
    type: "Mountain Club",
    province: "Gandaki",
    district: "Kaski",
    foundedYear: 2014,
    eventsHosted: 31,
    verifiedTiming: true,
    certifications: ["UTMB Index Race", "Zero-Waste Trail"],
    story: {
      en: "Pokhara-based endurance organizers connecting local mountain athletes with international ultra-trail standards.",
      ne: "पोखरामा आधारित अल्ट्रा-ट्रेल र माउन्टेन दौड आयोजक संस्था।"
    }
  },
  {
    id: "org-lumbini-velo",
    name: {
      en: "Lumbini Peace Velo Federation",
      ne: "लुम्बिनी शान्ति साइक्लिङ संघ"
    },
    type: "Athletics Federation",
    province: "Lumbini",
    district: "Rupandehi",
    foundedYear: 2018,
    eventsHosted: 14,
    verifiedTiming: true,
    certifications: ["UCI Marshall Protocol", "Live Split Timing"],
    story: {
      en: "Regional cycling coalition hosting cross-border criteriums and heritage touring classics from Tilaurakot to Lumbini.",
      ne: "तिलौराकोटदेखि लुम्बिनीसम्म राष्ट्रिय र क्षेत्रीय साइकल दौड आयोजना गर्ने संघ।"
    }
  },
  {
    id: "org-rara-endurance",
    name: {
      en: "Karnali High-Lakes Adventure Society",
      ne: "कर्णाली उच्च-ताल साहसिक समाज"
    },
    type: "Mountain Club",
    province: "Karnali",
    district: "Mugu",
    foundedYear: 2022,
    eventsHosted: 6,
    verifiedTiming: true,
    certifications: ["Satellite Beacon Safety", "Local Guide Steward"],
    story: {
      en: "Promoting eco-conscious high-altitude trail running and traditional archery around Rara Lake and Jumla.",
      ne: "रारा ताल र जुम्ला क्षेत्रमा उच्च-हिमाली दौड र परम्परागत खेलकुद प्रवर्द्धन गर्ने समाज।"
    }
  },
  {
    id: "org-farwest-esports",
    name: {
      en: "Sudurpashchim Youth Esports & Trail League",
      ne: "सुदूरपश्चिम युवा ई-स्पोर्ट्स र ट्रेल लिग"
    },
    type: "Esports League",
    province: "Sudurpashchim",
    district: "Kailali",
    foundedYear: 2023,
    eventsHosted: 9,
    verifiedTiming: true,
    certifications: ["Anti-Cheat Verified", "Campus Qualifier Network"],
    story: {
      en: "Bridging university esports qualifiers in Dhangadhi with monsoon highland runs across Khaptad National Park.",
      ne: "धनगढीका कलेज ई-स्पोर्ट्स छनोट र खप्तड दौड प्रतियोगिता सञ्चालन गर्ने युवा लिग।"
    }
  }
];

export const INITIAL_COMPETITIONS: Competition[] = [
  {
    id: "comp-everest-skyrace",
    organizerId: "org-khumbu-sky",
    title: {
      en: "Namche to Gokyo 45K SkyRace",
      ne: "नाम्चे-गोक्यो ४५ कि.मी. स्काई दौड"
    },
    category: "trail-running",
    province: "Koshi",
    district: "Solukhumbu",
    status: "open",
    format: "Solo",
    dateLabel: "May 2026",
    entryFeeNpr: 6500,
    prizePoolNpr: 450000,
    slotsRemaining: 42,
    verifiedLeaderboard: true,
    highlights: ["4,800m Peak Pass", "ITRA 2 Points", "RFID Timing"],
    summary: {
      en: "Technical high-altitude sky race climbing through Khumbu ridgelines with live checkpoint splits and acclimatization briefings.",
      ne: "खुम्बुको उच्च हिमाली मार्ग हुँदै प्रत्यक्ष चेकपोइन्ट टाइमसहितको ४५ कि.मी. दौड।"
    },
    rulesSummary:
      "Mandatory 48-hour acclimatization check at Namche Bazaar, windproof shell, and 1.5L hydration capacity required at gear check.",
    accentColor: "#7C3AED"
  },
  {
    id: "comp-janakpur-marathon",
    organizerId: "org-mithila-run",
    title: {
      en: "Janakpur Heritage Half Marathon",
      ne: "जनकपुर सम्पदा हाफ म्याराथन"
    },
    category: "trail-running",
    province: "Madhesh",
    district: "Dhanusha",
    status: "open",
    format: "Solo & Team",
    dateLabel: "Feb 2026",
    entryFeeNpr: 1200,
    prizePoolNpr: 250000,
    slotsRemaining: 185,
    verifiedLeaderboard: true,
    highlights: ["21.1K Flat Fast Course", "Student 5K", "Verified Chip"],
    summary: {
      en: "Fast dawn road race looping past Janaki Mandir and sacred ponds with corporate relays and youth scholarship categories.",
      ne: "जानकी मन्दिर र ऐतिहासिक पोखरी परिक्रमा गर्ने बिहानी हाफ म्याराथन।"
    },
    rulesSummary:
      "Gun start at 05:45 NPT. Aid stations every 2.5 km with ORS hydration and certified timing mats at 10K turnaround.",
    accentColor: "#9E2A2B"
  },
  {
    id: "comp-ktm-civic-hack",
    organizerId: "org-ktm-civic-guild",
    title: {
      en: "Himalayan Civic & AI Hackathon",
      ne: "हिमालयन सिभिक र एआई ह्याकाथन"
    },
    category: "hackathon",
    province: "Bagmati",
    district: "Lalitpur",
    status: "open",
    format: "Team",
    dateLabel: "Apr 2026",
    entryFeeNpr: 500,
    prizePoolNpr: 600000,
    slotsRemaining: 28,
    verifiedLeaderboard: true,
    highlights: ["48h Sprint", "Nepali NLP Track", "Open-Source Grants"],
    summary: {
      en: "National builder sprint tackling municipal transit, disaster early-warning, and Nepali-language accessibility tools with transparent judging.",
      ne: "नगर यातायात, विपद् पूर्वसूचना र नेपाली भाषा प्रविधिमा केन्द्रित ४८ घण्टे राष्ट्रिय ह्याकाथन।"
    },
    rulesSummary:
      "Teams of 2–4 builders. All code must be committed to a public MIT/Apache-2.0 repository before Sunday 16:00 NPT.",
    accentColor: "#1F6E78"
  },
  {
    id: "comp-annapurna-100",
    organizerId: "org-annapurna-trail",
    title: {
      en: "Annapurna Foothills 50K Ultra",
      ne: "अन्नपूर्ण फेदी ५० कि.मी. अल्ट्रा दौड"
    },
    category: "trail-running",
    province: "Gandaki",
    district: "Kaski",
    status: "live-leaderboard",
    format: "Solo",
    dateLabel: "Mar 2026",
    entryFeeNpr: 5000,
    prizePoolNpr: 500000,
    slotsRemaining: 0,
    verifiedLeaderboard: true,
    highlights: ["2,900m Elevation Gain", "Zero-Waste", "Live Splits"],
    summary: {
      en: "Single-stage mountain ultra traversing Sarangkot, Australian Camp, and Mardi ridgelines with live athlete tracking.",
      ne: "सराङकोट, अष्ट्रेलियन क्याम्प र मर्दी धार हुँदै चल्ने ५० कि.मी. अल्ट्रा दौड।"
    },
    rulesSummary:
      "Cut-off time is 11 hours. Reusable collapsible cup required; single-use plastics are prohibited along the trail.",
    accentColor: "#D98A16"
  },
  {
    id: "comp-lumbini-cycling",
    organizerId: "org-lumbini-velo",
    title: {
      en: "Lumbini Peace 80K Cycling Classic",
      ne: "लुम्बिनी शान्ति ८० कि.मी. साइकल क्लासिक"
    },
    category: "cycling",
    province: "Lumbini",
    district: "Rupandehi",
    status: "open",
    format: "Solo & Team",
    dateLabel: "Jun 2026",
    entryFeeNpr: 1800,
    prizePoolNpr: 320000,
    slotsRemaining: 64,
    verifiedLeaderboard: true,
    highlights: ["Road & Gravel Divisions", "Lead Convoy", "Transponder"],
    summary: {
      en: "Closed-corridor road and gravel endurance race uniting riders from across the Terai and hill districts.",
      ne: "तराई र पहाडका साइक्लिस्टहरूलाई जोड्ने ८० कि.मी. सडक तथा ग्राभेल साइकल दौड।"
    },
    rulesSummary:
      "Certified helmet mandatory. Mechanical support vehicles follow both Road and Gravel pelotons.",
    accentColor: "#2E6F40"
  },
  {
    id: "comp-rara-archery-trail",
    organizerId: "org-rara-endurance",
    title: {
      en: "Rara Lake Rim 30K & Archery Cup",
      ne: "रारा ताल परिक्रमा ३० कि.मी. र तिरन्दाजी कप"
    },
    category: "cultural-sports",
    province: "Karnali",
    district: "Mugu",
    status: "upcoming",
    format: "Solo & Team",
    dateLabel: "Sep 2026",
    entryFeeNpr: 2500,
    prizePoolNpr: 280000,
    slotsRemaining: 90,
    verifiedLeaderboard: true,
    highlights: ["2,990m Lake Rim", "Traditional Archery", "Community Homestays"],
    summary: {
      en: "Autumn highland festival pairing a scenic Rara Lake trail loop with inter-district traditional Himalayan archery.",
      ne: "रारा ताल वरिपरिको दौड र परम्परागत हिमाली तिरन्दाजी प्रतियोगिताको संयुक्त महोत्सव।"
    },
    rulesSummary:
      "Open to local and visiting athletes. Archery division follows traditional bamboo-bow scoring rules.",
    accentColor: "#7C3AED"
  },
  {
    id: "comp-farwest-esports",
    organizerId: "org-farwest-esports",
    title: {
      en: "National Campus Esports & Robotics Cup",
      ne: "राष्ट्रिय क्याम्पस ई-स्पोर्ट्स र रोबोटिक्स कप"
    },
    category: "esports",
    province: "Sudurpashchim",
    district: "Kailali",
    status: "open",
    format: "Team",
    dateLabel: "Jul 2026",
    entryFeeNpr: 1000,
    prizePoolNpr: 400000,
    slotsRemaining: 36,
    verifiedLeaderboard: true,
    highlights: ["7-Province Qualifiers", "Verified Anti-Cheat", "LAN Finals"],
    summary: {
      en: "Inter-college competitive gaming and autonomous line-follower robotics tournament with provincial online brackets and LAN finals.",
      ne: "प्रदेशस्तरीय अनलाइन छनोट र प्रत्यक्ष फाइनलसहितको अन्तर-कलेज ई-स्पोर्ट्स र रोबोटिक्स कप।"
    },
    rulesSummary:
      "Verified student ID required for campus brackets. Match replays audited by league referees.",
    accentColor: "#0F766E"
  }
];
