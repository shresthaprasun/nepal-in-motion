"use client";

import { useCallback, useEffect, useMemo, useState, type JSX } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccountBadge } from "@nepal-invites/auth";
import type { SiteRegistryEntry, SiteRegistryFile } from "@nepal-invites/shared";
import {
  ArrowRightIcon,
  EditIcon,
  PlusIcon,
  TempleIcon,
  TrashIcon
} from "../components/icons";
import { SiteVoteCard } from "../components/hub/SiteVoteCard";
import "../components/hub/hub.css";
import { StudioAdminModal } from "../components/walk/StudioAdminModal";
import {
  getStoredEditorCapability,
  type StoredEditorCapability
} from "../lib/editorAuth";
import {
  deleteCustomSiteBundle,
  listCustomSiteEntries
} from "../lib/editorStorage";
import { loadRegistry } from "../lib/siteLoader";
import { readStorageJson, writeStorageJson } from "../lib/storage";

const VOTED_SITES_KEY = "nepal_walk_voted_sites";
const NOTIFIED_SITES_KEY = "nepal_walk_notified_sites";

const FALLBACK_REGISTRY: SiteRegistryFile = {
  valleyPassPriceUsd: 14.99,
  sites: [
    {
      siteId: "pashupati",
      name: "Pashupatinath Temple Complex",
      subtitle:
        "UNESCO World Heritage · Sacred Bagmati River & Living Shrines",
      status: "live",
      routePath: "/pashupati",
      passPriceUsd: 4.99,
      stopCount: 12,
      initialVotes: 320,
      highlights: [
        "12 narrated audio stops (Worship & Sightseeing routes)",
        "2.5D illustrated map with non-Hindu sanctum clarity",
        "Offline walk pack (< 15 MB) & Sandhya Aarati viewing guide"
      ]
    },
    {
      siteId: "boudhanath",
      name: "Boudhanath Stupa",
      subtitle: "Great Mandala Stupa · Tibetan Monasteries & Kora Walk",
      status: "upcoming",
      routePath: "/boudhanath",
      initialVotes: 142,
      highlights: [
        "Clockwise kora prayer-wheel audio story",
        "Rooftop monastery viewpoints & butter-lamp etiquette",
        "Quiet morning meditation timings"
      ]
    },
    {
      siteId: "swayambhunath",
      name: "Swayambhunath (Monkey Temple)",
      subtitle: "Ancient Hilltop Stupa Overlooking the Kathmandu Valley",
      status: "upcoming",
      routePath: "/swayambhunath",
      initialVotes: 118,
      highlights: [
        "365-step eastern stairway & Licchavi chaitya lore",
        "Harati Devi shrine & Vajra mandala stories",
        "Sunrise panorama & macaque safety tips"
      ]
    },
    {
      siteId: "patan",
      name: "Patan Durbar Square",
      subtitle: "Newar Bronze Artistry, Bahals & Royal Courtyards",
      status: "upcoming",
      routePath: "/patan",
      initialVotes: 96,
      highlights: [
        "Keshav Narayan, Mul & Sundari Chowk architecture",
        "Golden Temple (Hiranya Varna Mahavihar) hidden courtyards",
        "Artisan metalcraft & stone-carving alleyways"
      ]
    },
    {
      siteId: "bhaktapur",
      name: "Bhaktapur Durbar Square",
      subtitle: "Medieval Pottery Squares & Five-Tiered Nyatapola",
      status: "upcoming",
      routePath: "/bhaktapur",
      initialVotes: 84,
      highlights: [
        "55-Window Palace & Golden Gate iconography",
        "Taumadhi Square & seismic story of Nyatapola Temple",
        "Pottery Square traditions & juju dhau stops"
      ]
    }
  ]
};

function readVotedSites(): string[] {
  const parsed = readStorageJson<unknown>(VOTED_SITES_KEY);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === "string")
    : [];
}

function writeVotedSites(siteIds: string[]): void {
  writeStorageJson(VOTED_SITES_KEY, siteIds);
}

function readNotifiedEmails(): Record<string, string> {
  const parsed = readStorageJson<unknown>(NOTIFIED_SITES_KEY);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(parsed)) {
    if (typeof val === "string") {
      clean[key] = val;
    }
  }
  return clean;
}

function writeNotifiedEmails(map: Record<string, string>): void {
  writeStorageJson(NOTIFIED_SITES_KEY, map);
}

function computeVoteMap(
  sites: SiteRegistryEntry[],
  serverCounts: Record<string, number> | null,
  votedSites: string[]
): Record<string, number> {
  const votedSet = new Set(votedSites);
  const next: Record<string, number> = {};
  for (const site of sites) {
    const base = site.initialVotes;
    const serverVal =
      serverCounts && typeof serverCounts[site.siteId] === "number"
        ? serverCounts[site.siteId]
        : base;
    next[site.siteId] = votedSet.has(site.siteId)
      ? Math.max(serverVal, base + 1)
      : serverVal;
  }
  return next;
}

