import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { StaffShell } from "@/components/layouts/staff-shell";
import { getAdminWorkspace } from "@/lib/admin/workspace";

async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const workspace = await getAdminWorkspace();

  if (!workspace) {
    redirect("/staff/login");
  }

  return (
    <StaffShell
      adminName={workspace.principal.name}
      restaurantName={workspace.restaurant.name}
      restaurantTimeZone={workspace.restaurant.timezone}
      isRestaurantOpen={workspace.restaurant.isActive}
      role={workspace.principal.role}
    >
      {children}
    </StaffShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main className="admin-content">Loading admin workspace...</main>}>
      <ProtectedAdminLayout>{children}</ProtectedAdminLayout>
    </Suspense>
  );
}
