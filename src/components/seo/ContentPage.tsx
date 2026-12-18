import type { ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface ContentPageProps {
  currentPath: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  children: ReactNode;
}

/** Shared chrome for crawlable content pages (About, Help, Privacy, 404). */
export function ContentPage({
  currentPath,
  eyebrow,
  title,
  lead,
  children,
}: ContentPageProps) {
  return (
    <main className="content-page">
      <SiteHeader currentPath={currentPath} />
      <article className="seo-section content-article">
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
