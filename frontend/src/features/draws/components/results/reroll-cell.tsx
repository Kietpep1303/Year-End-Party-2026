"use client";

import { toast } from "sonner";

import { ConsoleCell, ConsoleNote } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { useCreateReroll } from "@/features/draws/api/create-reroll";
import { useFinishReroll } from "@/features/draws/api/finish-reroll";
import { useStopReroll } from "@/features/draws/api/stop-reroll";
import { FIRE_KEYS } from "@/features/draws/hooks/use-hold-fire";
import type { DrawStage } from "@/features/draws/types";
import { useKeyPress } from "@/hooks/use-key-press";
import { getErrorMessage } from "@/lib/api-error";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type RerollCellProps = {
  stage: DrawStage;
  picked: number[];
  onPicked: (picked: number[]) => void;
};

// backend REROLL_CELLS_MAX: cards rerolled at once.
export const REROLL_MAX = 8;

const showError = (error: unknown) => toast.error(getErrorMessage(error));

// One button for the whole reroll, in three steps: cancel the picked winners (their cards roll in the middle of the screen),
// stop the reels (the new winners show), send the cards back. The fire keys (PgDn, Space...) press it too.
export function RerollCell({ stage, picked, onPicked }: RerollCellProps) {
  const t = useT();
  const createReroll = useCreateReroll({ onError: showError, onSuccess: () => onPicked([]) });
  const stopReroll = useStopReroll({ onError: showError });
  const finishReroll = useFinishReroll({ onError: showError });
  const phase = stage.rerollPhase;
  const pending = createReroll.isPending || stopReroll.isPending || finishReroll.isPending;

  const main =
    phase === "Rolling"
      ? { label: t("draws.results.stop"), run: () => stopReroll.mutate(), disabled: pending, className: "bg-none bg-warning text-[#2a1c05] shadow-[0_0.5rem_1.5rem_rgb(245_184_74/0.3)]" }
      : phase === "Stopping"
        ? { label: t("draws.results.sendBack"), run: () => finishReroll.mutate(), disabled: pending, className: "bg-none bg-primary text-primary-foreground shadow-[0_0.5rem_1.5rem_rgb(46_139_245/0.3)]" }
        : {
            label: picked.length ? t("draws.results.reroll", { count: picked.length }) : t("draws.results.pickFirst"),
            run: () => createReroll.mutate(picked),
            disabled: pending || !picked.length,
            className: "",
          };
  const steps = [
    { label: t("draws.results.steps.cancel"), current: phase == null },
    { label: t("draws.results.steps.stop"), current: phase === "Rolling" },
    { label: t("draws.results.steps.back"), current: phase === "Stopping" },
  ];

  useKeyPress(FIRE_KEYS, () => !main.disabled && main.run());

  return (
    <ConsoleCell label={t("draws.results.rerollLabel")} number="02" title={t("draws.results.rerollTitle")}>
      <ConsoleNote>{t("draws.results.rerollHint")}</ConsoleNote>
      <ol className="grid shrink-0 grid-cols-3 gap-1 rounded-lg bg-background/60 p-1">
        {steps.map((step, index) => (
          <li
            key={step.label}
            aria-current={step.current ? "step" : undefined}
            className={cn("flex items-center justify-center gap-2 truncate rounded-md p-2 text-xs font-medium text-dim", step.current && "bg-primary-subtle text-foreground inset-ring inset-ring-primary/45")}
          >
            <b className={cn("flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground/6 text-2xs font-semibold", step.current && "bg-primary text-primary-foreground")}>{index + 1}</b>
            {step.label}
          </li>
        ))}
      </ol>
      <p className="mt-auto flex items-baseline gap-3 text-6xl leading-none font-bold tracking-tighter tabular-nums">
        {twoDigits(phase ? stage.rerollPositions.length : picked.length)}
        <small className="text-sm font-medium tracking-normal text-muted-foreground">
          {phase ? t("draws.results.rollingCount") : t("draws.results.picked")}
        </small>
      </p>
      <Button
        variant="destructive"
        disabled={main.disabled}
        onClick={main.run}
        className={cn("h-14 w-full shrink-0 text-lg font-semibold tracking-tight", main.className)}
      >
        {main.label}
      </Button>
      <div className="flex shrink-0 items-center gap-3">
        <Button variant="outline" size="lg" disabled={phase != null || !picked.length} onClick={() => onPicked([])}>
          {t("draws.results.clearPicks")}
        </Button>
        <ConsoleNote>{phase ? t("draws.results.keysNote") : t("draws.results.maxNote", { max: REROLL_MAX })}</ConsoleNote>
      </div>
    </ConsoleCell>
  );
}
