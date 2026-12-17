"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConsoleCell, ConsoleGrid, ConsoleNote } from "@/components/console/console-panel";
import { QueryBoundary } from "@/components/data-display/query-boundary";
import { TierSwatch } from "@/components/data-display/tier-swatch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePrizes } from "@/features/prizes/api/get-prizes";
import { PRIZE_DEFAULT_NAMES, PRIZE_NAME_MAX_LENGTH, updatePrizeInputSchema, useUpdatePrize } from "@/features/prizes/api/update-prize";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import type { Prize, PrizeTier } from "@/types/api";

// How long "Saved" stays under the fields.
const SAVED_NOTE_MS = 1800;

// The name each prize shows on the screen's plate, one row per tier. Empty: the tier's default ("Special Prize").
export function PrizeNamesPanel({ className }: { className?: string }) {
  const t = useT();
  const prizes = usePrizes();

  return (
    <ConsoleCell label={t("prizes.label")} number="01" title={t("prizes.title")} className={className}>
      <QueryBoundary query={prizes}>{(list) => <PrizeNameRows prizes={list} />}</QueryBoundary>
    </ConsoleCell>
  );
}

// A field follows the saved name until it is edited; Enter or leaving it saves that one, the button saves every edit.
function PrizeNameRows({ prizes }: { prizes: Prize[] }) {
  const t = useT();
  const [drafts, setDrafts] = useState<Partial<Record<PrizeTier, string>>>({});
  const [saved, setSaved] = useState(false);
  const update = useUpdatePrize();
  const dirty = Object.keys(drafts).length > 0;

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), SAVED_NOTE_MS);
    return () => clearTimeout(timer);
  }, [saved]);

  const save = async (tiers: PrizeTier[]) => {
    const edited = prizes.filter((prize) => tiers.includes(prize.tier) && drafts[prize.tier] != null);
    if (!edited.length) return;
    try {
      for (const prize of edited) {
        const parsed = updatePrizeInputSchema.safeParse({ name: drafts[prize.tier] });
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
        if (parsed.data.name !== prize.name) await update.mutateAsync({ tier: prize.tier, data: parsed.data });
      }
      setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([tier]) => !tiers.includes(tier as PrizeTier))));
      setSaved(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <ConsoleGrid className="flex-1 grid-rows-6 gap-1.5">
        {prizes.map((prize) => {
          const tierName = t(`prizes.tiers.${prize.tier}`);
          return (
            <label key={prize.tier} className="grid min-h-0 grid-cols-[2.5rem_9rem_minmax(0,1fr)] items-center gap-4 rounded-lg bg-secondary px-3">
              <TierSwatch tier={prize.tier} className="h-6" />
              <span className="truncate text-sm font-medium text-muted-foreground">{tierName}</span>
              <Input
                className="h-11 text-base"
                value={drafts[prize.tier] ?? prize.name}
                maxLength={PRIZE_NAME_MAX_LENGTH}
                placeholder={PRIZE_DEFAULT_NAMES[prize.tier]}
                spellCheck={false}
                aria-label={t("prizes.nameAria", { tier: tierName })}
                onChange={(event) => setDrafts((current) => ({ ...current, [prize.tier]: event.target.value }))}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  void save([prize.tier]);
                }}
                onBlur={() => void save([prize.tier])}
              />
            </label>
          );
        })}
      </ConsoleGrid>
      <div className="flex shrink-0 items-center gap-3">
        <Button size="lg" disabled={update.isPending} onClick={() => void save(prizes.map((prize) => prize.tier))}>
          {t("prizes.save")}
        </Button>
        <ConsoleNote tone={saved ? "success" : dirty ? "warning" : "default"}>
          {saved ? t("prizes.savedNote") : dirty ? t("prizes.dirtyNote") : t("prizes.hintNote")}
        </ConsoleNote>
      </div>
    </>
  );
}
