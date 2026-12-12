import { haversineMeters } from "./geo.js";

export type PlatformLocale = "en" | "ne";

export interface LocalizedText {
  en: string;
  ne: string;
}

export type RiskLevel = "low" | "medium" | "high";

export type EventCategoryId =
  | "cultural_festivals"
  | "adventure_trekking"
  | "heritage_workshops"
  | "homestays"
  | "preservation_fundraisers"
  | "spiritual_retreats"
  | "student_food_tours"
  | "newari_birthday"
  | "trekking_guides"
  | "festival_core_quota"
  | "community_yagya";

export interface EventCategoryMeta {
  id: EventCategoryId;
  label: LocalizedText;
  riskLevel: RiskLevel;
  requiresEmergencyContact: boolean;
  primaryHost: string;
  regulatoryApproval: string;
  pricingModel: string;
}

export const EVENT_CATEGORIES: readonly EventCategoryMeta[] = [
  {
    id: "cultural_festivals",
    label: { en: "Cultural & Religious Festivals", ne: "सांस्कृतिक तथा धार्मिक चाडपर्व" },
    riskLevel: "medium",
    requiresEmergencyContact: false,
    primaryHost: "Guthi Trustees & Ward Cultural Leads",
    regulatoryApproval: "Ward Permission & Community Vetting",
    pricingModel: "Fixed Ticket / Guided Fee"
  },
  {
    id: "adventure_trekking",
    label: { en: "Adventure Sports & Trekking", ne: "साहसिक खेलकुद तथा पदयात्रा" },
    riskLevel: "high",
    requiresEmergencyContact: true,
    primaryHost: "Certified Agencies & Mountain Guides",
    regulatoryApproval: "TAAN / NMA / CAAN Certification",
    pricingModel: "Commercial Tour Rate"
  },
  {
    id: "heritage_workshops",
    label: { en: "Community & Heritage Workshops", ne: "समुदाय तथा सम्पदा कार्यशाला" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Master Artisans & Guild Elders",
    regulatoryApproval: "Ward Business Verification",
    pricingModel: "Workshop Fee per Seat"
  },
  {
    id: "homestays",
    label: { en: "Homestays & Village Immersion", ne: "होमस्टे तथा ग्रामीण अनुभव" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Community Homestay Committees",
    regulatoryApproval: "NTB / Local Municipality Registration",
    pricingModel: "All-inclusive Nightly Rate"
  },
  {
    id: "preservation_fundraisers",
    label: { en: "Cultural Preservation Fundraisers", ne: "सम्पदा संरक्षण कोष संकलन" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Non-profits & Restoration Committees",
    regulatoryApproval: "Municipal Approval & Audit Trail",
    pricingModel: "Voluntary Donation / Fixed Ticket"
  },
  {
    id: "spiritual_retreats",
    label: { en: "Spiritual Retreats", ne: "आध्यात्मिक साधना" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Monastic Orders & Certified Masters",
    regulatoryApproval: "Institutional Accreditation",
    pricingModel: "Facility & Instruction Fee"
  },
  {
    id: "student_food_tours",
    label: { en: "Student-Led Food Tours", ne: "विद्यार्थी नेतृत्वको खाना यात्रा" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Verified University Youth Groups",
    regulatoryApproval: "Health & First-Aid Verification",
    pricingModel: "Fixed Walking Fee"
  },
  {
    id: "newari_birthday",
    label: { en: "Traditional Newari Birthday", ne: "परम्परागत नेवारी जन्मदिन" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Local Newari Families & Householders",
    regulatoryApproval: "Community Vetting & Host KYC",
    pricingModel: "Hosting Experience Fee"
  },
  {
    id: "trekking_guides",
    label: { en: "Customizable Trekking Guides", ne: "अनुकूलन योग्य पदयात्रा गाइड" },
    riskLevel: "high",
    requiresEmergencyContact: true,
    primaryHost: "TAAN-Licensed Mountain Guides",
    regulatoryApproval: "Government License & TIMS Handling",
    pricingModel: "Hourly / Daily Guide Rate"
  },
  {
    id: "festival_core_quota",
    label: { en: "Major Festival Core Team Quota", ne: "प्रमुख जात्रा मूल समिति कोटा" },
    riskLevel: "medium",
    requiresEmergencyContact: true,
    primaryHost: "Official Guthi Elders & Committee Chairs",
    regulatoryApproval: "Exclusive Guthi Board Resolution",
    pricingModel: "VIP Access Pass / Contribution"
  },
  {
    id: "community_yagya",
    label: { en: "Community Yagya & Fire Rituals", ne: "सामुदायिक यज्ञ तथा हवन" },
    riskLevel: "low",
    requiresEmergencyContact: false,
    primaryHost: "Community Groups & Temple Committees",
    regulatoryApproval: "Ward Notification & Open Audits",
    pricingModel: "Transparent Voluntary Donation"
  }
];

export type HostProfileType = "individual" | "group" | "organization";
export type InvitesHostType = HostProfileType;

export const INVITES_HOST_TYPES: readonly InvitesHostType[] = [
  "individual",
  "group",
  "organization"
];

export interface InvitesHostTypeMeta {
  id: InvitesHostType;
  label: LocalizedText;
  description: string;
  requirements: string[];
}

export const INVITES_HOST_TYPE_META: Record<InvitesHostType, InvitesHostTypeMeta> = {
  individual: {
    id: "individual",
    label: { en: "Individual Host", ne: "व्यक्तिगत आयोजक" },
    description:
      "Independent facilitators, mountain guides, workshop hosts, and solo community organizers.",
    requirements: [
      "Government-issued ID (Citizenship, Passport, or Driving License)",
      "Personal PAN number",
      "Live selfie verification"
    ]
  },
  group: {
    id: "group",
    label: { en: "Group / Collective", ne: "समूह / सामुदायिक टोली" },
    description:
      "Community clubs, trekking collectives, student societies, and recurring meetup groups.",
    requirements: [
      "Lead organizer government ID & PAN",
      "Group name, charter/description & co-organizer contact",
      "Ward notification for public gatherings"
    ]
  },
  organization: {
    id: "organization",
    label: { en: "Organization (KYB)", ne: "दर्ता संस्था / कम्पनी" },
    description:
      "Legally registered businesses, venues, event companies, cooperatives, and NGOs.",
    requirements: [
      "OCR / Department of Industry company registration certificate",
      "Company PAN / VAT registration",
      "Ward business registration & authorized signatory ID"
    ]
  }
};

export function isValidInvitesHostType(value: unknown): value is InvitesHostType {
  return (
    value === "individual" || value === "group" || value === "organization"
  );
}

export type WalksUserRole = "admin" | "editor" | "visitor";
export type AssignableWalksRole = "editor" | "visitor";

export const WALKS_USER_ROLES: readonly WalksUserRole[] = [
  "admin",
  "editor",
  "visitor"
];

export const ASSIGNABLE_WALKS_ROLES: readonly AssignableWalksRole[] = [
  "editor",
  "visitor"
];

export function isValidWalksUserRole(value: unknown): value is WalksUserRole {
  return value === "admin" || value === "editor" || value === "visitor";
}

export function isWalksAdmin(role: WalksUserRole | null | undefined): boolean {
  return role === "admin";
}

export function canEditWalkSite(
  role: WalksUserRole | null | undefined,
  assignedSites: readonly string[] = [],
  siteId?: string
): boolean {
  if (role === "admin") return true;
  if (role !== "editor") return false;
  if (!siteId || assignedSites.length === 0) return true;
  return assignedSites.includes("*") || assignedSites.includes(siteId);
}

/**
 * Enforces Nepal Walks role-assignment rules:
 * - Only `admin` users can assign `editor` or `visitor` roles.
 * - Neither `editor` nor `visitor` can assign or modify any role.
 * - Existing `admin` users cannot be modified in-app and `admin` cannot be assigned in-app.
 */
export function canAssignWalksRole(
  actorRole: WalksUserRole | null | undefined,
  targetCurrentRole: WalksUserRole,
  nextRole: unknown
): { allowed: boolean; reason?: string } {
  if (actorRole !== "admin") {
    return {
      allowed: false,
      reason: "Only Nepal Walks admins can assign editor or visitor roles."
    };
  }
  if (targetCurrentRole === "admin") {
    return {
      allowed: false,
      reason: "Admin accounts cannot be modified via in-app role management."
    };
  }
  if (nextRole !== "editor" && nextRole !== "visitor") {
    return {
      allowed: false,
      reason: "Admins can only assign the 'editor' or 'visitor' role."
    };
  }
  return { allowed: true };
}

export type HostVerificationTier =
  | "unverified"
  | "identity_verified"
  | "community_superhost";

export type TrustTagId =
  | "identity_verified"
  | "community_vouched"
  | "emergency_ready"
  | "eco_local_certified";

export interface TrustTagMeta {
  id: TrustTagId;
  label: LocalizedText;
  description: string;
}

export const TRUST_TAG_META: Record<TrustTagId, TrustTagMeta> = {
  identity_verified: {
    id: "identity_verified",
    label: { en: "Identity Verified", ne: "पहिचान प्रमाणित" },
    description: "Host identity confirmed via Citizenship, Passport, or PAN/VAT."
  },
  community_vouched: {
    id: "community_vouched",
    label: { en: "Community Vouched", ne: "समुदायद्वारा प्रमाणित" },
    description: "Reviewed and rated positively by 5+ past participants."
  },
  emergency_ready: {
    id: "emergency_ready",
    label: { en: "Emergency Ready", ne: "आपतकालीन तयार" },
    description: "Mandatory emergency contacts and first-aid protocols verified."
  },
  eco_local_certified: {
    id: "eco_local_certified",
    label: { en: "Eco / Local Certified", ne: "स्थानीय तथा इको प्रमाणित" },
    description: "Eco-friendly or indigenous community-hosted experience."
  }
};

export type PaymentGateway = "esewa" | "khalti" | "connectips" | "stripe";

export const SEAT_LOCK_DURATION_MS = 10 * 60 * 1000;
export const WAITLIST_CLAIM_WINDOW_MS = 15 * 60 * 1000;

export interface EmergencyNumber {
  id: string;
  label: LocalizedText;
  number: string;
  note: string;
}

export const NEPAL_EMERGENCY_NUMBERS: readonly EmergencyNumber[] = [
  {
    id: "police",
    label: { en: "Nepal Police", ne: "नेपाल प्रहरी" },
    number: "100",
    note: "24/7 National Emergency"
  },
  {
    id: "fire",
    label: { en: "Fire Department", ne: "दमकल सेवा" },
    number: "101",
    note: "Fire & Rescue"
  },
  {
    id: "ambulance",
    label: { en: "Red Cross Ambulance", ne: "एम्बुलेन्स सेवा" },
    number: "102",
    note: "Medical Emergency"
  },
  {
    id: "tourist_police",
    label: { en: "Tourist Police", ne: "पर्यटक प्रहरी" },
    number: "1144",
    note: "Multilingual Visitor Assistance"
  }
];

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  bloodGroup?: string;
  allergyNotes?: string;
}

export interface HostSummary {
  id: string;
  name: string;
  profileType: HostProfileType;
  tier: HostVerificationTier;
  rating: number;
  completedEvents: number;
  wardOrDistrict: string;
  whatsappPhone?: string;
}

export interface EventListing {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  category: EventCategoryId;
  district: string;
  venueName: string;
  coords: [number, number];
  dateAd: string;
  dateBs: string;
  startTime: string;
  durationLabel: string;
  priceNpr: number;
  priceUsd: number;
  capacity: number;
  seatsBooked: number;
  waitlistCount: number;
  trustTags: TrustTagId[];
  host: HostSummary;
  gearNotes: string[];
  itinerary: string[];
  wardPermitStatus: "approved" | "pending" | "not_required";
  linkedWalkSiteId?: string;
}

export type KycStatus = "pending" | "approved" | "rejected";

export interface KycSubmission {
  id: string;
  hostName: string;
  profileType: HostProfileType;
  mobileNumber: string;
  email: string;
  district: string;
  documentType: "citizenship" | "passport" | "driving_license" | "ocr_pan_vat";
  panNumber: string;
  wardPermitSubmitted: boolean;
  submittedAt: string;
  status: KycStatus;
  requestedTier: HostVerificationTier;
  notes?: string;
}

export type HazardSeverity = "advisory" | "warning" | "critical";

export interface GeofenceHazardAlert {
  id: string;
  title: LocalizedText;
  description: string;
  severity: HazardSeverity;
  center: [number, number];
  radiusMeters: number;
  affectedDistrict: string;
  active: boolean;
  createdAt: string;
}

export interface RefundQuote {
  refundPercent: number;
  gatewayFeePercent: number;
  netRefundPercent: number;
  reason: string;
}

export function calculateRefundQuote(
  hoursBeforeEvent: number,
  cancelledBy: "participant" | "host" | "weather"
): RefundQuote {
  if (cancelledBy === "host") {
    return {
      refundPercent: 100,
      gatewayFeePercent: 0,
      netRefundPercent: 100,
      reason: "Host cancellation or postponement: 100% automated full refund."
    };
  }
  if (cancelledBy === "weather") {
    return {
      refundPercent: 100,
      gatewayFeePercent: 0,
      netRefundPercent: 100,
      reason: "Force majeure / severe weather hazard: 100% automated full refund."
    };
  }
  if (hoursBeforeEvent > 48) {
    return {
      refundPercent: 100,
      gatewayFeePercent: 3,
      netRefundPercent: 97,
      reason: "Cancelled > 48 hours before event: full refund minus 3% gateway fee."
    };
  }
  if (hoursBeforeEvent >= 24) {
    return {
      refundPercent: 50,
      gatewayFeePercent: 0,
      netRefundPercent: 50,
      reason: "Cancelled 24–48 hours before event: 50% refund."
    };
  }
  return {
    refundPercent: 0,
    gatewayFeePercent: 0,
    netRefundPercent: 0,
    reason: "Cancelled < 24 hours before event: non-refundable."
  };
}

export function isPointInsideGeofence(
  coords: [number, number],
  alert: Pick<GeofenceHazardAlert, "center" | "radiusMeters" | "active">
): boolean {
  if (!alert.active) return false;
  return haversineMeters(coords, alert.center) <= alert.radiusMeters;
}

export function getSeatsRemaining(
  listing: Pick<EventListing, "capacity" | "seatsBooked">
): number {
  return Math.max(0, listing.capacity - listing.seatsBooked);
}
