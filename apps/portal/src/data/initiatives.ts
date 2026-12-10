export type InitiativeSlug =
  | "invites"
  | "walks"
  | "makes"
  | "competes"
  | "invests"
  | "innovates";

export interface InitiativePillar {
  slug: InitiativeSlug;
  name: { en: string; ne: string };
  subdomain: string;
  status: "live" | "upcoming";
  tagline: { en: string; ne: string };
  description: { en: string; ne: string };
  highlights: string[];
  accentColor: string;
  href: string;
}

export function getInitiatives(): InitiativePillar[] {
  const invitesUrl =
    process.env.NEXT_PUBLIC_INVITES_APP_URL ?? "http://localhost:5174";
  const walksUrl =
    process.env.NEXT_PUBLIC_WALKS_APP_URL ?? "http://localhost:5173";
  const makesUrl =
    process.env.NEXT_PUBLIC_MAKES_APP_URL ?? "http://localhost:5176";
  const competesUrl =
    process.env.NEXT_PUBLIC_COMPETES_APP_URL ?? "http://localhost:5177";
  const investsUrl =
    process.env.NEXT_PUBLIC_INVESTS_APP_URL ?? "http://localhost:5178";
  const innovatesUrl =
    process.env.NEXT_PUBLIC_INNOVATES_APP_URL ?? "http://localhost:5179";

  return [
    {
      slug: "invites",
      name: { en: "Nepal Invites", ne: "नेपाल इन्भाइट्स" },
      subdomain: "invites.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "Verified Local Experiences, Ticketing & Safety",
        ne: "प्रमाणित स्थानीय अनुभव, टिकटिङ र सुरक्षा"
      },
      description: {
        en: "Discover community-hosted treks, workshops, and cultural gatherings with progressive host KYC, offline QR passes, and geofenced hazard alerts.",
        ne: "प्रमाणित आयोजकहरूद्वारा सञ्चालित पदयात्रा, कार्यशाला र सांस्कृतिक कार्यक्रमहरू सुरक्षित टिकटिङसहित खोज्नुहोस्।"
      },
      highlights: [
        "Progressive Host KYC & Trust Tiers",
        "Offline QR Passes & Local Gateways",
        "Geofenced Weather & SOS Safety"
      ],
      accentColor: "#9E2A2B",
      href: invitesUrl
    },
    {
      slug: "walks",
      name: { en: "Nepal Walks", ne: "नेपाल वाक्स" },
      subdomain: "walks.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "2.5D Illustrated Heritage Maps & Offline Audio Tours",
        ne: "२.५डी सम्पदा नक्सा र अफलाइन अडियो गाइड"
      },
      description: {
        en: "Eyes-up, self-guided audio walks for living UNESCO heritage complexes—starting with Pashupatinath and expanding across the Kathmandu Valley.",
        ne: "पशुपतिनाथबाट सुरु भई काठमाडौं उपत्यकाका जीवन्त सम्पदाहरूको अफलाइन अडियो र नक्सा अनुभव।"
      },
      highlights: [
        "Worship vs. Sightseeing Modes",
        "Lock-Screen Audio & <15 MB Offline Pack",
        "Interactive Heritage Studio Map Editor"
      ],
      accentColor: "#1F6E78",
      href: walksUrl
    },
    {
      slug: "makes",
      name: { en: "Nepal Makes", ne: "नेपाल मेक्स" },
      subdomain: "makes.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "Showcase of Goods & Entities Crafted in Nepal",
        ne: "नेपालमा निर्मित मौलिक वस्तु र उद्यम प्रदर्शनी"
      },
      description: {
        en: "Curated directory spotlighting authentic Nepali-made goods, artisan cooperatives, family workshops, and independent studios across all 7 provinces.",
        ne: "सातै प्रदेशका हस्तकला, अर्गानिक चिया, ढाका, अल्लो र नेपाली उद्यमहरूको प्रमाणित प्रदर्शनी।"
      },
      highlights: [
        "All 7 Provinces Represented",
        "Verified Maker & Cooperative Profiles",
        "Export-Ready Provenance Badges"
      ],
      accentColor: "#D98A16",
      href: makesUrl
    },
    {
      slug: "competes",
      name: { en: "Nepal Competes", ne: "नेपाल कम्पिट्स" },
      subdomain: "competes.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "Trail Races, Hackathons, Esports & National Challenges",
        ne: "दौड, ह्याकाथन, ई-स्पोर्ट्स र राष्ट्रिय प्रतिस्पर्धा"
      },
      description: {
        en: "Unified registration, verified leaderboards, and transparent prize pools for Himalayan ultra-trails, civic hackathons, and youth tournaments.",
        ne: "हिमाली दौड, प्रविधि ह्याकाथन र युवा प्रतियोगिताहरूका लागि एकीकृत दर्ता र नतिजा प्रणाली।"
      },
      highlights: [
        "Verified Timing & Leaderboards",
        "Team & Solo Registration",
        "Community Sponsor Pools"
      ],
      accentColor: "#7C3AED",
      href: competesUrl
    },
    {
      slug: "invests",
      name: { en: "Nepal Invests", ne: "नेपाल इन्भेस्ट्स" },
      subdomain: "invests.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "Diaspora & Local Capital for Nepali Founders & SMEs",
        ne: "नेपाली उद्यमी र साना व्यवसायका लागि लगानी मञ्च"
      },
      description: {
        en: "Transparent deal discovery connecting Nepali diaspora angels, local syndicates, and impact funds with vetted high-growth ventures in Nepal.",
        ne: "नेपाली स्टार्टअप र उत्पादनमूलक उद्यमहरूलाई स्वदेशी तथा प्रवासी लगानीकर्तासँग जोड्ने मञ्च।"
      },
      highlights: [
        "Vetted Founder Profiles",
        "Diaspora Syndicate Tools",
        "Impact & SME Deal Rooms"
      ],
      accentColor: "#2E6F40",
      href: investsUrl
    },
    {
      slug: "innovates",
      name: { en: "Nepal Innovates", ne: "नेपाल इनोभेट्स" },
      subdomain: "innovates.nepalinmotion.com",
      status: "live",
      tagline: {
        en: "Open R&D, Civic Tech & Himalayan Climate Labs",
        ne: "खुला अनुसन्धान, सिभिक टेक र हिमाली प्रविधि ल्याब"
      },
      description: {
        en: "Collaborative hub for open-source Nepali software, low-power mountain telemetry, agri-tech pilots, and research fellowships.",
        ne: "खुला स्रोत सफ्टवेयर, हिमाली मौसम सेन्सर, कृषि प्रविधि र अनुसन्धान परियोजनाहरूको साझा थलो।"
      },
      highlights: [
        "Open-Source Nepali Tooling",
        "Climate & Telemetry Pilots",
        "Research & Builder Fellowships"
      ],
      accentColor: "#0F766E",
      href: innovatesUrl
    }
  ];
}
