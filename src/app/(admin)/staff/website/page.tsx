import Link from "next/link";
import type { ReactNode } from "react";
import {
  createWebsitePageAction,
  saveHomepageContentAction,
  setWebsitePagePublishedAction,
} from "@/app/(admin)/staff/actions";
import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { ImageUploadInput } from "@/components/layouts/image-upload-input";
import { RichTextEditor } from "@/components/layouts/rich-text-editor";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import {
  HOME_PAGE_SLUG,
  defaultHomePageContent,
  parseHomePageContent,
} from "@/lib/public/home-page-content";
import { getRichTextPlainText } from "@/lib/public/rich-text";
import { prisma } from "@/lib/prisma";

function EditorField({
  name,
  label,
  value,
  multiline = false,
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  value: string;
  multiline?: boolean;
  type?: "text" | "email" | "tel";
  required?: boolean;
}) {
  return (
    <label className="landing-editor-field">
      {label}
      {multiline ? (
        <textarea maxLength={1200} name={name} required={required} rows={3} defaultValue={value} />
      ) : (
        <input maxLength={1200} name={name} required={required} type={type} defaultValue={value} />
      )}
    </label>
  );
}

function EditorGroup({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="landing-editor-group" open={open}>
      <summary>{title}</summary>
      <div className="landing-editor-fields">{children}</div>
    </details>
  );
}

function ImageField({ name, label, value }: { name: string; label: string; value: string }) {
  return <ImageUploadInput defaultValue={value} label={label} name={name} />;
}

export default function WebsiteCmsPage() {
  return (
    <AdminPageBoundary>
      <WebsiteCmsPageContent />
    </AdminPageBoundary>
  );
}

