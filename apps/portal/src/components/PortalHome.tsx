"use client";

import { AccountBadge } from "@nepal-in-motion/auth";
import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useMemo, useState } from "react";
import { getInitiatives, type InitiativeSlug } from "../data/initiatives";

type StatusFilter = "all" | "live" | "upcoming";

export function PortalHome() {
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [following, setFollowing] = useState<Record<string, boolean>>({});

  const initiatives = useMemo(() => getInitiatives(), []);
  const liveCount = useMemo(
    () => initiatives.filter((item) => item.status === "live").length,
    [initiatives]
  );
  const upcomingCount = initiatives.length - liveCount;
  const visible = useMemo(() => {
    if (filter === "all") return initiatives;
    return initiatives.filter((item) => item.status === filter);
  }, [initiatives, filter]);

  const toggleFollow = (slug: InitiativeSlug) => {
    setFollowing((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  return (
    <div className="nim-shell">
      <header className="nim-topbar">
        <div className="nim-topbar-inner">
          <a className="nim-brand" href="/">
            <span className="nim-brand-mark" aria-hidden="true">
              NiM
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1.05rem" }}>
                Nepal in Motion
              </strong>
              <span
                style={{ fontSize: "0.72rem", color: "var(--color-ink-subtle)" }}
              >
                nepalinmotion.com · 6 Civic &amp; Cultural Platforms
              </span>
            </span>
          </a>

          <nav className="nim-nav" aria-label="Nepal in Motion navigation">
            <button
              type="button"
              className="nim-nav-btn"
              onClick={() => setLocale((prev) => (prev === "en" ? "ne" : "en"))}
            >
              {locale === "en" ? "नेपाली" : "English"}
            </button>
            <AccountBadge />
          </nav>
        </div>
      </header>

      <main className="nim-main">
        <section className="nim-hero">
          <span className="nim-kicker">
            One Passwordless Account · Six Pillars of Modern Nepal
          </span>
          <h1>
            {locale === "ne"
              ? "नेपाल इन मोशन — अनुभव, सम्पदा, उत्पादन, प्रतिस्पर्धा, लगानी र नवप्रवर्तन"
              : "Nepal in Motion — Building Nepal's Living Digital Ecosystem"}
          </h1>
          <p>
            {locale === "ne"
              ? "एउटै पासवर्ड-रहित खाताबाट नेपाल इन्भाइट्स, नेपाल वाक्स, नेपाल मेक्स, नेपाल कम्पिट्स, नेपाल इन्भेस्ट्स र नेपाल इनोभेट्समा जोडिनुहोस्।"
              : "Explore, craft, compete, invest, and innovate across six interconnected platforms—powered by one shared passwordless account across nepalinmotion.com."}
          </p>
          <div className="nim-filters" role="group" aria-label="Filter projects">
            <button
              type="button"
              className={`nim-nav-btn ${filter === "all" ? "active" : ""}`}
              onClick={() => setFilter("all")}
            >
              All 6 Projects
            </button>
            <button
              type="button"
              className={`nim-nav-btn ${filter === "live" ? "active" : ""}`}
              onClick={() => setFilter("live")}
            >
              Live Now ({liveCount})
            </button>
            {upcomingCount > 0 ? (
              <button
                type="button"
                className={`nim-nav-btn ${filter === "upcoming" ? "active" : ""}`}
                onClick={() => setFilter("upcoming")}
              >
                Coming Soon ({upcomingCount})
              </button>
            ) : null}
          </div>
        </section>

        <section className="nim-grid" data-testid="initiatives-grid">
          {visible.map((pillar) => {
            const isLive = pillar.status === "live";
            const isFollowing = Boolean(following[pillar.slug]);
            return (
              <article key={pillar.slug} className="nim-card">
                <div
                  className="nim-card-bar"
                  style={{ backgroundColor: pillar.accentColor }}
                />
                <div className="nim-card-body">
                  <div className="nim-card-top">
                    <span className="nim-subdomain">{pillar.subdomain}</span>
                    <span
                      className={`nim-status ${
                        isLive ? "nim-status--live" : "nim-status--upcoming"
                      }`}
                    >
                      {isLive ? "Live" : "Coming Soon"}
                    </span>
                  </div>

                  <h2>{pillar.name[locale]}</h2>
                  <p className="nim-tagline">{pillar.tagline[locale]}</p>
                  <p className="nim-desc">{pillar.description[locale]}</p>

                  <ul className="nim-list">
                    {pillar.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  <div className="nim-card-footer">
                    {isLive ? (
                      <a
                        className="nim-cta nim-cta--live"
                        href={pillar.href}
                        data-testid={`open-${pillar.slug}`}
                      >
                        Open {pillar.name.en} →
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="nim-cta"
                        onClick={() => toggleFollow(pillar.slug)}
                      >
                        {isFollowing
                          ? "✓ Marked for Launch Updates"
                          : "Follow Launch"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>

      <footer className="nim-footer">
        Nepal in Motion (nepalinmotion.com) · Invites · Walks · Makes · Competes
        · Invests · Innovates
      </footer>
    </div>
  );
}
