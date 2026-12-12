import Link from "next/link";
import { ChevronLeft } from "lucide-react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  back: { href: string; label: string };
}

/** Heading for a page that is reached from another one. */
export default function PageHeader({ title, subtitle, back }: PageHeaderProps) {
  return (
    <header className="mb-5">
      <Link
        href={back.href}
        className="-ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[var(--color-gold-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]"
      >
        <ChevronLeft size={18} aria-hidden /> {back.label}
      </Link>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-[var(--color-ink)]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">{subtitle}</p>
      )}
    </header>
  );
}
