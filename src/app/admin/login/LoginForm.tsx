"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, TriangleAlert } from "lucide-react";
import { useFormAction } from "@/components/admin/useFormAction";
import { Checkbox, Field, Input, Notice, btnCls } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { login, type LoginState } from "./actions";

const REMEMBERED_EMAIL_KEY = "kl_admin_remember_email";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useFormAction<LoginState>(login, {});
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [email, setEmail] = useState("");
  const [rememberEmail, setRememberEmail] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberEmail(true);
      }
    } catch {
      /* ignore storage restrictions */
    }
  }, []);

  const syncCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(Boolean(e.getModifierState?.("CapsLock")));
  };

  return (
    <form
      onSubmit={(e) => {
        try {
          if (rememberEmail && email.trim()) window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
          else window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        } catch {
          /* ignore storage restrictions */
        }
        action(e);
      }}
      className="space-y-4"
    >
      <input type="hidden" name="next" value={next} />
      {state.error && <Notice kind="error">{state.error}</Notice>}

      <Field label="Email">
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gold-text" aria-hidden />
          <Input
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            placeholder="owner@keshoraluxe.com"
            required
            className="h-11 pl-10"
          />
        </div>
      </Field>

      <Field label="Password">
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gold-text" aria-hidden />
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            onKeyDown={syncCapsLock}
            onKeyUp={syncCapsLock}
            onBlur={() => setCapsLock(false)}
            required
            className="h-11 pr-11 pl-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className={cn(
              "absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-soft transition hover:text-maroon",
              FOCUS_RING,
            )}
          >
            {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
        {capsLock && (
          <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-kumkum">
            <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
            Caps Lock is on — passwords are case-sensitive.
          </span>
        )}
      </Field>

      <div className="flex items-center justify-between pt-0.5">
        <Checkbox
          label="Remember email on this device"
          checked={rememberEmail}
          onChange={(e) => setRememberEmail(e.target.checked)}
        />
      </div>

      <button type="submit" disabled={pending} className={btnCls("primary", "min-h-11 w-full sm:min-h-11")}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            <span>Signing in…</span>
          </>
        ) : (
          <>
            <span>Sign in</span>
            <ArrowRight className="size-4" aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