export function HubPage(): JSX.Element {
  const router = useRouter();
  const [registry, setRegistry] = useState<SiteRegistryFile>(FALLBACK_REGISTRY);
  const [customSites, setCustomSites] = useState<SiteRegistryEntry[]>(() =>
    listCustomSiteEntries()
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [capability, setCapability] = useState<StoredEditorCapability | null>(
    () => getStoredEditorCapability()
  );
  const [votedSites, setVotedSites] = useState<string[]>(() => readVotedSites());
  const [notifiedEmails, setNotifiedEmails] = useState<Record<string, string>>(
    () => readNotifiedEmails()
  );
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>(() =>
    computeVoteMap(FALLBACK_REGISTRY.sites, null, readVotedSites())
  );

  useEffect(() => {
    document.title = "nepal-invites/walks — Living Heritage Maps & Audio Walks";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function hydrateHub() {
      const [regResult, votesResult] = await Promise.allSettled([
        loadRegistry(),
        fetch("/api/votes").then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as { counts?: Record<string, number> };
        })
      ]);

      if (cancelled) return;

      const resolvedRegistry =
        regResult.status === "fulfilled" ? regResult.value : FALLBACK_REGISTRY;
      const serverCounts =
        votesResult.status === "fulfilled" && votesResult.value?.counts
          ? votesResult.value.counts
          : null;

      setRegistry(resolvedRegistry);
      setVoteCounts(
        computeVoteMap(resolvedRegistry.sites, serverCounts, readVotedSites())
      );
    }

    void hydrateHub();
    return () => {
      cancelled = true;
    };
  }, []);

  const liveSite = useMemo(
    () =>
      registry.sites.find((s) => s.status === "live") ??
      FALLBACK_REGISTRY.sites[0],
    [registry.sites]
  );

  const accessibleSites = useMemo(() => {
    const builtInLive = registry.sites.filter((s) => s.status === "live");
    const seen = new Set(builtInLive.map((s) => s.siteId));
    const merged: Array<SiteRegistryEntry & { isCustom?: boolean }> = [
      ...builtInLive
    ];
    for (const cs of customSites) {
      if (!seen.has(cs.siteId)) {
        seen.add(cs.siteId);
        merged.push({ ...cs, isCustom: true });
      }
    }
    return merged;
  }, [customSites, registry.sites]);

  const upcomingSites = useMemo(
    () => registry.sites.filter((s) => s.status === "upcoming"),
    [registry.sites]
  );

  const submitVoteToServer = useCallback(
    async (siteId: string, email?: string) => {
      try {
        const res = await fetch("/api/vote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(email ? { siteId, email } : { siteId })
        });
        if (res.ok) {
          const data = (await res.json()) as { votes?: number };
          if (typeof data.votes === "number") {
            const authoritativeVotes = data.votes;
            setVoteCounts((prev) => ({
              ...prev,
              [siteId]: authoritativeVotes
            }));
          }
        }
      } catch {
        // Offline fallback keeps optimistic local vote
      }
    },
    []
  );

  const handleVote = useCallback(
    async (siteId: string) => {
      if (votedSites.includes(siteId)) return;
      const nextVoted = [...votedSites, siteId];
      setVotedSites(nextVoted);
      writeVotedSites(nextVoted);
      setVoteCounts((prev) => ({
        ...prev,
        [siteId]: (prev[siteId] ?? 0) + 1
      }));
      await submitVoteToServer(siteId);
    },
    [submitVoteToServer, votedSites]
  );

  const handleNotifyEmail = useCallback(
    async (siteId: string, email: string) => {
      const nextNotified = { ...notifiedEmails, [siteId]: email };
      setNotifiedEmails(nextNotified);
      writeNotifiedEmails(nextNotified);

      if (!votedSites.includes(siteId)) {
        const nextVoted = [...votedSites, siteId];
        setVotedSites(nextVoted);
        writeVotedSites(nextVoted);
        setVoteCounts((prev) => ({
          ...prev,
          [siteId]: (prev[siteId] ?? 0) + 1
        }));
        await submitVoteToServer(siteId, email);
      }
    },
    [notifiedEmails, submitVoteToServer, votedSites]
  );

  return (
    <div data-testid="hub-page">
      <header className="hub-header">
        <div className="hub-header-inner">
          <Link href="/" className="hub-brand">
            <span className="hub-brand-mark" aria-hidden="true">
              <TempleIcon size={20} />
            </span>
            <span>nepal-invites/walks</span>
          </Link>
          <AccountBadge compact />
        </div>
      </header>

      <main className="page-container" style={{ maxWidth: "960px" }}>
        {/* Clean Minimal Hero */}
        <section
          aria-labelledby="hub-hero-heading"
          style={{
            padding: "24px 0 18px",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <h1
            id="hub-hero-heading"
            style={{
              fontSize: "clamp(1.65rem, 4.5vw, 2.35rem)",
              lineHeight: 1.15,
              margin: 0
            }}
          >
            Self-guided heritage walks
          </h1>
          <p
            style={{
              margin: 0,
              color: "var(--color-ink-muted)",
              fontSize: "0.98rem",
              maxWidth: "52ch"
            }}
          >
            Interactive 2.5D maps and offline audio stories for Nepal&apos;s
            living heritage sites.
          </p>
        </section>

        {/* Accessible Heritage Sites Directory */}
        <section
          id="accessible-sites"
          className="hub-section"
          style={{ marginTop: "8px" }}
          aria-labelledby="accessible-sites-heading"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "14px"
            }}
          >
            <h2
              id="accessible-sites-heading"
              className="hub-section-title"
              style={{ fontSize: "1.15rem", margin: 0 }}
            >
              Heritage Sites
            </h2>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="hub-add-new-site-cta"
              onClick={() => setStudioOpen(true)}
              style={{ fontSize: "0.82rem", padding: "7px 12px", minHeight: "38px" }}
            >
              <PlusIcon size={15} />
              <span>Add Site</span>
            </button>
          </div>

          <div
            className="card-grid"
            data-testid="accessible-sites-list"
            style={{ gap: "12px" }}
          >
            {accessibleSites.map((site) => (
              <article
                key={site.siteId}
                className="card"
                data-testid={`accessible-site-card-${site.siteId}`}
                style={{
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px"
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px"
                    }}
                  >
                    <h3 style={{ fontSize: "1.12rem", margin: 0 }}>
                      {site.name}
                    </h3>
                    <span className="badge badge-live" style={{ flexShrink: 0 }}>
                      {site.stopCount ?? 1} stops
                    </span>
                  </div>
                  <p
                    style={{
                      marginTop: "6px",
                      fontSize: "0.86rem",
                      color: "var(--color-ink-muted)"
                    }}
                  >
                    {site.subtitle}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <Link
                    href={site.routePath}
                    className="btn btn-primary"
                    data-testid={
                      site.siteId === "pashupati"
                        ? "launch-pashupati-cta"
                        : `open-site-${site.siteId}`
                    }
                    style={{ flex: 1, fontSize: "0.85rem", padding: "8px 12px", minHeight: "40px" }}
                  >
                    <span>Explore</span>
                    <ArrowRightIcon size={16} />
                  </Link>
                  <Link
                    href={`${site.routePath}?edit=1`}
                    className="btn btn-secondary"
                    data-testid={`edit-site-${site.siteId}`}
                    style={{ fontSize: "0.82rem", padding: "8px 11px", minHeight: "40px" }}
                  >
                    <EditIcon size={15} />
                    <span>Edit</span>
                  </Link>
                  {site.isCustom ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      data-testid={`delete-site-${site.siteId}`}
                      aria-label={`Delete ${site.name}`}
                      onClick={() => {
                        deleteCustomSiteBundle(site.siteId);
                        setCustomSites(listCustomSiteEntries());
                      }}
                      style={{
                        padding: "8px 10px",
                        minHeight: "40px",
                        color: "var(--color-crimson)",
                        borderColor: "rgba(158, 42, 43, 0.3)"
                      }}
                    >
                      <TrashIcon size={15} />
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Compact Upcoming Sites Voting */}
        <section
          id="upcoming-sites"
          className="hub-section"
          style={{ marginTop: "28px" }}
          aria-labelledby="upcoming-sites-heading"
        >
          <h2
            id="upcoming-sites-heading"
            className="hub-section-title"
            style={{ fontSize: "1.1rem", marginBottom: "12px" }}
          >
            Upcoming Sites
          </h2>

          <div className="card-grid" style={{ gap: "10px" }}>
            {upcomingSites.map((site) => (
              <SiteVoteCard
                key={site.siteId}
                site={site}
                voteCount={voteCounts[site.siteId] ?? site.initialVotes}
                hasVoted={votedSites.includes(site.siteId)}
                notifiedEmail={notifiedEmails[site.siteId]}
                onVote={handleVote}
                onNotifyEmail={handleNotifyEmail}
              />
            ))}
          </div>
        </section>

        <footer className="hub-footer" style={{ marginTop: "32px" }}>
          <span>nepal-invites/walks</span>
          <a href="#accessible-sites">Back to top</a>
        </footer>
      </main>

      <StudioAdminModal
        isOpen={studioOpen}
        initialTab="new_site"
        currentSiteId={liveSite.siteId}
        capability={capability}
        onCapabilityChange={setCapability}
        onSiteCreated={(newSiteId) => {
          setCustomSites(listCustomSiteEntries());
          router.push(`/${newSiteId}?edit=1`);
        }}
        onClose={() => setStudioOpen(false)}
      />
    </div>
  );
}
