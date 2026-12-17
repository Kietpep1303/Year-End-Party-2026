"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { CheckIcon, UserCheckIcon, UserXIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import type { ZodType } from "zod";

import { EmptyValue } from "@/components/data-display/empty-value";
import { Hint } from "@/components/data-display/hint";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { createParticipantInputSchema, PARTICIPANT_LIMITS, useCreateParticipant } from "@/features/participants/api/create-participant";
import { useUpdateParticipant } from "@/features/participants/api/update-participant";
import type { Participant } from "@/features/participants/types";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

// A field of the sheet, the height of a row.
const cellInput = "h-8 rounded-md px-2 text-sm";

type EditableCellProps = {
  participant: Participant;
  field: "name" | "department";
  column: string;
  schema: ZodType<string, string>;
  maxLength: number;
};

// A cell of the sheet the operator can change, as in Excel: a click turns it into a field, Enter or leaving it saves, Esc puts
// it back. The value shows at once; the sheet reloads after the save.
export function EditableCell({ participant, field, column, schema, maxLength }: EditableCellProps) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const update = useUpdateParticipant({
    onSuccess: () => toast.success(t("participants.saved", { code: participant.code })),
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => setDraft(null),
  });
  const value = participant[field];
  const shown = update.isPending ? (update.variables?.data[field] ?? value) : value;

  const commit = () => {
    if (draft == null) return;
    const parsed = schema.safeParse(draft);
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message);
    if (parsed.data === value) return setDraft(null);
    update.mutate({ id: participant.id, data: { [field]: parsed.data } });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") commit();
    if (event.key === "Escape") setDraft(null);
  };

  return (
    <TableCell className="p-1">
      {draft != null && !update.isPending ? (
        <Input
          autoFocus
          aria-label={t("participants.editCell", { column, code: participant.code })}
          value={draft}
          maxLength={maxLength}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className={cellInput}
        />
      ) : (
        <Hint label={t("participants.editHint")} side="top">
          <button
            type="button"
            aria-label={t("participants.editCell", { column, code: participant.code })}
            onClick={() => setDraft(value)}
            className={cn(
              "flex h-8 w-full items-center truncate rounded-md px-2 text-left outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary",
              update.isPending && "text-muted-foreground",
            )}
          >
            <span className="truncate">{shown || <EmptyValue />}</span>
          </button>
        </Hint>
      )}
    </TableCell>
  );
}

// The participant's status, and the key that sets them inactive (never drawn) or active again.
export function StatusCells({ participant }: { participant: Participant }) {
  const t = useT();
  const update = useUpdateParticipant({
    onSuccess: (saved) => toast.success(t(saved.isActive ? "participants.nowActive" : "participants.nowInactive", { name: saved.name || saved.code })),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const label = participant.isActive ? t("participants.setInactive") : t("participants.setActive");

  return (
    <>
      <TableCell>
        <Badge variant={participant.isActive ? "success" : "neutral"} dot>
          {participant.isActive ? t("common.active") : t("common.inactive")}
        </Badge>
      </TableCell>
      <TableCell className="p-1 text-center">
        <Hint label={label} side="left">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={label}
            disabled={update.isPending}
            onClick={() => update.mutate({ id: participant.id, data: { isActive: !participant.isActive } })}
            className={participant.isActive ? "hover:bg-destructive/10 hover:text-destructive" : "hover:bg-success-subtle hover:text-success"}
          >
            {participant.isActive ? <UserXIcon /> : <UserCheckIcon />}
          </Button>
        </Hint>
      </TableCell>
    </>
  );
}

const EMPTY_ROW = { code: "", name: "", department: "" };

// The row a new participant is typed into, at the top of the sheet: Enter saves it and leaves the row empty for the next one,
// Esc (or the ✕) closes it.
export function NewParticipantRow({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [row, setRow] = useState(EMPTY_ROW);
  const codeField = useRef<HTMLInputElement>(null);
  const create = useCreateParticipant({
    onSuccess: (saved) => {
      toast.success(t("participants.added", { code: saved.code, name: saved.name || "—" }));
      setRow(EMPTY_ROW);
      codeField.current?.focus();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const save = () => {
    const parsed = createParticipantInputSchema.safeParse(row);
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message);
    create.mutate(parsed.data);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") save();
    if (event.key === "Escape") onClose();
  };
  const field = (key: keyof typeof EMPTY_ROW, placeholder: string, maxLength: number, autoFocus = false) => (
    <TableCell className="p-1">
      <Input
        ref={key === "code" ? codeField : undefined}
        autoFocus={autoFocus}
        aria-label={placeholder}
        placeholder={placeholder}
        value={row[key]}
        maxLength={maxLength}
        disabled={create.isPending}
        onChange={(event) => setRow((current) => ({ ...current, [key]: event.target.value }))}
        onKeyDown={onKeyDown}
        className={cn(cellInput, key === "code" && "font-mono uppercase")}
      />
    </TableCell>
  );

  return (
    <TableRow aria-label={t("participants.newRow")} className="bg-primary-subtle hover:bg-primary-subtle">
      <TableCell className="text-center text-xs text-info">+</TableCell>
      {field("code", t("participants.codePlaceholder"), PARTICIPANT_LIMITS.code, true)}
      {field("name", t("participants.namePlaceholder"), PARTICIPANT_LIMITS.name)}
      {field("department", t("participants.departmentPlaceholder"), PARTICIPANT_LIMITS.department)}
      <TableCell>
        <EmptyValue />
      </TableCell>
      <TableCell colSpan={2} className="p-1">
        <div className="flex gap-1">
          <Hint label={t("participants.saveRow")} side="top">
            <Button size="icon-xs" aria-label={t("participants.saveRow")} disabled={create.isPending} onClick={save}>
              <CheckIcon />
            </Button>
          </Hint>
          <Hint label={t("participants.cancelRow")} side="top">
            <Button variant="ghost" size="icon-xs" aria-label={t("participants.cancelRow")} onClick={onClose}>
              <XIcon />
            </Button>
          </Hint>
        </div>
      </TableCell>
    </TableRow>
  );
}
