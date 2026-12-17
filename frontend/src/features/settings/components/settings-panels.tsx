"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ConsoleCell, ConsoleRow } from "@/components/console/console-panel";
import { QueryBoundary } from "@/components/data-display/query-boundary";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { Stepper } from "@/components/forms/stepper";
import { ToggleSwitch } from "@/components/forms/toggle-switch";
import { Input } from "@/components/ui/input";
import { useSettings } from "@/features/settings/api/get-settings";
import { SETTINGS_LIMITS, updateSettingsInputSchema, useUpdateSettings, type UpdateSettingsInput } from "@/features/settings/api/update-settings";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";
import { BACKGROUND_COLORS, NAME_STYLES, type DrawSettings } from "@/types/api";

import { DarknessStepper } from "./darkness-stepper";

type Change = (patch: UpdateSettingsInput) => void;

type SettingsCellProps = {
  number: string;
  label: string;
  title: string;
  className?: string;
  // How the rows sit in the cell: a column (the Settings page) by default.
  bodyClassName?: string;
  rows: (values: DrawSettings, change: Change) => ReactNode;
};

// A cell of settings: the saved values once loaded, and every change applied at once (the screen follows through the live state).
function SettingsCell({ number, label, title, className, bodyClassName, rows }: SettingsCellProps) {
  const settings = useSettings();
  const update = useUpdateSettings({ onError: (error) => toast.error(getErrorMessage(error)) });
  const change: Change = (patch) => update.mutate(patch);

  return (
    <ConsoleCell label={label} number={number} title={title} className={className}>
      <QueryBoundary query={settings}>
        {(values) => <div className={cn("flex min-h-0 flex-1 flex-col justify-evenly gap-3", bodyClassName)}>{rows(values, change)}</div>}
      </QueryBoundary>
    </ConsoleCell>
  );
}

type PanelProps = {
  number: string;
  className?: string;
  bodyClassName?: string;
};

// How a winner's name comes in on a card, and how long after the code stops ("Style and timing"): the Lucky Draw's Settings.
export function NameSettingsPanel({ number, className, bodyClassName }: PanelProps) {
  const t = useT();

  return (
    <SettingsCell
      number={number}
      label={t("settings.nameLabel")}
      title={t("settings.nameTitle")}
      className={className}
      bodyClassName={bodyClassName}
      rows={(values, change) => (
        <>
          <SegmentedControl
            label={t("settings.nameStyle")}
            className="grid grid-cols-3 [&>*]:h-14 [&>*:last-child]:col-span-2"
            value={values.nameStyle}
            options={NAME_STYLES.map((style) => ({ value: style, label: t(`settings.nameStyles.${style}`) }))}
            onChange={(nameStyle) => change({ nameStyle })}
          />
          <ConsoleRow label={t("settings.nameDelaySeconds")}>
            <Stepper
              label={t("settings.nameDelaySeconds")}
              value={values.nameDelaySeconds}
              min={SETTINGS_LIMITS.nameDelaySeconds[0]}
              max={SETTINGS_LIMITS.nameDelaySeconds[1]}
              unit={t("settings.secondsUnit")}
              onChange={(nameDelaySeconds) => change({ nameDelaySeconds })}
            />
          </ConsoleRow>
        </>
      )}
    />
  );
}

