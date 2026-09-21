"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  conferenceCategories,
  fetchVisibleConferences,
  type ConferenceEntry,
} from "@/lib/conferences";

export function ConferencesPublicationsList() {
  const [entries, setEntries] = useState<ConferenceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setFailed(false);
      try {
        const records = await fetchVisibleConferences();
        if (mounted) setEntries(records);
      } catch {
        if (mounted) {
          setEntries([]);
          setFailed(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  return (
    <section
      aria-label="Conference lists"
      aria-busy={loading}
      className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6"
    >
      {failed ? (
        <p role="alert" className="text-sm text-muted">
          Conference entries could not be loaded.{" "}
          <button
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
            className="font-semibold text-brand underline underline-offset-4"
          >
            Try again
          </button>
        </p>
      ) : null}
      {conferenceCategories.map((category) => {
        const categoryEntries = entries.filter((entry) => entry.category === category);
        return (
          <details
            key={category}
            id={category.toLowerCase() + "-conferences"}
            open
            className="group elevated-card overflow-hidden border border-line bg-white"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition-colors hover:bg-brand-soft/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:p-6 [&::-webkit-details-marker]:hidden">
              <h2 className="text-lg font-semibold sm:text-xl">
                {category} Conferences
              </h2>
              <ChevronDown
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="border-t border-line px-5 py-5 sm:px-6">
              {loading ? (
                <p role="status" className="text-sm leading-7 text-muted">
                  Loading conference entries...
                </p>
              ) : failed ? (
                <p className="text-sm leading-7 text-muted">
                  Conference entries are temporarily unavailable.
                </p>
              ) : categoryEntries.length > 0 ? (
                <ul role="list" className="list-none space-y-2 text-sm leading-7 text-foreground sm:text-base">
                  {categoryEntries.map((entry) => (
                    <li key={entry.id} className="break-words">
                      <span className="font-medium text-brand">
                        [{entry.presentation_type}]
                      </span>{" "}
                      {entry.entry_text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-7 text-muted">
                  No conference entries have been added yet.
                </p>
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}
