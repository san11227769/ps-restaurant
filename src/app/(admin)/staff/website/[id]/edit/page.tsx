import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateWebsitePageAction } from "@/app/(admin)/staff/actions";
import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { RichTextEditor } from "@/components/layouts/rich-text-editor";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { HOME_PAGE_SLUG } from "@/lib/public/home-page-content";
import { prisma } from "@/lib/prisma";

type EditWebsitePageProps = {
  params: Promise<{ id: string }>;
};

export default function EditWebsitePage(props: EditWebsitePageProps) {
  return (
    <AdminPageBoundary>
      <EditWebsitePageContent {...props} />
    </AdminPageBoundary>
  );
}

async function EditWebsitePageContent({
  params,
}: EditWebsitePageProps) {
  const workspace = await requireAdminWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    redirect("/staff/website");
  }

  const { id } = await params;
  const page = await prisma.websitePage.findFirst({
    where: { id, restaurantId: workspace.restaurant.id, slug: { not: HOME_PAGE_SLUG } },
    select: {
      id: true,
      title: true,
      slug: true,
      content: true,
      isPublished: true,
    },
  });
  if (!page) notFound();

  return (
    <AdminPage
      title="Edit content page"
      description="Update the page title, URL, and formatted content."
    >
      <section className="admin-panel admin-form-panel">
        <div className="admin-panel-heading">
          <h3>{page.title}</h3>
          <span>{page.isPublished ? "Published" : "Draft"}</span>
        </div>
        <Link className="admin-secondary-button admin-edit-link" href="/staff/website">
          Back to website
        </Link>
        <form action={updateWebsitePageAction} className="admin-form">
          <input name="id" type="hidden" value={page.id} />
          <label>
            Title
            <input defaultValue={page.title} maxLength={180} name="title" required />
          </label>
          <label>
            URL slug
            <input defaultValue={page.slug} maxLength={120} name="slug" required />
          </label>
          <RichTextEditor
            initialContent={page.content}
            label="Content"
            maximumLength={30000}
            name="content"
          />
          <button className="admin-primary-button" type="submit">Save changes</button>
        </form>
      </section>
    </AdminPage>
  );
}
