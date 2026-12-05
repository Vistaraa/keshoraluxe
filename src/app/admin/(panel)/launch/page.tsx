import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getLaunchChecks } from "@/lib/admin/launch";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Launch checklist" };

export default async function LaunchPage() {
  await requireAdmin("settings");
  const groups = await getLaunchChecks();
  const all = groups.flatMap((g) => g.checks);
  const blocking = all.filter((c) => c.required && !c.ok).length;
  const done = all.filter((c) => c.ok).length;

  return (
    <>
      <PageTitle
        title="Launch checklist"
        subtitle={blocking ? `${blocking} required item${blocking === 1 ? "" : "s"} left before taking real orders · ${done}/${all.length} done` : `Ready to launch · ${done}/${all.length} done`}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title} title={g.title}>
            <ul className="divide-y divide-line">
              {g.checks.map((c) => {
                const Icon = c.ok ? CheckCircle2 : c.required ? XCircle : Circle;
                return (
                  <li key={c.label} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <Icon className={cn("mt-0.5 size-5 shrink-0", c.ok ? "text-emerald" : c.required ? "text-kumkum" : "text-gold-text")} aria-hidden />
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-ink">
                        {c.label}
                        <span className="sr-only">{c.ok ? " — done" : c.required ? " — required" : " — recommended"}</span>
                        {!c.ok && !c.required && <span className="ml-2 text-xs font-normal text-ink-soft">recommended</span>}
                      </p>
                      {c.detail && <p className="mt-0.5 break-words text-ink-soft">{c.detail}</p>}
                      {c.href && !c.ok && (
                        <Link href={c.href} className="mt-1 inline-block font-semibold text-maroon underline-offset-2 hover:underline">
                          Fix →
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-xs text-ink-soft">Keys and test modes are environment variables in your hosting settings (see DEPLOY.md); everything else is edited here in the admin.</p>
    </>
  );
}
