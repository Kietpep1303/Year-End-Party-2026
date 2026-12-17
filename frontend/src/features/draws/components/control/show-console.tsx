"use client";

import { type ReactNode, useState } from "react";
import { ArrowRightIcon, MonitorIcon, PauseIcon, PlayIcon, RotateCcwIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";

import { ConsoleLabel, consoleCard } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Kbd } from "@/components/ui/kbd";
import { SHOW_ACTIONS, SHOW_SCENES, SHOW_SECTIONS, type ShowAction, type ShowScene, type ShowSection, type ShowSectionId } from "@/features/draws/components/control/show-script";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import { useShowControls } from "@/features/draws/hooks/use-show-controls";
import type { LiveState } from "@/features/draws/types";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type ShowConsoleProps = {
  // The darkness presets of the background (from the settings, composed by the page).
  darkness: ReactNode;
};

type Controls = ReturnType<typeof useShowControls>;

// Home: the programme's sections on the left, the scenes of the one picked in the middle (each with its actions: a click runs
// one on the big screen), and on the right what is on screen now (section, scene, action) with Next, Back, Replay and Freeze.
export function ShowConsole({ darkness }: ShowConsoleProps) {
  return <RequireLiveState>{(state) => <Console state={state} darkness={darkness} />}</RequireLiveState>;
}

function Console({ state, darkness }: { state: LiveState } & ShowConsoleProps) {
  const controls = useShowControls(state);
  // The section looked at: the one on screen until another is picked.
  const [picked, setPicked] = useState<ShowSectionId | null>(null);
  const viewed = SHOW_SECTIONS.find((section) => section.id === (picked ?? controls.section.id))!;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(13rem,0.62fr)_minmax(0,2.4fr)_minmax(20rem,1fr)] gap-3">
      <SectionList viewed={viewed.id} live={controls.section.id} paused={controls.paused} onPick={setPicked} />
      <SceneBoard section={viewed} controls={controls} state={state} />
      <NowPanel controls={controls} darkness={darkness} linked={state.displaysConnected > 0} />
    </div>
  );
}

const clock = (seconds: number) => `${twoDigits(Math.floor(seconds / 60))}:${twoDigits(seconds % 60)}`;

// A short state on a pill: on screen (green), frozen (amber), up next (blue).
function StatePill({ tone, children }: { tone: "live" | "frozen" | "next"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-2xs font-semibold tracking-wide whitespace-nowrap uppercase",
        tone === "live" && "bg-success-subtle text-success",
        tone === "frozen" && "bg-warning-subtle text-warning",
        tone === "next" && "bg-primary/20 text-info",
      )}
    >
      {children}
    </span>
  );
}

// The scene's mark on a red tile.
function SceneArt({ art: Art, className }: { art: ShowScene["art"]; className?: string }) {
  return (
    <span aria-hidden className={cn("brand-tile relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg text-white", className)}>
      {Art === "logo" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small static mark, no optimisation needed
        <img src="/milwaukee-logo.png" alt="" className="absolute top-1/2 left-[8%] w-[84%] -translate-y-1/2 brightness-0 invert" />
      ) : Art === "none" ? null : (
        <Art className="size-[55%]" strokeWidth={2} />
      )}
    </span>
  );
}

type SectionListProps = {
  viewed: ShowSectionId;
  live: ShowSectionId;
  paused: boolean;
  onPick: (id: ShowSectionId) => void;
};

