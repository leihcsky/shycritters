import Link from "next/link";

const NAV_LINKS = [
  { href: "/", label: "Tool" },
  { href: "/help/", label: "Help" },
  { href: "/about/", label: "About" },
  { href: "/privacy/", label: "Privacy" },
] as const;

interface SiteHeaderProps {
  /** Current path for aria-current, e.g. "/about/" */
  currentPath?: string;
}

export function SiteHeader({ currentPath }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <Link href="/" className="site-brand">
        ShyCritters
      </Link>
      <nav className="site-nav" aria-label="Primary">
        {NAV_LINKS.map((link) => {
          const current = currentPath === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
