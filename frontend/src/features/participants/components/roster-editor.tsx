"use client";

import { useRef, useState } from "react";
import { FileUpIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleNote } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useParticipants } from "@/features/participants/api/get-participants";
import { replaceParticipantsInputSchema, useReplaceParticipants } from "@/features/participants/api/replace-participants";
import type { RosterErrorDetails } from "@/features/participants/types";
import { csvToRoster, isExcelFile } from "@/features/participants/utils/csv-to-roster";
import { ErrorCode, getErrorMessage, isApiError } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";

const countLines = (text: string) => text.split("\n").filter((line) => line.trim() !== "").length;

// Replace the whole participant list: paste it, or pick a CSV (sent as soon as it is read). People left out become inactive;
// an empty list means numbers are drawn. Lines the backend cannot read are listed under the box.
export function RosterEditor() {
  const t = useT();
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const active = useParticipants({ page: 1, limit: 1, isActive: "true" });
  const replace = useReplaceParticipants({
    onSuccess: (result) => {
      setSent(true);
      toast.success(t("participants.replaced", { active: result.active, created: result.created, updated: result.updated, deactivated: result.deactivated }), {
        description: result.duplicateCodes.length ? t("participants.duplicates", { codes: result.duplicateCodes.join(", ") }) : undefined,
      });
    },
  });

  const send = (value: string) => {
    const parsed = replaceParticipantsInputSchema.safeParse({ text: value });
    if (!parsed.success) return setFileError(parsed.error.issues[0]?.message ?? null);
    setFileError(null);
    replace.mutate(parsed.data);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    if (isExcelFile(file)) return setFileError(t("participants.excelFile"));
    const roster = csvToRoster(await file.text());
    setText(roster);
    send(roster);
  };

  return (
    <>
      <ConsoleNote>{t("participants.rosterHint", { count: active.data?.total ?? 0 })}</ConsoleNote>
      <Textarea
        aria-label={t("participants.listLabel")}
        value={text}
        spellCheck={false}
        onChange={(event) => {
          setText(event.target.value);
          setSent(false);
        }}
        className="min-h-0 flex-1 resize-none font-mono text-sm leading-relaxed"
        placeholder={"1001\tNguyễn Văn A\tSales\n1002 - Trần Thị B\n…"}
      />
      {(fileError || replace.isError) && (
        <div className="max-h-24 shrink-0 overflow-y-auto font-mono text-xs text-destructive">
          {fileError ?? (replace.error && <SaveError error={replace.error} />)}
        </div>
      )}
      <input
        ref={fileInput}
        type="file"
        accept=".csv,.txt,.tsv,text/csv,text/plain"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          void importFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex shrink-0 items-center gap-3">
        <Button variant="outline" size="lg" onClick={() => fileInput.current?.click()}>
          <FileUpIcon data-icon="inline-start" />
          {t("participants.csvFile")}
        </Button>
        <Button size="lg" disabled={replace.isPending} onClick={() => send(text)}>
          <SendIcon data-icon="inline-start" />
          {t("participants.send")}
        </Button>
        <ConsoleNote tone={sent ? "success" : "default"} className="ml-auto text-right">
          {t("participants.lineCount", { count: countLines(text) })}
          {sent && ` · ${t("participants.sent")}`}
        </ConsoleNote>
      </div>
    </>
  );
}

// The save failed: the unreadable lines, if that was why, else the message.
function SaveError({ error }: { error: Error }) {
  const t = useT();
  if (!isApiError(error) || error.errorCode !== ErrorCode.PARTICIPANT_ROSTER_INVALID) return getErrorMessage(error);
  const details = error.errorDetails as RosterErrorDetails;
  return (
    <>
      <p>{t("participants.invalidLines", { total: details.total })}</p>
      <ul className="mt-1 list-disc pl-5">
        {details.lines.map((line) => (
          <li key={line.line}>{t("participants.lineError", { line: line.line, reason: t(`participants.reasons.${line.reason}`) })}</li>
        ))}
      </ul>
    </>
  );
}
