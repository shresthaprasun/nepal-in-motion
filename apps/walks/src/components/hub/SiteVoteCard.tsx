import { useState, type FormEvent, type JSX } from "react";
import type { SiteRegistryEntry } from "@nepal-in-motion/shared";
import { CheckCircleIcon, CompassIcon } from "../icons";
import "./hub.css";

export interface SiteVoteCardProps {
  site: SiteRegistryEntry;
  voteCount: number;
  hasVoted: boolean;
  notifiedEmail?: string;
  onVote: (siteId: string) => Promise<void> | void;
  onNotifyEmail: (siteId: string, email: string) => Promise<void> | void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SiteVoteCard({
  site,
  voteCount,
  hasVoted,
  notifiedEmail,
  onVote,
  onNotifyEmail
}: SiteVoteCardProps): JSX.Element {
  const [email, setEmail] = useState(notifiedEmail ?? "");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [isNotifying, setIsNotifying] = useState(false);

  const handleQuickVote = async () => {
    if (hasVoted || isVoting) return;
    setIsVoting(true);
    try {
      await onVote(site.siteId);
    } finally {
      setIsVoting(false);
    }
  };

  const handleNotifySubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
      setEmailError("Enter a valid email address for launch updates.");
      return;
    }
    setEmailError(null);
    setIsNotifying(true);
    try {
      await onNotifyEmail(site.siteId, trimmed);
    } finally {
      setIsNotifying(false);
    }
  };

  return (
    <article
      className="card vote-card"
      data-testid={`vote-card-${site.siteId}`}
      aria-labelledby={`site-title-${site.siteId}`}
      style={{ padding: "14px 16px", gap: "10px" }}
    >
      <div className="vote-card-top" style={{ alignItems: "center" }}>
        <div style={{ minWidth: 0 }}>
          <h3
            id={`site-title-${site.siteId}`}
            style={{ fontSize: "1.02rem", margin: 0 }}
          >
            {site.name}
          </h3>
          <p
            style={{
              marginTop: "3px",
              color: "var(--color-ink-muted)",
              fontSize: "0.82rem"
            }}
          >
            {site.subtitle}
          </p>
        </div>
        <span
          className="vote-count-pill"
          data-testid={`vote-count-${site.siteId}`}
          aria-label={`${voteCount} votes for ${site.name}`}
          style={{ flexShrink: 0 }}
        >
          <CompassIcon size={14} />
          <span>{voteCount}</span>
        </span>
      </div>

      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <button
          type="button"
          className={`btn ${hasVoted ? "btn-secondary" : "btn-teal"}`}
          data-testid={`vote-btn-${site.siteId}`}
          disabled={hasVoted || isVoting}
          aria-pressed={hasVoted}
          onClick={handleQuickVote}
          style={{ flex: 1, fontSize: "0.82rem", padding: "7px 12px", minHeight: "38px" }}
        >
          {hasVoted ? (
            <>
              <CheckCircleIcon size={16} />
              <span>Voted</span>
            </>
          ) : (
            <span>{isVoting ? "Voting..." : "Vote Next"}</span>
          )}
        </button>

        {!notifiedEmail ? (
          <form
            onSubmit={handleNotifySubmit}
            noValidate
            style={{ display: "flex", gap: "6px", flex: 1.2, minWidth: 0 }}
          >
            <input
              type="email"
              className="notify-input"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="Email alert (optional)"
              aria-label={`Optional email for ${site.name} launch alert`}
              data-testid={`notify-input-${site.siteId}`}
              style={{ minHeight: "38px", padding: "6px 10px", fontSize: "0.8rem" }}
            />
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={isNotifying}
              data-testid={`notify-btn-${site.siteId}`}
              style={{ fontSize: "0.78rem", padding: "6px 10px", minHeight: "38px", whiteSpace: "nowrap" }}
            >
              {isNotifying ? "..." : "Notify"}
            </button>
          </form>
        ) : null}
      </div>

      {emailError && (
        <p className="notify-error" role="alert" style={{ margin: 0 }}>
          {emailError}
        </p>
      )}

      {notifiedEmail && !emailError && (
        <p className="notify-status" data-testid={`notify-status-${site.siteId}`} style={{ margin: 0 }}>
          Alert saved for {notifiedEmail}
        </p>
      )}
    </article>
  );
}
