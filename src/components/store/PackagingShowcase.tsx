import { Award, Box, ShieldCheck } from "lucide-react";
import { CornerFlourish, Lotus } from "@/components/royal";

export function PackagingShowcase({ title }: { title: string }) {
  const pillars = [
    {
      icon: Box,
      heading: "Velvet Darbar Trousseau Box",
      detail: "Presented in our signature maroon suede & brushed-gold keepsake box, ready for gifting.",
    },
    {
      icon: Award,
      heading: "Signed BIS HUID & Authenticity Dossier",
      detail: "Includes hallmark certificate card, exact weight ledger, and diamond/polki grading report.",
    },
    {
      icon: ShieldCheck,
      heading: "100% Insured Tamper-Proof Vault Dispatch",
      detail: "Zero-risk armoured & express courier across India covered in full until signature at your door.",
    },
  ];

  return (
    <section className="bg-jaali relative border border-gold/55 bg-ivory-dark/80 p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-7 text-gold/75" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-7 rotate-90 text-gold/75" />
      <h3 className="relative flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.16em] text-maroon uppercase">
        <Lotus className="h-3.5 text-gold" /> {title}
      </h3>
      <ul className="relative mt-4 grid gap-4 sm:grid-cols-3">
        {pillars.map(({ icon: Icon, heading, detail }) => (
          <li key={heading} className="border border-gold/30 bg-ivory/90 p-3.5">
            <Icon className="size-5 text-kumkum" strokeWidth={1.5} aria-hidden />
            <p className="mt-2 font-heading text-xs font-semibold tracking-wider text-maroon uppercase">{heading}</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
