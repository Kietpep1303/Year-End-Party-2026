import { ConsoleCell, ConsoleNote } from "@/components/console/console-panel";
import type { DrawBoard, DrawReroll } from "@/features/draws/types";
import { cardIndex } from "@/features/draws/utils/card-index";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

// Who was cancelled on this board and who replaced them, the latest first. A card still rolling has no new winner yet.
export function ReplacedCell({ board, rerolls }: { board: DrawBoard; rerolls: DrawReroll[] }) {
  const t = useT();
  const latestFirst = [...rerolls].reverse();

  return (
    <ConsoleCell label={t("draws.results.replacedLabel")} number={twoDigits(rerolls.length)} title={t("draws.results.replacedTitle")}>
      {latestFirst.length === 0 ? (
        <ConsoleNote>{t("draws.results.noneReplaced")}</ConsoleNote>
      ) : (
        <ul className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {latestFirst.map((reroll) => (
            <li key={reroll.id} className="grid shrink-0 grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-y-1 rounded-lg bg-secondary px-3 py-2">
              <span className="row-span-2 text-xs text-dim tabular-nums">{cardIndex(board.base, reroll.position)}</span>
              <span className="truncate text-sm text-dim line-through">
                {reroll.oldCode} · {reroll.oldName}
              </span>
              <span className={cn("truncate text-xs font-medium text-info", reroll.newCode == null && "text-warning")}>
                → {reroll.newCode == null ? t("draws.results.rolling") : `${reroll.newCode}${reroll.newName ? ` · ${reroll.newName}` : ""}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ConsoleCell>
  );
}
