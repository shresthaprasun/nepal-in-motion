# **Product Requirement Document: Nepal Invites**

*Comprehensive product specification for local event discovery, community ticketing, and safety in Nepal.*

| Document Metadata | Details |
| :---- | :---- |
| **Project Title** | Nepal Invites |
| **Document Author** | Prasun Shrestha |
| **Current Date** | September 27, 2026 |
| **Version** | 1.0 (MVP Scope) |
| **Target Launch Date** | Date |
| **Lead Technical Sign-off** | Person |

# **Executive Summary**

Nepal Invites is a localized experience and event discovery platform designed to connect event hosts—ranging from individual local guides and cultural artisans to commercial workshop organizers—with domestic and international participants across Nepal.

Operating in a region characterized by varying network reliability, diverse localized payment ecosystems, and rugged geography, Nepal Invites bridges the digital-physical divide. The platform prioritizes high trust through progressive host verification, reliable offline-first digital ticketing, automated financial settlement, and integrated, geofenced safety protocols. By simplifying discovery and ticketing while ensuring traveler safety, Nepal Invites empowers local event communities and offers frictionless access to authentic experiences across urban and semi-remote districts.

# **Target Audience & Unique Value Proposition**

## **Target Audience Segments**

* **Local Experience Hosts & Organizers**: Cultural instructors, trekking guides, local community groups, pop-up workshop creators, and event managers seeking streamlined booking and automated local payout settlement.  
* **Domestic Adventurers & Residents**: Urban professionals and local enthusiasts looking for verified weekend activities, cultural gatherings, workshops, and outdoor excursions.  
* **International Tourists & Expats**: Visitors seeking authentic, non-touristy local experiences backed by clear trust verification, offline pass support, and safety guarantees.

## **Unique Value Proposition (UVP)**

*"Authentic local experiences backed by progressive trust, offline-ready connectivity resilience, and real-time emergency safety."*

* **Offline-First Reliability**: Passes, emergency metadata, and event details accessible without cellular service.  
* **Progressive Host Trust**: Clear visual verification badges building consumer confidence in hyper-local events.  
* **Integrated Local Safety**: Built-in SOS emergency dispatch and geofenced hazard alerts tailored for Nepal's geographical landscape.

# **Core MVP Features**

## **Host Onboarding & Verification**

To establish platform safety and authenticity, hosts undergo a tiered identity verification process prior to publishing paid events.

* **Document Collection**: Upload interface for official identification documents (National ID/Citizenship, Passport, or PAN/VAT Registration for business entities).  
* **KYC Workflow**: Admin review portal to inspect and verify host identities against submitted documentation.  
* **Tiered Host Levels**:  
  * *Unverified Host*: Can create draft listings only; cannot publish or collect payments.  
  * *Identity Verified Host*: Basic documentation verified; can publish standard low-risk gatherings.  
  * *Community Superhost*: High rating history (4.8+), minimum 10 completed events, verified emergency training (for outdoor/trekking hosts).

## **Event Listings with Progressive Trust Tags**

Event listings present key details alongside clear visual trust signals.

* **Listing Attributes**: Event title, detailed description, location coordinates, itinerary breakdown, maximum seat capacity, gear recommendations, and host profile.  
* **Progressive Trust Tags**: Dynamic visual badges rendered on event detail cards:  
  * `Identity Verified`: Host identity confirmed via PAN or Citizenship document.  
  * `Community Vouched`: Event reviewed and rated positively by 5+ past participants.  
  * `Emergency Ready`: Host has configured mandatory emergency contacts and completed first-aid declarations.  
  * `Eco/Local Certified`: Highlights eco-friendly or indigenous community-hosted activities.

## **FCFS Booking & Waitlist**

A real-time First-Come-First-Served (FCFS) seat allocation engine ensures transparent reservation management.

* **Seat Reservation Timer**: Upon initiating checkout, seats are temporarily locked for 10 minutes to allow payment completion.  
* **Dynamic Inventory Countdown**: Live seat availability updates displayed on the listing page.  
* **Automated Waitlist**: Once capacity reaches 100%, users can join an automated waitlist. If a booking is canceled or expires during checkout, the next waitlisted user receives a 15-minute window via push/SMS to claim the open slot.

## **Payment & Periodic Payouts**

Frictionless transactions powered by deep integration with native Nepalese payment infrastructure and global credit card processors.

* **Payment Gateways Supported**:  
  * Local Digital Wallets: eSewa, Khalti.  
  * Interbank Transfers: ConnectIPS.  
  * International Credit/Debit Cards: Stripe integration for foreign tourists.  
* **Escrow Model**: Booking funds are held in escrow until 24 hours after successful event completion.  
* **Periodic Host Payouts**: Automated bi-weekly payout engine transferring accumulated earnings directly to designated host bank accounts or digital wallets upon event settlement.

## **Offline Digital Passes & Metadata**

Ensures entry verification and event detail retrieval even in areas with spotty cellular coverage.

* **Pass Architecture**: Generates an encrypted offline pass stored in local mobile storage (IndexedDB / Native Secure Storage).  
* **Cryptographic QR Code**: Encodes participant ID, booking ID, event ID, and digital signature for offline validation via the Host Scanner app.  
* **Embedded Offline Metadata**: Pass stores full offline text detailing meeting coordinates, host contact number, gear requirements, and offline emergency information.

