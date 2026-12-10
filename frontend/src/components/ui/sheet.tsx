"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";
import { X } from "lucide-react";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  children: React.ReactNode;
}

const SheetContext = React.createContext<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>({ open: false, onOpenChange: () => {} });

const Sheet = ({ open, onOpenChange, side = "right", children }: SheetProps) => {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  // overlay-কে document.body-তে portal করা হয়, যাতে header-এর মতো
  // backdrop-filter (যা fixed বলয়ে containing block তৈরি করে) সম্পন্ন
  // অ্যান্সেস্টরের ভেতরে ড্রয়ার ক্লিপ/ভাঙা না পড়ে।
  return createPortal(
    <SheetContext.Provider value={{ open, onOpenChange }}>
      <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => onOpenChange(false)}
        />
        <div
          className={cn(
            "absolute top-0 h-full w-80 max-w-[85vw] bg-card shadow-2xl transition-transform",
            side === "right" ? "right-0" : "left-0"
          )}
        >
          {children}
        </div>
      </div>
    </SheetContext.Provider>,
    document.body
  );
};

const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative h-full overflow-y-auto p-6", className)}
    {...props}
  >
    {children}
  </div>
));
SheetContent.displayName = "SheetContent";

const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col space-y-1.5 text-left", className)}
    {...props}
  />
);

const SheetTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn("text-lg font-bold tracking-tight", className)}
    {...props}
  />
));
SheetTitle.displayName = "SheetTitle";

interface SheetCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

const SheetClose = ({
  asChild = false,
  onClick,
  children,
  className,
  ...props
}: SheetCloseProps) => {
  const { onOpenChange } = React.useContext(SheetContext);

  const handleClose = (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    onOpenChange(false);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        handleClose(e);
        (children as any).props.onClick?.(e);
      },
      className: cn(
        "absolute right-4 top-4 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors z-10",
        (children as any).props.className,
        className
      ),
      ...props,
    });
  }

  return (
    <button
      type="button"
      onClick={handleClose}
      className={cn(
        "absolute right-4 top-4 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors z-10",
        className
      )}
      {...props}
    >
      {children ?? <X className="h-5 w-5" />}
    </button>
  );
};

export { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose };
