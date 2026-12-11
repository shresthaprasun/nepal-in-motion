"use client";

import {
  type AuthUserSummary,
  getBrowserSupabaseClient
} from "@nepal-in-motion/auth";
import type { FormEvent } from "react";

export interface ProfileCardProps {
  user: AuthUserSummary;
  fullName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  busy: boolean;
  onFullNameChange: (value: string) => void;
  onEmergencyNameChange: (value: string) => void;
  onEmergencyPhoneChange: (value: string) => void;
  onBusyChange: (busy: boolean) => void;
  onStatus: (message: string | null) => void;
  onError: (message: string | null) => void;
}

export function ProfileCard({
  user,
  fullName,
  emergencyContactName,
  emergencyContactPhone,
  busy,
  onFullNameChange,
  onEmergencyNameChange,
  onEmergencyPhoneChange,
  onBusyChange,
  onStatus,
  onError
}: ProfileCardProps) {
  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    onStatus(null);
    onError(null);
    const client = getBrowserSupabaseClient();
    if (!client) return;
    onBusyChange(true);
    try {
      const { error } = await client.from("profiles").upsert({
        id: user.id,
        email: user.email,
        full_name: fullName.trim() || null,
        emergency_contact_name: emergencyContactName.trim() || null,
        emergency_contact_phone: emergencyContactPhone.trim() || null,
        updated_at: new Date().toISOString()
      });
      if (error) {
        onError(error.message);
      } else {
        onStatus("Profile saved.");
      }
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <section className="accounts-card">
      <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)" }}>
        Profile &amp; Safety Contact
      </h2>
      <form className="accounts-stack" onSubmit={handleSaveProfile}>
        <div className="accounts-field">
          <label htmlFor="profile-name">Full name</label>
          <input
            id="profile-name"
            type="text"
            value={fullName}
            onChange={(e) => onFullNameChange(e.target.value)}
            placeholder="Your display name"
          />
        </div>
        <div className="accounts-field">
          <label htmlFor="profile-emergency-name">
            Emergency contact name (for SOS &amp; trekking safety)
          </label>
          <input
            id="profile-emergency-name"
            type="text"
            value={emergencyContactName}
            onChange={(e) => onEmergencyNameChange(e.target.value)}
            placeholder="Contact person's full name"
          />
        </div>
        <div className="accounts-field">
          <label htmlFor="profile-emergency-phone">
            Emergency contact phone
          </label>
          <input
            id="profile-emergency-phone"
            type="tel"
            value={emergencyContactPhone}
            onChange={(e) => onEmergencyPhoneChange(e.target.value)}
            placeholder="+977 98..."
          />
        </div>
        <div>
          <button
            type="submit"
            className="accounts-btn accounts-btn--teal"
            disabled={busy}
          >
            Save Profile
          </button>
        </div>
      </form>
    </section>
  );
}
