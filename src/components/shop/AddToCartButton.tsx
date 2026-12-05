"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2, ShoppingBag } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { addToCart, type CartItemOptions } from "@/lib/shop/actions";
import { cn } from "@/lib/cn";
import { emitCart, openCartDrawer, toast } from "./events";

export function AddToCartButton({
  productId,
  quantity = 1,
  cartOptions,
  variant = "gold",
  buyNow = false,
  className,
  size = "lg",
}: {
  productId: string;
  quantity?: number;
  cartOptions?: CartItemOptions;
  variant?: "gold" | "maroon";
  buyNow?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const t = useTranslations("Common");
  const tc = useTranslations("Cart");
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await addToCart(productId, quantity, cartOptions);
          if (!res.ok) {
            toast({ kind: "error", message: res.error === "outOfStock" ? tc("problem_outOfStock") : t("error") });
            return;
          }
          emitCart(res.count);
          if (buyNow) router.push("/checkout");
          else openCartDrawer();
        })
      }
      className={cn(buttonClass(variant, size), "relative", className)}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : !buyNow && <ShoppingBag className="size-4" />}
      {buyNow ? t("buyNow") : t("addToCart")}
    </button>
  );
}
