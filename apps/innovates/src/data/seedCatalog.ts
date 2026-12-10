import type { InnovationProject, ResearchLab } from "../lib/types";

export const INITIAL_LABS: ResearchLab[] = [
  {
    id: "lab-khumbu-glacier",
    name: {
      en: "Koshi Cryosphere & Mountain Telemetry Lab",
      ne: "कोशी हिमनदी र पर्वतीय सेन्सर ल्याब"
    },
    type: "Climate Field Lab",
    province: "Koshi",
    district: "Solukhumbu",
    foundedYear: 2021,
    contributors: 28,
    openSourceLicense: "Apache-2.0 / CERN-OHL",
    focusTags: ["GLOF Sensors", "LoRaWAN", "Solar Telemetry"],
    mission: {
      en: "Building ultra-low-power glacial lake level and permafrost sensors maintained jointly with local Sherpa mountain technicians.",
      ne: "स्थानीय प्राविधिकहरूसँग मिलेर हिमताल र जलवायु निगरानी गर्ने खुला सेन्सर प्रविधि विकास गर्ने ल्याब।"
    }
  },
  {
    id: "lab-madhesh-hydro",
    name: {
      en: "Terai River & Flood-Resilience Collective",
      ne: "तराई नदी र बाढी पूर्वसूचना समूह"
    },
    type: "Rural Telemetry Collective",
    province: "Madhesh",
    district: "Rautahat",
    foundedYear: 2022,
    contributors: 19,
    openSourceLicense: "MIT",
    focusTags: ["SMS Flood Alerts", "Ultrasonic Gauges", "Maithili Voice"],
    mission: {
      en: "Deploying community-owned ultrasonic river gauges that broadcast Maithili and Bhojpuri flood alerts over GSM and FM radio.",
      ne: "बागमती र लालबकैया नदीमा बाढीको पूर्वसूचना मैथिली र भोजपुरीमा पठाउने सामुदायिक सेन्सर समूह।"
    }
  },
  {
    id: "lab-valley-civic",
    name: {
      en: "Kathmandu Open Civic & Nepali AI Guild",
      ne: "काठमाडौं खुला सिभिक र नेपाली एआई गिल्ड"
    },
    type: "Civic Tech Guild",
    province: "Bagmati",
    district: "Lalitpur",
    foundedYear: 2019,
    contributors: 64,
    openSourceLicense: "MIT / CC-BY-4.0",
    focusTags: ["Devanagari OCR", "Nepali ASR", "Open Municipal Data"],
    mission: {
      en: "Maintaining open datasets, Nepali speech-to-text models, and municipal budget transparency tools for developers across Nepal.",
      ne: "खुला नेपाली डेटासेट, देवनागरी ओसिआर र नगरपालिकाको खुला डेटा प्रविधि निर्माण गर्ने गिल्ड।"
    }
  },
  {
    id: "lab-pokhara-slope",
    name: {
      en: "Gandaki Geohazard & Makerspace Lab",
      ne: "गण्डकी भू-जोखिम र मेकर्सस्पेस ल्याब"
    },
    type: "Open Hardware Makerspace",
    province: "Gandaki",
    district: "Kaski",
    foundedYear: 2020,
    contributors: 31,
    openSourceLicense: "CERN-OHL-S",
    focusTags: ["Landslide Mesh", "3D-Printed Enclosures", "Micro-Hydro IoT"],
    mission: {
      en: "Open hardware makerspace engineering weatherproof slope-tilt sensors and micro-hydro load controllers for mid-hill communities.",
      ne: "पहिरो निगरानी सेन्सर र माइक्रो-हाइड्रो कन्ट्रोलर निर्माण गर्ने खुला हार्डवेयर ल्याब।"
    }
  },
  {
    id: "lab-lumbini-air",
    name: {
      en: "Lumbini Clean-Air & Urban Sensing Group",
      ne: "लुम्बिनी स्वच्छ वायु सेन्सर अनुसन्धान समूह"
    },
    type: "University Research Group",
    province: "Lumbini",
    district: "Rupandehi",
    foundedYear: 2022,
    contributors: 22,
    openSourceLicense: "MIT",
    focusTags: ["PM2.5 Mesh", "Open AQI API", "School Weather Nodes"],
    mission: {
      en: "Student and faculty researchers calibrating low-cost PM2.5 air-quality sensors across schools and heritage zones in Lumbini.",
      ne: "लुम्बिनी क्षेत्रका विद्यालय र सम्पदा स्थलमा वायु गुणस्तर मापन गर्ने खुला सेन्सर समूह।"
    }
  },
  {
    id: "lab-karnali-offgrid",
    name: {
      en: "Karnali Off-Grid Energy & Agri-IoT Studio",
      ne: "कर्णाली अफ-ग्रिड ऊर्जा र कृषि आईओटी स्टुडियो"
    },
    type: "Open Hardware Makerspace",
    province: "Karnali",
    district: "Jumla",
    foundedYear: 2023,
    contributors: 14,
    openSourceLicense: "GPL-3.0 / CERN-OHL",
    focusTags: ["Solar Cold-Chain", "Offline Mesh", "Orchard Telemetry"],
    mission: {
      en: "Designing repairable solar-thermal controllers and offline-first orchard monitoring kits built for high-altitude winters.",
      ne: "उच्च हिमाली हावापानीका लागि मर्मतयोग्य सौर्य कन्ट्रोलर र बगैँचा निगरानी प्रविधि बनाउने स्टुडियो।"
    }
  },
  {
    id: "lab-farwest-forest",
    name: {
      en: "Sudurpashchim Forest & Biodiversity Telemetry Lab",
      ne: "सुदूरपश्चिम वन र जैविक विविधता सेन्सर ल्याब"
    },
    type: "Climate Field Lab",
    province: "Sudurpashchim",
    district: "Doti",
    foundedYear: 2023,
    contributors: 16,
    openSourceLicense: "Apache-2.0",
    focusTags: ["Wildfire Early Alert", "Acoustic Bio-Sensing", "Community Forestry"],
    mission: {
      en: "Partnering with community forest user groups to deploy solar smoke-detection relays and open biodiversity acoustic monitors.",
      ne: "सामुदायिक वन उपभोक्ता समूहसँग मिलेर डढेलो पूर्वसूचना र जैविक विविधता अनुगमन गर्ने ल्याब।"
    }
  }
];

