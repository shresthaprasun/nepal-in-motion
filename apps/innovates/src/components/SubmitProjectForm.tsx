"use client";

import { type FormEvent, useState } from "react";
import {
  DOMAIN_LABELS,
  type InnovationDomain,
  type InnovationProject,
  type LabType,
  NEPAL_PROVINCES,
  type NepalProvince,
  type ProjectMaturity,
  type ResearchLab
} from "../lib/types";

export interface SubmitProjectFormProps {
  labs: ResearchLab[];
  onProjectCreated: (project: InnovationProject) => void;
  onLabCreated: (lab: ResearchLab) => void;
}

const LAB_TYPES: LabType[] = [
  "Climate Field Lab",
  "Civic Tech Guild",
  "University Research Group",
  "Open Hardware Makerspace",
  "Rural Telemetry Collective"
];

const MATURITY_OPTIONS: ProjectMaturity[] = [
  "Prototype",
  "Field Pilot",
  "Production Open-Source"
];

export function SubmitProjectForm({
  labs,
  onProjectCreated,
  onLabCreated
}: SubmitProjectFormProps) {
  const [kind, setKind] = useState<"project" | "lab">("project");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Project fields
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<InnovationDomain>("climate-telemetry");
  const [maturity, setMaturity] = useState<ProjectMaturity>("Field Pilot");
  const [province, setProvince] = useState<NepalProvince>("Bagmati");
  const [district, setDistrict] = useState("");
  const [labId, setLabId] = useState(labs[0]?.id ?? "");
  const [license, setLicense] = useState("MIT");
  const [techStack, setTechStack] = useState("");
  const [summary, setSummary] = useState("");
  const [openForContributors, setOpenForContributors] = useState(true);

  // Lab fields
  const [labName, setLabName] = useState("");
  const [labType, setLabType] = useState<LabType>("Civic Tech Guild");
  const [labProvince, setLabProvince] = useState<NepalProvince>("Bagmati");
  const [labDistrict, setLabDistrict] = useState("");
  const [labFounded, setLabFounded] = useState("2023");
  const [labContributors, setLabContributors] = useState("12");
  const [labMission, setLabMission] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setError(null);
    setBusy(true);

    try {
      if (kind === "project") {
        const project: InnovationProject = {
          id: `proj-${Date.now()}`,
          labId: labId || labs[0]?.id || "lab-custom",
          title: { en: title.trim(), ne: title.trim() },
          domain,
          maturity,
          province,
          district: district.trim(),
          license: license.trim() || "MIT",
          openForContributors,
          activePilots: 1,
          techStack: techStack
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          summary: { en: summary.trim(), ne: summary.trim() },
          fieldNotes: summary.trim(),
          accentColor: "#0F766E"
        };

        const res = await fetch("/api/innovates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "project", project })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          project?: InnovationProject;
          error?: string;
        };
        if (!res.ok || !data.project) {
          setError(data.error ?? "Could not publish project.");
          return;
        }
        onProjectCreated(data.project);
        setTitle("");
        setDistrict("");
        setTechStack("");
        setSummary("");
        setFeedback(`Published "${data.project.title.en}" to Nepal Innovates.`);
      } else {
        const lab: ResearchLab = {
          id: `lab-${Date.now()}`,
          name: { en: labName.trim(), ne: labName.trim() },
          type: labType,
          province: labProvince,
          district: labDistrict.trim(),
          foundedYear: Number(labFounded) || 2023,
          contributors: Math.max(1, Number(labContributors) || 1),
          openSourceLicense: "MIT / Apache-2.0",
          focusTags: ["Open R&D", "Nepal Civic Tech"],
          mission: { en: labMission.trim(), ne: labMission.trim() }
        };

        const res = await fetch("/api/innovates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "lab", lab })
        });
        const data = (await res.json()) as {
          ok?: boolean;
          lab?: ResearchLab;
          error?: string;
        };
        if (!res.ok || !data.lab) {
          setError(data.error ?? "Could not register research lab.");
          return;
        }
        onLabCreated(data.lab);
        setLabId(data.lab.id);
        setLabName("");
        setLabDistrict("");
        setLabMission("");
        setFeedback(`Added "${data.lab.name.en}" to the Research Labs hub.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pillar-form-card" data-testid="submit-project-form">
      <h2 style={{ fontFamily: "var(--font-serif)", marginTop: 0 }}>
        Publish an Open R&amp;D Project or Register a Lab
      </h2>
      <p
        style={{
          color: "var(--color-ink-muted)",
          fontSize: "0.9rem",
          marginTop: 0
        }}
      >
        Share open-source Nepali software, mountain telemetry hardware, or
        register a university lab, makerspace, or civic tech guild.
      </p>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "project" ? "active" : ""}`}
          onClick={() => setKind("project")}
        >
          Publish a Project
        </button>
        <button
          type="button"
          className={`pillar-nav-btn ${kind === "lab" ? "active" : ""}`}
          onClick={() => setKind("lab")}
        >
          Register a Research Lab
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
        {kind === "project" ? (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-title">Project name</label>
                <input
                  id="pillar-title"
                  className="pillar-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Mustang Wind-Sensor Open Telemetry"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-lab">Research lab / Guild</label>
                <select
                  id="pillar-lab"
                  className="pillar-select"
                  value={labId}
                  onChange={(e) => setLabId(e.target.value)}
                >
                  {labs.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-domain">Domain</label>
                <select
                  id="pillar-domain"
                  className="pillar-select"
                  value={domain}
                  onChange={(e) =>
                    setDomain(e.target.value as InnovationDomain)
                  }
                >
                  {(Object.keys(DOMAIN_LABELS) as InnovationDomain[]).map(
                    (dom) => (
                      <option key={dom} value={dom}>
                        {DOMAIN_LABELS[dom].en}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-maturity">Maturity</label>
                <select
                  id="pillar-maturity"
                  className="pillar-select"
                  value={maturity}
                  onChange={(e) =>
                    setMaturity(e.target.value as ProjectMaturity)
                  }
                >
                  {MATURITY_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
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
                <label htmlFor="pillar-district">Pilot district</label>
                <input
                  id="pillar-district"
                  className="pillar-input"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Mustang"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-license">Open-source license</label>
                <input
                  id="pillar-license"
                  className="pillar-input"
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  placeholder="e.g. MIT, Apache-2.0, CERN-OHL"
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="pillar-stack">Tech stack (comma-separated)</label>
              <input
                id="pillar-stack"
                className="pillar-input"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="e.g. LoRaWAN, Rust, Solar MPPT, Open Data"
              />
            </div>

            <div className="pillar-field" style={{ marginBottom: "14px" }}>
              <label htmlFor="pillar-summary">Project overview &amp; field notes</label>
              <textarea
                id="pillar-summary"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe the problem solved, field deployment results, and how fellows can contribute..."
              />
            </div>

            <label className="pillar-checkbox" style={{ marginBottom: "16px" }}>
              <input
                type="checkbox"
                checked={openForContributors}
                onChange={(e) => setOpenForContributors(e.target.checked)}
              />
              Open for contributors &amp; research fellows
            </label>
          </>
        ) : (
          <>
            <div className="pillar-form-grid">
              <div className="pillar-field">
                <label htmlFor="pillar-lab-name">Lab / Guild name</label>
                <input
                  id="pillar-lab-name"
                  className="pillar-input"
                  required
                  value={labName}
                  onChange={(e) => setLabName(e.target.value)}
                  placeholder="e.g. Dharan Open Robotics Lab"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-lab-type">Lab type</label>
                <select
                  id="pillar-lab-type"
                  className="pillar-select"
                  value={labType}
                  onChange={(e) => setLabType(e.target.value as LabType)}
                >
                  {LAB_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-lab-province">Province</label>
                <select
                  id="pillar-lab-province"
                  className="pillar-select"
                  value={labProvince}
                  onChange={(e) =>
                    setLabProvince(e.target.value as NepalProvince)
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
                <label htmlFor="pillar-lab-district">District</label>
                <input
                  id="pillar-lab-district"
                  className="pillar-input"
                  required
                  value={labDistrict}
                  onChange={(e) => setLabDistrict(e.target.value)}
                  placeholder="e.g. Sunsari"
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-lab-founded">Founded year</label>
                <input
                  id="pillar-lab-founded"
                  className="pillar-input"
                  type="number"
                  min={1990}
                  max={2030}
                  value={labFounded}
                  onChange={(e) => setLabFounded(e.target.value)}
                />
              </div>
              <div className="pillar-field">
                <label htmlFor="pillar-lab-contributors">Active contributors</label>
                <input
                  id="pillar-lab-contributors"
                  className="pillar-input"
                  type="number"
                  min={1}
                  value={labContributors}
                  onChange={(e) => setLabContributors(e.target.value)}
                />
              </div>
            </div>

            <div className="pillar-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="pillar-lab-mission">Research mission</label>
              <textarea
                id="pillar-lab-mission"
                required
                value={labMission}
                onChange={(e) => setLabMission(e.target.value)}
                placeholder="Share what your lab researches, builds, and open-sources..."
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
            {busy ? "Publishing..." : "Publish to Nepal Innovates"}
          </button>
        </div>
      </form>
    </section>
  );
}