async function WebsiteCmsPageContent() {
  const workspace = await requireAdminWorkspace();
  const [homepageRow, pages] = await Promise.all([
    prisma.websitePage.findUnique({
      where: {
        restaurantId_slug: {
          restaurantId: workspace.restaurant.id,
          slug: HOME_PAGE_SLUG,
        },
      },
      select: { content: true, isPublished: true, updatedAt: true },
    }),
    prisma.websitePage.findMany({
      where: { restaurantId: workspace.restaurant.id, slug: { not: HOME_PAGE_SLUG } },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: { id: true, title: true, slug: true, content: true, isPublished: true, updatedAt: true },
    }),
  ]);
  const homepageContent = homepageRow
    ? parseHomePageContent(homepageRow.content)
    : defaultHomePageContent;
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";

  return (
    <AdminPage
      title="Website & Landing Page"
      description="Edit every public homepage section, including the logo, photography, copy, hours, and contact details."
    >
      {canManage ? (
        <section className="admin-panel landing-editor-panel">
          <div className="admin-panel-heading">
            <h3>Homepage content</h3>
            <span>
              {homepageRow?.isPublished ? "Live" : "Default design"}
              {homepageRow ? ` · Updated ${new Intl.DateTimeFormat("en", {
                dateStyle: "medium",
                timeZone: workspace.restaurant.timezone,
              }).format(homepageRow.updatedAt)}` : ""}
            </span>
          </div>
          <p className="landing-editor-intro">
            Upload a photo or paste an HTTPS image URL or a path to a file in <code>/public</code>.
            Saving publishes the homepage immediately.
          </p>
          <form action={saveHomepageContentAction} className="landing-editor">
            <EditorGroup title="Search & browser title">
              <EditorField label="Page title" name="siteTitle" value={homepageContent.siteTitle} />
              <EditorField label="Page description" multiline name="siteDescription" value={homepageContent.siteDescription} />
            </EditorGroup>
            <EditorGroup open title="Brand & navigation">
              <EditorField label="Logo text" name="logoText" value={homepageContent.logoText} />
              <EditorField label="Logo accent" name="logoAccent" value={homepageContent.logoAccent} />
              <ImageField label="Logo" name="logoImageUrl" value={homepageContent.logoImageUrl} />
              <EditorField label="Story link" name="navStoryLabel" value={homepageContent.navStoryLabel} />
              <EditorField label="Kitchen link" name="navKitchenLabel" value={homepageContent.navKitchenLabel} />
              <EditorField label="People link" name="navTeamLabel" value={homepageContent.navTeamLabel} />
              <EditorField label="Visit link" name="navVisitLabel" value={homepageContent.navVisitLabel} />
              <EditorField label="Header button" name="headerCtaLabel" value={homepageContent.headerCtaLabel} />
              <EditorField label="Header button link" name="headerCtaHref" value={homepageContent.headerCtaHref} />
            </EditorGroup>

            <EditorGroup title="Hero">
              <EditorField label="Eyebrow" name="heroEyebrow" value={homepageContent.heroEyebrow} />
              <EditorField label="Heading line one" name="heroLineOne" value={homepageContent.heroLineOne} />
              <EditorField label="Heading line two" name="heroLineTwo" value={homepageContent.heroLineTwo} />
              <EditorField label="Accent word" name="heroAccent" value={homepageContent.heroAccent} />
              <EditorField label="Description" multiline name="heroDescription" value={homepageContent.heroDescription} />
              <EditorField label="Image caption" name="heroCaption" value={homepageContent.heroCaption} />
              <EditorField label="Button label" name="heroCtaLabel" value={homepageContent.heroCtaLabel} />
              <EditorField label="Button link" name="heroCtaHref" value={homepageContent.heroCtaHref} />
              <ImageField label="Background" name="heroImageUrl" value={homepageContent.heroImageUrl} />
              <EditorField label="Ribbon line one" name="ribbonLineOne" value={homepageContent.ribbonLineOne} />
              <EditorField label="Ribbon line two" name="ribbonLineTwo" value={homepageContent.ribbonLineTwo} />
              <EditorField label="Ribbon line three" name="ribbonLineThree" value={homepageContent.ribbonLineThree} />
            </EditorGroup>

            <EditorGroup title="Our story">
              <EditorField label="Eyebrow" name="storyEyebrow" value={homepageContent.storyEyebrow} />
              <EditorField label="Heading" name="storyTitle" value={homepageContent.storyTitle} />
              <EditorField label="Description" multiline name="storyDescription" value={homepageContent.storyDescription} />
              <ImageField label="Story" name="storyImageUrl" value={homepageContent.storyImageUrl} />
              {homepageContent.storyStats.map((stat, index) => (
                <div className="landing-editor-subgroup" key={`story-stat-${index + 1}`}>
                  <EditorField label={`Stat ${index + 1}`} name={`storyStat${index + 1}Value`} value={stat.value} />
                  <EditorField label={`Stat ${index + 1} label`} name={`storyStat${index + 1}Label`} value={stat.label} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="Kitchen note">
              <EditorField label="Eyebrow" name="manifestoEyebrow" value={homepageContent.manifestoEyebrow} />
              <EditorField label="Note" multiline name="manifestoText" value={homepageContent.manifestoText} />
              <EditorField label="Attribution" name="manifestoAttribution" value={homepageContent.manifestoAttribution} />
              <ImageField label="Background" name="manifestoImageUrl" value={homepageContent.manifestoImageUrl} />
            </EditorGroup>

            <EditorGroup title="Core pillars">
              <EditorField label="Eyebrow" name="pillarsEyebrow" value={homepageContent.pillarsEyebrow} />
              <EditorField label="Heading" name="pillarsTitle" value={homepageContent.pillarsTitle} />
              {homepageContent.pillars.map((item, index) => (
                <div className="landing-editor-subgroup" key={`pillar-${index + 1}`}>
                  <EditorField label={`Pillar ${index + 1}`} name={`pillar${index + 1}Title`} value={item.title} />
                  <EditorField label="Description" multiline name={`pillar${index + 1}Description`} value={item.description} />
                  <ImageField label={`Pillar ${index + 1}`} name={`pillar${index + 1}ImageUrl`} value={item.imageUrl} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="Signature creations">
              <EditorField label="Eyebrow" name="creationsEyebrow" value={homepageContent.creationsEyebrow} />
              <EditorField label="Heading" name="creationsTitle" value={homepageContent.creationsTitle} />
              <EditorField label="Description" multiline name="creationsDescription" value={homepageContent.creationsDescription} />
              {homepageContent.creations.map((item, index) => (
                <div className="landing-editor-subgroup" key={`creation-${index + 1}`}>
                  <EditorField label={`Creation ${index + 1}`} name={`creation${index + 1}Title`} value={item.title} />
                  <EditorField label="Description" multiline name={`creation${index + 1}Description`} value={item.description} />
                  <ImageField label={`Creation ${index + 1}`} name={`creation${index + 1}ImageUrl`} value={item.imageUrl} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="The masters of ember">
              <EditorField label="Eyebrow" name="teamEyebrow" value={homepageContent.teamEyebrow} />
              <EditorField label="Heading" name="teamTitle" value={homepageContent.teamTitle} />
              <EditorField label="Description" multiline name="teamDescription" value={homepageContent.teamDescription} />
              {homepageContent.team.map((item, index) => (
                <div className="landing-editor-subgroup" key={`team-${index + 1}`}>
                  <EditorField label={`Name or role ${index + 1}`} name={`team${index + 1}Title`} value={item.title} />
                  <EditorField label="Description" multiline name={`team${index + 1}Description`} value={item.description} />
                  <ImageField label={`Portrait ${index + 1}`} name={`team${index + 1}ImageUrl`} value={item.imageUrl} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="Dining room">
              <EditorField label="Eyebrow" name="roomEyebrow" value={homepageContent.roomEyebrow} />
              <EditorField label="Heading" name="roomTitle" value={homepageContent.roomTitle} />
              <EditorField label="Description" multiline name="roomDescription" value={homepageContent.roomDescription} />
              <EditorField label="Link label" name="roomCtaLabel" value={homepageContent.roomCtaLabel} />
              <ImageField label="Interior image one" name="roomImageOneUrl" value={homepageContent.roomImageOneUrl} />
              <ImageField label="Interior image two" name="roomImageTwoUrl" value={homepageContent.roomImageTwoUrl} />
              {homepageContent.roomPoints.map((point, index) => (
                <EditorField label={`Detail ${index + 1}`} key={`room-point-${index + 1}`} name={`roomPoint${index + 1}`} value={point} />
              ))}
            </EditorGroup>

            <EditorGroup title="Visual chronicles">
              <EditorField label="Eyebrow" name="galleryEyebrow" value={homepageContent.galleryEyebrow} />
              <EditorField label="Heading" name="galleryTitle" value={homepageContent.galleryTitle} />
              {homepageContent.galleryImages.map((item, index) => (
                <div className="landing-editor-subgroup" key={`gallery-${index + 1}`}>
                  <ImageField label={`Gallery image ${index + 1}`} name={`gallery${index + 1}ImageUrl`} value={item.imageUrl} />
                  <EditorField label="Image description" name={`gallery${index + 1}Alt`} value={item.alt} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="The feeling around the table">
              <EditorField label="Eyebrow" name="valuesEyebrow" value={homepageContent.valuesEyebrow} />
              <EditorField label="Heading" name="valuesTitle" value={homepageContent.valuesTitle} />
              {homepageContent.values.map((item, index) => (
                <div className="landing-editor-subgroup" key={`value-${index + 1}`}>
                  <EditorField label={`Value ${index + 1}`} name={`value${index + 1}Title`} value={item.title} />
                  <EditorField label="Description" multiline name={`value${index + 1}Description`} value={item.description} />
                </div>
              ))}
            </EditorGroup>

            <EditorGroup title="Opening hours">
              <EditorField label="Eyebrow" name="hoursEyebrow" value={homepageContent.hoursEyebrow} />
              <EditorField label="Heading" name="hoursTitle" value={homepageContent.hoursTitle} />
              <EditorField label="Note" multiline name="hoursDescription" value={homepageContent.hoursDescription} />
              {homepageContent.hours.map((row, index) => (
                <div className="landing-editor-subgroup" key={`hours-${index + 1}`}>
                  <EditorField label={`Day ${index + 1}`} name={`hours${index + 1}Day`} value={row.day} />
                  <EditorField label="Hours" name={`hours${index + 1}Time`} value={row.time} />
                </div>
              ))}
              <ImageField label="Dining image" name="hoursImageUrl" value={homepageContent.hoursImageUrl} />
            </EditorGroup>

            <EditorGroup title="Visit & contact">
              <EditorField label="Eyebrow" name="visitEyebrow" value={homepageContent.visitEyebrow} />
              <EditorField label="Heading" name="visitTitle" value={homepageContent.visitTitle} />
              <EditorField label="Address" multiline name="visitAddress" value={homepageContent.visitAddress} />
              <EditorField label="Phone" name="visitPhone" required={false} type="tel" value={homepageContent.visitPhone} />
              <EditorField label="Email" name="visitEmail" required={false} type="email" value={homepageContent.visitEmail} />
              <ImageField label="Location image" name="visitImageUrl" value={homepageContent.visitImageUrl} />
            </EditorGroup>

            <EditorGroup title="Newsletter & footer">
              <EditorField label="Newsletter eyebrow" name="newsletterEyebrow" value={homepageContent.newsletterEyebrow} />
              <EditorField label="Newsletter heading" name="newsletterTitle" value={homepageContent.newsletterTitle} />
              <EditorField label="Newsletter description" multiline name="newsletterDescription" value={homepageContent.newsletterDescription} />
              <EditorField label="Button label" name="newsletterCtaLabel" value={homepageContent.newsletterCtaLabel} />
              <EditorField label="Button link" name="newsletterCtaHref" value={homepageContent.newsletterCtaHref} />
              <EditorField label="Footer tagline" name="footerTagline" value={homepageContent.footerTagline} />
              <EditorField label="Copyright text" name="footerCopyright" value={homepageContent.footerCopyright} />
            </EditorGroup>

            <button className="admin-primary-button" type="submit">Save & publish homepage</button>
          </form>
        </section>
      ) : null}

      <div className="admin-module-grid website-pages-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Content pages</h3><span>{pages.length} total</span></div>
          <p className="landing-editor-intro">Published pages appear in the website navigation and at their own URL.</p>
          <div className="admin-record-list">
            {pages.map((page) => {
              const preview = getRichTextPlainText(page.content);
              return (
                <article className="admin-record admin-record-stacked" key={page.id}>
                  <div>
                    <strong>{page.title} · /{page.slug}</strong>
                    <p>
                      {preview.slice(0, 170)}{preview.length > 170 ? "…" : ""}
                      {" · Updated "}
                      {new Intl.DateTimeFormat("en", {
                        dateStyle: "medium",
                        timeZone: workspace.restaurant.timezone,
                      }).format(page.updatedAt)}
                    </p>
                  </div>
                  {canManage ? (
                    <Link className="admin-secondary-button" href={`/staff/website/${page.id}/edit`}>
                      Edit
                    </Link>
                  ) : null}
                  <span className={`admin-badge ${page.isPublished ? "is-success" : "is-muted"}`}>
                    {page.isPublished ? "Published" : "Draft"}
                  </span>
                  {canManage ? (
                    <form action={setWebsitePagePublishedAction}>
                      <input name="id" type="hidden" value={page.id} />
                      <input name="isPublished" type="hidden" value={String(!page.isPublished)} />
                      <button className="admin-secondary-button" type="submit">
                        {page.isPublished ? "Unpublish" : "Publish"}
                      </button>
                    </form>
                  ) : null}
                </article>
              );
            })}
            {!pages.length ? <p className="admin-empty-state">No additional content pages have been created.</p> : null}
          </div>
        </section>
        {canManage ? (
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel-heading"><h3>Create a content page</h3></div>
            <form action={createWebsitePageAction} className="admin-form">
              <label>Title<input maxLength={180} name="title" required /></label>
              <label>URL slug<input maxLength={120} name="slug" placeholder="our-story" required /></label>
              <RichTextEditor label="Content" maximumLength={30000} name="content" />
              <button className="admin-primary-button" type="submit">Save draft</button>
            </form>
          </section>
        ) : null}
      </div>
    </AdminPage>
  );
}
