"use client";

import { type ReactNode, useState } from "react";
import { ArrowRightIcon, ChevronDownIcon, ChevronUpIcon, LayoutGridIcon, MonitorIcon, PauseIcon, PlayIcon } from "lucide-react";

import { ConsoleLabel, ConsoleNote, consoleCard } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { DRAW_SCENE, SCENE_NOTES, SHOW_ACTIONS, SHOW_SCENES, type ShowScene } from "@/features/draws/components/control/show-script";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import { useShowControls } from "@/features/draws/hooks/use-show-controls";
import type { LiveState } from "@/features/draws/types";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type ShowPadProps = {
  // The darkness presets of the background (from the settings, composed by the page).
  darkness: ReactNode;
};

type Controls = ReturnType<typeof useShowControls>;

// The Scenes page, as on the design's Control 11: what is on screen along the top, the scenes on the left, the actions of the
// scene on screen in the middle (Scene 04: the way into the draw page), the background, the shortcuts and Freeze / Back / Replay
// on the right, and the screen's own line under them.
export function ShowPad({ darkness }: ShowPadProps) {
  return <RequireLiveState>{(state) => <Pad state={state} darkness={darkness} />}</RequireLiveState>;
}

function Pad({ state, darkness }: { state: LiveState } & ShowPadProps) {
  const controls = useShowControls(state);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,0.9fr)] grid-rows-[auto_minmax(0,1fr)] gap-3">
      <StatsBar controls={controls} className="col-span-2" />
      <SceneList controls={controls} />
      <ActionList controls={controls} state={state} />
      <div className="col-start-3 row-span-2 row-start-1 flex min-h-0 flex-col gap-3">
        <SidePanel controls={controls} darkness={darkness} />
        <ScreenLine controls={controls} linked={state.displaysConnected > 0} />
      </div>
    </div>
  );
}

const clock = (seconds: number) => `${twoDigits(Math.floor(seconds / 60))}:${twoDigits(seconds % 60)}`;

// Scene, action, time and what comes next, each on a tile.
function StatsBar({ controls, className }: { controls: Controls; className?: string }) {
  const t = useT();
  const { current, next, paused, elapsed } = controls;
  const stats = [
    { label: t("draws.show.scene", { number: twoDigits(current.scene) }), value: t(`draws.show.scenes.${SHOW_SCENES[current.scene].cue}`) },
    { label: t("draws.show.actionNumber", { number: current.number }), value: t(`draws.show.actions.${current.cue}`) },
    { label: t("draws.show.time"), value: paused ? t("draws.show.frozen") : clock(elapsed), tone: paused ? "text-warning" : "text-success", tight: true },
    { label: next ? t("draws.show.nextNumber", { number: next.number }) : t("draws.show.next"), value: next ? t(`draws.show.actions.${next.cue}`) : t("draws.show.end") },
  ];

  return (
    <section className={cn(consoleCard, "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_auto_minmax(0,1fr)] gap-2 p-3", className)}>
      {stats.map((stat) => (
        <div key={stat.label} className={cn("flex h-16 min-w-0 flex-col justify-center gap-1 rounded-lg bg-secondary px-4", stat.tight && "min-w-28")}>
          <small className="truncate text-2xs font-medium tracking-wider text-dim uppercase">{stat.label}</small>
          <b className={cn("truncate font-medium tabular-nums", stat.tone)}>{stat.value}</b>
        </div>
      ))}
    </section>
  );
}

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

