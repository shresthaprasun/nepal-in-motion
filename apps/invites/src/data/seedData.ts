import type {
  EventListing,
  GeofenceHazardAlert,
  KycSubmission
} from "@nepal-in-motion/shared";

export const INITIAL_EVENTS: EventListing[] = [
  {
    id: "evt-pashupati-aarati",
    slug: "pashupatinath-sandhya-aarati-walk",
    title: {
      en: "Pashupatinath Sandhya Aarati & Sacred Ghat Walk",
      ne: "पशुपतिनाथ सन्ध्या आरती तथा पवित्र घाट यात्रा"
    },
    subtitle: {
      en: "Evening guided ritual context with reserved East Bank viewing & companion self-guided audio walk.",
      ne: "पूर्वी किनारबाट आरती अवलोकन र अडियो मार्गदर्शक सहितको सांस्कृतिक यात्रा।"
    },
    category: "cultural_festivals",
    district: "Kathmandu",
    venueName: "Arya Ghat East Bank, Pashupatinath",
    coords: [27.71065, 85.35035],
    dateAd: "2026-12-18",
    dateBs: "२०८३ पुष ३",
    startTime: "17:15",
    durationLabel: "2.5 hrs",
    priceNpr: 1200,
    priceUsd: 9,
    capacity: 16,
    seatsBooked: 13,
    waitlistCount: 0,
    trustTags: [
      "identity_verified",
      "community_vouched",
      "emergency_ready",
      "eco_local_certified"
    ],
    host: {
      id: "host-guthi-01",
      name: "Pashupati Heritage Guthi Circle",
      profileType: "organization",
      tier: "community_superhost",
      rating: 4.94,
      completedEvents: 38,
      wardOrDistrict: "Kathmandu Ward 8",
      whatsappPhone: "+977-9841000108"
    },
    gearNotes: [
      "Modest attire covering shoulders and knees",
      "No leather belts or shoes near inner sanctum"
    ],
    itinerary: [
      "West Gate etiquette briefing & shoe stand drop-off",
      "Pandra Shivalaya sunset walk",
      "Bagmati Sandhya Aarati viewing & commentary"
    ],
    wardPermitStatus: "approved",
    linkedWalkSiteId: "pashupati"
  },
  {
    id: "evt-bhaktapur-pottery",
    slug: "bhaktapur-master-pottery-workshop",
    title: {
      en: "Bhaktapur Pottery Square — Master Prajapati Wheel Workshop",
      ne: "भक्तपुर पोटरी स्क्वायर — परम्परागत माटोको भाँडा कार्यशाला"
    },
    subtitle: {
      en: "Hands-on clay throwing with a 5th-generation Prajapati guild elder in Bolachhen.",
      ne: "पाँचौं पुस्ताका प्रजापति गुरुसँग परम्परागत चक्रमा माटोको भाँडा बनाउने अनुभव।"
    },
    category: "heritage_workshops",
    district: "Bhaktapur",
    venueName: "Pottery Square (Talako), Bhaktapur",
    coords: [27.6708, 85.4272],
    dateAd: "2026-12-19",
    dateBs: "२०८३ पुष ४",
    startTime: "10:00",
    durationLabel: "3 hrs",
    priceNpr: 1800,
    priceUsd: 14,
    capacity: 10,
    seatsBooked: 10,
    waitlistCount: 4,
    trustTags: ["identity_verified", "community_vouched", "eco_local_certified"],
    host: {
      id: "host-prajapati-02",
      name: "Krishna Bahadur Prajapati",
      profileType: "individual",
      tier: "community_superhost",
      rating: 4.91,
      completedEvents: 22,
      wardOrDistrict: "Bhaktapur Ward 4"
    },
    gearNotes: ["Clothes that can get clay-dusted", "Apron provided on site"],
    itinerary: [
      "Black clay preparation & kiln tour",
      "Traditional kick-wheel throwing session",
      "Take-home sun-dried diya & chiya"
    ],
    wardPermitStatus: "approved"
  },
  {
    id: "evt-patan-food-tour",
    slug: "patan-galli-student-food-walk",
    title: {
      en: "Patan Hidden Gallis — University Student Food Walk",
      ne: "पाटनका भित्री गल्लीहरू — विद्यार्थी नेतृत्वको खाना यात्रा"
    },
    subtitle: {
      en: "Sample Chatamari, Bara, Yomari, and Juju Dhau across 6 hygiene-vetted courtyards (max 8 guests).",
      ne: "चतामरी, बारा, योमरी र जुजु धौ चाख्दै पाटनका ऐतिहासिक बहालहरूको पैदल यात्रा।"
    },
    category: "student_food_tours",
    district: "Lalitpur",
    venueName: "Patan Durbar Square — Golden Temple Gate",
    coords: [27.6736, 85.3251],
    dateAd: "2026-12-20",
    dateBs: "२०८३ पुष ५",
    startTime: "15:30",
    durationLabel: "2.5 hrs",
    priceNpr: 1500,
    priceUsd: 11,
    capacity: 8,
    seatsBooked: 5,
    waitlistCount: 0,
    trustTags: ["identity_verified", "community_vouched", "emergency_ready"],
    host: {
      id: "host-ku-youth-03",
      name: "Kathmandu Valley Youth Culinary Collective",
      profileType: "organization",
      tier: "identity_verified",
      rating: 4.86,
      completedEvents: 14,
      wardOrDistrict: "Lalitpur Ward 16"
    },
    gearNotes: ["Disclose food allergies before departure", "Refillable water bottle"],
    itinerary: [
      "Hiranya Varna Mahavihar courtyard tasting",
      "Traditional Bara & Samay Baji stop",
      "Fresh steamed Yomari & spiced tea finale"
    ],
    wardPermitStatus: "approved"
  },
  {
    id: "evt-langtang-trek-guide",
    slug: "langtang-valley-custom-licensed-trek",
    title: {
      en: "Langtang Valley Custom Day-by-Day Licensed Trek",
      ne: "लाङटाङ उपत्यका अनुकूलित इजाजतप्राप्त पदयात्रा"
    },
    subtitle: {
      en: "TAAN-verified mountain guide with TIMS permit handling, AMS response kit & satellite SOS.",
      ne: "TAAN प्रमाणित गाइड, TIMS अनुमति र आपतकालीन सुरक्षा उपकरण सहितको पदयात्रा।"
    },
    category: "trekking_guides",
    district: "Rasuwa",
    venueName: "Syabrubesi Trailhead, Rasuwa",
    coords: [28.1636, 85.3358],
    dateAd: "2026-12-23",
    dateBs: "२०८३ पुष ८",
    startTime: "07:00",
    durationLabel: "5 days",
    priceNpr: 18500,
    priceUsd: 138,
    capacity: 6,
    seatsBooked: 3,
    waitlistCount: 0,
    trustTags: ["identity_verified", "emergency_ready", "eco_local_certified"],
    host: {
      id: "host-sherpa-04",
      name: "Pemba Tamang (TAAN #4419)",
      profileType: "individual",
      tier: "community_superhost",
      rating: 4.98,
      completedEvents: 41,
      wardOrDistrict: "Rasuwa District"
    },
    gearNotes: [
      "High-altitude travel insurance mandatory",
      "Emergency contact required prior to checkout",
      "Down jacket & broken-in trekking boots"
    ],
    itinerary: [
      "Syabrubesi to Lama Hotel forest ascent",
      "Langtang Village & Kyanjin Gompa acclimatization",
      "Kyanjin Ri viewpoint & return"
    ],
    wardPermitStatus: "approved"
  },
  {
    id: "evt-newari-sagan",
    slug: "kirtipur-newari-sagan-feast",
    title: {
      en: "Traditional Newari Sagan & Family Samay Baji Gathering",
      ne: "परम्परागत नेवारी सगन तथा पारिवारिक समयबजी भोज"
    },
    subtitle: {
      en: "Intimate Kirtipur household welcome featuring the auspicious Sagan ritual and leaf-plate feast.",
      ne: "कीर्तिपुरको परम्परागत परिवारमा सगन अनुष्ठान र लप्तेमा समयबजी अनुभव।"
    },
    category: "newari_birthday",
    district: "Kathmandu",
    venueName: "Bagh Bhairab Courtyard, Kirtipur",
    coords: [27.6789, 85.2768],
    dateAd: "2026-12-25",
    dateBs: "२०८३ पुष १०",
    startTime: "13:00",
    durationLabel: "3 hrs",
    priceNpr: 2400,
    priceUsd: 18,
    capacity: 6,
    seatsBooked: 4,
    waitlistCount: 0,
    trustTags: ["identity_verified", "eco_local_certified"],
    host: {
      id: "host-maharjan-05",
      name: "Maharjan Family Household",
      profileType: "individual",
      tier: "identity_verified",
      rating: 4.9,
      completedEvents: 9,
      wardOrDistrict: "Kirtipur Ward 1"
    },
    gearNotes: ["Remove footwear before entering home altar room", "Modest attire"],
    itinerary: [
      "Welcome Dhau & traditional Sagan blessing",
      "Guided introduction to Samay Baji ingredients",
      "Shared courtyard lunch & folk stories"
    ],
    wardPermitStatus: "not_required"
  }
];

