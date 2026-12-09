"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const baseInputClasses =
  "flex h-11 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";

const PasswordInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const tCommon = useTranslations("common");

    const tokens = (className || "").split(/\s+/).filter(Boolean);
    const wrapperTokens = tokens.filter(
      (c) =>
        /^(m|mt|mb|ml|mr|mx|my|w|max-w|min-w|self)-/.test(c) || c === "flex-1"
    );
    const inputTokens = tokens.filter((c) => !wrapperTokens.includes(c));

    return (
      <div className={cn("relative w-full", wrapperTokens.join(" "))}>
        <input
          type={showPassword ? "text" : "password"}
          className={cn(baseInputClasses, "pr-10", inputTokens.join(" "))}
          ref={ref}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={
            showPassword ? tCommon("hidePassword") : tCommon("showPassword")
          }
          title={
            showPassword ? tCommon("hidePassword") : tCommon("showPassword")
          }
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    if (type === "password") {
      return <PasswordInput className={className} ref={ref} {...props} />;
    }

    return (
      <input
        type={type}
        className={cn(baseInputClasses, className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
