"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Network } from "lucide-react";
import { LatestNewsSection } from "@/components/latest-news-section";
import { LatestPublicationsSection } from "@/components/latest-publications-section";
import { HomeScrollHero } from "@/components/home-scroll-hero";
import {
  fallbackHomeContent,
  fetchHomeContent,
  type HomePageContent,
} from "@/lib/home";
import { fetchHomeMetrics } from "@/lib/home-metrics";
import { fetchVisibleResearchTopics } from "@/lib/research";
import { quickStats } from "@/lib/site-data";

const researchIdentityCards = [
  {
    title: "Conductive Frameworks",
  },
  {
    title: "Nanostructured Oxides",
  },
  {
    title: "Light-Activated Sensors",
  },
  {
    title: "Gas Fingerprints",
  },
];

type HomeResearchCard = {
  title: string;
};

export function HomePageContentSection() {
  const [content, setContent] =
    useState<HomePageContent>(fallbackHomeContent);
  const [metrics, setMetrics] = useState(quickStats);
  const [researchCards, setResearchCards] =
    useState<HomeResearchCard[]>(researchIdentityCards);

  useEffect(() => {
    let mounted = true;

    const loadHomeContent = async () => {
      try {
        const nextContent = await fetchHomeContent();

        if (mounted && nextContent) {
          setContent(nextContent);
        }
      } catch {
        if (mounted) {
          setContent(fallbackHomeContent);
        }
      }
    };

    void loadHomeContent();

    const loadHomeMetrics = async () => {
      try {
        const nextMetrics = await fetchHomeMetrics();

        if (mounted) {
          setMetrics(nextMetrics);
        }
      } catch {
        if (mounted) {
          setMetrics(quickStats);
        }
      }
    };

    void loadHomeMetrics();

    const loadResearchCards = async () => {
      try {
        const topics = await fetchVisibleResearchTopics();
        const nextCards = topics.map((topic) => ({
          title: topic.title,
        }));

        if (mounted && nextCards.length > 0) {
          setResearchCards(nextCards);
        }
      } catch {
        if (mounted) {
          setResearchCards(researchIdentityCards);
        }
      }
    };

    void loadResearchCards();

    return () => {
      mounted = false;
    };
  }, []);


  return (
    <div>
      <HomeScrollHero content={content} />

      <section className="border-y border-line/70 bg-white/70">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-5 sm:px-6 md:grid-cols-4 md:py-6">
          {metrics.map((stat) => (
            <div
              key={stat.label}
              className="rounded-md border border-line/70 bg-white/75 px-4 py-3 shadow-sm"
            >
              <p className="text-2xl font-semibold leading-none text-brand sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <LatestPublicationsSection title={content.latestPublicationsTitle} />

      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 md:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-soft text-brand">
              <Network className="h-5 w-5" />
            </span>
            <h2 className="break-words text-3xl font-semibold text-foreground sm:text-4xl">
              Research Directions
            </h2>
          </div>
          <Link
            href="/research"
            className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-muted transition hover:border-brand/40 hover:bg-brand-soft hover:text-foreground"
          >
            Explore research
          </Link>
        </div>
        <div className="mt-5 w-full overflow-x-auto pb-3">
          <div className="flex min-w-max flex-nowrap gap-4">
            {researchCards.map((card, index) => (
              <Link
                key={`${card.title}-${index}`}
                href="/research"
                className="flex min-h-[150px] w-[220px] shrink-0 flex-col items-start justify-start rounded-lg border border-brand/15 bg-white/85 p-4 shadow-sm transition hover:border-brand/35 hover:bg-brand-soft/40 sm:w-[240px] md:w-[260px]"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brand/70">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 line-clamp-3 text-lg font-semibold leading-snug text-foreground">
                  {card.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LatestNewsSection title={content.latestNewsTitle} />
    </div>
  );
}
