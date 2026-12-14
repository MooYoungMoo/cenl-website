"use client";

import { useEffect, useState } from "react";
import { ResearchScrollStory } from "@/components/research-scroll-story";
import { fetchVisibleResearchTopics } from "@/lib/research";
import { researchTopics, type ResearchTopic } from "@/lib/site-data";

export function ResearchTopicsSection() {
  const [items, setItems] = useState<ResearchTopic[]>(researchTopics);

  useEffect(() => {
    let mounted = true;

    const loadResearchTopics = async () => {
      try {
        const topics = await fetchVisibleResearchTopics();

        if (mounted && topics.length > 0) {
          setItems(topics);
        }
      } catch {
        if (mounted) {
          setItems(researchTopics);
        }
      }
    };

    void loadResearchTopics();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[88rem] px-4 sm:px-6">
      <ResearchScrollStory items={items} />
    </div>
  );
}
