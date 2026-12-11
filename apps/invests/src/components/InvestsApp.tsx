"use client";

import { AccountBadge } from "@nepal-in-motion/auth";
import { getEcosystemUrls, type PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useMemo, useState } from "react";
import { INITIAL_SYNDICATES, INITIAL_VENTURES } from "../data/seedCatalog";
import {
  filterSyndicates,
  filterVentures,
  NEPAL_PROVINCES,
  type NepalProvince,
  SECTOR_LABELS,
  type SyndicateEntity,
  type VentureDeal,
  type VentureSector
} from "../lib/types";
import { SubmitVentureForm } from "./SubmitVentureForm";
import { VentureDetailModal } from "./VentureDetailModal";

type ActiveTab = "ventures" | "syndicates" | "submit";

const {
  portal: PORTAL_APP_URL,
  invites: INVITES_APP_URL,
  walks: WALKS_APP_URL,
  makes: MAKES_APP_URL
} = getEcosystemUrls();

export function InvestsApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("ventures");
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [syndicates, setSyndicates] =
    useState<SyndicateEntity[]>(INITIAL_SYNDICATES);
  const [ventures, setVentures] = useState<VentureDeal[]>(INITIAL_VENTURES);

  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<VentureSector | "all">("all");
  const [province, setProvince] = useState<NepalProvince | "all">("all");
  const [diasporaOnly, setDiasporaOnly] = useState(false);
  const [selectedVenture, setSelectedVenture] = useState<VentureDeal | null>(
    null
  );
  const [highlightedSyndicateId, setHighlightedSyndicateId] = useState<
    string | null
  >(null);

  useEffect(() => {
    fetch("/api/invests")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            syndicates?: SyndicateEntity[];
            ventures?: VentureDeal[];
          } | null
        ) => {
          if (data?.syndicates) setSyndicates(data.syndicates);
          if (data?.ventures) setVentures(data.ventures);
        }
      )
      .catch(() => {
        // Keep seed catalog if offline
      });
  }, []);

  const syndicatesById = useMemo(
    () => new Map(syndicates.map((syn) => [syn.id, syn])),
    [syndicates]
  );

  const filteredVentures = useMemo(
    () =>
      filterVentures(ventures, syndicatesById, {
        query,
        sector,
        province,
        diasporaOnly
      }),
    [ventures, syndicatesById, query, sector, province, diasporaOnly]
  );

  const filteredSyndicates = useMemo(
    () => filterSyndicates(syndicates, query, province),
    [syndicates, query, province]
  );

  const totalCommittedMillions = useMemo(() => {
    const total = ventures.reduce((sum, v) => sum + v.committedUsd, 0);
    return (total / 1000000).toFixed(2);
  }, [ventures]);

  return (
    <div className="pillar-shell">
      <header className="pillar-topbar">
        <div className="pillar-topbar-inner">
          <button
            type="button"
            className="pillar-brand"
            onClick={() => setActiveTab("ventures")}
          >
            <span className="pillar-brand-mark" aria-hidden="true">
              NV
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1.02rem" }}>
                Nepal Invests
              </strong>
              <span
                style={{ fontSize: "0.72rem", color: "var(--color-ink-subtle)" }}
              >
                {locale === "ne"
                  ? "नेपाली उद्यमी र साना व्यवसायका लागि लगानी मञ्च"
                  : "Diaspora & Local Capital for Nepali Founders"}
              </span>
            </span>
          </button>

          <nav className="pillar-nav" aria-label="Nepal Invests navigation">
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "ventures" ? "active" : ""}`}
              onClick={() => setActiveTab("ventures")}
            >
              {locale === "ne" ? "लगानी अवसरहरू" : "Deal Room"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "syndicates" ? "active" : ""}`}
              onClick={() => setActiveTab("syndicates")}
            >
              {locale === "ne" ? "सिन्डिकेट र कोष" : "Syndicates & Funds"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => setActiveTab("submit")}
            >
              {locale === "ne" ? "+ उद्यम पेस गर्नुहोस्" : "+ Pitch Venture"}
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
              KYC-Vetted Deal Rooms · All 7 Provinces of Nepal
            </span>
            <h1>
              {locale === "ne"
                ? "स्वदेशी र प्रवासी पूँजीलाई नेपाली उद्यमसँग जोड्ने मञ्च"
                : "Back Nepal's builders — from solar agri-grids to export SMEs"}
            </h1>
            <p>
              {locale === "ne"
                ? "प्रमाणित संस्थापक, पारदर्शी वित्तीय विवरण र स्थानीय तथा प्रवासी सिन्डिकेटहरूमार्फत उच्च-प्रभावकारी नेपाली उद्यमहरूमा लगानी गर्नुहोस्।"
                : "Transparent deal discovery connecting Nepali diaspora angels, local syndicates, and impact funds with vetted high-growth ventures across Nepal."}
            </p>
          </div>
          <div className="pillar-stats" aria-label="Deal room highlights">
            <div className="pillar-stat">
              <strong>{ventures.length}</strong>
              <span>Vetted Ventures</span>
            </div>
            <div className="pillar-stat">
              <strong>{syndicates.length}</strong>
              <span>Active Syndicates</span>
            </div>
            <div className="pillar-stat">
              <strong>${totalCommittedMillions}M</strong>
              <span>Committed</span>
            </div>
          </div>
        </section>

        {activeTab !== "submit" ? (
          <div className="pillar-controls" role="search">
            <input
              type="search"
              className="pillar-input"
              aria-label="Search Nepali ventures and syndicates"
              placeholder="Search Ilam tea, solar irrigation, fintech, EV, Jumla..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {activeTab === "ventures" ? (
              <select
                className="pillar-select"
                aria-label="Filter by sector"
                value={sector}
                onChange={(e) =>
                  setSector(e.target.value as VentureSector | "all")
                }
              >
                <option value="all">All Sectors</option>
                {(Object.keys(SECTOR_LABELS) as VentureSector[]).map((sec) => (
                  <option key={sec} value={sec}>
                    {SECTOR_LABELS[sec][locale]}
                  </option>
                ))}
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
            {activeTab === "ventures" ? (
              <label className="pillar-checkbox">
                <input
                  type="checkbox"
                  checked={diasporaOnly}
                  onChange={(e) => setDiasporaOnly(e.target.checked)}
                />
                Diaspora-eligible only
              </label>
            ) : null}
          </div>
        ) : null}

        {activeTab === "ventures" ? (
          filteredVentures.length > 0 ? (
            <section className="pillar-grid" data-testid="ventures-grid">
              {filteredVentures.map((venture) => {
                const syn = syndicatesById.get(venture.syndicateId);
                const pct = Math.min(
                  100,
                  Math.round(
                    (venture.committedUsd / Math.max(1, venture.targetUsd)) *
                      100
                  )
                );
                return (
                  <article key={venture.id} className="pillar-card">
                    <div
                      className="pillar-card-accent"
                      style={{ backgroundColor: venture.accentColor }}
                    />
                    <div className="pillar-card-body">
                      <div className="pillar-card-meta">
                        <span>{SECTOR_LABELS[venture.sector][locale]}</span>
                        <span>
                          {venture.district}, {venture.province}
                        </span>
                      </div>
                      <h2 className="pillar-card-title">{venture.title[locale]}</h2>
                      <p className="pillar-card-summary">
                        {venture.summary[locale]}
                      </p>
                      {syn ? (
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--pillar-accent-dark)",
                            fontWeight: 700
                          }}
                        >
                          Lead: {syn.name[locale]}
                        </div>
                      ) : null}
                      <div className="pillar-progress-wrap">
                        <div className="pillar-progress-label">
                          <span>
                            ${venture.committedUsd.toLocaleString("en-US")}{" "}
                            committed
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="pillar-progress-track">
                          <div
                            className="pillar-progress-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="pillar-badges">
                        <span className="pillar-badge pillar-badge--amber">
                          {venture.stage}
                        </span>
                        {venture.impactMetrics.slice(0, 2).map((metric) => (
                          <span key={metric} className="pillar-badge">
                            {metric}
                          </span>
                        ))}
                      </div>
                      <div className="pillar-card-footer">
                        <span className="pillar-price">
                          Target ${venture.targetUsd.toLocaleString("en-US")}
                        </span>
                        <button
                          type="button"
                          className="pillar-btn pillar-btn--primary"
                          onClick={() => setSelectedVenture(venture)}
                        >
                          Inspect Deal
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
                No ventures match your current filters. Try clearing search or
                selecting all provinces.
              </p>
            </div>
          )
        ) : null}

        {activeTab === "syndicates" ? (
          <section className="pillar-grid" data-testid="syndicates-grid">
            {filteredSyndicates.map((syn) => {
              const count = ventures.filter(
                (v) => v.syndicateId === syn.id
              ).length;
              const isHighlighted = highlightedSyndicateId === syn.id;
              return (
                <article
                  key={syn.id}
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
                      <span>{syn.type}</span>
                      <span>
                        {syn.district}, {syn.province}
                      </span>
                    </div>
                    <h2 className="pillar-card-title">{syn.name[locale]}</h2>
                    <p className="pillar-card-summary">{syn.thesis[locale]}</p>
                    <div className="pillar-badges">
                      <span className="pillar-badge pillar-badge--amber">
                        Est. {syn.foundedYear}
                      </span>
                      <span className="pillar-badge">
                        {syn.portfolioCount} portfolio ventures
                      </span>
                      {syn.focusAreas.map((area) => (
                        <span key={area} className="pillar-badge pillar-badge--teal">
                          {area}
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
                        {count} active {count === 1 ? "deal" : "deals"}
                      </span>
                      <button
                        type="button"
                        className="pillar-btn pillar-btn--teal"
                        onClick={() => {
                          setQuery(syn.district);
                          setActiveTab("ventures");
                        }}
                      >
                        View Deals
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}

        {activeTab === "submit" ? (
          <SubmitVentureForm
            syndicates={syndicates}
            onVentureCreated={(venture) => {
              setVentures((prev) => [venture, ...prev]);
              setActiveTab("ventures");
            }}
            onSyndicateCreated={(syndicate) => {
              setSyndicates((prev) => [syndicate, ...prev]);
              setHighlightedSyndicateId(syndicate.id);
              setActiveTab("syndicates");
            }}
          />
        ) : null}
      </main>

      <footer className="pillar-footer">
        Nepal Invests · Part of the Nepal in Motion (nepalinmotion.com)
        ecosystem — connecting diaspora angels, local syndicates, and vetted
        Nepali SMEs.
      </footer>

      {selectedVenture ? (
        <VentureDetailModal
          venture={selectedVenture}
          syndicate={syndicatesById.get(selectedVenture.syndicateId)}
          locale={locale}
          onClose={() => setSelectedVenture(null)}
          onSelectSyndicate={(syndicateId) => {
            setHighlightedSyndicateId(syndicateId);
            setActiveTab("syndicates");
          }}
        />
      ) : null}
    </div>
  );
}
