import type { Metadata } from "next";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { CreateStaffForm, EditStaffForm } from "./StaffForms";

export const metadata: Metadata = { title: "Staff & roles" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function StaffPage() {
  const me = await requireAdmin("staff");
  const users = await db.adminUser.findMany({ orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }] });
  return (
    <>
      <PageTitle title="Staff & roles" subtitle="Who can sign in to this admin panel, and what they can change." />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {users.map((u) => (
            <Card key={u.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-maroon">
                    {u.name} {u.id === me.id && <span className="text-xs font-normal text-ink-soft">(you)</span>}
                  </p>
                  <p className="text-sm text-ink-soft">{u.email}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-ink-soft">
                  {u.lastLoginAt ? `Last sign-in ${dt.format(u.lastLoginAt)}` : "Never signed in"}
                  <Badge tone={u.isActive ? "green" : "neutral"}>{u.isActive ? u.role.toLowerCase() : "inactive"}</Badge>
                </div>
              </div>
              <EditStaffForm user={{ id: u.id, role: u.role, isActive: u.isActive }} />
            </Card>
          ))}
        </div>
        <Card title="Add staff member" className="lg:self-start">
          <CreateStaffForm />
        </Card>
      </div>
    </>
  );
}
