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
import { NAME_STYLES, type DrawSettings } from "@/types/api";

import { DarknessStepper } from "./darkness-stepper";

type Change = (patch: UpdateSettingsInput) => void;

// The settings, in three cells of the second column of the Settings page: the draw, the names, the screen. Every change
// applies at once (the screen follows through the live state).
export function SettingsPanels() {
  const t = useT();
  const settings = useSettings();
  const update = useUpdateSettings({ onError: (error) => toast.error(getErrorMessage(error)) });
  const change: Change = (patch) => update.mutate(patch);

  const cell = (number: string, label: string, title: string, rowStart: string, rows: (values: DrawSettings) => ReactNode) => (
    <ConsoleCell label={label} number={number} title={title} className={`col-start-2 ${rowStart}`}>
      <QueryBoundary query={settings}>{(values) => <div className="flex min-h-0 flex-1 flex-col justify-evenly gap-3">{rows(values)}</div>}</QueryBoundary>
    </ConsoleCell>
  );

  return (
    <>
      {cell("02", t("settings.drawLabel"), t("settings.drawTitle"), "row-start-1", (values) => (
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
      ))}
      {cell("03", t("settings.nameLabel"), t("settings.nameTitle"), "row-start-2", (values) => (
        <>
          <SegmentedControl
            label={t("settings.nameStyle")}
            className="grid grid-cols-3 [&>*:last-child]:col-span-2"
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
      ))}
      {cell("04", t("settings.screenLabel"), t("settings.screenTitle"), "row-start-3", (values) => (
        <>
          <ConsoleRow label={t("settings.darknessPercent")}>
            <DarknessStepper />
          </ConsoleRow>
          <ConsoleRow label={t("settings.soundFireworks")}>
            <div className="flex gap-3">
              <ToggleSwitch label={t("settings.sound")} checked={values.sound} onChange={(sound) => change({ sound })} />
              <ToggleSwitch label={t("settings.fireworks")} checked={values.fireworks} onChange={(fireworks) => change({ fireworks })} />
            </div>
          </ConsoleRow>
        </>
      ))}
    </>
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
