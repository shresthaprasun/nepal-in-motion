import { useEffect, useState, type FormEvent } from "react";
import type { SiteConfig } from "@nepal-invites/shared";
import { trackEvent } from "../../lib/analytics";
import {
  getAffiliateRef,
  startCheckout,
  verifyManualToken
} from "../../lib/entitlementClient";
import { useNavigate } from "../../lib/router";
import { CheckCircleIcon, CloseIcon, LockIcon } from "../icons";

export interface PaywallModalProps {
  isOpen: boolean;
  config: SiteConfig;
  totalStops: number;
  onUnlocked: (magicLink: string) => void;
  onClose: () => void;
}

export function PaywallModal({
  isOpen,
  config,
  totalStops,
  onUnlocked,
  onClose
}: PaywallModalProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [restoreInput, setRestoreInput] = useState("");
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const priceStr = `$${config.passPriceUsd.toFixed(2)}`;

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setCheckoutBusy(true);

    const ref = getAffiliateRef();
    trackEvent("checkout_start", { siteId: config.siteId, ref });

    try {
      const res = await startCheckout({
        siteId: config.siteId,
        email: email.trim() || undefined,
        ref: ref ?? undefined
      });

      if (/^https?:\/\//i.test(res.checkoutUrl)) {
        window.location.assign(res.checkoutUrl);
        return;
      }

      onClose();
      navigate(res.checkoutUrl);
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Unable to start checkout. Please try again."
      );
      setCheckoutBusy(false);
    }
  };

  const handleRestore = async (e: FormEvent) => {
    e.preventDefault();
    setRestoreError(null);
    setRestoreBusy(true);
    try {
      const res = await verifyManualToken(restoreInput, config.siteId);
      if (res.valid) {
        trackEvent("pass_unlock", {
          siteId: config.siteId,
          ref: getAffiliateRef()
        });
        onUnlocked(res.magicLink);
        onClose();
      } else {
        setRestoreError(res.reason);
      }
    } catch {
      setRestoreError("Unable to verify token. Check your connection.");
    } finally {
      setRestoreBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-panel"
        data-testid="paywall-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-title"
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "12px"
          }}
        >
          <div>
            <span className="badge badge-crimson" style={{ marginBottom: "6px" }}>
              <LockIcon size={12} /> Full Heritage Audio Pass
            </span>
            <h2 id="paywall-title" style={{ fontSize: "1.3rem" }}>
              {config.passTitle} · {priceStr}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            data-testid="close-paywall-modal"
            onClick={onClose}
            aria-label="Close pass checkout"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: "0 0 14px",
            display: "grid",
            gap: "8px",
            fontSize: "0.9375rem"
          }}
        >
          <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircleIcon
              size={18}
              style={{ color: "var(--color-forest)", flexShrink: 0 }}
            />
            <span>
              Unlock all paid audio stops (Stops #2–#{totalStops})
            </span>
          </li>
          <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircleIcon
              size={18}
              style={{ color: "var(--color-forest)", flexShrink: 0 }}
            />
            <span>
              Full Offline Walk Mode (map tiles + full audio bundle &lt; 15 MB)
            </span>
          </li>
          <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircleIcon
              size={18}
              style={{ color: "var(--color-forest)", flexShrink: 0 }}
            />
            <span>
              Instant Magic Link receipt to restore access on any device
            </span>
          </li>
        </ul>

        {/* Payment Method Badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
            marginBottom: "14px"
          }}
        >
          <span className="badge badge-teal">Apple Pay</span>
          <span className="badge badge-teal">Google Pay</span>
          <span className="badge badge-gold">Card Checkout</span>
        </div>

        <form onSubmit={handleCheckout} style={{ marginBottom: "18px" }}>
          <label
            htmlFor="paywall-email-input"
            style={{
              display: "block",
              fontSize: "0.85rem",
              fontWeight: 600,
              marginBottom: "6px"
            }}
          >
            Email for Magic Link Receipt (optional)
          </label>
          <input
            id="paywall-email-input"
            type="email"
            data-testid="paywall-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            style={{
              width: "100%",
              minHeight: "44px",
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--color-border-strong)",
              marginBottom: "10px",
              fontSize: "1rem"
            }}
          />

          {checkoutError ? (
            <p
              role="alert"
              style={{
                color: "var(--color-crimson)",
                fontSize: "0.85rem",
                marginBottom: "8px"
              }}
            >
              {checkoutError}
            </p>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            data-testid="paywall-checkout-btn"
            disabled={checkoutBusy}
            style={{ width: "100%" }}
          >
            {checkoutBusy
              ? "Starting Checkout..."
              : `Unlock Full Walk · ${priceStr}`}
          </button>
        </form>

        <hr
          style={{
            border: "none",
            borderTop: "1px solid var(--color-border)",
            margin: "0 0 14px"
          }}
        />

        {/* Restore via Magic Link / Token */}
        <form onSubmit={handleRestore}>
          <label
            htmlFor="restore-token-field"
            style={{
              display: "block",
              fontSize: "0.85rem",
              fontWeight: 700,
              marginBottom: "6px"
            }}
          >
            Already purchased? Restore via Magic Link or Token
          </label>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              id="restore-token-field"
              type="text"
              data-testid="restore-token-input"
              value={restoreInput}
              onChange={(e) => setRestoreInput(e.target.value)}
              placeholder="Paste ?token=... or magic link"
              style={{
                flex: "1 1 180px",
                minWidth: 0,
                minHeight: "44px",
                padding: "8px 12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border-strong)",
                fontSize: "0.9rem"
              }}
            />
            <button
              type="submit"
              className="btn btn-secondary"
              data-testid="restore-token-btn"
              disabled={restoreBusy || !restoreInput.trim()}
            >
              {restoreBusy ? "Checking..." : "Restore Pass"}
            </button>
          </div>
          {restoreError ? (
            <p
              role="alert"
              style={{
                color: "var(--color-crimson)",
                fontSize: "0.85rem",
                marginTop: "6px"
              }}
            >
              {restoreError}
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
