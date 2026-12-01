import type { Metadata } from "next";
import { getPublicSiteData } from "@/lib/public/public-site";
import { PublicShell } from "@/components/layouts/public-shell";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicSiteData();
  return {
    title: content.siteTitle,
    description: content.siteDescription,
  };
}

function EditorialImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`public-image${className ? ` ${className}` : ""}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={alt} decoding="async" loading="lazy" src={src} />
      ) : (
        <span aria-label={alt} className="public-image-empty" role="img" />
      )}
    </div>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "left",
}: {
  id?: string;
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <header className={`public-section-heading is-${align}`}>
      <p className="public-eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
      {description ? <p className="public-section-intro">{description}</p> : null}
    </header>
  );
}

export default async function Home() {
  const { content, navigationItems } = await getPublicSiteData();
  const heroBackground = content.heroImageUrl
    ? `linear-gradient(90deg, rgb(10 9 8 / 76%), rgb(10 9 8 / 24%) 68%, rgb(10 9 8 / 28%)), linear-gradient(0deg, #0b0a09, transparent 34%, rgb(0 0 0 / 20%)), url("${content.heroImageUrl}")`
    : "linear-gradient(120deg, #26160f, #0b0a09 70%)";

  return (
    <PublicShell content={content} navigationItems={navigationItems}>
      <main className="public-home">
        <section
          aria-labelledby="public-hero-title"
          className="public-hero"
          id="top"
          style={{ backgroundImage: heroBackground }}
        >
          <div className="public-hero-inner">
            <p className="public-eyebrow public-hero-eyebrow">{content.heroEyebrow}</p>
            <h1 id="public-hero-title">
              <span>{content.heroLineOne}</span>
              <span>
                {content.heroLineTwo} <em>{content.heroAccent}</em>
              </span>
            </h1>
            <p className="public-hero-description">{content.heroDescription}</p>
            <a className="public-button" href={content.heroCtaHref}>
              {content.heroCtaLabel} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div aria-hidden="true" className="public-hero-caption">
            <span>01</span><i /> {content.heroCaption}
          </div>
          <a aria-label="Scroll to our story" className="public-scroll-cue" href="#story">
            <span aria-hidden="true">↓</span>
          </a>
        </section>

        <div aria-label="Our approach" className="public-ribbon">
          <span>{content.ribbonLineOne}</span><i />
          <span>{content.ribbonLineTwo}</span><i />
          <span>{content.ribbonLineThree}</span>
        </div>

        <section aria-labelledby="public-story-title" className="public-story public-section" id="story">
          <EditorialImage
            alt="A dish prepared with care in the PS Aura kitchen"
            className="public-story-image"
            src={content.storyImageUrl}
          />
          <div className="public-story-copy">
            <p className="public-eyebrow">{content.storyEyebrow}</p>
            <h2 id="public-story-title">{content.storyTitle}</h2>
            <p>{content.storyDescription}</p>
            <div className="public-story-stats">
              {content.storyStats.map((stat) => (
                <div key={stat.value + stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label="A note from the kitchen"
          className="public-manifesto"
          style={{
            backgroundImage: content.manifestoImageUrl
              ? `linear-gradient(90deg, rgb(8 7 6 / 86%), rgb(8 7 6 / 55%)), url("${content.manifestoImageUrl}")`
              : "linear-gradient(110deg, #21150f, #0a0908)",
          }}
        >
          <div className="public-manifesto-inner">
            <p className="public-eyebrow">{content.manifestoEyebrow}</p>
            <blockquote>{content.manifestoText}</blockquote>
            <p className="public-manifesto-attribution">— {content.manifestoAttribution}</p>
          </div>
        </section>

        <section aria-labelledby="public-pillars-title" className="public-section public-pillars" id="kitchen">
          <SectionHeading id="public-pillars-title" eyebrow={content.pillarsEyebrow} title={content.pillarsTitle} />
          <div className="public-card-grid public-three-grid">
            {content.pillars.map((item, index) => (
              <article className="public-editorial-card" key={item.title}>
                <EditorialImage alt={item.title} src={item.imageUrl} />
                <div className="public-card-copy">
                  <span className="public-eyebrow">0{index + 1} / 03</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="public-creations-title" className="public-section public-creations" id="creations">
          <SectionHeading
            align="left"
            description={content.creationsDescription}
            eyebrow={content.creationsEyebrow}
            id="public-creations-title"
            title={content.creationsTitle}
          />
          <div className="public-card-grid public-four-grid">
            {content.creations.map((item, index) => (
              <article className="public-creation-card" key={item.title}>
                <EditorialImage alt={item.title} src={item.imageUrl} />
                <span className="public-creation-index">0{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="public-team-title" className="public-section public-team" id="team">
          <SectionHeading
            align="center"
            description={content.teamDescription}
            eyebrow={content.teamEyebrow}
            id="public-team-title"
            title={content.teamTitle}
          />
          <div className="public-card-grid public-three-grid">
            {content.team.map((item, index) => (
              <article className="public-team-card" key={item.title}>
                <EditorialImage alt={item.title} src={item.imageUrl} />
                <div>
                  <span className="public-eyebrow">
                    {content.logoText} {content.logoAccent} · {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="public-room-title" className="public-room public-section" id="room">
          <div className="public-room-copy">
            <p className="public-eyebrow">{content.roomEyebrow}</p>
            <h2 id="public-room-title">{content.roomTitle}</h2>
            <p>{content.roomDescription}</p>
            <ul>
              {content.roomPoints.map((point) => <li key={point}>{point}</li>)}
            </ul>
            <a className="public-text-link" href="#visit">
              {content.roomCtaLabel} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="public-room-images">
            <EditorialImage alt="A warmly lit restaurant dining room" src={content.roomImageOneUrl} />
            <EditorialImage alt="An inviting place to gather" src={content.roomImageTwoUrl} />
          </div>
        </section>

        <section aria-labelledby="public-gallery-title" className="public-section public-gallery" id="gallery">
          <SectionHeading align="center" eyebrow={content.galleryEyebrow} id="public-gallery-title" title={content.galleryTitle} />
          <div className="public-gallery-grid">
            {content.galleryImages.map((item, index) => (
              <EditorialImage
                alt={item.alt}
                className={`public-gallery-image is-gallery-${index + 1}`}
                key={`${item.imageUrl}-${index}`}
                src={item.imageUrl}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="public-values-title" className="public-section public-values">
          <SectionHeading align="center" eyebrow={content.valuesEyebrow} id="public-values-title" title={content.valuesTitle} />
          <div className="public-values-grid">
            {content.values.map((item, index) => (
              <article key={item.title}>
                <span className="public-value-number">0{index + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="public-hours-title" className="public-hours public-section" id="hours">
          <div className="public-hours-copy">
            <p className="public-eyebrow">{content.hoursEyebrow}</p>
            <h2 id="public-hours-title">{content.hoursTitle}</h2>
            <div className="public-hours-list">
              {content.hours.map((row) => (
                <div className="public-hours-row" key={row.day}>
                  <span>{row.day}</span><strong>{row.time}</strong>
                </div>
              ))}
            </div>
            <p className="public-hours-note">{content.hoursDescription}</p>
          </div>
          <EditorialImage alt="Dinner shared around a warmly lit table" src={content.hoursImageUrl} />
        </section>

        <section aria-labelledby="public-visit-title" className="public-visit public-section" id="visit">
          <EditorialImage alt="The PS Aura restaurant" className="public-visit-image" src={content.visitImageUrl} />
          <div className="public-visit-copy">
            <p className="public-eyebrow">{content.visitEyebrow}</p>
            <h2 id="public-visit-title">{content.visitTitle}</h2>
            <p className="public-address">{content.visitAddress}</p>
            {content.visitPhone ? (
              <a className="public-contact-link" href={`tel:${content.visitPhone.replace(/[^\d+]/g, "")}`}>
                {content.visitPhone}
              </a>
            ) : null}
            {content.visitEmail ? (
              <a className="public-contact-link" href={`mailto:${content.visitEmail}`}>{content.visitEmail}</a>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="public-newsletter-title" className="public-newsletter">
          <p className="public-eyebrow">{content.newsletterEyebrow}</p>
          <h2 id="public-newsletter-title">{content.newsletterTitle}</h2>
          <p>{content.newsletterDescription}</p>
          <a className="public-button" href={content.newsletterCtaHref}>
            {content.newsletterCtaLabel} <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>
    </PublicShell>
  );
}
