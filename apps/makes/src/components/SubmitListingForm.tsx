"use client";

import { type FormEvent, useState } from "react";
import {
  CATEGORY_LABELS,
  type EntityType,
  type GoodCategory,
  type MadeGood,
  NEPAL_PROVINCES,
  type NepalProvince,
  type NepaliEntity
} from "../lib/types";

export interface SubmitListingFormProps {
  entities: NepaliEntity[];
  onGoodCreated: (good: MadeGood) => void;
  onEntityCreated: (entity: NepaliEntity) => void;
}

const ENTITY_TYPES: EntityType[] = [
  "Artisan Cooperative",
  "Family Workshop",
  "Social Enterprise",
  "Independent Brand",
  "Tech Studio"
];

export function SubmitListingForm({
  entities,
  onGoodCreated,
  onEntityCreated
}: SubmitListingFormProps) {
  const [kind, setKind] = useState<"good" | "entity">("good");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Good fields
  const [goodTitle, setGoodTitle] = useState("");
  const [goodCategory, setGoodCategory] = useState<GoodCategory>("handicraft");
  const [goodProvince, setGoodProvince] = useState<NepalProvince>("Bagmati");
  const [goodDistrict, setGoodDistrict] = useState("");
  const [goodEntityId, setGoodEntityId] = useState(entities[0]?.id ?? "");
  const [goodPriceNpr, setGoodPriceNpr] = useState("2500");
  const [goodMaterials, setGoodMaterials] = useState("");
  const [goodSummary, setGoodSummary] = useState("");
  const [goodExportReady, setGoodExportReady] = useState(true);

  // Entity fields
  const [entityName, setEntityName] = useState("");
  const [entityType, setEntityType] = useState<EntityType>("Artisan Cooperative");
  const [entityProvince, setEntityProvince] = useState<NepalProvince>("Bagmati");
  const [entityDistrict, setEntityDistrict] = useState("");
  const [entityFounded, setEntityFounded] = useState("2020");
  const [entityTeamSize, setEntityTeamSize] = useState("10 artisans");
  const [entityStory, setEntityStory] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setError(null);
    setBusy(true);

    try {
      if (kind === "good") {
        const good: MadeGood = {
          id: `good-${Date.now()}`,
          entityId: goodEntityId || entities[0]?.id || "ent-custom",
          title: { en: goodTitle.trim(), ne: goodTitle.trim() },
          category: goodCategory,
          province: goodProvince,
          district: goodDistrict.trim(),
          priceNpr: Math.max(0, Number(goodPriceNpr) || 0),
          materials: goodMaterials
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean),
          originBadges: ["Made in Nepal", "Community Submitted"],
          exportReady: goodExportReady,
          summary: { en: goodSummary.trim(), ne: goodSummary.trim() },
          craftStory: goodSummary.trim(),
          accentColor: "#1F6E78"
        };

        const res = await fetch("/api/makes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "good", good })
        });
        const data = (await res.json()) as { ok?: boolean; good?: MadeGood; error?: string };
        if (!res.ok || !data.good) {
          setError(data.error ?? "Could not submit listing.");
          return;
        }
        onGoodCreated(data.good);
        setGoodTitle("");
        setGoodDistrict("");
        setGoodMaterials("");
        setGoodSummary("");
        setFeedback(`Added "${data.good.title.en}" to the Nepal Makes showcase.`);
      } else {
        const entity: NepaliEntity = {
          id: `ent-${Date.now()}`,
          name: { en: entityName.trim(), ne: entityName.trim() },
          type: entityType,
          province: entityProvince,
          district: entityDistrict.trim(),
          foundedYear: Number(entityFounded) || 2020,
          teamSize: entityTeamSize.trim() || "Local team",
          verifiedMadeInNepal: true,
          certifications: ["Made in Nepal"],
          story: { en: entityStory.trim(), ne: entityStory.trim() }
        };

        const res = await fetch("/api/makes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "entity", entity })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          entity?: NepaliEntity;
          error?: string;
        };
        if (!res.ok || !data.entity) {
          setError(data.error ?? "Could not submit maker entity.");
          return;
        }
        onEntityCreated(data.entity);
        setGoodEntityId(data.entity.id);
        setEntityName("");
        setEntityDistrict("");
        setEntityStory("");
        setFeedback(`Added "${data.entity.name.en}" to the Nepali Makers directory.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pillar-form-card" data-testid="submit-listing-form">
      <h2 style={{ fontFamily: "var(--font-serif)", marginTop: 0 }}>
        Submit a Made-in-Nepal Good or Maker Entity
      </h2>
      <p style={{ color: "var(--color-ink-muted)", fontSize: "0.9rem", marginTop: 0 }}>
        Spotlight an authentic product crafted in Nepal or register a Nepali
        cooperative, workshop, brand, or studio.
      </p>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "good" ? "active" : ""}`}
          onClick={() => setKind("good")}
        >
          List a Product / Good
        </button>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "entity" ? "active" : ""}`}
          onClick={() => setKind("entity")}
        >
          List a Maker / Entity
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            background: "var(--color-teal-soft)",
            color: "var(--color-teal-dark)",
            fontWeight: 600,
            fontSize: "0.86rem",
            marginBottom: "14px"
          }}
        >
          {feedback}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            background: "var(--color-crimson-soft)",
            color: "var(--color-crimson-dark)",
            fontWeight: 600,
            fontSize: "0.86rem",
            marginBottom: "14px"
          }}
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        {kind === "good" ? (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-good-title">Product name</label>
                <input
                  id="pillar-good-title"
                  className="pillar-input"
                  required
                  value={goodTitle}
                  onChange={(e) => setGoodTitle(e.target.value)}
                  placeholder="e.g. Bhaktapur Black Clay Tea Set"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-good-entity">Maker entity</label>
                <select
                  id="pillar-good-entity"
                  className="pillar-select"
                  value={goodEntityId}
                  onChange={(e) => setGoodEntityId(e.target.value)}
                >
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-good-category">Category</label>
                <select
                  id="pillar-good-category"
                  className="pillar-select"
                  value={goodCategory}
                  onChange={(e) => setGoodCategory(e.target.value as GoodCategory)}
                >
                  {(Object.keys(CATEGORY_LABELS) as GoodCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat].en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-good-province">Province</label>
                <select
                  id="pillar-good-province"
                  className="pillar-select"
                  value={goodProvince}
                  onChange={(e) => setGoodProvince(e.target.value as NepalProvince)}
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-good-district">Origin district</label>
                <input
                  id="pillar-good-district"
                  className="pillar-input"
                  required
                  value={goodDistrict}
                  onChange={(e) => setGoodDistrict(e.target.value)}
                  placeholder="e.g. Bhaktapur"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-good-price">Indicative price (NPR)</label>
                <input
                  id="pillar-good-price"
                  className="pillar-input"
                  type="number"
                  min={0}
                  value={goodPriceNpr}
                  onChange={(e) => setGoodPriceNpr(e.target.value)}
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="pillar-good-materials">
                Materials (comma-separated)
              </label>
              <input
                id="pillar-good-materials"
                className="pillar-input"
                value={goodMaterials}
                onChange={(e) => setGoodMaterials(e.target.value)}
                placeholder="e.g. Local terracotta clay, natural glaze"
              />
            </div>

            <div className="pillar-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="pillar-good-summary">Craft &amp; origin story</label>
              <textarea
                id="pillar-good-summary"
                required
                value={goodSummary}
                onChange={(e) => setGoodSummary(e.target.value)}
                placeholder="Describe how and where it is crafted in Nepal..."
              />
            </div>

            <label className="pillar-checkbox" style={{ marginBottom: "16px" }}>
              <input
                type="checkbox"
                checked={goodExportReady}
                onChange={(e) => setGoodExportReady(e.target.checked)}
              />
              Export-ready for international buyers
            </label>
          </>
        ) : (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-entity-name">Entity / Maker name</label>
                <input
                  id="pillar-entity-name"
                  className="pillar-input"
                  required
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder="e.g. Pokhara Coffee Roasters Guild"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-entity-type">Entity type</label>
                <select
                  id="pillar-entity-type"
                  className="pillar-select"
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value as EntityType)}
                >
                  {ENTITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-entity-province">Province</label>
                <select
                  id="pillar-entity-province"
                  className="pillar-select"
                  value={entityProvince}
                  onChange={(e) =>
                    setEntityProvince(e.target.value as NepalProvince)
                  }
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-entity-district">District</label>
                <input
                  id="pillar-entity-district"
                  className="pillar-input"
                  required
                  value={entityDistrict}
                  onChange={(e) => setEntityDistrict(e.target.value)}
                  placeholder="e.g. Kaski"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-entity-founded">Founded year</label>
                <input
                  id="pillar-entity-founded"
                  className="pillar-input"
                  type="number"
                  min={1900}
                  max={2030}
                  value={entityFounded}
                  onChange={(e) => setEntityFounded(e.target.value)}
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-entity-team">Team size</label>
                <input
                  id="pillar-entity-team"
                  className="pillar-input"
                  value={entityTeamSize}
                  onChange={(e) => setEntityTeamSize(e.target.value)}
                  placeholder="e.g. 25 artisans"
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="pillar-entity-story">About this maker entity</label>
              <textarea
                id="pillar-entity-story"
                required
                value={entityStory}
                onChange={(e) => setEntityStory(e.target.value)}
                placeholder="Share what this Nepali workshop, cooperative, or company creates..."
              />
            </div>
          </>
        )}

        <div>
          <button
            type="submit"
            className="pillar-btn pillar-btn--primary"
            disabled={busy}
          >
            {busy ? "Submitting..." : "Publish to Nepal Makes"}
          </button>
        </div>
      </form>
    </section>
  );
}
