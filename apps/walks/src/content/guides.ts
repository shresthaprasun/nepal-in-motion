export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  tip?: string;
}

export interface TravelGuide {
  siteId: string;
  slug: string;
  title: string;
  shortTitle: string;
  metaDescription: string;
  readingMinutes: number;
  audience: string;
  heroBadge: string;
  summary: string;
  quickFacts: { label: string; value: string }[];
  sections: GuideSection[];
  ctaHeading: string;
  ctaBody: string;
}

export const TRAVEL_GUIDES: TravelGuide[] = [
  {
    siteId: "pashupati",
    slug: "pashupatinath-walking-tour",
    title: "Pashupatinath Self-Guided Walking Tour & Map",
    shortTitle: "Self-Guided Walking Tour & Map",
    metaDescription:
      "Complete 1.4 km self-guided walking loop of Pashupatinath Temple Complex covering West Gate, Bagmati Ghats, Pandra Shivalaya, Mrigasthali Forest, and Kailash Hill.",
    readingMinutes: 5,
    audience: "Independent travelers & first-time visitors",
    heroBadge: "Walking Route · 1.4 km · 65 min",
    summary:
      "Explore Kathmandu's holiest Shiva sanctuary at your own pace without feeling rushed by gate touts. This 1.4 km loop connects 10 open-access architectural and riverside stops—or 9 traditional darshan stops for Hindu devotees.",
    quickFacts: [
      { label: "Distance & Pace", value: "1.4 km · ~65 minutes unhurried" },
      { label: "Entry Hours", value: "Complex open ~4:00 AM – 9:00 PM" },
      { label: "Foreigner Ticket", value: "NPR 1,000 at PADT West/South counters" },
      { label: "Best Light", value: "6:30–9:00 AM or 4:30–7:30 PM (Aarati)" }
    ],
    sections: [
      {
        id: "how-to-start",
        heading: "1. Starting at the West Gate & Choosing Your Mode",
        paragraphs: [
          "Begin at the gilded West Gate plaza where pedestrian lanes converge beside the ticket kiosk, filtered water station, and staffed PADT shoe stands. Before stepping further, decide whether you are following the Sightseeing route (open to all visitors) or the Worship darshan route (including the Hindu-only inner courtyard).",
          "Opening our interactive 2.5D map gives you Stop #1 (West Gate & The Sacred Threshold) completely free so you can orient yourself, locate nearby restrooms, and check the non-Hindu sanctum boundary before deciding on the full 12-stop audio pass."
        ],
        bullets: [
          "Stop #1 — West Gate & The Sacred Threshold (Free audio orientation)",
          "West Plaza Filtered Water Station & Restrooms sit right outside the gate",
          "Download the < 15 MB Offline Walk Pack before entering stone courtyards where 4G dips"
        ]
      },
      {
        id: "river-ghats",
        heading: "2. Walking the Sacred Bagmati Ghats (North to South)",
        paragraphs: [
          "If you are on the Sightseeing path, skirt the northern wall of the main temple courtyard to reach Arya Ghat on the western bank. This is Nepal's most revered cremation terrace, where rituals are performed in quiet dignity beside carved stone lions.",
          "Cross the central stone bridge toward Bhasmeshwar Ghat and pause mid-span to appreciate the terraced river embankments, historic sattal pilgrim rest houses, and Licchavi-era water spouts."
        ],
        tip: "Keep the central stone bridge clear when funeral processions or devotees carrying offerings cross between banks."
      },
      {
        id: "east-bank-panorama",
        heading: "3. East Bank Aarati Steps, Pandra Shivalaya & Ram Mandir",
        paragraphs: [
          "On the eastern bank, climb gently to the Sandhya Aarati steps and the row of fifteen whitewashed Rana-era domes known as Pandra Shivalaya. This elevated terrace is the single best vantage point for non-Hindu visitors to admire Pashupatinath's two-tiered golden pagoda roof and gilded pinnacle.",
          "South of the steps, a stone path leads to Ram Mandir—a peaceful Vaishnavite courtyard tucked beside ancient rock-cut meditation caves where wandering ascetics sheltered during monsoon months."
        ]
      },
      {
        id: "forest-ridge",
        heading: "4. Mrigasthali Deer Forest, Guhyeshwari & Kailash Hill",
        paragraphs: [
          "Ascend the shaded stone staircase behind Pandra Shivalaya into Mrigasthali, the ancient woodland where legend holds Shiva wandered as a golden gazelle. Visit the tall terracotta shikhara of Gorakhnath Temple and continue east to the secluded pipal courtyard of Vishwaroopa.",
          "Loop back via the forested northern trail past Guhyeshwari (a major Shakti Peetha uniting Hindu and Newar Buddhist traditions) and finish atop Kailash Hill among fifth-to-seventh-century Licchavi stone chaityas overlooking the entire valley."
        ],
        bullets: [
          "Carry a reusable bottle—refill at the Pandra Shivalaya tap before climbing Mrigasthali",
          "Do not feed wild spotted deer or macaques along the forest stairways",
          "Budget 15 extra minutes at sunset if you plan to descend back to the East Bank for Sandhya Aarati"
        ]
      }
    ],
    ctaHeading: "Walk with the 2.5D Map & Free Stop #1 Audio",
    ctaBody:
      "Open the interactive Pashupatinath map to switch between Sightseeing and Worship routes, check restroom & shoe-stand pins, and listen to Stop #1 free."
  },
  {
    siteId: "pashupati",
    slug: "pashupatinath-rules-etiquette",
    title: "Pashupatinath Rules & Etiquette for Non-Hindus",
    shortTitle: "Rules & Etiquette for Non-Hindus",
    metaDescription:
      "Clear, respectful Pashupatinath dress code, non-Hindu inner sanctum boundary rules, cremation ghat photography etiquette, and shoe/leather guidelines.",
    readingMinutes: 4,
    audience: "Non-Hindu travelers & mindful photographers",
    heroBadge: "PADT Etiquette · Respectful Visit",
    summary:
      "Pashupatinath is an active fifth-century Hindu pilgrimage sanctuary and cremation site, not a museum. Knowing a few clear boundaries in advance ensures a serene, welcome, and deeply respectful visit.",
    quickFacts: [
      { label: "Inner Sanctum", value: "Reserved strictly for practicing Hindus" },
      { label: "Best Non-Hindu View", value: "East Bank Pandra Shivalaya terrace" },
      { label: "Dress Code", value: "Shoulders & knees covered" },
      { label: "Leather & Shoes", value: "Removed at staffed gate shoe stands" }
    ],
    sections: [
      {
        id: "sanctum-boundary",
        heading: "1. Understanding the Non-Hindu Inner Courtyard Boundary",
        paragraphs: [
          "Entry past the gilded West Gate into the main stone courtyard housing the colossal bronze Nandi and the silver-clad Garbhagriha is strictly reserved for practicing Hindus (including those of Dharmic lineages recognized by the Pashupati Area Development Trust).",
          "There is no need to feel you are missing out: the rest of the 264-hectare UNESCO complex—including the Bagmati riverbanks, both stone bridges, the East Bank Sandhya Aarati steps, Pandra Shivalaya, Ram Mandir, Mrigasthali Forest, and Kailash Hill—is completely open to everyone. Our 2.5D map marks the restricted courtyard clearly in crimson so you never cross by mistake."
        ],
        tip: "Head up to the Pandra Shivalaya terrace on the East Bank for an unobstructed view of the main temple's golden pagoda roof."
      },
      {
        id: "cremation-ghats",
        heading: "2. Etiquette at Arya Ghat & Bhasmeshwar Cremation Ghats",
        paragraphs: [
          "Watching open-air Hindu cremations along the Bagmati can be a profound meditation on impermanence, provided visitors behave as quiet guests at a family funeral.",
          "Observe calmly from the opposite riverbank or designated stone terraces. Never walk onto active cremation platforms, block grieving families, or point telephoto lenses and phone cameras close to mourners or pyres."
        ],
        bullets: [
          "Keep voices low and turn off camera shutter sounds or flash",
          "Never take close-up photos or videos of bereaved families or bodies on pyres",
          "Step aside promptly on narrow stairways for ritual processions"
        ]
      },
      {
        id: "dress-shoes-leather",
        heading: "3. Dress Code, Shoes & Leather Rules",
        paragraphs: [
          "Wear modest clothing that covers shoulders and knees—lightweight trousers or a long skirt and a sleeved top work well in Kathmandu's sun while respecting temple norms.",
          "If entering any shrine pavilion or inner temple zone, remove footwear and all leather items (leather belts, camera straps, bags, and wallets) at the staffed West Gate or South Courtyard shoe stands. Keep small Nepali rupee notes (NPR 20–50) for the token attendant."
        ]
      },
      {
        id: "sadhus-and-guides",
        heading: "4. Sadhus, Guides & Zero-Waste Courtesy",
        paragraphs: [
          "Sadhus (ascetics) seated near Pandra Shivalaya and Ram Mandir are part of the living spiritual fabric, though some pose for portraits in expectation of a donation. Always ask permission before lifting your camera and agree clearly beforehand if an offering is expected.",
          "Ignore unsolicited touts claiming you 'must' hire a guide to view the East Bank, and carry out all plastic bottles and wrappers using the filtered water refill stations along the way."
        ]
      }
    ],
    ctaHeading: "See Restricted Zones & Amenities on the Live Map",
    ctaBody:
      "Launch the Pashupatinath Walk app to view exact non-Hindu boundary overlays, staffed shoe stands, and our free Etiquette & Aarati drawer."
  },
  {
    siteId: "pashupati",
    slug: "sandhya-aarati-timings",
    title: "Sandhya Aarati Timings & Best Viewing Spots",
    shortTitle: "Sandhya Aarati Timings & Spots",
    metaDescription:
      "Daily Bagmati Sandhya Aarati schedule at Pashupatinath (seasonal start times, best East Bank viewing steps, what to expect, and nearby cafes).",
    readingMinutes: 4,
    audience: "Evening visitors, photographers & spiritual seekers",
    heroBadge: "Daily Ceremony · ~6:00 PM – 7:30 PM",
    summary:
      "Every dusk along the Bagmati River, three priests raise towering multi-tiered brass oil lamps in synchronized arcs to the pulse of bells, damaru drums, and conch shells. Here is exactly when to arrive and where to sit.",
    quickFacts: [
      { label: "Daily Schedule", value: "~6:00 PM – 7:30 PM (90 minutes)" },
      { label: "Winter / Summer", value: "~5:45 PM (Dec–Jan) · ~6:15 PM (Jun–Jul)" },
      { label: "When to Arrive", value: "30–40 minutes early (around 5:20 PM)" },
      { label: "Admission", value: "Free & open to all on the East Bank" }
    ],
    sections: [
      {
        id: "exact-timings",
        heading: "1. Daily Timings & Seasonal Adjustments",
        paragraphs: [
          "Bagmati Sandhya Aarati takes place every single evening of the year, rain or shine, generally running from 6:00 PM to 7:30 PM. Because the ceremony is anchored to dusk, priests begin slightly earlier in mid-winter (around 5:45 PM in December and January) and slightly later in peak summer (around 6:15 PM in June and July).",
          "Expect larger crowds on Mondays (Shiva's sacred day), Ekadashi, full-moon evenings, and major festivals such as Maha Shivaratri and Teej—on those nights, arrive at least 45–50 minutes ahead."
        ]
      },
      {
        id: "best-viewpoints",
        heading: "2. Two Best East Bank Viewing Spots",
        paragraphs: [
          "The Aarati altar stands on the eastern riverbank directly opposite Arya Ghat. Non-Hindu visitors and local devotees alike gather freely along the East Bank terraces—no special pass or guide is required.",
          "Choose your spot based on whether you prefer front-row energy or an elevated panoramic angle:"
        ],
        bullets: [
          "East Bank Aarati Main Steps (Arrive by 5:20 PM): Classic seated amphitheater stone steps facing the three priests head-on. Bring a thin scarf or cushion for the cool stone.",
          "Pandra Shivalaya Upper Balcony (Arrive by 5:40 PM): One terrace higher, offering breathing room, standing space, and a dramatic frame combining the oil lamps with Pashupatinath's golden pagoda silhouette."
        ],
        tip: "Keep temple stairways and central walkways clear so latecomers and priests can pass safely."
      },
      {
        id: "ceremony-sequence",
        heading: "3. What Happens During the 90-Minute Ceremony",
        paragraphs: [
          "The ritual opens with meditative Vedic chanting and conch-shell blasts that quiet the riverside chatter. Priests light incense and camphor before lifting heavy multi-tiered brass oil lamps (arati) in sweeping clockwise circles dedicated to Lord Shiva and Mother Bagmati.",
          "As devotional bhajans build in tempo, hundreds of pilgrims clap in unison while small floating leaf lamps drift downstream. Remain seated comfortably or stand quietly along the upper terrace until the final peace benediction."
        ]
      },
      {
        id: "practical-evening-tips",
        heading: "4. Restrooms, Footwear & Post-Aarati Chiya",
        paragraphs: [
          "Before claiming your seat on the East Bank steps, stop by the East Bank Terrace Restrooms tucked behind the southern end of Pandra Shivalaya (open until ~8:30 PM) and top up drinking water at the filtered tap nearby.",
          "After the closing bell, cross back toward the West Gate pedestrian plaza for a quiet cup of spiced masala chiya at a rooftop cafe before catching a taxi or Pathao ride back to Thamel or Patan."
        ]
      }
    ],
    ctaHeading: "Pin the Aarati Viewpoints on Your Phone",
    ctaBody:
      "Open the Pashupatinath interactive map and toggle the Aarati Viewpoints & Restrooms amenity chips to navigate straight to the best East Bank steps."
  }
];

export function getGuideBySlug(slug: string | undefined): TravelGuide | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return TRAVEL_GUIDES.find((guide) => guide.slug === normalized);
}
