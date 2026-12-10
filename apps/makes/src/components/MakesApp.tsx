"use client";

import { AccountBadge } from "@nepal-in-motion/auth";
import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useMemo, useState } from "react";
import { INITIAL_ENTITIES, INITIAL_GOODS } from "../data/seedCatalog";
import {
  CATEGORY_LABELS,
  filterEntities,
  filterGoods,
  type GoodCategory,
  type MadeGood,
  NEPAL_PROVINCES,
  type NepalProvince,
  type NepaliEntity
} from "../lib/types";
import { GoodDetailModal } from "./GoodDetailModal";
import { SubmitListingForm } from "./SubmitListingForm";

type ActiveTab = "goods" | "entities" | "submit";

const PORTAL_APP_URL =
  process.env.NEXT_PUBLIC_PORTAL_URL ?? "http://localhost:5170";
const INVITES_APP_URL =
  process.env.NEXT_PUBLIC_INVITES_APP_URL ??
  process.env.NEXT_PUBLIC_WEB_APP_URL ??
  "http://localhost:5174";
const WALKS_APP_URL =
  process.env.NEXT_PUBLIC_WALKS_APP_URL ??
  process.env.NEXT_PUBLIC_WALK_APP_URL ??
  "http://localhost:5173";

export function MakesApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("goods");
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [entities, setEntities] = useState<NepaliEntity[]>(INITIAL_ENTITIES);
  const [goods, setGoods] = useState<MadeGood[]>(INITIAL_GOODS);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GoodCategory | "all">("all");
  const [province, setProvince] = useState<NepalProvince | "all">("all");
  const [exportOnly, setExportOnly] = useState(false);
  const [selectedGood, setSelectedGood] = useState<MadeGood | null>(null);
  const [highlightedEntityId, setHighlightedEntityId] = useState<string | null>(
    null
  );

  useEffect(() => {
    fetch("/api/makes")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entities?: NepaliEntity[]; goods?: MadeGood[] } | null) => {
        if (data?.entities) setEntities(data.entities);
        if (data?.goods) setGoods(data.goods);
      })
      .catch(() => {
        // Keep seed catalog if offline
      });
  }, []);

  const entitiesById = useMemo(
    () => new Map(entities.map((ent) => [ent.id, ent])),
    [entities]
  );

  const filteredGoods = useMemo(
    () => filterGoods(goods, entitiesById, { query, category, province, exportOnly }),
    [goods, entitiesById, query, category, province, exportOnly]
  );

  const filteredEntities = useMemo(
    () => filterEntities(entities, query, province),
    [entities, query, province]
  );

  const provincesRepresented = useMemo(
    () => new Set(goods.map((g) => g.province)).size,
    [goods]
  );

  return (
    <div className="nm-shell">
      <header className="nm-topbar">
        <div className="nm-topbar-inner">
          <button
            type="button"
            className="nm-brand"
            onClick={() => setActiveTab("goods")}
          >
            <span className="nm-brand-mark" aria-hidden="true">
              NM
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1.02rem" }}>
                Nepal Makes
              </strong>
              <span
                style={{ fontSize: "0.72rem", color: "var(--color-ink-subtle)" }}
              >
                {locale === "ne"
                  ? "नेपालमा निर्मित वस्तु र उद्यम प्रदर्शनी"
                  : "Goods & Entities Crafted in Nepal"}
              </span>
            </span>
          </button>

          <nav className="nm-nav" aria-label="Nepal Makes navigation">
            <button
              type="button"
              className={`nm-nav-btn ${activeTab === "goods" ? "active" : ""}`}
              onClick={() => setActiveTab("goods")}
            >
              {locale === "ne" ? "उत्पादनहरू" : "Goods Showcase"}
            </button>
            <button
              type="button"
              className={`nm-nav-btn ${activeTab === "entities" ? "active" : ""}`}
              onClick={() => setActiveTab("entities")}
            >
              {locale === "ne" ? "उद्यम र कालिगड" : "Makers & Entities"}
            </button>
            <button
              type="button"
              className={`nm-nav-btn ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => setActiveTab("submit")}
            >
              {locale === "ne" ? "+ सूची थप्नुहोस्" : "+ Submit Listing"}
            </button>
            <a className="nm-nav-btn" href={PORTAL_APP_URL}>
              Nepal in Motion
            </a>
            <a className="nm-nav-btn" href={INVITES_APP_URL}>
              Invites
            </a>
            <a className="nm-nav-btn" href={WALKS_APP_URL}>
              Walks
            </a>
            <button
              type="button"
              className="nm-nav-btn"
              onClick={() => setLocale((prev) => (prev === "en" ? "ne" : "en"))}
            >
              {locale === "en" ? "नेपाली" : "English"}
            </button>
            <AccountBadge compact />
          </nav>
        </div>
      </header>

      <main className="nm-main">
        <section className="nm-hero">
          <div>
            <span className="nm-hero-kicker">
              Verified Origin · All 7 Provinces of Nepal
            </span>
            <h1>
              {locale === "ne"
                ? "नेपालमा बनेका मौलिक वस्तु र उद्यमहरू"
                : "Discover what Nepal makes — from Himalayan looms to hardware labs"}
            </h1>
            <p>
              {locale === "ne"
                ? "देशभरका साना किसान सहकारी, हस्तकला कालिगड, सामाजिक उद्यम र नवीन नेपाली ब्रान्डहरूको प्रमाणित प्रदर्शनी।"
                : "A curated showcase celebrating authentic Nepali goods, artisan cooperatives, family workshops, and independent studios building from Koshi to Sudurpashchim."}
            </p>
          </div>
          <div className="nm-stats" aria-label="Catalog highlights">
            <div className="nm-stat">
              <strong>{goods.length}</strong>
              <span>Made-in-Nepal Goods</span>
            </div>
            <div className="nm-stat">
              <strong>{entities.length}</strong>
              <span>Verified Entities</span>
            </div>
            <div className="nm-stat">
              <strong>{provincesRepresented}/7</strong>
              <span>Provinces</span>
            </div>
          </div>
        </section>

        {activeTab !== "submit" ? (
          <div className="nm-controls" role="search">
            <input
              type="search"
              className="nm-input"
              aria-label="Search Nepali goods and entities"
              placeholder="Search Dhaka, Ilam tea, bronze, Allo, Mustang..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {activeTab === "goods" ? (
              <select
                className="nm-select"
                aria-label="Filter by category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GoodCategory | "all")
                }
              >
                <option value="all">All Categories</option>
                {(Object.keys(CATEGORY_LABELS) as GoodCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat][locale]}
                  </option>
                ))}
              </select>
            ) : null}
            <select
              className="nm-select"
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
            {activeTab === "goods" ? (
              <label className="nm-checkbox">
                <input
                  type="checkbox"
                  checked={exportOnly}
                  onChange={(e) => setExportOnly(e.target.checked)}
                />
                Export-ready
              </label>
            ) : null}
          </div>
        ) : null}

        {activeTab === "goods" ? (
          filteredGoods.length > 0 ? (
            <section className="nm-grid" data-testid="goods-grid">
              {filteredGoods.map((good) => {
                const maker = entitiesById.get(good.entityId);
                return (
                  <article key={good.id} className="nm-card">
                    <div
                      className="nm-card-accent"
                      style={{ backgroundColor: good.accentColor }}
                    />
                    <div className="nm-card-body">
                      <div className="nm-card-meta">
                        <span>{CATEGORY_LABELS[good.category][locale]}</span>
                        <span>
                          {good.district}, {good.province}
                        </span>
                      </div>
                      <h2 className="nm-card-title">{good.title[locale]}</h2>
                      <p className="nm-card-summary">{good.summary[locale]}</p>
                      {maker ? (
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--color-teal-dark)",
                            fontWeight: 700
                          }}
                        >
                          By {maker.name[locale]}
                        </div>
                      ) : null}
                      <div className="nm-badges">
                        {good.originBadges.map((badge) => (
                          <span key={badge} className="nm-badge">
                            {badge}
                          </span>
                        ))}
                      </div>
                      <div className="nm-card-footer">
                        <span className="nm-price">
                          NPR {good.priceNpr.toLocaleString("en-US")}
                        </span>
                        <button
                          type="button"
                          className="nm-btn nm-btn--primary"
                          onClick={() => setSelectedGood(good)}
                        >
                          Inspect Craft
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className="nm-form-card">
              <p style={{ margin: 0 }}>
                No goods match your current filters. Try clearing search or
                selecting all provinces.
              </p>
            </div>
          )
        ) : null}

        {activeTab === "entities" ? (
          <section className="nm-grid" data-testid="entities-grid">
            {filteredEntities.map((entity) => {
              const count = goods.filter((g) => g.entityId === entity.id).length;
              const isHighlighted = highlightedEntityId === entity.id;
              return (
                <article
                  key={entity.id}
                  className="nm-card"
                  style={
                    isHighlighted
                      ? { outline: "2px solid var(--color-crimson)" }
                      : undefined
                  }
                >
                  <div
                    className="nm-card-accent"
                    style={{ backgroundColor: "var(--color-teal)" }}
                  />
                  <div className="nm-card-body">
                    <div className="nm-card-meta">
                      <span>{entity.type}</span>
                      <span>
                        {entity.district}, {entity.province}
                      </span>
                    </div>
                    <h2 className="nm-card-title">{entity.name[locale]}</h2>
                    <p className="nm-card-summary">{entity.story[locale]}</p>
                    <div className="nm-badges">
                      <span className="nm-badge nm-badge--amber">
                        Est. {entity.foundedYear}
                      </span>
                      <span className="nm-badge">{entity.teamSize}</span>
                      {entity.certifications.map((cert) => (
                        <span key={cert} className="nm-badge">
                          {cert}
                        </span>
                      ))}
                    </div>
                    <div className="nm-card-footer">
                      <span
                        style={{
                          fontSize: "0.82rem",
                          color: "var(--color-ink-muted)",
                          fontWeight: 700
                        }}
                      >
                        {count} showcased {count === 1 ? "good" : "goods"}
                      </span>
                      <button
                        type="button"
                        className="nm-btn nm-btn--teal"
                        onClick={() => {
                          setQuery(entity.district);
                          setActiveTab("goods");
                        }}
                      >
                        View Goods
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}

        {activeTab === "submit" ? (
          <SubmitListingForm
            entities={entities}
            onGoodCreated={(good) => {
              setGoods((prev) => [good, ...prev]);
              setActiveTab("goods");
            }}
            onEntityCreated={(entity) => {
              setEntities((prev) => [entity, ...prev]);
              setHighlightedEntityId(entity.id);
              setActiveTab("entities");
            }}
          />
        ) : null}
      </main>

      <footer className="nm-footer">
        Nepal Makes · Part of the Nepal in Motion (nepalinmotion.com) ecosystem
        — celebrating authentic craftsmanship, agriculture, and innovation built
        in Nepal.
      </footer>

      {selectedGood ? (
        <GoodDetailModal
          good={selectedGood}
          entity={entitiesById.get(selectedGood.entityId)}
          locale={locale}
          onClose={() => setSelectedGood(null)}
          onSelectEntity={(entityId) => {
            setHighlightedEntityId(entityId);
            setActiveTab("entities");
          }}
        />
      ) : null}
    </div>
  );
}
