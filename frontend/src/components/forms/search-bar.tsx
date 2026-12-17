"use client";

import { SearchIcon } from "lucide-react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
};

// Search box for a list page: a labelled "Search" segment on the left, the text input on the right.
export function SearchBar({
  value,
  onChange,
  placeholder,
  label,
  className,
}: SearchBarProps) {
  const t = useT();
  placeholder ??= t("ui.searchPlaceholder");
  label ??= t("ui.search");
  return (
    <InputGroup className={cn("max-w-120 min-w-65 flex-1 overflow-hidden rounded-lg", className)}>
      <InputGroupAddon className="gap-1.5 self-stretch border-r bg-muted/60 px-3 text-xs font-semibold text-foreground">
        <SearchIcon className="size-3.5 text-muted-foreground" />
        {label}
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pl-3!"
      />
    </InputGroup>
  );
}
