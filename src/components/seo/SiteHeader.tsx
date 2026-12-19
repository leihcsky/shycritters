import Image from "next/image";
import Link from "next/link";

const NAV_LINKS = [
  { href: "/", label: "Tool" },
  { href: "/guides/", label: "Guides" },
  { href: "/help/", label: "Help" },
  { href: "/about/", label: "About" },
  { href: "/privacy/", label: "Privacy" },
] as const;

interface SiteHeaderProps {
  /** Current path for aria-current, e.g. "/about/" */
  currentPath?: string;
  wide?: boolean;
}

function isCurrent(href: string, currentPath?: string): boolean {
  if (!currentPath) return false;
  if (href === "/") return currentPath === "/";
  if (href === "/guides/") {
    return currentPath === "/guides/" || currentPath.startsWith("/guides/");
  }
  return currentPath === href;
}

export function SiteHeader({ currentPath, wide = false }: SiteHeaderProps) {
  return (
    <header className={wide ? "site-header site-header-wide" : "site-header"}>
      <Link href="/" className="site-brand">
        <Image
          src="/phase-4a4/sprout.svg"
          alt=""
          width={36}
          height={36}
        />
        <span>ShyCritters</span>
      </Link>
      <nav className="site-nav" aria-label="Primary">
        {NAV_LINKS.map((link) => {
          const current = isCurrent(link.href, currentPath);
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
