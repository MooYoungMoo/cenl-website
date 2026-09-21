"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { publicationSections } from "@/lib/site-data";

export function PublicationsNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Publications"
      className="mx-auto flex max-w-7xl flex-wrap justify-center gap-2 px-4 pt-6 text-sm font-semibold sm:px-6"
    >
      {publicationSections.map((section) => {
        const active =
          pathname === section.href || pathname.startsWith(section.href + "/");

        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={active ? "page" : undefined}
            className={
              "nav-link rounded-md px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" +
              (active ? " nav-link-active" : "")
            }
          >
            {section.title}
          </Link>
        );
      })}
    </nav>
  );
}
