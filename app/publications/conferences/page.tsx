import type { Metadata } from "next";
import { ConferencesPublicationsList } from "@/components/conferences-publications-list";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Conference",
  description:
    "International and domestic conference presentations from the ChemoElectronic Nanomaterials Lab.",
};

export default function ConferencesPage() {
  return (
    <div className="pb-16">
      <PageHero eyebrow="Publications" title="Conference" />
      <ConferencesPublicationsList />
    </div>
  );
}
