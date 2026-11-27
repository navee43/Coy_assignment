"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Sparkles } from "lucide-react";

const TABS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/discover", label: "Discover", Icon: Sparkles },
];

export default function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map(({ href, label, Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`tab ${active ? "tab-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="tab-icon">
              <Icon size={24} strokeWidth={2.2} />
            </span>
            <span className="tab-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
