import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { CornerFlourish, Lotus, OrnamentDivider } from "@/components/royal";
import { getAdmin } from "@/lib/admin/auth";
import { FOCUS_RING } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

const HIGHLIGHTS = [
  { icon: ShieldCheck, text: "Role-based Owner, Manager & Staff treasury permissions" },
  { icon: KeyRound, text: "Encrypted 12-hour session with instant token revocation" },
  { icon: Lock, text: "Protected against brute-force attempts across devices" },
] as const;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { next = "/admin" } = await searchParams;
  const safeNext = next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";

  return (
    <main className="bg-jaali-dark relative flex min-h-dvh flex-col justify-between overflow-hidden bg-maroon text-ivory">
      {/* Carved top temple trim */}
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/90 opacity-85" />

      <div className="relative mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -z-0 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(230,195,106,0.14),transparent_68%)]"
        />

        <div className="relative z-10 grid w-full overflow-hidden border border-gold/60 bg-[#fffdf8] text-ink shadow-2xl lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left royal treasury crest panel */}
          <aside className="bg-jaali-dark relative flex flex-col justify-between border-b border-gold/45 bg-maroon-900 p-7 text-ivory sm:p-9 lg:border-r lg:border-b-0">
            <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75 lg:hidden" />

            <div className="relative text-center lg:text-left">
              <Image
                src="/brand/logo-full.png"
                alt="Keshora Luxe"
                width={640}
                height={553}
                priority
                className="mx-auto h-24 w-auto sm:h-28 lg:mx-0"
              />
              <OrnamentDivider tone="light" className="my-5 lg:justify-start" />
              <p className="flex items-center justify-center gap-2 font-heading text-[10px] font-semibold tracking-[0.26em] text-gold-300 uppercase lg:justify-start">
                <Lotus className="h-3.5 shrink-0 text-gold-300" />
                <span>Rajshahi Prabandh</span>
              </p>
              <h1 className="mt-2 font-heading text-2xl font-semibold tracking-[0.12em] text-gold-100 uppercase sm:text-[1.65rem]">
                Shahi Treasury
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ivory/80">
                Manage live bullion rates, hallmarked jewellery inventory, patron orders, and storefront curation.
              </p>
            </div>

            <ul className="relative mt-7 hidden space-y-3 border-t border-gold/25 pt-5 text-xs text-ivory/85 lg:block">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-gold-300" strokeWidth={1.6} aria-hidden />
                  <span className="leading-relaxed">{text}</span>
                </li>
              ))}
            </ul>
          </aside>

          {/* Right sign-in form panel */}
          <section className="relative flex flex-col justify-center bg-[#fffdf8] p-7 sm:p-9 lg:p-10">
            <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/20" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px hidden size-8 rotate-90 text-gold/70 lg:block" />
            <CornerFlourish className="pointer-events-none absolute right-px bottom-px size-8 rotate-180 text-gold/70" />
            <CornerFlourish className="pointer-events-none absolute bottom-px left-px size-8 -rotate-90 text-gold/70 lg:hidden" />

            <div className="relative">
              <div className="mb-6">
                <p className="font-heading text-[11px] font-semibold tracking-[0.2em] text-gold-text uppercase">
                  Admin panel
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-maroon">Sign in</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Enter your authorised email and password to open the dashboard.
                </p>
                {safeNext !== "/admin" && (
                  <p className="mt-2.5 inline-block border border-gold/45 bg-gold-50 px-2.5 py-1 font-mono text-[11px] text-maroon">
                    Continuing to {safeNext}
                  </p>
                )}
              </div>

              <LoginForm next={safeNext} />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gold/25 pt-4 text-xs text-ink-soft">
                <Link
                  href="/"
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 font-heading text-[11px] font-semibold tracking-[0.12em] text-maroon uppercase transition hover:text-kumkum",
                    FOCUS_RING,
                  )}
                >
                  <ArrowLeft className="size-3.5" aria-hidden /> Back to storefront
                </Link>
                <span>Forgot password? Ask your Store Owner.</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Carved bottom temple trim */}
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/90 opacity-85" />
    </main>
  );
}
