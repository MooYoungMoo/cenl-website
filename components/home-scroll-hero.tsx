"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { FlaskConical, Mail } from "lucide-react";
import { VisualPlaceholder } from "@/components/visual-placeholder";
import type { HomePageContent } from "@/lib/home";
import styles from "./home-scroll-hero.module.css";

export function HomeScrollHero({ content }: { content: HomePageContent }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(0);
  const images = useMemo(
    () => content.heroGalleryImages.length
      ? content.heroGalleryImages
      : content.heroImageUrl.trim()
        ? [{ url: content.heroImageUrl.trim(), alt: "Homepage hero image" }]
        : [],
    [content.heroGalleryImages, content.heroImageUrl],
  );

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const update = () => {
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 80;
      root.current?.style.setProperty("--hero-header", `${headerHeight}px`);
      const availableHeight = window.innerHeight - headerHeight;
      const fits = (stage.current?.offsetHeight ?? availableHeight) <= availableHeight + 2;
      setEnhanced(media.matches && images.length > 1 && fits);
    };
    const observer = new ResizeObserver(update);
    if (stage.current) observer.observe(stage.current);
    const header = document.querySelector("header");
    if (header) observer.observe(header);
    update();
    media.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [images.length]);

  useEffect(() => {
    if (!enhanced || !root.current) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const element = root.current;
      if (!element) return;
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 80;
      element.style.setProperty("--hero-header", `${headerHeight}px`);
      const range = Math.max(1, element.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight - headerHeight));
      const progress = Math.min(1, Math.max(0, (headerHeight - element.getBoundingClientRect().top) / range));
      const position = progress * (images.length - 1);
      const currentIndex = Math.floor(position);
      layers.current.forEach((layer, index) => {
        if (!layer) return;
        const opacity = index === currentIndex ? 1 : index === currentIndex + 1 ? position - currentIndex : 0;
        layer.style.opacity = String(opacity);
        layer.style.transform = `scale(${1.035 - opacity * 0.035})`;
      });
      element.style.setProperty("--hero-progress", String(progress));
      setActive(Math.round(position));
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(paint); };
    const observer = new ResizeObserver(schedule);
    observer.observe(root.current);
    if (stage.current) observer.observe(stage.current);
    const header = document.querySelector("header");
    if (header) observer.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [enhanced, images]);

  useEffect(() => {
    if (enhanced) return;
    layers.current.forEach((layer, index) => {
      if (layer) {
        layer.style.opacity = index === Math.min(active, images.length - 1) ? "1" : "0";
        layer.style.transform = "none";
      }
    });
  }, [active, enhanced, images]);

  const selectImage = (index: number) => {
    if (!enhanced || !root.current) {
      setActive(index);
      return;
    }
    const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 80;
    const range = Math.max(1, root.current.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight - headerHeight));
    const start = window.scrollY + root.current.getBoundingClientRect().top - headerHeight;
    window.scrollTo({ top: start + range * index / (images.length - 1), behavior: "smooth" });
  };

  return (
    <section
      ref={root}
      className={`${styles.root} ${enhanced ? styles.enhanced : ""}`}
      style={{ "--hero-travel": `${Math.min(images.length * 20, 120)}svh` } as CSSProperties}
      aria-labelledby="home-hero-title"
    >
      <div ref={stage} className={styles.stage}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{content.heroSubtitle}</p>
          <h1 id="home-hero-title" className={styles.title}>{content.heroTitle}</h1>
          <div className={styles.actions}>
            <Link href={content.primaryButtonHref} className="action-button action-button-primary inline-flex items-center gap-2 rounded-md bg-brand px-5 py-3 font-semibold text-white">
              <FlaskConical aria-hidden="true" className="h-4 w-4" />{content.primaryButtonLabel}
            </Link>
            <Link href={content.secondaryButtonHref} className="action-button action-button-secondary inline-flex items-center gap-2 rounded-md border border-line bg-white px-5 py-3 font-medium">
              <Mail aria-hidden="true" className="h-4 w-4" />{content.secondaryButtonLabel}
            </Link>
          </div>
          <p className={styles.scrollHint} aria-hidden={!enhanced}>Scroll to explore</p>
        </div>
        <div className={styles.visual}>
          {images.length ? (
            <div className={styles.gallery} role="group" aria-label="CENL image gallery">
              {images.map((image, index) => (
                <div
                  key={`${image.url}-${index}`}
                  ref={(element) => { layers.current[index] = element; }}
                  className={styles.image}
                  style={{ backgroundImage: `url(${JSON.stringify(image.url)})`, opacity: index === 0 ? 1 : 0 }}
                  role="img"
                  aria-label={image.alt || "CENL research image"}
                  aria-hidden={index !== Math.min(active, images.length - 1)}
                />
              ))}
              {images.length > 1 ? (
                <div className={styles.controls} aria-label="Gallery images">
                  {images.map((image, index) => (
                    <button key={`${image.url}-control-${index}`} type="button" onClick={() => selectImage(index)} aria-label={`View image ${index + 1}${image.alt ? `: ${image.alt}` : ""}`} aria-current={index === Math.min(active, images.length - 1) ? "true" : undefined}>
                      <span />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : <VisualPlaceholder label="Chemoelectronic nanomaterials" className={styles.placeholder} />}
        </div>
        {enhanced ? <div className={styles.progress} aria-hidden="true"><span /></div> : null}
      </div>
    </section>
  );
}
