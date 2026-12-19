import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "Classroom tool" },
  { href: "/help/", label: "Help" },
  { href: "/guides/", label: "Guides" },
  { href: "/shy-safari-alternative/", label: "Shy Safari alternative" },
  { href: "/guides/what-is-shy-safari/", label: "What is Shy Safari?" },
  { href: "/guides/best-classroom-noise-meters/", label: "Best classroom noise meters" },
  { href: "/about/", label: "About" },
  { href: "/privacy/", label: "Privacy" },
] as const;

export function SiteFooter() {
  return (
    <footer className="seo-footer site-footer">
      <p>
        ShyCritters — a free interactive classroom noise meter for teachers who
        want quieter work time without turning volume into a contest.
      </p>
      <nav className="site-footer-nav" aria-label="Site">
        {FOOTER_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
