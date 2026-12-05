import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

// Any unknown URL inside a locale renders the store's styled 404.
export default function CatchAll() {
  notFound();
}
