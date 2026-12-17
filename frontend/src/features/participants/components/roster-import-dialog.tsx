"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/use-t";

import { RosterEditor } from "./roster-editor";

type RosterImportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// The whole participant list at once, pasted from Excel or read from a CSV: a dialog of fixed size over the sheet, its list box
// filling the middle.
export function RosterImportDialog({ open, onOpenChange }: RosterImportDialogProps) {
  const t = useT();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[65vh] overflow-hidden sm:max-w-[65vw]">
        <DialogHeader>
          <DialogTitle>{t("participants.importTitle")}</DialogTitle>
          <DialogDescription>{t("participants.importDescription")}</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          <RosterEditor />
        </div>
      </DialogContent>
    </Dialog>
  );
}
