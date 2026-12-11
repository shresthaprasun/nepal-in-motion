"use client";

import { type FormEvent, useState } from "react";
import {
  CATEGORY_LABELS,
  type Competition,
  type CompetitionCategory,
  type CompetitionFormat,
  NEPAL_PROVINCES,
  type NepalProvince,
  type OrganizerEntity,
  type OrganizerType
} from "../lib/types";

export interface SubmitCompetitionFormProps {
  organizers: OrganizerEntity[];
  onCompetitionCreated: (competition: Competition) => void;
  onOrganizerCreated: (organizer: OrganizerEntity) => void;
}

const ORGANIZER_TYPES: OrganizerType[] = [
  "Athletics Federation",
  "Tech Guild",
  "Esports League",
  "Mountain Club",
  "University Society"
];

const FORMAT_OPTIONS: CompetitionFormat[] = ["Solo", "Team", "Solo & Team"];

export function SubmitCompetitionForm({
  organizers,
  onCompetitionCreated,
  onOrganizerCreated
}: SubmitCompetitionFormProps) {
  const [kind, setKind] = useState<"competition" | "organizer">("competition");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Competition fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CompetitionCategory>("trail-running");
  const [province, setProvince] = useState<NepalProvince>("Bagmati");
  const [district, setDistrict] = useState("");
  const [organizerId, setOrganizerId] = useState(organizers[0]?.id ?? "");
  const [format, setFormat] = useState<CompetitionFormat>("Solo & Team");
  const [dateLabel, setDateLabel] = useState("Oct 2026");
  const [entryFeeNpr, setEntryFeeNpr] = useState("1500");
  const [prizePoolNpr, setPrizePoolNpr] = useState("250000");
  const [highlights, setHighlights] = useState("");
  const [summary, setSummary] = useState("");

  // Organizer fields
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState<OrganizerType>("Mountain Club");
  const [orgProvince, setOrgProvince] = useState<NepalProvince>("Bagmati");
  const [orgDistrict, setOrgDistrict] = useState("");
  const [orgFounded, setOrgFounded] = useState("2021");
  const [orgEventsHosted, setOrgEventsHosted] = useState("5");
  const [orgStory, setOrgStory] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setError(null);
    setBusy(true);

    try {
      if (kind === "competition") {
        const competition: Competition = {
          id: `comp-${Date.now()}`,
          organizerId: organizerId || organizers[0]?.id || "org-custom",
          title: { en: title.trim(), ne: title.trim() },
          category,
          province,
          district: district.trim(),
          status: "open",
          format,
          dateLabel: dateLabel.trim() || "TBA 2026",
          entryFeeNpr: Math.max(0, Number(entryFeeNpr) || 0),
          prizePoolNpr: Math.max(0, Number(prizePoolNpr) || 0),
          slotsRemaining: 50,
          verifiedLeaderboard: true,
          highlights: highlights
            .split(",")
            .map((h) => h.trim())
            .filter(Boolean),
          summary: { en: summary.trim(), ne: summary.trim() },
          rulesSummary: summary.trim(),
          accentColor: "#7C3AED"
        };

        const res = await fetch("/api/competes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "competition", competition })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          competition?: Competition;
          error?: string;
        };
        if (!res.ok || !data.competition) {
          setError(data.error ?? "Could not submit competition.");
          return;
        }
        onCompetitionCreated(data.competition);
        setTitle("");
        setDistrict("");
        setHighlights("");
        setSummary("");
        setFeedback(`Published "${data.competition.title.en}" on Nepal Competes.`);
      } else {
        const organizer: OrganizerEntity = {
          id: `org-${Date.now()}`,
          name: { en: orgName.trim(), ne: orgName.trim() },
          type: orgType,
          province: orgProvince,
          district: orgDistrict.trim(),
          foundedYear: Number(orgFounded) || 2021,
          eventsHosted: Math.max(0, Number(orgEventsHosted) || 0),
          verifiedTiming: true,
          certifications: ["Verified Organizer"],
          story: { en: orgStory.trim(), ne: orgStory.trim() }
        };

        const res = await fetch("/api/competes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "organizer", organizer })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          organizer?: OrganizerEntity;
          error?: string;
        };
        if (!res.ok || !data.organizer) {
          setError(data.error ?? "Could not register organizer.");
          return;
        }
        onOrganizerCreated(data.organizer);
        setOrganizerId(data.organizer.id);
        setOrgName("");
        setOrgDistrict("");
        setOrgStory("");
        setFeedback(`Added "${data.organizer.name.en}" to verified organizers.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pillar-form-card" data-testid="submit-competition-form">
      <h2 style={{ fontFamily: "var(--font-serif)", marginTop: 0 }}>
        Host a Competition or Register an Organizer
      </h2>
      <p
        style={{
          color: "var(--color-ink-muted)",
          fontSize: "0.9rem",
          marginTop: 0
        }}
      >
        List a trail race, hackathon, esports cup, or register your club,
        federation, or tech guild across Nepal.
      </p>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "competition" ? "active" : ""}`}
          onClick={() => setKind("competition")}
        >
          List a Competition
        </button>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "organizer" ? "active" : ""}`}
          onClick={() => setKind("organizer")}
        >
          Register an Organizer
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
        {kind === "competition" ? (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-title">Competition name</label>
                <input
                  id="pillar-title"
                  className="pillar-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Pokhara Mountain Bike Challenge"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-organizer">Organizer</label>
                <select
                  id="pillar-organizer"
                  className="pillar-select"
                  value={organizerId}
                  onChange={(e) => setOrganizerId(e.target.value)}
                >
                  {organizers.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-category">Category</label>
                <select
                  id="pillar-category"
                  className="pillar-select"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as CompetitionCategory)
                  }
                >
                  {(Object.keys(CATEGORY_LABELS) as CompetitionCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat].en}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-province">Province</label>
                <select
                  id="pillar-province"
                  className="pillar-select"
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
              <div className="pillar-field">
                <label htmlFor="pillar-district">District</label>
                <input
                  id="pillar-district"
                  className="pillar-input"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Kaski"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-format">Format</label>
                <select
                  id="pillar-format"
                  className="pillar-select"
                  value={format}
                  onChange={(e) =>
                    setFormat(e.target.value as CompetitionFormat)
                  }
                >
                  {FORMAT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-date">Event date</label>
                <input
                  id="pillar-date"
                  className="pillar-input"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="e.g. Oct 2026"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-fee">Entry fee (NPR)</label>
                <input
                  id="pillar-fee"
                  className="pillar-input"
                  type="number"
                  min={0}
                  value={entryFeeNpr}
                  onChange={(e) => setEntryFeeNpr(e.target.value)}
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-prize">Prize pool (NPR)</label>
                <input
                  id="pillar-prize"
                  className="pillar-input"
                  type="number"
                  min={0}
                  value={prizePoolNpr}
                  onChange={(e) => setPrizePoolNpr(e.target.value)}
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="pillar-highlights">
                Highlights (comma-separated)
              </label>
              <input
                id="pillar-highlights"
                className="pillar-input"
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                placeholder="e.g. RFID Chip Timing, Student Track, Live Splits"
              />
            </div>

            <div className="pillar-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="pillar-summary">Overview &amp; rules</label>
              <textarea
                id="pillar-summary"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe the course, tracks, eligibility, and leaderboard verification..."
              />
            </div>
          </>
        ) : (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-org-name">Organizer / League name</label>
                <input
                  id="pillar-org-name"
                  className="pillar-input"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Mustang Trail Athletics"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-org-type">Organizer type</label>
                <select
                  id="pillar-org-type"
                  className="pillar-select"
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as OrganizerType)}
                >
                  {ORGANIZER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-org-province">Province</label>
                <select
                  id="pillar-org-province"
                  className="pillar-select"
                  value={orgProvince}
                  onChange={(e) =>
                    setOrgProvince(e.target.value as NepalProvince)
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
                <label htmlFor="pillar-org-district">District</label>
                <input
                  id="pillar-org-district"
                  className="pillar-input"
                  required
                  value={orgDistrict}
                  onChange={(e) => setOrgDistrict(e.target.value)}
                  placeholder="e.g. Mustang"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-org-founded">Founded year</label>
                <input
                  id="pillar-org-founded"
                  className="pillar-input"
                  type="number"
                  min={1950}
                  max={2030}
                  value={orgFounded}
                  onChange={(e) => setOrgFounded(e.target.value)}
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-org-events">Events hosted</label>
                <input
                  id="pillar-org-events"
                  className="pillar-input"
                  type="number"
                  min={0}
                  value={orgEventsHosted}
                  onChange={(e) => setOrgEventsHosted(e.target.value)}
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="pillar-org-story">About this organizer</label>
              <textarea
                id="pillar-org-story"
                required
                value={orgStory}
                onChange={(e) => setOrgStory(e.target.value)}
                placeholder="Describe your federation, club, or guild and timing standards..."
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
            {busy ? "Submitting..." : "Publish to Nepal Competes"}
          </button>
        </div>
      </form>
    </section>
  );
}
