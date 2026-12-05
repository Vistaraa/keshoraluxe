"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { btnCls } from "@/components/admin/ui";
import { revokeCustomerSessions } from "./actions";

export function RevokePatronButton({ userId }: { userId: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending || done}
      onClick={() =>
        start(async () => {
          const res = await revokeCustomerSessions(userId);
          if (res.ok) setDone(true);
        })
      }
      className={btnCls(done ? "outline" : "danger", "min-h-8 px-2.5 text-[11px] sm:min-h-8")}
    >
      {pending ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <KeyRound className="size-3" aria-hidden />}
      <span>{done ? "Sessions Ended" : "End Sessions"}</span>
    </button>
  );
}
