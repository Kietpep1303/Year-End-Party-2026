import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Status tags follow ECP: soft tinted fill, semibold text, optional leading dot.
//   neutral · success · danger · warning · brand · info · caution
// default, secondary, outline, ghost, link and inverted are the non-status looks.
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-md border border-transparent leading-none font-semibold whitespace-nowrap transition-all focus-visible:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/20 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
        inverted: "bg-foreground text-background",
        neutral: "bg-muted text-label-foreground",
        success: "bg-success-subtle text-success",
        danger: "bg-primary-subtle text-destructive",
        warning: "bg-warning-subtle text-warning",
        brand: "bg-primary-subtle text-primary",
        info: "bg-info-subtle text-info",
        caution: "bg-caution-subtle text-caution",
      },
      size: {
        sm: "gap-1.25 px-2 py-0.5 text-xs",
        md: "gap-1.75 px-2.5 py-1 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

// Colour of the leading status dot, per variant.
const DOT_COLOR: Partial<Record<BadgeVariant, string>> = {
  neutral: "bg-placeholder",
  success: "bg-success",
  danger: "bg-destructive",
  warning: "bg-warning",
  brand: "bg-primary",
  info: "bg-info",
  caution: "bg-caution",
}

function Badge({
  className,
  variant = "default",
  size = "md",
  dot,
  children,
  render,
  ...props
}: useRender.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    // Show a leading status dot.
    dot?: boolean
  }) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant, size }), className),
        children: dot ? (
          <>
            <span
              aria-hidden
              className={cn(
                "rounded-full",
                size === "sm" ? "size-1.5" : "size-2",
                DOT_COLOR[variant ?? "default"] ?? "bg-current"
              )}
            />
            {children}
          </>
        ) : (
          children
        ),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