export const INITIAL_PROJECTS: InnovationProject[] = [
  {
    id: "proj-glof-lora",
    labId: "lab-khumbu-glacier",
    title: {
      en: "HimalNode: Glacial Lake LoRa Early-Warning Mesh",
      ne: "हिमालनोड: हिमताल लोरा पूर्वसूचना सञ्जाल"
    },
    domain: "climate-telemetry",
    maturity: "Field Pilot",
    province: "Koshi",
    district: "Solukhumbu",
    license: "Apache-2.0",
    openForContributors: true,
    activePilots: 6,
    techStack: ["LoRaWAN", "Rust Embedded", "Solar MPPT", "Open Telemetry"],
    summary: {
      en: "Sub-zero rated water-level and moraine vibration nodes relaying real-time telemetry 18 km down-valley without cellular towers.",
      ne: "मोबाइल टावरबिना नै १८ कि.मी. तलसम्म हिमतालको सतह र कम्पनको प्रत्यक्ष जानकारी पठाउने सेन्सर नोड।"
    },
    fieldNotes:
      "Tested down to -22°C near Imja Valley with 14-day cloudy-weather battery autonomy using LiFePO4 packs.",
    accentColor: "#0F766E"
  },
  {
    id: "proj-terai-flood-sms",
    labId: "lab-madhesh-hydro",
    title: {
      en: "NadiAlert: Community River Gauge & Voice Broadcast",
      ne: "नदीअलर्ट: सामुदायिक नदी मापन र आवाज सूचना"
    },
    domain: "disaster-resilience",
    maturity: "Production Open-Source",
    province: "Madhesh",
    district: "Rautahat",
    license: "MIT",
    openForContributors: true,
    activePilots: 11,
    techStack: ["ESP32", "Ultrasonic Sensor", "GSM SMS", "Maithili IVR"],
    summary: {
      en: "Solar bridge-mounted river-height gauges triggering automated local-language voice calls to ward volunteers 4 hours before embankment breach.",
      ne: "नदीको सतह बढ्नासाथ वडा स्वयंसेवकहरूलाई स्थानीय भाषामा स्वचालित फोन अलर्ट पठाउने खुला प्रणाली।"
    },
    fieldNotes:
      "Deployed across 11 bridge crossings; BOM cost under $85 per station using locally sourced aluminum housings.",
    accentColor: "#9E2A2B"
  },
  {
    id: "proj-nepali-asr",
    labId: "lab-valley-civic",
    title: {
      en: "BhasaOpen: Nepali & Regional Speech-to-Text Toolkit",
      ne: "भाषाओपन: नेपाली र क्षेत्रीय भाषा स्पिच टुलकिट"
    },
    domain: "nepali-nlp",
    maturity: "Production Open-Source",
    province: "Bagmati",
    district: "Lalitpur",
    license: "MIT",
    openForContributors: true,
    activePilots: 18,
    techStack: ["PyTorch", "ONNX", "Devanagari", "WebAssembly"],
    summary: {
      en: "Lightweight offline-capable Nepali, Newari, and Maithili speech recognition and Devanagari OCR models for civic helplines and clinics.",
      ne: "अफलाइन चल्ने नेपाली, नेवारी र मैथिली आवाज पहिचान तथा देवनागरी ओसिआर खुला मोडेल।"
    },
    fieldNotes:
      "Runs quantized in-browser via WebAssembly with <120 MB footprint for rural municipal kiosks.",
    accentColor: "#1F6E78"
  },
  {
    id: "proj-slope-mesh",
    labId: "lab-pokhara-slope",
    title: {
      en: "PahiroSense: Open Landslide Tilt & Soil-Moisture Mesh",
      ne: "पहिरोसेन्स: खुला पहिरो र माटोको चिस्यान सेन्सर"
    },
    domain: "open-hardware",
    maturity: "Field Pilot",
    province: "Gandaki",
    district: "Kaski",
    license: "CERN-OHL-S",
    openForContributors: true,
    activePilots: 8,
    techStack: ["KiCad PCB", "IMU Tilt", "Capacitive Soil", "Meshtastic"],
    summary: {
      en: "Open-schematic hillside sensor stakes that alert highway crews and villages when monsoon saturation and micro-tilt cross safety thresholds.",
      ne: "बर्खामा माटोको चिस्यान र भिरालोपनको जोखिम नापी गाउँ र राजमार्गमा पूर्वसूचना दिने खुला हार्डवेयर।"
    },
    fieldNotes:
      "PCB layouts and 3D-printable PETG stakes published for rapid fabrication in Pokhara and Kathmandu labs.",
    accentColor: "#D98A16"
  },
  {
    id: "proj-lumbini-aqi",
    labId: "lab-lumbini-air",
    title: {
      en: "SwachhaVayu: Open School Air-Quality Telemetry",
      ne: "स्वच्छवायु: विद्यालयस्तरीय खुला वायु गुणस्तर सञ्जाल"
    },
    domain: "civic-tech",
    maturity: "Production Open-Source",
    province: "Lumbini",
    district: "Rupandehi",
    license: "MIT",
    openForContributors: false,
    activePilots: 15,
    techStack: ["TypeScript", "PM2.5 Laser", "Open Data API", "MQTT"],
    summary: {
      en: "Real-time hyperlocal particulate dashboard calibrated against reference monitors, empowering schools to adjust outdoor schedules.",
      ne: "विद्यालय र समुदायका लागि प्रत्यक्ष वायु प्रदूषण सूचकाङ्क देखाउने खुला डेटा प्लेटफर्म।"
    },
    fieldNotes:
      "Public CSV and JSON feeds updated every 5 minutes; adopted by 15 community schools across Rupandehi.",
    accentColor: "#2E6F40"
  },
  {
    id: "proj-karnali-coldctrl",
    labId: "lab-karnali-offgrid",
    title: {
      en: "HimCold: Off-Grid Solar Cold-Room Controller",
      ne: "हिमकोल्ड: अफ-ग्रिड सौर्य चिस्यान कन्ट्रोलर"
    },
    domain: "agri-iot",
    maturity: "Prototype",
    province: "Karnali",
    district: "Jumla",
    license: "GPL-3.0",
    openForContributors: true,
    activePilots: 3,
    techStack: ["MicroPython", "DC Compressor", "Phase-Change Ice", "Bluetooth"],
    summary: {
      en: "Open-source thermal-battery controller maximizing daytime solar harvest to keep apple and herb storage rooms at 2°C overnight.",
      ne: "दिउँसोको सौर्य ऊर्जा सञ्चय गरी रातभरि स्याउ र जडिबुटी चिसो राख्ने खुला कन्ट्रोलर।"
    },
    fieldNotes:
      "Cuts battery bank cost by 40% by storing cooling capacity in modular saltwater phase-change packs.",
    accentColor: "#0F766E"
  },
  {
    id: "proj-forest-smoke",
    labId: "lab-farwest-forest",
    title: {
      en: "BanRakshak: Community Forest Fire Smoke Relay",
      ne: "वनरक्षक: सामुदायिक वन डढेलो पूर्वसूचना रिले"
    },
    domain: "climate-telemetry",
    maturity: "Field Pilot",
    province: "Sudurpashchim",
    district: "Doti",
    license: "Apache-2.0",
    openForContributors: true,
    activePilots: 5,
    techStack: ["LoRa Mesh", "VOC/Smoke Sensor", "Thermal IR", "Offline Map"],
    summary: {
      en: "Ridge-mounted solar smoke and thermal anomaly beacons giving community forest rangers early coordinates before dry-season fires spread.",
      ne: "सुख्खा याममा सामुदायिक वनमा डढेलो फैलनुअघि नै स्थान पहिचान गरी सूचना दिने सौर्य सेन्सर।"
    },
    fieldNotes:
      "Piloted with 5 community forest user groups in Doti and Dadeldhura during spring fire season.",
    accentColor: "#7C3AED"
  }
];
