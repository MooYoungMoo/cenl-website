"use client";

import { useEffect, useRef, useState } from "react";
import { FullImagePreview } from "@/components/full-image-preview";
import type { ResearchTopic } from "@/lib/site-data";
import styles from "./research-scroll-story.module.css";

type ResearchScrollStoryProps = {
  items: ResearchTopic[];
  compact?: boolean;
  idPrefix?: string;
};

function ResearchIllustration({ topic }: { topic: ResearchTopic }) {
  const [failedSource, setFailedSource] = useState<string>();
  const Icon = topic.icon;
  const source = topic.imageUrl;
  const label =
    topic.imageLabel && !/placeholder/i.test(topic.imageLabel)
      ? topic.imageLabel
      : topic.title;

  if (!source || source === failedSource) {
    return (
      <div className={styles.illustrationFallback} role="img" aria-label={label}>
        <Icon aria-hidden="true" strokeWidth={1} />
        <span>{topic.title}</span>
      </div>
    );
  }

  return (
    <FullImagePreview src={source} alt={label} className={styles.imageButton}>
      {/* The existing CMS accepts arbitrary image hosts; retain that support. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={source}
        alt={label}
        className={styles.illustration}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSource(source)}
      />
    </FullImagePreview>
  );
}

/** The same CMS topics remain readable before JavaScript or without motion. */
export function ResearchScrollStory({
  items,
  compact = false,
  idPrefix = "research-story",
}: ResearchScrollStoryProps) {
  const [enhanced, setEnhanced] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<Array<HTMLElement | null>>([]);
  const layersRef = useRef<Array<HTMLDivElement | null>>([]);
  const activeRef = useRef(0);
  const safeActiveIndex = Math.min(activeIndex, Math.max(items.length - 1, 0));

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    const update = () => setEnhanced(media.matches && items.length > 1);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [items.length]);

  useEffect(() => {
    if (!enhanced || items.length < 2) return;

    let frame = 0;
    let disposed = false;

    const measure = () => {
      frame = 0;
      if (disposed) return;
      const steps = stepsRef.current.slice(0, items.length);
      if (steps.some((step) => !step)) return;
      const marker = window.innerHeight * 0.5;
      const centers = steps.map((step) => {
        const rect = step!.getBoundingClientRect();
        return rect.top + Math.min(rect.height * 0.5, window.innerHeight * 0.4);
      });
      let index = 0;
      while (index < centers.length - 1 && centers[index + 1] <= marker) {
        index += 1;
      }
      const distance = centers[index + 1] - centers[index];
      const interval =
        index < centers.length - 1 && distance > 0
          ? Math.max(0, Math.min(1, (marker - centers[index]) / distance))
          : 0;
      // Keep an illustration settled while its text is read, then blend into
      // the next one as the next explanation approaches the reading position.
      const blend = Math.max(0, Math.min(1, (interval - 0.55) / 0.45));
      layersRef.current.slice(0, items.length).forEach((layer, layerIndex) => {
        if (!layer) return;
        const opacity =
          layerIndex === index ? 1 : layerIndex === index + 1 ? blend : 0;
        layer.style.opacity = String(opacity);
        layer.style.transform = `translateY(${(1 - opacity) * 12}px) scale(${0.98 + opacity * 0.02})`;
      });
      rootRef.current?.style.setProperty(
        "--story-progress",
        String((index + interval) / (items.length - 1)),
      );
      const nextActive = blend >= 0.5 ? index + 1 : index;
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActiveIndex(nextActive);
      }
    };

    const requestMeasure = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(requestMeasure);
    if (rootRef.current) observer.observe(rootRef.current);
    stepsRef.current.slice(0, items.length).forEach((step) => {
      if (step) observer.observe(step);
    });
    window.addEventListener("scroll", requestMeasure, { passive: true });
    window.addEventListener("resize", requestMeasure);
    document.fonts?.ready.then(() => {
      if (!disposed) requestMeasure();
    });
    requestMeasure();

    return () => {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", requestMeasure);
      window.removeEventListener("resize", requestMeasure);
    };
  }, [enhanced, items]);

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        No research topics are available yet.
      </div>
    );
  }

  return (
    <section
      ref={rootRef}
      className={`${styles.story} ${compact ? styles.compact : ""}`}
      data-enhanced={enhanced}
      aria-label="CENL research directions"
    >
      <div className={styles.frame}>
        <div className={styles.explanations}>
          {items.map((topic, index) => {
            const Icon = topic.icon;
            return (
              <article
                key={topic.slug}
                id={`${idPrefix}-${topic.slug}`}
                ref={(node) => { stepsRef.current[index] = node; }}
                className={styles.step}
                aria-labelledby={`${idPrefix}-title-${topic.slug}`}
              >
                <div className={styles.copy}>
                  <Icon className={styles.topicIcon} aria-hidden="true" strokeWidth={1.4} />
                  <h3 id={`${idPrefix}-title-${topic.slug}`} className={styles.title}>
                    {topic.title}
                  </h3>
                  {!compact && topic.subtitle ? (
                    <p className={styles.subtitle}>{topic.subtitle}</p>
                  ) : null}
                  <p className={styles.description}>
                    {compact ? topic.summary : topic.description}
                  </p>
                  {topic.points.length > 0 ? (
                    <ul className={styles.keywords}>
                      {topic.points.map((point, pointIndex) => (
                        <li key={`${point}-${pointIndex}`}>{point}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className={styles.inlineIllustration}>
                  <ResearchIllustration topic={topic} />
                </div>
              </article>
            );
          })}
        </div>

        {enhanced ? (
          <aside className={styles.stage} aria-label="Research illustrations">
            <div className={styles.visualFrame}>
              {items.map((topic, index) => (
                <div
                  key={topic.slug}
                  ref={(node) => { layersRef.current[index] = node; }}
                  className={styles.layer}
                  data-active={index === safeActiveIndex}
                  aria-hidden={index !== safeActiveIndex}
                  inert={index !== safeActiveIndex}
                >
                  <ResearchIllustration topic={topic} />
                </div>
              ))}
            </div>
            <div className={styles.progress} aria-hidden="true"><span /></div>
            <nav className={styles.navigation} aria-label="Research topics">
              {items.map((topic, index) => (
                <a
                  key={topic.slug}
                  href={`#${idPrefix}-${topic.slug}`}
                  className={styles.topicLink}
                  aria-current={index === safeActiveIndex ? "step" : undefined}
                  aria-label={topic.title}
                  title={topic.title}
                ><span /></a>
              ))}
            </nav>
            <p className={styles.caption}>{items[safeActiveIndex].title}</p>
          </aside>
        ) : null}
      </div>
    </section>
  );
}
