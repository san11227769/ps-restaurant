import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { AdminActivityNotice } from "@/components/layouts/admin-activity-notice";
import { createTableAction, setTableActiveAction } from "@/app/(admin)/staff/actions";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

type TablesPageProps = {
  searchParams: Promise<{ notice?: string | string[]; subject?: string | string[] }>;
};

export default function TablesPage(props: TablesPageProps) {
  return (
    <AdminPageBoundary>
      <TablesPageContent {...props} />
    </AdminPageBoundary>
  );
}

async function TablesPageContent({
  searchParams,
}: TablesPageProps) {
  const [{ notice, subject }, workspace] = await Promise.all([
    searchParams,
    requireAdminWorkspace(),
  ]);
  const tables = await prisma.diningTable.findMany({
    where: { restaurantId: workspace.restaurant.id },
    orderBy: [{ isActive: "desc" }, { label: "asc" }],
    select: { id: true, label: true, capacity: true, area: true, isActive: true, orderingEnabled: true },
  });
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";

  return (
    <AdminPage title="Tables" description="Manage the restaurant floor’s tables and ordering availability.">
      <AdminActivityNotice notice={notice} subject={subject} />
      <div className="admin-module-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Dining tables</h3><span>{tables.length} total</span></div>
          {tables.length ? (
            <div className="admin-record-list">
              {tables.map((table) => (
                <article className="admin-record" key={table.id}>
                  <div><strong>{table.label}</strong><p>{table.area || "Area not set"} · Seats {table.capacity}</p></div>
                  <span className={`admin-badge ${table.isActive ? "is-success" : "is-muted"}`}>{table.isActive ? "Active" : "Inactive"}</span>
                  {canManage ? (
                    <form action={setTableActiveAction}>
                      <input name="id" type="hidden" value={table.id} />
                      <input name="isActive" type="hidden" value={String(!table.isActive)} />
                      <button className="admin-secondary-button" type="submit">{table.isActive ? "Deactivate" : "Activate"}</button>
                    </form>
                  ) : null}
                </article>
              ))}
            </div>
          ) : <p className="admin-empty-state">No tables have been added.</p>}
        </section>
        {canManage ? (
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel-heading"><h3>Add a table</h3></div>
            <form action={createTableAction} className="admin-form">
              <label>Table label<input maxLength={40} name="label" placeholder="e.g. T-04" required /></label>
              <label>Seats<input max={100} min={1} name="capacity" required type="number" defaultValue={2} /></label>
              <label>Area (optional)<input maxLength={80} name="area" placeholder="Main room" /></label>
              <button className="admin-primary-button" type="submit">Add table</button>
            </form>
          </section>
        ) : null}
      </div>
    </AdminPage>
  );
}
