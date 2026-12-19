import type { ReactNode } from "react";
import Link from "next/link";
import { SeoJsonLd } from "./SeoJsonLd";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface ContentPageByline {
  author: string;
  authorHref?: string;
  updated: string;
  updatedIso: string;
}

interface ContentPageProps {
  currentPath: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  wide?: boolean;
  jsonLd?: unknown[];
  byline?: ContentPageByline;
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
  byline,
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
          {byline ? (
            <p className="seo-byline">
              By{" "}
              {byline.authorHref ? (
                <Link href={byline.authorHref}>{byline.author}</Link>
              ) : (
                byline.author
              )}
              {" · "}
              Updated{" "}
              <time dateTime={byline.updatedIso}>{byline.updated}</time>
            </p>
          ) : null}
        </header>
        {children}
        <SiteFooter />
      </article>
    </main>
  );
}
