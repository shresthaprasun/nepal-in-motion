"use client";

import { type FormEvent, useState } from "react";
import {
  type FundingStage,
  NEPAL_PROVINCES,
  type NepalProvince,
  SECTOR_LABELS,
  type SyndicateEntity,
  type SyndicateType,
  type VentureDeal,
  type VentureSector
} from "../lib/types";

export interface SubmitVentureFormProps {
  syndicates: SyndicateEntity[];
  onVentureCreated: (venture: VentureDeal) => void;
  onSyndicateCreated: (syndicate: SyndicateEntity) => void;
}

const SYNDICATE_TYPES: SyndicateType[] = [
  "Diaspora Angel Syndicate",
  "Local Impact Fund",
  "SME Growth Collective",
  "Climate Venture Studio",
  "Cooperative Credit Pool"
];

const STAGE_OPTIONS: FundingStage[] = [
  "Pre-Seed",
  "Seed",
  "Growth SME",
  "Revenue-Based"
];

export function SubmitVentureForm({
  syndicates,
  onVentureCreated,
  onSyndicateCreated
}: SubmitVentureFormProps) {
  const [kind, setKind] = useState<"venture" | "syndicate">("venture");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Venture fields
  const [title, setTitle] = useState("");
  const [sector, setSector] = useState<VentureSector>("agritech");
  const [stage, setStage] = useState<FundingStage>("Seed");
  const [province, setProvince] = useState<NepalProvince>("Bagmati");
  const [district, setDistrict] = useState("");
  const [syndicateId, setSyndicateId] = useState(syndicates[0]?.id ?? "");
  const [targetUsd, setTargetUsd] = useState("200000");
  const [minTicketUsd, setMinTicketUsd] = useState("2500");
  const [impactMetrics, setImpactMetrics] = useState("");
  const [summary, setSummary] = useState("");
  const [diasporaEligible, setDiasporaEligible] = useState(true);

  // Syndicate fields
  const [synName, setSynName] = useState("");
  const [synType, setSynType] = useState<SyndicateType>(
    "Diaspora Angel Syndicate"
  );
  const [synProvince, setSynProvince] = useState<NepalProvince>("Bagmati");
  const [synDistrict, setSynDistrict] = useState("");
  const [synFounded, setSynFounded] = useState("2022");
  const [synPortfolio, setSynPortfolio] = useState("5");
  const [synThesis, setSynThesis] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setError(null);
    setBusy(true);

    try {
      if (kind === "venture") {
        const parsedTarget = Math.max(1000, Number(targetUsd) || 100000);
        const venture: VentureDeal = {
          id: `deal-${Date.now()}`,
          syndicateId: syndicateId || syndicates[0]?.id || "syn-custom",
          title: { en: title.trim(), ne: title.trim() },
          sector,
          stage,
          province,
          district: district.trim(),
          targetUsd: parsedTarget,
          committedUsd: Math.round(parsedTarget * 0.2),
          minTicketUsd: Math.max(500, Number(minTicketUsd) || 1000),
          diasporaEligible,
          vettedKyc: true,
          impactMetrics: impactMetrics
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean),
          summary: { en: summary.trim(), ne: summary.trim() },
          useOfFunds: summary.trim(),
          accentColor: "#2E6F40"
        };

        const res = await fetch("/api/invests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "venture", venture })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          venture?: VentureDeal;
          error?: string;
        };
        if (!res.ok || !data.venture) {
          setError(data.error ?? "Could not submit venture.");
          return;
        }
        onVentureCreated(data.venture);
        setTitle("");
        setDistrict("");
        setImpactMetrics("");
        setSummary("");
        setFeedback(`Submitted "${data.venture.title.en}" to the Deal Room.`);
      } else {
        const syndicate: SyndicateEntity = {
          id: `syn-${Date.now()}`,
          name: { en: synName.trim(), ne: synName.trim() },
          type: synType,
          province: synProvince,
          district: synDistrict.trim(),
          foundedYear: Number(synFounded) || 2022,
          portfolioCount: Math.max(0, Number(synPortfolio) || 0),
          diasporaFriendly: true,
          focusAreas: ["Nepali Founders", "Impact SMEs"],
          thesis: { en: synThesis.trim(), ne: synThesis.trim() }
        };

        const res = await fetch("/api/invests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "syndicate", syndicate })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          syndicate?: SyndicateEntity;
          error?: string;
        };
        if (!res.ok || !data.syndicate) {
          setError(data.error ?? "Could not register syndicate.");
          return;
        }
        onSyndicateCreated(data.syndicate);
        setSyndicateId(data.syndicate.id);
        setSynName("");
        setSynDistrict("");
        setSynThesis("");
        setFeedback(
          `Registered "${data.syndicate.name.en}" in the Syndicate Directory.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="nv-form-card" data-testid="submit-venture-form">
      <h2 style={{ fontFamily: "var(--font-serif)", marginTop: 0 }}>
        Pitch a Nepali Venture or Register a Syndicate
      </h2>
      <p
        style={{
          color: "var(--color-ink-muted)",
          fontSize: "0.9rem",
          marginTop: 0
        }}
      >
        Submit a vetted founder deal room or list a diaspora angel syndicate,
        local impact fund, or cooperative investment pool.
      </p>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <button
          type="button"
          className={`nv-nav-btn ${kind === "venture" ? "active" : ""}`}
          onClick={() => setKind("venture")}
        >
          Pitch a Venture
        </button>
        <button
          type="button"
          className={`nv-nav-btn ${kind === "syndicate" ? "active" : ""}`}
          onClick={() => setKind("syndicate")}
        >
          Register a Syndicate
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
        {kind === "venture" ? (
          <>
            <div className="nv-form-grid">
              <div className="nv-field">
                <label htmlFor="nv-title">Venture / Deal name</label>
                <input
                  id="nv-title"
                  className="nv-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chitwan Cold-Chain Dairy Logistics"
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syndicate">Lead syndicate</label>
                <select
                  id="nv-syndicate"
                  className="nv-select"
                  value={syndicateId}
                  onChange={(e) => setSyndicateId(e.target.value)}
                >
                  {syndicates.map((syn) => (
                    <option key={syn.id} value={syn.id}>
                      {syn.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-sector">Sector</label>
                <select
                  id="nv-sector"
                  className="nv-select"
                  value={sector}
                  onChange={(e) => setSector(e.target.value as VentureSector)}
                >
                  {(Object.keys(SECTOR_LABELS) as VentureSector[]).map((sec) => (
                    <option key={sec} value={sec}>
                      {SECTOR_LABELS[sec].en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-stage">Stage</label>
                <select
                  id="nv-stage"
                  className="nv-select"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as FundingStage)}
                >
                  {STAGE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-province">Province</label>
                <select
                  id="nv-province"
                  className="nv-select"
                  value={province}
                  onChange={(e) =>
                    setProvince(e.target.value as NepalProvince)
                  }
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-district">District</label>
                <input
                  id="nv-district"
                  className="nv-input"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Chitwan"
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-target">Target raise (USD)</label>
                <input
                  id="nv-target"
                  className="nv-input"
                  type="number"
                  min={1000}
                  value={targetUsd}
                  onChange={(e) => setTargetUsd(e.target.value)}
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-ticket">Minimum ticket (USD)</label>
                <input
                  id="nv-ticket"
                  className="nv-input"
                  type="number"
                  min={500}
                  value={minTicketUsd}
                  onChange={(e) => setMinTicketUsd(e.target.value)}
                />
              </div>
            </div>

            <div className="nv-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="nv-metrics">
                Impact metrics (comma-separated)
              </label>
              <input
                id="nv-metrics"
                className="nv-input"
                value={impactMetrics}
                onChange={(e) => setImpactMetrics(e.target.value)}
                placeholder="e.g. 200 Farmer Suppliers, Solar Powered, Export Ready"
              />
            </div>

            <div className="nv-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="nv-summary">Thesis &amp; use of funds</label>
              <textarea
                id="nv-summary"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe traction, unit economics, and how capital will be deployed..."
              />
            </div>

            <label className="nv-checkbox" style={{ marginBottom: "16px" }}>
              <input
                type="checkbox"
                checked={diasporaEligible}
                onChange={(e) => setDiasporaEligible(e.target.checked)}
              />
              Open to Nepali diaspora angel syndicates
            </label>
          </>
        ) : (
          <>
            <div className="nv-form-grid">
              <div className="nv-field">
                <label htmlFor="nv-syn-name">Syndicate / Fund name</label>
                <input
                  id="nv-syn-name"
                  className="nv-input"
                  required
                  value={synName}
                  onChange={(e) => setSynName(e.target.value)}
                  placeholder="e.g. Sagarmatha Founders Fund"
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syn-type">Entity type</label>
                <select
                  id="nv-syn-type"
                  className="nv-select"
                  value={synType}
                  onChange={(e) => setSynType(e.target.value as SyndicateType)}
                >
                  {SYNDICATE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syn-province">Province</label>
                <select
                  id="nv-syn-province"
                  className="nv-select"
                  value={synProvince}
                  onChange={(e) =>
                    setSynProvince(e.target.value as NepalProvince)
                  }
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syn-district">District</label>
                <input
                  id="nv-syn-district"
                  className="nv-input"
                  required
                  value={synDistrict}
                  onChange={(e) => setSynDistrict(e.target.value)}
                  placeholder="e.g. Lalitpur"
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syn-founded">Founded year</label>
                <input
                  id="nv-syn-founded"
                  className="nv-input"
                  type="number"
                  min={1990}
                  max={2030}
                  value={synFounded}
                  onChange={(e) => setSynFounded(e.target.value)}
                />
              </div>
              <div className="nv-field">
                <label htmlFor="nv-syn-portfolio">Portfolio ventures</label>
                <input
                  id="nv-syn-portfolio"
                  className="nv-input"
                  type="number"
                  min={0}
                  value={synPortfolio}
                  onChange={(e) => setSynPortfolio(e.target.value)}
                />
              </div>
            </div>

            <div className="nv-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="nv-syn-thesis">Investment thesis</label>
              <textarea
                id="nv-syn-thesis"
                required
                value={synThesis}
                onChange={(e) => setSynThesis(e.target.value)}
                placeholder="Describe check sizes, sectors, and governance standards..."
              />
            </div>
          </>
        )}

        <div>
          <button
            type="submit"
            className="nv-btn nv-btn--primary"
            disabled={busy}
          >
            {busy ? "Submitting..." : "Publish to Nepal Invests"}
          </button>
        </div>
      </form>
    </section>
  );
}
