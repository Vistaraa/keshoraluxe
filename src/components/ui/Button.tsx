import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { BUTTON_TOKENS } from "@/lib/design-tokens";

type Variant = keyof typeof BUTTON_TOKENS.variants;
type Size = keyof typeof BUTTON_TOKENS.sizes;

export function buttonClass(variant: Variant = "gold", size: Size = "md", className?: string) {
  return cn(BUTTON_TOKENS.base, BUTTON_TOKENS.variants[variant], BUTTON_TOKENS.sizes[size], className);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export function Button({ variant = "gold", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

type LinkButtonProps = Omit<React.ComponentProps<typeof Link>, "className"> & {
  variant?: Variant;
  size?: Size;
  className?: string;
};

export function LinkButton({ variant = "gold", size = "md", className, ...props }: LinkButtonProps) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
