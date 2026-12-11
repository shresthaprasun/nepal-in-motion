"use client";

import { AccountBadge } from "@nepal-in-motion/auth";
import { getEcosystemUrls, type PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useMemo, useState } from "react";
import { INITIAL_COMPETITIONS, INITIAL_ORGANIZERS } from "../data/seedCatalog";
import {
  CATEGORY_LABELS,
  type Competition,
  type CompetitionCategory,
  filterCompetitions,
  filterOrganizers,
  NEPAL_PROVINCES,
  type NepalProvince,
  type OrganizerEntity
} from "../lib/types";
import { CompetitionDetailModal } from "./CompetitionDetailModal";
import { SubmitCompetitionForm } from "./SubmitCompetitionForm";

type ActiveTab = "competitions" | "organizers" | "submit";

const {
  portal: PORTAL_APP_URL,
  invites: INVITES_APP_URL,
  walks: WALKS_APP_URL,
  makes: MAKES_APP_URL
} = getEcosystemUrls();

export function CompetesApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("competitions");
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [organizers, setOrganizers] =
    useState<OrganizerEntity[]>(INITIAL_ORGANIZERS);
  const [competitions, setCompetitions] =
    useState<Competition[]>(INITIAL_COMPETITIONS);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CompetitionCategory | "all">("all");
  const [province, setProvince] = useState<NepalProvince | "all">("all");
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCompetition, setSelectedCompetition] =
    useState<Competition | null>(null);
  const [highlightedOrganizerId, setHighlightedOrganizerId] = useState<
    string | null
  >(null);

  useEffect(() => {
    fetch("/api/competes")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            organizers?: OrganizerEntity[];
            competitions?: Competition[];
          } | null
        ) => {
          if (data?.organizers) setOrganizers(data.organizers);
          if (data?.competitions) setCompetitions(data.competitions);
        }
      )
      .catch(() => {
        // Keep seed catalog if offline
      });
  }, []);

  const organizersById = useMemo(
    () => new Map(organizers.map((org) => [org.id, org])),
    [organizers]
  );

  const filteredCompetitions = useMemo(
    () =>
      filterCompetitions(competitions, organizersById, {
        query,
        category,
        province,
        openOnly
      }),
    [competitions, organizersById, query, category, province, openOnly]
  );

  const filteredOrganizers = useMemo(
    () => filterOrganizers(organizers, query, province),
    [organizers, query, province]
  );

  const totalPrizeLakhs = useMemo(() => {
    const total = competitions.reduce((sum, c) => sum + c.prizePoolNpr, 0);
    return (total / 100000).toFixed(1);
  }, [competitions]);

  return (
    <div className="pillar-shell">
      <header className="pillar-topbar">
        <div className="pillar-topbar-inner">
          <button
            type="button"
            className="pillar-brand"
            onClick={() => setActiveTab("competitions")}
          >
            <span className="pillar-brand-mark" aria-hidden="true">
              NC
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1.02rem" }}>
                Nepal Competes
              </strong>
              <span
                style={{ fontSize: "0.72rem", color: "var(--color-ink-subtle)" }}
              >
                {locale === "ne"
                  ? "दौड, ह्याकाथन, ई-स्पोर्ट्स र राष्ट्रिय प्रतिस्पर्धा"
                  : "Trail Races, Hackathons & National Challenges"}
              </span>
            </span>
          </button>

          <nav className="pillar-nav" aria-label="Nepal Competes navigation">
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "competitions" ? "active" : ""}`}
              onClick={() => setActiveTab("competitions")}
            >
              {locale === "ne" ? "प्रतियोगिताहरू" : "Competitions"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "organizers" ? "active" : ""}`}
              onClick={() => setActiveTab("organizers")}
            >
              {locale === "ne" ? "आयोजक र लिग" : "Organizers & Leagues"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => setActiveTab("submit")}
            >
              {locale === "ne" ? "+ प्रतियोगिता थप्नुहोस्" : "+ Host Event"}
            </button>
            <a className="pillar-nav-btn" href={PORTAL_APP_URL}>
              Nepal in Motion
            </a>
            <a className="pillar-nav-btn" href={INVITES_APP_URL}>
              Invites
            </a>
            <a className="pillar-nav-btn" href={WALKS_APP_URL}>
              Walks
            </a>
            <a className="pillar-nav-btn" href={MAKES_APP_URL}>
              Makes
            </a>
            <button
              type="button"
              className="pillar-nav-btn"
              onClick={() => setLocale((prev) => (prev === "en" ? "ne" : "en"))}
            >
              {locale === "en" ? "नेपाली" : "English"}
            </button>
            <AccountBadge compact />
          </nav>
        </div>
      </header>

      <main className="pillar-main">
        <section className="pillar-hero">
          <div>
            <span className="pillar-hero-kicker">
              Verified Leaderboards · All 7 Provinces of Nepal
            </span>
            <h1>
              {locale === "ne"
                ? "हिमाली दौडदेखि राष्ट्रिय ह्याकाथन र ई-स्पोर्ट्ससम्म"
                : "Compete across Nepal — from Himalayan sky races to civic hackathons"}
            </h1>
            <p>
              {locale === "ne"
                ? "प्रमाणित टाइम चिप, पारदर्शी पुरस्कार कोष र एकीकृत दर्ता प्रणालीसहित देशभरका खेलकुद, प्रविधि र युवा प्रतियोगिताहरू।"
                : "Unified registration, verified timing and leaderboards, and transparent sponsor prize pools for athletes, builders, and campus teams."}
            </p>
          </div>
          <div className="pillar-stats" aria-label="Competition highlights">
            <div className="pillar-stat">
              <strong>{competitions.length}</strong>
              <span>Active Events</span>
            </div>
            <div className="pillar-stat">
              <strong>{organizers.length}</strong>
              <span>Verified Leagues</span>
            </div>
            <div className="pillar-stat">
              <strong>NPR {totalPrizeLakhs}L</strong>
              <span>Prize Pools</span>
            </div>
          </div>
        </section>

        {activeTab !== "submit" ? (
          <div className="pillar-controls" role="search">
            <input
              type="search"
              className="pillar-input"
              aria-label="Search Nepali competitions and organizers"
              placeholder="Search Khumbu SkyRace, hackathon, cycling, Rara, esports..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {activeTab === "competitions" ? (
              <select
                className="pillar-select"
                aria-label="Filter by category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as CompetitionCategory | "all")
                }
              >
                <option value="all">All Categories</option>
                {(Object.keys(CATEGORY_LABELS) as CompetitionCategory[]).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat][locale]}
                    </option>
                  )
                )}
              </select>
            ) : null}
            <select
              className="pillar-select"
              aria-label="Filter by province"
              value={province}
              onChange={(e) =>
                setProvince(e.target.value as NepalProvince | "all")
              }
            >
              <option value="all">All 7 Provinces</option>
              {NEPAL_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p} Province
                </option>
              ))}
            </select>
            {activeTab === "competitions" ? (
              <label className="pillar-checkbox">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                />
                Open registration only
              </label>
            ) : null}
          </div>
        ) : null}

        {activeTab === "competitions" ? (
          filteredCompetitions.length > 0 ? (
            <section className="pillar-grid" data-testid="competitions-grid">
              {filteredCompetitions.map((comp) => {
                const org = organizersById.get(comp.organizerId);
                return (
                  <article key={comp.id} className="pillar-card">
                    <div
                      className="pillar-card-accent"
                      style={{ backgroundColor: comp.accentColor }}
                    />
                    <div className="pillar-card-body">
                      <div className="pillar-card-meta">
                        <span>{CATEGORY_LABELS[comp.category][locale]}</span>
                        <span>
                          {comp.district}, {comp.province}
                        </span>
                      </div>
                      <h2 className="pillar-card-title">{comp.title[locale]}</h2>
                      <p className="pillar-card-summary">{comp.summary[locale]}</p>
                      {org ? (
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--pillar-accent-dark)",
                            fontWeight: 700
                          }}
                        >
                          {comp.dateLabel} · {org.name[locale]}
                        </div>
                      ) : null}
                      <div className="pillar-badges">
                        <span className="pillar-badge pillar-badge--amber">
                          {comp.format}
                        </span>
                        {comp.highlights.map((h) => (
                          <span key={h} className="pillar-badge">
                            {h}
                          </span>
                        ))}
                      </div>
                      <div className="pillar-card-footer">
                        <span className="pillar-price">
                          Pool NPR {comp.prizePoolNpr.toLocaleString("en-US")}
                        </span>
                        <button
                          type="button"
                          className="pillar-btn pillar-btn--primary"
                          onClick={() => setSelectedCompetition(comp)}
                        >
                          {comp.status === "open"
                            ? "View & Register"
                            : "Inspect Event"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className="pillar-form-card">
              <p style={{ margin: 0 }}>
                No competitions match your current filters. Try clearing search
                or selecting all provinces.
              </p>
            </div>
          )
        ) : null}

        {activeTab === "organizers" ? (
          <section className="pillar-grid" data-testid="organizers-grid">
            {filteredOrganizers.map((org) => {
              const count = competitions.filter(
                (c) => c.organizerId === org.id
              ).length;
              const isHighlighted = highlightedOrganizerId === org.id;
              return (
                <article
                  key={org.id}
                  className="pillar-card"
                  style={
                    isHighlighted
                      ? { outline: "2px solid var(--pillar-accent)" }
                      : undefined
                  }
                >
                  <div
                    className="pillar-card-accent"
                    style={{ backgroundColor: "var(--pillar-accent)" }}
                  />
                  <div className="pillar-card-body">
                    <div className="pillar-card-meta">
                      <span>{org.type}</span>
                      <span>
                        {org.district}, {org.province}
                      </span>
                    </div>
                    <h2 className="pillar-card-title">{org.name[locale]}</h2>
                    <p className="pillar-card-summary">{org.story[locale]}</p>
                    <div className="pillar-badges">
                      <span className="pillar-badge pillar-badge--amber">
                        Est. {org.foundedYear}
                      </span>
                      <span className="pillar-badge">
                        {org.eventsHosted} events hosted
                      </span>
                      {org.certifications.map((cert) => (
                        <span key={cert} className="pillar-badge pillar-badge--teal">
                          {cert}
                        </span>
                      ))}
                    </div>
                    <div className="pillar-card-footer">
                      <span
                        style={{
                          fontSize: "0.82rem",
                          color: "var(--color-ink-muted)",
                          fontWeight: 700
                        }}
                      >
                        {count} active {count === 1 ? "event" : "events"}
                      </span>
                      <button
                        type="button"
                        className="pillar-btn pillar-btn--teal"
                        onClick={() => {
                          setQuery(org.district);
                          setActiveTab("competitions");
                        }}
                      >
                        View Events
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}

        {activeTab === "submit" ? (
          <SubmitCompetitionForm
            organizers={organizers}
            onCompetitionCreated={(competition) => {
              setCompetitions((prev) => [competition, ...prev]);
              setActiveTab("competitions");
            }}
            onOrganizerCreated={(organizer) => {
              setOrganizers((prev) => [organizer, ...prev]);
              setHighlightedOrganizerId(organizer.id);
              setActiveTab("organizers");
            }}
          />
        ) : null}
      </main>

      <footer className="pillar-footer">
        Nepal Competes · Part of the Nepal in Motion (nepalinmotion.com)
        ecosystem — verified timing, leaderboards, and national challenges
        across Nepal.
      </footer>

      {selectedCompetition ? (
        <CompetitionDetailModal
          competition={selectedCompetition}
          organizer={organizersById.get(selectedCompetition.organizerId)}
          locale={locale}
          onClose={() => setSelectedCompetition(null)}
          onSelectOrganizer={(organizerId) => {
            setHighlightedOrganizerId(organizerId);
            setActiveTab("organizers");
          }}
        />
      ) : null}
    </div>
  );
}
