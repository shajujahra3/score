import React from "react";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { StudioNav } from "@/components/layout/StudioNav";
import { UsersAdminWorkspace } from "@/components/admin/UsersAdminWorkspace";

export default async function AdminUsersPage() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    redirect("/studio");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <UsersAdminWorkspace currentAdminId={admin.id} />
    </div>
  );
}
