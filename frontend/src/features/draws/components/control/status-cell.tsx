import { ConsoleStatus } from "@/components/console/console-panel";
import type { LiveState } from "@/features/draws/types";
import { formatNumber, twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

// Where the draw is, in one cell: how many cards are fired out of the board, the prize on screen, the header and the board in
// or out, the latest winner, the round and who can still be drawn.
export function StatusCell({ state, className }: { state: LiveState; className?: string }) {
  const t = useT();
  const { board, stage, round, settings } = state;
  const phase = !board ? "NoBoard" : !stage.boardVisible ? "Hidden" : board.phase;
  const prize = state.prizes.find((item) => item.tier === stage.prizeTier);
  const latest = board?.cells.filter((cell) => cell.revealedAt).sort((a, b) => (a.revealedAt! < b.revealedAt! ? 1 : -1))[0];
  const inOut = (visible: boolean) => (visible ? t("draws.pad.in") : t("draws.pad.out"));
  const rows = [
    { label: t("draws.pad.prize"), value: prize?.displayName ?? "—" },
    { label: t("draws.pad.header"), value: `${inOut(stage.headerVisible)} · ${t("draws.pad.board")} ${inOut(stage.boardVisible)}` },
    { label: t("draws.pad.latest"), value: latest ? `${latest.code}${latest.name ? ` · ${latest.name}` : ""}` : "—" },
    {
      label: t("draws.pad.round"),
      value: t("draws.pad.roundValue", { number: twoDigits(round?.number ?? 1), count: state.participantCount, min: formatNumber(settings.minNumber), max: formatNumber(settings.maxNumber) }),
    },
  ];

  return (
    <ConsoleStatus
      label={t("draws.pad.status")}
      number={t(`draws.pad.phases.${phase}`)}
      value={twoDigits(board?.revealedCount ?? 0)}
      caption={t("draws.pad.cardsOnBoard", { total: twoDigits(board?.cells.length ?? 0), board: twoDigits(board?.number ?? 0) })}
      rows={rows}
      className={className}
    />
  );
}
