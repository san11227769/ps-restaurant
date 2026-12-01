import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { AdminActivityNotice } from "@/components/layouts/admin-activity-notice";
import { createCategoryAction, setCategoryActiveAction } from "@/app/(admin)/staff/actions";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

type CategoriesPageProps = {
  searchParams: Promise<{ notice?: string | string[]; subject?: string | string[] }>;
};

export default function CategoriesPage(props: CategoriesPageProps) {
  return (
    <AdminPageBoundary>
      <CategoriesPageContent {...props} />
    </AdminPageBoundary>
  );
}

async function CategoriesPageContent({
  searchParams,
}: CategoriesPageProps) {
  const [{ notice, subject }, workspace] = await Promise.all([
    searchParams,
    requireAdminWorkspace(),
  ]);
  const categories = await prisma.category.findMany({
    where: { restaurantId: workspace.restaurant.id },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, description: true, isActive: true, _count: { select: { menuItems: true } } },
  });
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";

  return (
    <AdminPage title="Categories" description="Organize menu items into clear sections for your restaurant.">
      <AdminActivityNotice notice={notice} subject={subject} />
      <div className="admin-module-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Menu categories</h3><span>{categories.length} total</span></div>
          <div className="admin-record-list">
            {categories.map((category) => (
              <article className="admin-record" key={category.id}>
                <div><strong>{category.name}</strong><p>{category.description || "No description"} · {category._count.menuItems} items</p></div>
                <span className={`admin-badge ${category.isActive ? "is-success" : "is-muted"}`}>{category.isActive ? "Active" : "Hidden"}</span>
                {canManage ? <form action={setCategoryActiveAction}><input name="id" type="hidden" value={category.id} /><input name="isActive" type="hidden" value={String(!category.isActive)} /><button className="admin-secondary-button" type="submit">{category.isActive ? "Hide" : "Show"}</button></form> : null}
              </article>
            ))}
            {!categories.length ? <p className="admin-empty-state">No categories have been created.</p> : null}
          </div>
        </section>
        {canManage ? (
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel-heading"><h3>Add a category</h3></div>
            <form action={createCategoryAction} className="admin-form">
              <label>Name<input maxLength={100} name="name" required /></label>
              <label>Description<textarea maxLength={500} name="description" rows={3} /></label>
              <button className="admin-primary-button" type="submit">Add category</button>
            </form>
          </section>
        ) : null}
      </div>
    </AdminPage>
  );
}
