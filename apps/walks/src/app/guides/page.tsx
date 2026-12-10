import type { Metadata } from "next";
import { GuidePage } from "../../views/GuidePage";

export const metadata: Metadata = {
  title: "Pashupatinath Visitor Guides — Nepal Invites Walks",
  description:
    "Self-guided walking routes, non-Hindu etiquette rules, and Sandhya Aarati viewing spots for Pashupatinath."
};

export default function GuidesIndexPage() {
  return <GuidePage />;
}
