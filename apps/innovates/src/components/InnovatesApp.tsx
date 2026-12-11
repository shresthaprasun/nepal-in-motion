"use client";

import { AccountBadge } from "@nepal-in-motion/auth";
import { getEcosystemUrls, type PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useMemo, useState } from "react";
import { INITIAL_LABS, INITIAL_PROJECTS } from "../data/seedCatalog";
import {
  DOMAIN_LABELS,
  filterLabs,
  filterProjects,
  type InnovationDomain,
  type InnovationProject,
  NEPAL_PROVINCES,
  type NepalProvince,
  type ResearchLab
} from "../lib/types";
import { ProjectDetailModal } from "./ProjectDetailModal";
import { SubmitProjectForm } from "./SubmitProjectForm";

type ActiveTab = "projects" | "labs" | "submit";

const {
  portal: PORTAL_APP_URL,
  invites: INVITES_APP_URL,
  walks: WALKS_APP_URL,
  makes: MAKES_APP_URL
} = getEcosystemUrls();

export function InnovatesApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("projects");
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [labs, setLabs] = useState<ResearchLab[]>(INITIAL_LABS);
  const [projects, setProjects] =
    useState<InnovationProject[]>(INITIAL_PROJECTS);

  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<InnovationDomain | "all">("all");
  const [province, setProvince] = useState<NepalProvince | "all">("all");
  const [openContributorsOnly, setOpenContributorsOnly] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<InnovationProject | null>(null);
  const [highlightedLabId, setHighlightedLabId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/innovates")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            labs?: ResearchLab[];
            projects?: InnovationProject[];
          } | null
        ) => {
          if (data?.labs) setLabs(data.labs);
          if (data?.projects) setProjects(data.projects);
        }
      )
      .catch(() => {
        // Keep seed catalog if offline
      });
  }, []);

  const labsById = useMemo(
    () => new Map(labs.map((lab) => [lab.id, lab])),
    [labs]
  );

  const filteredProjects = useMemo(
    () =>
      filterProjects(projects, labsById, {
        query,
        domain,
        province,
        openContributorsOnly
      }),
    [projects, labsById, query, domain, province, openContributorsOnly]
  );

  const filteredLabs = useMemo(
    () => filterLabs(labs, query, province),
    [labs, query, province]
  );

  const totalActivePilots = useMemo(
    () => projects.reduce((sum, p) => sum + p.activePilots, 0),
    [projects]
  );

  return (
    <div className="pillar-shell">
      <header className="pillar-topbar">
        <div className="pillar-topbar-inner">
          <button
            type="button"
            className="pillar-brand"
            onClick={() => setActiveTab("projects")}
          >
            <span className="pillar-brand-mark" aria-hidden="true">
              NI
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1.02rem" }}>
                Nepal Innovates
              </strong>
              <span
                style={{ fontSize: "0.72rem", color: "var(--color-ink-subtle)" }}
              >
                {locale === "ne"
                  ? "खुला अनुसन्धान, सिभिक टेक र हिमाली प्रविधि ल्याब"
                  : "Open R&D, Civic Tech & Himalayan Climate Labs"}
              </span>
            </span>
          </button>

          <nav className="pillar-nav" aria-label="Nepal Innovates navigation">
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "projects" ? "active" : ""}`}
              onClick={() => setActiveTab("projects")}
            >
              {locale === "ne" ? "खुला परियोजनाहरू" : "Open Projects"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "labs" ? "active" : ""}`}
              onClick={() => setActiveTab("labs")}
            >
              {locale === "ne" ? "अनुसन्धान ल्याबहरू" : "Research Labs"}
            </button>
            <button
              type="button"
              className={`pillar-nav-btn ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => setActiveTab("submit")}
            >
              {locale === "ne" ? "+ परियोजना थप्नुहोस्" : "+ Publish Project"}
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
              Open-Source Hardware &amp; Civic R&amp;D · All 7 Provinces
            </span>
            <h1>
              {locale === "ne"
                ? "हिमाली जलवायु सेन्सरदेखि खुला नेपाली एआई प्रविधिसम्म"
                : "Open R&D built for Nepal — from glacier telemetry to Nepali AI"}
            </h1>
            <p>
              {locale === "ne"
                ? "खुला स्रोत सफ्टवेयर, कम ऊर्जामा चल्ने हिमाली सेन्सर, कृषि प्रविधि पाइलट र अनुसन्धान फेलोसिपहरूको साझा मञ्च।"
                : "Collaborative hub for open-source Nepali tooling, low-power mountain telemetry, flood early-warning pilots, and builder fellowships."}
            </p>
          </div>
          <div className="pillar-stats" aria-label="Innovation highlights">
            <div className="pillar-stat">
              <strong>{projects.length}</strong>
              <span>Open Projects</span>
            </div>
            <div className="pillar-stat">
              <strong>{labs.length}</strong>
              <span>Field Labs</span>
            </div>
            <div className="pillar-stat">
              <strong>{totalActivePilots}</strong>
              <span>Active Pilots</span>
            </div>
          </div>
        </section>

        {activeTab !== "submit" ? (
          <div className="pillar-controls" role="search">
            <input
              type="search"
              className="pillar-input"
              aria-label="Search Nepali R&D projects and labs"
              placeholder="Search LoRa, Nepali ASR, flood gauge, landslide, solar cold-room..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {activeTab === "projects" ? (
              <select
                className="pillar-select"
                aria-label="Filter by domain"
                value={domain}
                onChange={(e) =>
                  setDomain(e.target.value as InnovationDomain | "all")
                }
              >
                <option value="all">All Domains</option>
                {(Object.keys(DOMAIN_LABELS) as InnovationDomain[]).map(
                  (dom) => (
                    <option key={dom} value={dom}>
                      {DOMAIN_LABELS[dom][locale]}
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
            {activeTab === "projects" ? (
              <label className="pillar-checkbox">
                <input
                  type="checkbox"
                  checked={openContributorsOnly}
                  onChange={(e) => setOpenContributorsOnly(e.target.checked)}
                />
                Seeking contributors
              </label>
            ) : null}
          </div>
        ) : null}

        {activeTab === "projects" ? (
          filteredProjects.length > 0 ? (
            <section className="pillar-grid" data-testid="projects-grid">
              {filteredProjects.map((project) => {
                const lab = labsById.get(project.labId);
                return (
                  <article key={project.id} className="pillar-card">
                    <div
                      className="pillar-card-accent"
                      style={{ backgroundColor: project.accentColor }}
                    />
                    <div className="pillar-card-body">
                      <div className="pillar-card-meta">
                        <span>{DOMAIN_LABELS[project.domain][locale]}</span>
                        <span>
                          {project.district}, {project.province}
                        </span>
                      </div>
                      <h2 className="pillar-card-title">{project.title[locale]}</h2>
                      <p className="pillar-card-summary">
                        {project.summary[locale]}
                      </p>
                      {lab ? (
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--pillar-accent-dark)",
                            fontWeight: 700
                          }}
                        >
                          {lab.name[locale]}
                        </div>
                      ) : null}
                      <div className="pillar-badges">
                        <span className="pillar-badge pillar-badge--amber">
                          {project.maturity}
                        </span>
                        {project.techStack.slice(0, 3).map((tech) => (
                          <span key={tech} className="pillar-badge">
                            {tech}
                          </span>
                        ))}
                      </div>
                      <div className="pillar-card-footer">
                        <span className="pillar-meta-strong">
                          {project.license} · {project.activePilots} pilots
                        </span>
                        <button
                          type="button"
                          className="pillar-btn pillar-btn--primary"
                          onClick={() => setSelectedProject(project)}
                        >
                          Inspect Lab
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
                No projects match your current filters. Try clearing search or
                selecting all provinces.
              </p>
            </div>
          )
        ) : null}

        {activeTab === "labs" ? (
          <section className="pillar-grid" data-testid="labs-grid">
            {filteredLabs.map((lab) => {
              const count = projects.filter((p) => p.labId === lab.id).length;
              const isHighlighted = highlightedLabId === lab.id;
              return (
                <article
                  key={lab.id}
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
                      <span>{lab.type}</span>
                      <span>
                        {lab.district}, {lab.province}
                      </span>
                    </div>
                    <h2 className="pillar-card-title">{lab.name[locale]}</h2>
                    <p className="pillar-card-summary">{lab.mission[locale]}</p>
                    <div className="pillar-badges">
                      <span className="pillar-badge pillar-badge--amber">
                        Est. {lab.foundedYear}
                      </span>
                      <span className="pillar-badge">
                        {lab.contributors} contributors
                      </span>
                      {lab.focusTags.map((tag) => (
                        <span key={tag} className="pillar-badge">
                          {tag}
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
                        {count} open {count === 1 ? "project" : "projects"}
                      </span>
                      <button
                        type="button"
                        className="pillar-btn pillar-btn--primary"
                        onClick={() => {
                          setQuery(lab.district);
                          setActiveTab("projects");
                        }}
                      >
                        View Projects
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}

        {activeTab === "submit" ? (
          <SubmitProjectForm
            labs={labs}
            onProjectCreated={(project) => {
              setProjects((prev) => [project, ...prev]);
              setActiveTab("projects");
            }}
            onLabCreated={(lab) => {
              setLabs((prev) => [lab, ...prev]);
              setHighlightedLabId(lab.id);
              setActiveTab("labs");
            }}
          />
        ) : null}
      </main>

      <footer className="pillar-footer">
        Nepal Innovates · Part of the Nepal in Motion (nepalinmotion.com)
        ecosystem — open-source civic tech, mountain telemetry, and R&amp;D
        fellowships across Nepal.
      </footer>

      {selectedProject ? (
        <ProjectDetailModal
          project={selectedProject}
          lab={labsById.get(selectedProject.labId)}
          locale={locale}
          onClose={() => setSelectedProject(null)}
          onSelectLab={(labId) => {
            setHighlightedLabId(labId);
            setActiveTab("labs");
          }}
        />
      ) : null}
    </div>
  );
}
