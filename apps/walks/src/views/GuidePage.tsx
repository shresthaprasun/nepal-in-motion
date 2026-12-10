"use client";

import { useEffect, type JSX } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CompassIcon,
  PlayIcon,
  TempleIcon
} from "../components/icons";
import "../components/hub/hub.css";
import { getGuideBySlug, TRAVEL_GUIDES } from "../content/guides";

export function GuidePage({ slug }: { slug?: string }): JSX.Element {
  const activeGuide = slug ? getGuideBySlug(slug) : undefined;
  const isUnknownSlug = Boolean(slug && !activeGuide);

  useEffect(() => {
    if (activeGuide) {
      document.title = `${activeGuide.title} — nepal-invites/walks`;
    } else if (isUnknownSlug) {
      document.title = "Travel Guide Not Found — nepal-invites/walks";
    } else {
      document.title = "Pashupatinath Visitor Guides — nepal-invites/walks";
    }
  }, [activeGuide, isUnknownSlug]);

  const otherGuides = activeGuide
    ? TRAVEL_GUIDES.filter((g) => g.slug !== activeGuide.slug)
    : TRAVEL_GUIDES;

  return (
    <div data-testid="guide-page">
      <header className="guide-header">
        <div className="guide-header-inner">
          <Link href="/" className="hub-brand">
            <span className="hub-brand-mark" aria-hidden="true">
              <TempleIcon size={20} />
            </span>
            <span>nepal-invites/walks</span>
          </Link>

          <nav className="hub-nav" aria-label="Guide navigation">
            <Link href="/" className="hub-nav-link">
              All Sites Hub
            </Link>
            <Link href="/guides" className="hub-nav-link">
              Travel Guides
            </Link>
            <Link
              href="/pashupati"
              className="btn btn-primary"
              data-testid="guide-nav-map-cta"
            >
              <CompassIcon size={17} />
              <span>Open Map</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="page-container">
        {!slug && (
          <section aria-labelledby="guides-index-heading">
            <div className="hub-hero">
              <div className="spotlight-meta">
                <span className="badge badge-teal">Free Visitor Planning</span>
                <span className="badge badge-gold">Pashupatinath Pilot</span>
              </div>
              <h1 id="guides-index-heading" className="hub-hero-title">
                Pashupatinath Travel Guides &amp; Practical Planning
              </h1>
              <p className="hub-hero-tagline">
                Read our three field-tested visitor guides before your walk—then
                open the interactive 2.5D map for Stop #1 free audio and
                real-time amenities.
              </p>
              <div className="hub-hero-actions">
                <Link href="/pashupati" className="btn btn-primary">
                  <PlayIcon size={18} />
                  <span>Open Interactive Map &amp; Free Audio</span>
                </Link>
                <Link href="/" className="btn btn-secondary">
                  <span>Back to Sites Hub</span>
                </Link>
              </div>
            </div>

            <div className="guides-grid">
              {TRAVEL_GUIDES.map((guide) => (
                <article
                  key={guide.slug}
                  className="card guide-preview-card"
                  data-testid={`guide-card-${guide.slug}`}
                >
                  <div>
                    <span className="badge badge-teal">{guide.heroBadge}</span>
                    <h2 style={{ marginTop: "10px", fontSize: "1.2rem" }}>
                      {guide.title}
                    </h2>
                    <p
                      style={{
                        marginTop: "8px",
                        color: "var(--color-ink-muted)",
                        fontSize: "0.92rem"
                      }}
                    >
                      {guide.summary}
                    </p>
                  </div>

                  <Link
                    href={`/guides/${guide.slug}`}
                    className="btn btn-primary"
                    style={{ width: "100%" }}
                  >
                    <BookOpenIcon size={17} />
                    <span>Read Full Guide</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        {isUnknownSlug && (
          <article className="guide-article">
            <span className="badge badge-crimson">Guide Not Found</span>
            <h1 style={{ marginTop: "10px", fontSize: "1.6rem" }}>
              We could not find that travel guide
            </h1>
            <p style={{ marginTop: "8px", color: "var(--color-ink-muted)" }}>
              Choose one of our three Pashupatinath visitor guides below or jump
              straight into the interactive walking map.
            </p>
            <div className="hub-hero-actions" style={{ marginTop: "16px" }}>
              <Link href="/guides" className="btn btn-secondary">
                <span>View All 3 Guides</span>
              </Link>
              <Link href="/pashupati" className="btn btn-primary">
                <span>Open Pashupatinath Map</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </article>
        )}

        {activeGuide && (
          <>
            <nav
              aria-label="Breadcrumb"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px",
                marginBottom: "14px",
                fontSize: "0.9rem",
                color: "var(--color-ink-muted)"
              }}
            >
              <Link href="/" style={{ textDecoration: "underline" }}>
                Hub
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/guides" style={{ textDecoration: "underline" }}>
                Guides
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" style={{ color: "var(--color-ink)" }}>
                {activeGuide.shortTitle}
              </span>
            </nav>

            <article
              className="guide-article"
              data-testid={`guide-article-${activeGuide.slug}`}
            >
              <div className="spotlight-meta">
                <span className="badge badge-teal">
                  {activeGuide.heroBadge}
                </span>
                <span className="badge badge-gold">
                  {activeGuide.readingMinutes} min read · {activeGuide.audience}
                </span>
              </div>

              <h1
                style={{
                  marginTop: "12px",
                  fontSize: "clamp(1.5rem, 4vw, 2.15rem)"
                }}
              >
                {activeGuide.title}
              </h1>

              <p
                style={{
                  marginTop: "10px",
                  fontSize: "1.03rem",
                  color: "var(--color-ink-muted)",
                  lineHeight: 1.6
                }}
              >
                {activeGuide.summary}
              </p>

              <div
                className="guide-facts-grid"
                aria-label="Quick planning facts"
              >
                {activeGuide.quickFacts.map((fact) => (
                  <div key={fact.label}>
                    <div className="guide-fact-label">{fact.label}</div>
                    <div className="guide-fact-value">{fact.value}</div>
                  </div>
                ))}
              </div>

              {activeGuide.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="guide-article-section"
                >
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                  {section.tip && (
                    <div className="guide-tip-box">
                      <strong>Field Tip:</strong> {section.tip}
                    </div>
                  )}
                </section>
              ))}

              <section className="guide-cta-banner" aria-label="Launch map CTA">
                <h2 style={{ fontSize: "1.3rem" }}>
                  {activeGuide.ctaHeading}
                </h2>
                <p style={{ color: "var(--color-ink-muted)" }}>
                  {activeGuide.ctaBody}
                </p>
                <div className="hub-hero-actions">
                  <Link
                    href="/pashupati"
                    className="btn btn-primary"
                    data-testid="guide-open-pashupati-cta"
                  >
                    <PlayIcon size={18} />
                    <span>Open Interactive Map &amp; Stop #1 Free Audio</span>
                  </Link>
                  <Link href="/" className="btn btn-secondary">
                    <span>Back to Heritage Hub</span>
                  </Link>
                </div>
              </section>
            </article>
          </>
        )}

        {(activeGuide || isUnknownSlug) && (
          <section
            className="hub-section"
            aria-labelledby="more-guides-heading"
          >
            <div className="hub-section-header">
              <h2 id="more-guides-heading" className="hub-section-title">
                More Pashupatinath Guides
              </h2>
            </div>

            <div className="card-grid">
              {otherGuides.map((guide) => (
                <article key={guide.slug} className="card guide-preview-card">
                  <div>
                    <span className="badge badge-teal">{guide.heroBadge}</span>
                    <h3 style={{ marginTop: "8px", fontSize: "1.12rem" }}>
                      {guide.title}
                    </h3>
                    <p
                      style={{
                        marginTop: "6px",
                        color: "var(--color-ink-muted)",
                        fontSize: "0.9rem"
                      }}
                    >
                      {guide.summary}
                    </p>
                  </div>
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="btn btn-secondary"
                    style={{ width: "100%" }}
                  >
                    <span>Read Guide</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer className="hub-footer">
          <span>
            nepal-invites/walks · Culturally vetted Pashupatinath visitor guides
          </span>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <Link href="/">Sites Hub</Link>
            <Link href="/pashupati">Pashupatinath Map</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
