import type { ReactNode } from "react";
import Link from "next/link";
import type { HomePageContent } from "@/lib/public/home-page-content";
import type { PublicNavigationItem } from "@/lib/public/public-site";

function Brand({ content }: { content: HomePageContent }) {
  const label = `${content.logoText} ${content.logoAccent}`.trim();
  return (
    <Link aria-label={`${label} home`} className="public-brand" href="/">
      {content.logoImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" decoding="async" src={content.logoImageUrl} />
      ) : (
        <span aria-hidden="true">
          {content.logoText} <em>{content.logoAccent}</em>
        </span>
      )}
    </Link>
  );
}

export function PublicShell({
  children,
  content,
  navigationItems,
}: {
  children: ReactNode;
  content: HomePageContent;
  navigationItems: PublicNavigationItem[];
}) {
  const headerCtaHref = content.headerCtaHref.startsWith("#")
    ? `/${content.headerCtaHref}`
    : content.headerCtaHref;

  return (
    <div className="public-shell">
      <header className="public-header">
        <Brand content={content} />
        <nav aria-label="Main navigation" className="public-nav">
          <Link href="/#story">{content.navStoryLabel}</Link>
          <Link href="/#kitchen">{content.navKitchenLabel}</Link>
          <Link href="/#team">{content.navTeamLabel}</Link>
          <Link href="/#visit">{content.navVisitLabel}</Link>
          {navigationItems.map((item) => (
            <Link href={item.href} key={item.href}>{item.label}</Link>
          ))}
        </nav>
        <a className="public-header-cta" href={headerCtaHref}>
          {content.headerCtaLabel} <span aria-hidden="true">↗</span>
        </a>
      </header>
      {children}
      <footer className="public-footer">
        <div className="public-footer-brand">
          <Brand content={content} />
          <p>{content.footerTagline}</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link href="/#story">{content.navStoryLabel}</Link>
          <Link href="/#kitchen">{content.navKitchenLabel}</Link>
          <Link href="/#team">{content.navTeamLabel}</Link>
          <Link href="/#visit">{content.navVisitLabel}</Link>
          {navigationItems.map((item) => (
            <Link href={item.href} key={item.href}>{item.label}</Link>
          ))}
        </nav>
        <span>{content.footerCopyright}</span>
      </footer>
    </div>
  );
}
