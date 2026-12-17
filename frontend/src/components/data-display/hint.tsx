"use client";

import { useRef, useState, type ReactElement, type ReactNode } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Side = "top" | "bottom" | "left" | "right";

// The app's tooltip on one element, instead of the browser's `title`: <Hint label="Delete"><button ... /></Hint>.
// The element keeps its own props and children.
export function Hint({ label, side, children }: { label: ReactNode; side?: Side; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

// Text cut to its box (truncate or line-clamp), with the whole of it in a tooltip, only while it is cut. `render` is
// the element it is (a span by default, or e.g. <DialogTitle />); `label` is what the tooltip says, the text by default.
export function TruncatedText({
  children,
  label,
  className,
  render = <span />,
  side,
}: {
  children: ReactNode;
  label?: ReactNode;
  className?: string;
  render?: ReactElement;
  side?: Side;
}) {
  // Typed as the trigger's default element; it is whatever `render` is.
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Whether the text was cut when last pointed at: only then does it show the help cursor (globals.css).
  const [cut, setCut] = useState(false);
  const isCut = () => {
    const element = ref.current;
    return !!element && (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight);
  };

  return (
    <Tooltip
      open={open}
      onOpenChange={(next) => {
        // Measured as it opens, so a box made wider since shows nothing.
        setOpen(next && isCut());
      }}
    >
      <TooltipTrigger
        ref={ref}
        render={render}
        className={className}
        data-truncated={cut ? "true" : "false"}
        onPointerEnter={() => setCut(isCut())}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{label ?? children}</TooltipContent>
    </Tooltip>
  );
}

export type HintDetail = {
  label: ReactNode;
  value: ReactNode;
  // A code shown after the value (a location's B1-6F, a cost center), in mono.
  code?: string;
};

// The label of a Hint that lists details, one a line: "Label: Value CODE". The label quiet, the value bold, the code
// in mono, the same in every tooltip that says what something is (a session's place and times, where an asset should
// be...).
export function HintDetails({ details }: { details: HintDetail[] }) {
  return (
    <span className="flex flex-col gap-0.5">
      {details.map((detail, index) => (
        <span key={index}>
          <span className="font-normal text-muted-foreground">{detail.label}: </span>
          <span className="font-semibold">{detail.value}</span>
          {detail.code && <span className="ml-1.5 font-mono font-normal text-muted-foreground">{detail.code}</span>}
        </span>
      ))}
    </span>
  );
}