// The programme's sections: a click shows its scenes in the middle (nothing changes on the big screen).
function SectionList({ viewed, live, paused, onPick }: SectionListProps) {
  const t = useT();

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-col gap-3 p-4")}>
      <ConsoleLabel label={t("draws.show.sectionList")} number={twoDigits(SHOW_SECTIONS.length)} className="px-1" />
      <ul className="flex min-h-0 flex-col gap-2 overflow-y-auto">
        {SHOW_SECTIONS.map((section) => {
          const isViewed = section.id === viewed;
          const isLive = section.id === live;
          return (
            <li key={section.id}>
              <button
                type="button"
                aria-pressed={isViewed}
                onClick={() => onPick(section.id)}
                className={cn(
                  "flex w-full flex-col gap-3 rounded-lg bg-secondary p-4 text-left transition-colors outline-none",
                  "hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  isViewed && "bg-primary-subtle inset-ring inset-ring-primary/45 hover:bg-primary-subtle",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    aria-hidden
                    className={cn("flex size-11 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-muted-foreground", isViewed && "bg-primary/25 text-info")}
                  >
                    <section.Icon className="size-5" />
                  </span>
                  {isLive && <StatePill tone={paused ? "frozen" : "live"}>{paused ? t("draws.show.frozen") : t("draws.show.onScreen")}</StatePill>}
                </span>
                <span className="flex min-w-0 flex-col">
                  <b className="truncate text-lg leading-snug font-semibold">{t(`draws.show.sections.${section.id}`)}</b>
                  <small className="truncate text-xs text-muted-foreground">{t("draws.show.sceneCount", { count: section.scenes.length })}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// The scenes of a section, each a tile with its actions.
function SceneBoard({ section, controls, state }: { section: ShowSection; controls: Controls; state: LiveState }) {
  const t = useT();

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-col gap-3 p-4")}>
      <div className="flex items-end justify-between gap-4 px-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <ConsoleLabel label={t("draws.show.section")} />
          <h2 className="truncate text-xl leading-snug font-semibold tracking-tight">{t(`draws.show.sections.${section.id}`)}</h2>
        </div>
        {section.scenes.length > 0 && <span className="shrink-0 truncate pb-0.5 text-xs text-dim">{t("draws.show.sceneHint")}</span>}
      </div>
      {section.scenes.length === 0 ? (
        <Empty className="min-h-0 flex-1 rounded-lg bg-secondary">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <section.Icon />
            </EmptyMedia>
            <EmptyTitle>{t("draws.show.noScenes")}</EmptyTitle>
            <EmptyDescription>{t("draws.show.noScenesHint")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto 2xl:grid-cols-3">
          {section.scenes.map((scene) => (
            <SceneTile key={scene.id} scene={scene} controls={controls} state={state} />
          ))}
        </ol>
      )}
    </section>
  );
}

// A scene: its mark, number and name, then its actions to run.
function SceneTile({ scene, controls, state }: { scene: ShowScene; controls: Controls; state: LiveState }) {
  const t = useT();
  const { current, paused } = controls;
  const live = scene.scene === current.scene;
  const actions = SHOW_ACTIONS.map((action, index) => ({ action, index })).filter(({ action }) => action.scene === scene.scene);

  return (
    <li
      aria-current={live ? "true" : undefined}
      className={cn("flex min-w-0 flex-col gap-3 rounded-xl bg-secondary p-3", live && (paused ? "inset-ring inset-ring-warning/45" : "inset-ring inset-ring-success/40"))}
    >
      <div className="flex min-w-0 items-center gap-3">
        <SceneArt art={scene.art} className="size-11" />
        <span className="flex min-w-0 flex-1 flex-col">
          <small className={cn("truncate text-xs text-dim tabular-nums", live && "text-success", live && paused && "text-warning")}>
            {t("draws.show.scene", { number: twoDigits(scene.scene) })} · {t("draws.show.actionCount", { count: actions.length })}
          </small>
          <b className="line-clamp-2 leading-snug font-semibold">{t(`draws.show.scenes.${scene.id}`)}</b>
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {actions.map(({ action, index }) =>
          action.opensDraw ? (
            <DrawActionKey key={action.id} action={action} index={index} controls={controls} state={state} />
          ) : (
            <ActionKey key={action.id} action={action} index={index} controls={controls} />
          ),
        )}
      </div>
    </li>
  );
}

type ActionKeyProps = { action: ShowAction; index: number; controls: Controls };

// An action: a click runs it on the big screen. Running (green, amber while frozen), up next (blue), or done (dim).
function ActionKey({ action, index, controls }: ActionKeyProps) {
  const t = useT();
  const { index: current, paused, canRun, runAction } = controls;
  const live = index === current;
  const upNext = index === current + 1;

  return (
    <button
      type="button"
      aria-current={live ? "true" : undefined}
      disabled={!canRun(action)}
      onClick={() => runAction(index)}
      className={cn(
        "flex min-h-12 w-full items-center gap-3 rounded-lg bg-foreground/5 px-3 py-2 text-left transition-colors outline-none",
        "enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
        live && !paused && "bg-success/10 inset-ring inset-ring-success/40 enabled:hover:bg-success/15",
        live && paused && "bg-warning/10 inset-ring inset-ring-warning/45 enabled:hover:bg-warning/15",
      )}
    >
      <action.Icon aria-hidden className={cn("size-4 shrink-0 text-dim", live && (paused ? "text-warning" : "text-success"), upNext && "text-info")} />
      <span className="min-w-0 flex-1 text-sm leading-snug">
        <span className="mr-1.5 text-dim tabular-nums">{action.number}</span>
        <span className={cn("font-medium", index < current && "text-muted-foreground")}>{t(`draws.show.actions.${action.id}`)}</span>
      </span>
      {live ? (
        <StatePill tone={paused ? "frozen" : "live"}>{paused ? t("draws.show.frozen") : t("draws.show.running")}</StatePill>
      ) : upNext ? (
        <StatePill tone="next">{t("draws.show.upNext")}</StatePill>
      ) : (
        <PlayIcon aria-hidden className="size-4 shrink-0 text-dim" />
      )}
    </button>
  );
}

// A draw scene's action: its board on the big screen, and into the Lucky Draw's pages. While on screen, where its draw is.
function DrawActionKey({ action, index, controls, state }: ActionKeyProps & { state: LiveState }) {
  const t = useT();
  const { index: current, canRun, runAction } = controls;
  const live = index === current;
  const { board, prizes, stage } = state;
  const prize = prizes.find((item) => item.tier === action.tier)?.displayName ?? "";
  const summary =
    live && board
      ? t("draws.show.drawSummary", { prize, count: twoDigits(board.revealedCount), total: twoDigits(board.cells.length), number: twoDigits(board.number) })
      : live
        ? t("draws.show.noBoard")
        : prize;

  return (
    <button
      type="button"
      aria-current={live ? "true" : undefined}
      disabled={!canRun(action) && !(live && stage.rerollPhase != null)}
      onClick={() => runAction(index)}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-lg bg-primary px-3 py-2 text-left text-primary-foreground shadow-[0_0.375rem_1.25rem_rgb(46_139_245/0.25)] transition-[filter] outline-none",
        "enabled:hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
      )}
    >
      <action.Icon aria-hidden className="size-5 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="truncate text-sm leading-snug font-semibold">
          <span className="mr-1.5 font-normal text-primary-foreground/70 tabular-nums">{action.number}</span>
          {t(`draws.show.actions.${action.id}`)}
        </b>
        <small className="truncate text-xs text-primary-foreground/75 tabular-nums">{summary}</small>
      </span>
      <ArrowRightIcon aria-hidden className="size-5 shrink-0" />
    </button>
  );
}

// What the big screen shows now (section, scene, action) and what comes next, then the keys that move the show along, the
// background's darkness, and whether a screen is connected.
function NowPanel({ controls, darkness, linked }: { controls: Controls; darkness: ReactNode; linked: boolean }) {
  const t = useT();
  const { current, section, next, paused, elapsed, onDraw, rerolling, canBack } = controls;
  const rows = [
    { label: t("draws.show.section"), value: t(`draws.show.sections.${section.id}`) },
    { label: t("draws.show.scene", { number: twoDigits(current.scene) }), value: t(`draws.show.scenes.${SHOW_SCENES[current.scene].id}`) },
    { label: `${t("draws.show.action")} ${current.number}`, value: t(`draws.show.actions.${current.id}`), live: true },
  ];

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-col gap-3 overflow-y-auto p-4")} aria-live="polite">
      <div className="flex items-center justify-between gap-3 px-1">
        <ConsoleLabel label={t("draws.show.nowShowing")} />
        <StatePill tone={paused ? "frozen" : "live"}>{paused ? t("draws.show.frozen") : clock(elapsed)}</StatePill>
      </div>
      <ol className="flex flex-col gap-1.5">
        {rows.map((row) => (
          <li key={row.label} className={cn("flex min-w-0 items-center gap-3 rounded-lg bg-secondary px-3 py-2.5", row.live && (paused ? "bg-warning/10" : "bg-success/10"))}>
            <span className="flex min-w-0 flex-1 flex-col">
              <small className={cn("truncate text-2xs font-medium tracking-wider text-dim uppercase", row.live && (paused ? "text-warning" : "text-success"))}>{row.label}</small>
              <b className="line-clamp-2 text-base leading-snug font-semibold">{row.value}</b>
            </span>
          </li>
        ))}
      </ol>
      <p className="truncate px-1 text-sm text-muted-foreground">
        <span className="text-dim">{t("draws.show.next")}: </span>
        {next ? `${next.number} · ${t(`draws.show.actions.${next.id}`)}` : t("draws.show.end")}
      </p>
      <Button size="lg" className="h-14 w-full justify-between px-4 text-base font-semibold" disabled={!onDraw && (!next || rerolling)} onClick={controls.goNext}>
        <span className="flex items-center gap-2">
          {onDraw ? <ArrowRightIcon data-icon="inline-start" /> : <SkipForwardIcon data-icon="inline-start" />}
          {onDraw ? t("draws.show.openDraw") : t("draws.show.nextAction")}
        </span>
        <Kbd className="h-6 bg-primary-foreground/15 px-2 text-primary-foreground">Space</Kbd>
      </Button>
      <div className="grid grid-cols-3 gap-2">
        <PanelKey label={t("draws.show.back")} keyName="PgUp" disabled={!canBack} onClick={controls.back}>
          <SkipBackIcon />
        </PanelKey>
        <PanelKey label={t("draws.show.replay")} keyName="R" disabled={rerolling && !onDraw} onClick={controls.replay}>
          <RotateCcwIcon />
        </PanelKey>
        <PanelKey label={paused ? t("draws.show.resume") : t("draws.show.freeze")} keyName="P" pressed={paused} disabled={onDraw} onClick={controls.freeze}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </PanelKey>
      </div>
      <div className="mt-auto flex flex-col gap-2 border-t pt-3">
        <ConsoleLabel label={t("draws.show.background")} className="px-1" />
        {darkness}
      </div>
      <div role="status" className="flex shrink-0 items-center gap-3 rounded-lg bg-secondary px-3 py-2.5">
        <MonitorIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{linked ? t("draws.show.screenLinked") : t("draws.show.screenNotLinked")}</span>
        <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", linked ? "bg-success ring-4 ring-success/20" : "bg-dim ring-4 ring-dim/20")} />
      </div>
    </section>
  );
}

type PanelKeyProps = { label: string; keyName: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode };

// A small key of the side panel: its icon and name, and its keyboard key.
function PanelKey({ label, keyName, pressed, disabled, onClick, children }: PanelKeyProps) {
  return (
    <Button
      variant="outline"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-auto min-w-0 flex-col gap-1 px-1 py-2.5 text-sm normal-case [&_svg]:size-5",
        pressed && "bg-warning-subtle text-warning inset-ring inset-ring-warning/50 hover:bg-warning-subtle hover:text-warning",
      )}
    >
      {children}
      <span className="max-w-full truncate">{label}</span>
      <Kbd className="h-5 px-1.5 text-2xs">{keyName}</Kbd>
    </Button>
  );
}