// The board the prize is drawn on: cards per board, firing speed, no repeats, the number range ("Draw"): the Lucky Draw's Settings.
export function DrawSettingsPanel({ number, className, bodyClassName }: PanelProps) {
  const t = useT();

  return (
    <SettingsCell
      number={number}
      label={t("settings.drawLabel")}
      title={t("settings.drawTitle")}
      className={className}
      bodyClassName={bodyClassName}
      rows={(values, change) => (
        <>
          <ConsoleRow label={t("settings.winnersPerBoard")}>
            <Stepper
              label={t("settings.winnersPerBoard")}
              value={values.winnersPerBoard}
              min={SETTINGS_LIMITS.winnersPerBoard[0]}
              max={SETTINGS_LIMITS.winnersPerBoard[1]}
              unit={t("settings.cardsUnit")}
              onChange={(winnersPerBoard) => change({ winnersPerBoard })}
            />
          </ConsoleRow>
          <ConsoleRow label={t("settings.firePerSecond")}>
            <Stepper
              label={t("settings.firePerSecond")}
              value={values.firePerSecond}
              min={SETTINGS_LIMITS.firePerSecond[0]}
              max={SETTINGS_LIMITS.firePerSecond[1]}
              unit={t("settings.perSecondUnit")}
              onChange={(firePerSecond) => change({ firePerSecond })}
            />
          </ConsoleRow>
          <ConsoleRow label={t("settings.noRepeat")}>
            <ToggleSwitch label={t("settings.noRepeat")} checked={values.noRepeat} onChange={(noRepeat) => change({ noRepeat })} />
          </ConsoleRow>
          <ConsoleRow label={t("settings.numberRange")}>
            <NumberRange key={`${values.minNumber}-${values.maxNumber}`} min={values.minNumber} max={values.maxNumber} onChange={change} />
          </ConsoleRow>
        </>
      )}
    />
  );
}

// The big screen's background: its colour and how dark it is (a value, or one of the presets). The programme's Settings.
export function ScreenSettingsPanel({ number, className, bodyClassName, presets }: PanelProps & { presets: ReactNode }) {
  const t = useT();

  return (
    <SettingsCell
      number={number}
      label={t("settings.screenLabel")}
      title={t("settings.screenTitle")}
      className={className}
      bodyClassName={bodyClassName}
      rows={(values, change) => (
        <>
          <ConsoleRow label={t("settings.backgroundColor")}>
            <SegmentedControl
              label={t("settings.backgroundColor")}
              value={values.backgroundColor}
              options={BACKGROUND_COLORS.map((color) => ({ value: color, label: t(`settings.backgroundColors.${color}`) }))}
              onChange={(backgroundColor) => change({ backgroundColor })}
            />
          </ConsoleRow>
          <ConsoleRow label={t("settings.darknessPercent")}>
            <DarknessStepper />
          </ConsoleRow>
          {presets}
        </>
      )}
    />
  );
}

// Sound and fireworks on the big screen. The programme's Settings.
export function EffectsSettingsPanel({ number, className, bodyClassName }: PanelProps) {
  const t = useT();

  return (
    <SettingsCell
      number={number}
      label={t("settings.effectsLabel")}
      title={t("settings.effectsTitle")}
      className={className}
      bodyClassName={bodyClassName}
      rows={(values, change) => (
        <>
          <ConsoleRow label={t("settings.sound")}>
            <ToggleSwitch label={t("settings.sound")} checked={values.sound} onChange={(sound) => change({ sound })} />
          </ConsoleRow>
          <ConsoleRow label={t("settings.fireworks")}>
            <ToggleSwitch label={t("settings.fireworks")} checked={values.fireworks} onChange={(fireworks) => change({ fireworks })} />
          </ConsoleRow>
        </>
      )}
    />
  );
}

// The numbers drawn while the participant list is empty: two fields, saved as a pair on Enter or when leaving them.
function NumberRange({ min, max, onChange }: { min: number; max: number; onChange: Change }) {
  const t = useT();
  const [values, setValues] = useState({ minNumber: String(min), maxNumber: String(max) });

  const commit = () => {
    const parsed = updateSettingsInputSchema.safeParse({ minNumber: Number(values.minNumber), maxNumber: Number(values.maxNumber) });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message);
      setValues({ minNumber: String(min), maxNumber: String(max) });
      return;
    }
    if (parsed.data.minNumber !== min || parsed.data.maxNumber !== max) onChange(parsed.data);
  };

  const field = (key: keyof typeof values) => (
    <Input
      type="number"
      inputMode="numeric"
      aria-label={t(`settings.${key}`)}
      value={values[key]}
      onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && commit()}
      className="h-11 w-24 tabular-nums"
    />
  );

  return (
    <div className="flex shrink-0 items-center gap-2 text-dim">
      {field("minNumber")}–{field("maxNumber")}
    </div>
  );
}