// The five scenes: a click shows the scene, from its first action.
function SceneList({ controls }: { controls: Controls }) {
  const t = useT();
  const { current, paused, rerolling, runScene } = controls;

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-col gap-3 p-4")}>
      <ConsoleLabel label={t("draws.show.sceneList")} number={t("draws.show.sceneCount", { count: SHOW_SCENES.length })} className="px-1" />
      <ol className="flex min-h-0 flex-1 flex-col gap-2">
        {SHOW_SCENES.map((scene) => {
          const live = scene.scene === current.scene;
          return (
            <li key={scene.cue} className="flex min-h-0 flex-1">
              <button
                type="button"
                aria-current={live ? "true" : undefined}
                disabled={rerolling && scene.scene !== DRAW_SCENE}
                onClick={() => runScene(scene.scene)}
                className={cn(
                  "group flex min-h-0 w-full items-center gap-4 rounded-lg bg-secondary px-4 text-left text-muted-foreground transition-colors outline-none",
                  "enabled:hover:bg-accent enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
                  live && "bg-primary-subtle inset-ring inset-ring-primary/45 enabled:hover:bg-primary-subtle",
                )}
              >
                <SceneArt art={scene.art} className="size-12" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <small className={cn("truncate text-xs text-dim", live && "text-info")}>{t("draws.show.scene", { number: twoDigits(scene.scene) })}</small>
                  <b className="truncate text-lg font-medium text-foreground">{t(`draws.show.scenes.${scene.cue}`)}</b>
                </span>
                {live ? (
                  <StatePill tone={paused ? "frozen" : "live"}>{paused ? t("draws.show.frozen") : t("draws.show.onScreen")}</StatePill>
                ) : (
                  <PlayIcon className="size-5 shrink-0 text-dim group-enabled:group-hover:text-foreground" />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// The actions of the scene on screen: the one running, the one next, those done. Scene 04 adds the card into the draw page.
function ActionList({ controls, state }: { controls: Controls; state: LiveState }) {
  const t = useT();
  const { index, current, paused, rerolling, run } = controls;
  const note = SCENE_NOTES.find((cue) => cue === SHOW_SCENES[current.scene].cue);
  const actions = SHOW_ACTIONS.map((action, i) => ({ action, i })).filter(({ action }) => action.scene === current.scene);

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-col gap-3 p-4")}>
      <ConsoleLabel label={t("draws.show.actionList")} number={t("draws.show.scene", { number: twoDigits(current.scene) })} className="px-1" />
      <ol className="flex shrink-0 flex-col gap-2">
        {actions.map(({ action, i }) => {
          const live = i === index;
          const upNext = i === index + 1;
          return (
            <li key={action.cue}>
              <button
                type="button"
                aria-current={live ? "true" : undefined}
                disabled={rerolling && action.scene !== DRAW_SCENE}
                onClick={() => run(i)}
                className={cn(
                  "flex min-h-20 w-full items-center gap-4 rounded-lg bg-secondary px-4 py-3 text-left transition-colors outline-none",
                  "enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
                  live && !paused && "bg-success/7 inset-ring inset-ring-success/40 enabled:hover:bg-success/10",
                  live && paused && "bg-warning/7 inset-ring inset-ring-warning/45 enabled:hover:bg-warning/10",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-muted-foreground",
                    live && (paused ? "bg-warning-subtle text-warning" : "bg-success-subtle text-success"),
                    upNext && "bg-primary/20 text-info",
                  )}
                >
                  <action.Icon className="size-5" />
                </span>
                <b className={cn("min-w-0 flex-1 text-lg leading-snug font-medium", i < index && "text-muted-foreground")}>
                  <span className="mr-2 text-sm font-normal text-dim tabular-nums">{action.number}</span>
                  {t(`draws.show.actions.${action.cue}`)}
                </b>
                {live && <StatePill tone={paused ? "frozen" : "live"}>{paused ? t("draws.show.frozen") : t("draws.show.running")}</StatePill>}
                {upNext && <StatePill tone="next">{t("draws.show.upNext")}</StatePill>}
              </button>
            </li>
          );
        })}
      </ol>
      {current.scene === DRAW_SCENE ? (
        <DrawCard state={state} onOpen={controls.openDraw} />
      ) : (
        note && <ConsoleNote className="mt-auto px-1 text-sm">{t(`draws.show.notes.${note}`)}</ConsoleNote>
      )}
    </section>
  );
}

// Scene 04's one way in: a big card that opens the draw page, with where the draw is.
function DrawCard({ state, onOpen }: { state: LiveState; onOpen: () => void }) {
  const t = useT();
  const { board, stage, prizes } = state;
  const prize = prizes.find((item) => item.tier === stage.prizeTier)?.displayName ?? "";
  const summary = board
    ? t("draws.show.drawSummary", { prize, count: twoDigits(board.revealedCount), total: twoDigits(board.cells.length), number: twoDigits(board.number) })
    : t("draws.show.noBoard");

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgb(46_139_245/0.22),transparent_70%)] bg-secondary p-6 text-center inset-ring inset-ring-primary/35 transition-colors outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span aria-hidden className="brand-tile flex size-20 shrink-0 items-center justify-center rounded-2xl text-white">
        <LayoutGridIcon className="size-10" strokeWidth={2} />
      </span>
      <b className="text-2xl font-semibold tracking-tight">{t("draws.show.drawPage")}</b>
      <span className="max-w-full truncate text-muted-foreground tabular-nums">{summary}</span>
      <span className="mt-1 inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground shadow-[0_0.375rem_1.25rem_rgb(46_139_245/0.3)]">
        {t("draws.show.openDrawPage")}
        <ArrowRightIcon className="size-4" />
      </span>
    </button>
  );
}

// A part of the side panel whose header folds it away.
function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const Chevron = open ? ChevronUpIcon : ChevronDownIcon;

  return (
    <div className="shrink-0 border-b">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-14 w-full items-center gap-2 text-left text-sm font-medium tracking-wide text-muted-foreground uppercase outline-none focus-visible:outline-2 focus-visible:outline-primary"
      >
        {title}
        <Chevron className="ml-auto size-4" />
      </button>
      {open && <div className="pb-5">{children}</div>}
    </div>
  );
}

// The background's darkness, the shortcuts, then Freeze, Back and Replay.
function SidePanel({ controls, darkness }: { controls: Controls } & ShowPadProps) {
  const t = useT();
  const { paused, onDraw, rerolling, freeze, back, replay, canBack } = controls;
  const keys = [
    { keys: "0 – 4", text: t("draws.show.keys.scenes") },
    { keys: "Space · PgDn", text: t("draws.show.keys.next") },
    { keys: "PgUp", text: t("draws.show.keys.back") },
    { keys: "R", text: t("draws.show.keys.replay") },
    { keys: "P", text: t("draws.show.keys.freeze") },
  ];

  return (
    <section className={cn(consoleCard, "flex min-h-0 flex-1 flex-col overflow-hidden px-5 pb-5")}>
      <Section title={t("draws.show.background")}>{darkness}</Section>
      <Section title={t("draws.show.shortcuts")}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 text-sm text-muted-foreground">
          {keys.map((key) => (
            <div key={key.keys} className="contents">
              <dt>
                <Kbd className="h-6 px-2">{key.keys}</Kbd>
              </dt>
              <dd className="min-w-0">{key.text}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <div className="min-h-3 flex-1" />
      <Button
        variant="outline"
        aria-pressed={paused}
        disabled={onDraw}
        onClick={freeze}
        className={cn("mb-3 h-14 w-full text-base", paused && "bg-warning-subtle text-warning inset-ring inset-ring-warning/50 hover:bg-warning-subtle hover:text-warning")}
      >
        {paused ? <PlayIcon data-icon="inline-start" /> : <PauseIcon data-icon="inline-start" />}
        {paused ? t("draws.show.resume") : t("draws.show.freeze")}
      </Button>
      <div className="grid shrink-0 grid-cols-2 gap-3">
        <Button variant="outline" disabled={!canBack} onClick={back} className="h-14 text-base">
          {t("draws.show.back")}
        </Button>
        <Button disabled={rerolling && !onDraw} onClick={replay} className="h-14 text-base font-semibold">
          {t("draws.show.replay")}
        </Button>
      </div>
    </section>
  );
}

// What the big screen is showing, and whether one is connected.
function ScreenLine({ controls, linked }: { controls: Controls; linked: boolean }) {
  const t = useT();
  const { current, paused, elapsed } = controls;

  return (
    <section
      role="status"
      aria-live="polite"
      className={cn(consoleCard, "flex shrink-0 items-center gap-4 border-[#3b4e77] bg-[linear-gradient(110deg,#26324a_0%,#23304b_55%,#2a3a5e_100%)] px-5 py-4")}
    >
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-foreground/6 text-muted-foreground">
        <MonitorIcon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="line-clamp-2 text-base leading-snug font-semibold">{t("draws.show.screenNow", { number: current.number, action: t(`draws.show.actions.${current.cue}`) })}</b>
        <span className="truncate text-sm text-muted-foreground tabular-nums">
          {linked ? t("draws.show.screenLinked") : t("draws.show.screenNotLinked")} · {paused ? t("draws.show.frozen") : clock(elapsed)}
        </span>
      </span>
      <span aria-hidden className={cn("size-3 shrink-0 rounded-full", linked ? "bg-success ring-4 ring-success/20" : "bg-dim ring-4 ring-dim/20")} />
    </section>
  );
}
