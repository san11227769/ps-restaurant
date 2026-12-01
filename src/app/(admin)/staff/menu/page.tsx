import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { AdminActivityNotice } from "@/components/layouts/admin-activity-notice";
import { createMenuItemAction, setMenuAvailabilityAction } from "@/app/(admin)/staff/actions";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

type MenuPageProps = {
  searchParams: Promise<{ notice?: string | string[]; subject?: string | string[] }>;
};

export default function MenuPage(props: MenuPageProps) {
  return (
    <AdminPageBoundary>
      <MenuPageContent {...props} />
    </AdminPageBoundary>
  );
}

async function MenuPageContent({
  searchParams,
}: MenuPageProps) {
  const [{ notice, subject }, workspace] = await Promise.all([
    searchParams,
    requireAdminWorkspace(),
  ]);
  const [categories, items] = await Promise.all([
    prisma.category.findMany({
      where: { restaurantId: workspace.restaurant.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.menuItem.findMany({
      where: { restaurantId: workspace.restaurant.id },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, description: true, priceMinor: true, isActive: true, isAvailable: true, category: { select: { name: true } } },
    }),
  ]);
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";

  return (
    <AdminPage title="Menu" description="Maintain menu details, pricing, and item availability.">
      <AdminActivityNotice notice={notice} subject={subject} />
      <div className="admin-module-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Menu items</h3><span>{items.length} total</span></div>
          <div className="admin-record-list">
            {items.map((item) => (
              <article className="admin-record" key={item.id}>
                <div><strong>{item.name}</strong><p>{item.category.name} · {item.description || "No description"}</p></div>
                <strong className="admin-order-amount">{formatMoney(item.priceMinor, workspace.restaurant.currency)}</strong>
                <span className={`admin-badge ${item.isActive && item.isAvailable ? "is-success" : "is-muted"}`}>{item.isActive ? item.isAvailable ? "Available" : "Sold out" : "Hidden"}</span>
                {canManage ? <form action={setMenuAvailabilityAction}><input name="id" type="hidden" value={item.id} /><input name="isAvailable" type="hidden" value={String(!item.isAvailable)} /><button className="admin-secondary-button" type="submit">{item.isAvailable ? "Mark unavailable" : "Mark available"}</button></form> : null}
              </article>
            ))}
            {!items.length ? <p className="admin-empty-state">No menu items have been added.</p> : null}
          </div>
        </section>
        {canManage ? (
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel-heading"><h3>Add a menu item</h3></div>
            {categories.length ? (
              <form action={createMenuItemAction} className="admin-form">
                <label>Name<input maxLength={140} name="name" required /></label>
                <label>Category<select name="categoryId" required defaultValue=""><option disabled value="">Choose category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
                <label>Price ({workspace.restaurant.currency})<input inputMode="decimal" name="price" placeholder="12.50" required /></label>
                <label>Description<textarea maxLength={1000} name="description" rows={3} /></label>
                <button className="admin-primary-button" type="submit">Add menu item</button>
              </form>
            ) : <p className="admin-empty-state">Create an active category before adding menu items.</p>}
          </section>
        ) : null}
      </div>
    </AdminPage>
  );
}
