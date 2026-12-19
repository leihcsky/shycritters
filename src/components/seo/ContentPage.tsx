import type { ReactNode } from "react";
import { SeoJsonLd } from "./SeoJsonLd";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface ContentPageProps {
  currentPath: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  wide?: boolean;
  jsonLd?: unknown[];
  children: ReactNode;
}

/** Shared chrome for crawlable content pages (About, Help, Privacy, guides, 404). */
export function ContentPage({
  currentPath,
  eyebrow,
  title,
  lead,
  wide = false,
  jsonLd,
  children,
}: ContentPageProps) {
  return (
    <main className={wide ? "content-page content-page-wide" : "content-page"}>
      {jsonLd ? <SeoJsonLd data={jsonLd} /> : null}
      <SiteHeader currentPath={currentPath} wide={wide} />
      <article
        className={
          wide
            ? "seo-section seo-section-wide content-article"
            : "seo-section content-article"
        }
      >
        <header className="seo-header">
          {eyebrow ? <p className="seo-eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          {lead ? <p className="seo-lead">{lead}</p> : null}
        </header>
        {children}
        <SiteFooter />
      </article>
    </main>
  );
}