## **Automated Cancellation & Postponement Refunds**

Transparent, rule-based financial automation for canceled or rescheduled events.

* **Cancellation Rules Matrix**:  
  * *Participant Cancellation \> 48 Hours*: Full refund minus gateway processing fee (3%).  
  * *Participant Cancellation 24–48 Hours*: 50% refund.  
  * *Participant Cancellation \< 24 Hours*: Non-refundable.  
  * *Host Cancellation or Event Postponement*: 100% automated full refund to original payment source.  
* **Force Majeure / Weather Triggers**: System-initiated event cancellations based on severe weather or landslide hazards automatically release full refunds to all attendees.

# **Safety & Emergency Protocols**

## **Mandatory Emergency Contact Onboarding**

* **Profile Enforcement**: Before completing a booking for high-risk or outdoor category events, users must add at least one Emergency Contact (Name, Relationship, Phone Number).  
* **Consent & Sync**: Optional automated SMS notification sent to the designated emergency contact with event details upon booking confirmation.

## **Offline Emergency Info Card**

* **Dedicated Pass View**: A single-tap offline safety card accessible within the mobile app.  
* **Stored Metrics**: Blood group, allergy notes, primary medical conditions, emergency contact numbers, and local regional emergency numbers (Nepal Police: 100, Tourist Police: 1144).

## **SOS Emergency Trigger**

* **Activation Mechanism**: Press-and-hold (3 seconds) SOS button within the active event pass view.  
* **Payload Transmission**: Broadcasts a dual-channel alert (SMS \+ HTTP API when internet is detected) containing exact GPS coordinates, battery level, pass details, and last known timestamp.  
* **Alert Escalation**: Dispatched simultaneously to the user's primary emergency contact, event host, and platform safety operations team.

## **Geofenced Safety Alerts**

* **Location Geofencing**: Administrative dashboard allows platform managers to draw geographic danger boundaries (e.g., severe weather zone, road blockage, strike zone).  
* **Automated Alert Push**: Users with active or upcoming bookings within the geofenced radius receive instant push and SMS advisories with safety protocols or cancellation options.

# **Localization & Communication**

* **Language Support**: Full dual-language localization for English and Nepali (Devanagari script) across both web and mobile interfaces. Language preference toggles seamlessly in settings.  
* **Multi-Channel Communication**:  
  * *In-App Messaging*: Lightweight messaging between host and confirmed participants.  
  * *Fallback SMS*: Critical alerts (booking confirmations, waitlist openings, safety alerts, payment receipts) automatically sent via local SMS gateways when data connection drops.  
  * *Deep-Link Integration*: One-click handoff to WhatsApp and Viber for direct host-participant coordination.

# **Mobile & Web Platform Scope**

\+-----------------------------------------------------------------------+

\|                         NEPAL INVITES PLATFORM                        \|

\+------------------------------------+----------------------------------+

\|          Web Application           \|        Mobile Application        \|

\|  (React / Next.js Responsive Web)   \|   (React Native / Cross-Platform)\|

\+------------------------------------+----------------------------------+

\| \- Host Event Management Dashboard  \| \- Offline Pass Storage & Display \|

\| \- Discovery & Search Portal        \| \- Real-time Navigation & Maps    \|

\| \- Admin KYC & Verification Panel   \| \- Native SOS Trigger & Hardware  \|

\| \- Financial Payouts & Accounting   \| \- Host QR Ticket Scanner Engine  \|

\| \- Public Marketing Pages           \| \- Offline Safety Info Card       \|

\+------------------------------------+----------------------------------+

## **Web Application Scope**

* **Host Management Portal**: Complete dashboard for creating listings, reviewing attendee rosters, monitoring revenue, and initiating payouts.  
* **Platform Admin Panel**: Interface for internal teams to review KYC documents, issue trust tags, manage geofenced safety alerts, and handle refund overrides.  
* **Discovery Web App**: Fully responsive web platform enabling discovery, SEO landing pages, and initial user onboarding.

## **Mobile Application Scope (iOS & Android)**

* **Participant Companion**: Offline-first mobile application focused on event day experience, pass display, offline maps, and emergency triggers.  
* **Host Mobile Pass Scanner**: Camera-based QR verification engine allowing hosts to scan passes offline and sync attendance records once reconnected.

# **Target Key Performance Indicators (KPIs)**

| Metric Category | Key Performance Indicator | Baseline (Launch) | 6-Month Target | 12-Month Target |
| :---- | :---- | :---- | :---- | :---- |
| **User Acquisition** | Monthly Active Users (MAU) | \- | 15,000 | 75,000 |
| **Host Ecosystem** | Verified Active Hosts | \- | 150 | 600 |
| **Booking Volume** | Completed Event Tickets | \- | 3,500 / month | 20,000 / month |
| **Platform Reliability** | Offline Pass Scan Success Rate | 99.5% | 99.9% | 99.99% |
| **Safety Engagement** | Emergency Contact Completion Rate | 80% | 95% | 99% |
| **Settlement Efficiency** | Host Payout SLA (Post-Event) | \< 48 hours | \< 24 hours | Automated (Same-Day) |

