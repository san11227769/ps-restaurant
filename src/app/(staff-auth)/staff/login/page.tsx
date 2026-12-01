import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { StaffLoginForm } from "@/components/auth/staff-login-form";
import { getAdminWorkspace } from "@/lib/admin/workspace";

async function StaffLoginContent() {
  await connection();
  const workspace = await getAdminWorkspace();

  if (workspace) {
    redirect("/staff");
  }

  return (
    <main className="staff-login-page">
      <section aria-labelledby="staff-login-title" className="staff-login-card">
        <Link aria-label="PS Aura home" className="staff-login-brand" href="/">
          PS <span>AURA</span>
        </Link>
        <p className="admin-login-eyebrow">RESTAURANT ADMINISTRATION</p>
        <h1 id="staff-login-title">Welcome back.</h1>
        <p className="staff-login-intro">
          Sign in to manage your restaurant operations.
        </p>
        <StaffLoginForm />
      </section>
    </main>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense fallback={<main className="staff-login-page">Preparing sign-in...</main>}>
      <StaffLoginContent />
    </Suspense>
  );
}