export const INITIAL_KYC_SUBMISSIONS: KycSubmission[] = [
  {
    id: "kyc-101",
    hostName: "Panauti Community Homestay Committee",
    profileType: "organization",
    mobileNumber: "+977-9851122334",
    email: "panauti.homestay@example.np",
    district: "Kavrepalanchok",
    documentType: "ocr_pan_vat",
    panNumber: "604829110",
    wardPermitSubmitted: true,
    submittedAt: "2026-12-09T09:15:00Z",
    status: "pending",
    requestedTier: "identity_verified",
    notes: "OCR + Ward 7 business registration + NTB homestay certificate attached."
  },
  {
    id: "kyc-102",
    hostName: "Sita Gurung (Pokhara Paragliding Lead)",
    profileType: "individual",
    mobileNumber: "+977-9846019822",
    email: "sita.fly@example.np",
    district: "Kaski",
    documentType: "citizenship",
    panNumber: "109284712",
    wardPermitSubmitted: true,
    submittedAt: "2026-12-10T06:40:00Z",
    status: "pending",
    requestedTier: "community_superhost",
    notes: "CAAN pilot license + Wilderness First Aid certificate verified."
  }
];

export const INITIAL_GEOFENCE_ALERTS: GeofenceHazardAlert[] = [
  {
    id: "geo-rasuwa-01",
    title: {
      en: "Rasuwa Trail Fog & Early Frost Advisory",
      ne: "रसुवा पदमार्गमा कुहिरो तथा तुसारो सतर्कता"
    },
    description:
      "Morning frost reported above 2,800m near Langtang Valley. Microspikes and thermal layers advised for all registered trekkers.",
    severity: "advisory",
    center: [28.1636, 85.3358],
    radiusMeters: 25000,
    affectedDistrict: "Rasuwa",
    active: true,
    createdAt: "2026-12-10T05:30:00Z"
  }
];
