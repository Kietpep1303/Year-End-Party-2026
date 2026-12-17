"use client";

import { useState } from "react";
import { ArrowDownToLineIcon, ArrowUpToLineIcon, CrosshairIcon, Grid2x2PlusIcon, RotateCcwIcon } from "lucide-react";

import { ConsoleKey } from "@/components/console/console-key";
import { ConsoleKeyGroup } from "@/components/console/console-key-group";
import { ConsoleCell, ConsoleGrid, ConsoleNote, ConsoleRow, ConsoleStatus } from "@/components/console/console-panel";
import { QueryBoundary } from "@/components/data-display/query-boundary";
import { TierSwatch } from "@/components/data-display/tier-swatch";
import { Stepper } from "@/components/forms/stepper";
import { ToggleSwitch } from "@/components/forms/toggle-switch";
import { PRIZE_TIERS } from "@/types/api";

import { Panel, Row } from "./demo-parts";

export function ConsolePanelDemo() {
  return (
    <ConsoleGrid className="h-80 grid-cols-3">
      <ConsoleCell label="Display" number="04" title="Projector screen">
        <div className="flex flex-1 flex-col justify-evenly gap-3">
          <ConsoleRow label="Background darkness">
            <span className="tabular-nums">22%</span>
          </ConsoleRow>
          <ConsoleRow label="Sound">
            <span>On</span>
          </ConsoleRow>
        </div>
      </ConsoleCell>
      <ConsoleCell label="Notes" number="05" title="Tones">
        <ConsoleNote>Enter or leave a field to save</ConsoleNote>
        <ConsoleNote tone="warning">Unsaved changes</ConsoleNote>
        <ConsoleNote tone="success">Saved · the screen is updated</ConsoleNote>
      </ConsoleCell>
      <ConsoleStatus
        label="Status"
        number="Ready"
        value="12"
        caption="/ 50 cards · board 01"
        rows={[
          { label: "Prize", value: "Urbox Vouchers" },
          { label: "Latest", value: "1 042 · Nguyễn Văn A" },
        ]}
      />
    </ConsoleGrid>
  );
}

export function ConsoleKeyDemo() {
  const [holding, setHolding] = useState(false);
  const [on, setOn] = useState(true);
  return (
    <ConsoleGrid className="h-96 grid-cols-5 grid-rows-2">
      <ConsoleKey
        tone="fire"
        active={holding}
        label="Fire · Space"
        number="01"
        art={<CrosshairIcon strokeWidth={1.5} />}
        title={holding ? "Firing" : "Hold to Fire"}
        sub="Tap = 1 card · hold = 5 a second"
        className="col-span-2 row-span-2"
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
      />
      <ConsoleKey label="Board" number="06" art={<Grid2x2PlusIcon strokeWidth={1.5} />} title="Pressed" sub="Click to toggle" pressed={on} onClick={() => setOn(!on)} />
      <ConsoleKey tone="armed" label="Results" number="07" art={<RotateCcwIcon strokeWidth={1.5} />} title="Press Again" sub="Armed, waiting to confirm" />
      <ConsoleKey label="Prize" number="★" art={<TierSwatch tier="Special" className="mt-2 h-7 w-full" />} title="Special Prize" sub="With a swatch" />
      <ConsoleKey label="Board" number="08" art={<Grid2x2PlusIcon strokeWidth={1.5} />} title="Disabled" sub="Nothing to do" disabled />
      {/* Two keys without art, stacked in one cell (New Board Out / In) */}
      <ConsoleGrid className="min-w-0 grid-rows-2">
        <ConsoleKey label="New Board · Out" number="06" title="New Board Out" sub="Board 01 goes away" className="pt-10 pb-4" />
        <ConsoleKey label="New Board · In" number="06" title="New Board In" sub="Board 02 comes in" className="pt-10 pb-4" />
      </ConsoleGrid>
    </ConsoleGrid>
  );
}

export function StepperDemo() {
  const [cards, setCards] = useState(50);
  const [darkness, setDarkness] = useState(20);
  return (
    <Panel>
      <Row label="30–50, at max">
        <Stepper label="Cards per board" value={cards} min={30} max={50} unit="cards" onChange={setCards} />
      </Row>
      <Row label="step 5, %">
        <Stepper label="Darkness" value={darkness} min={0} max={60} step={5} unit="%" onChange={setDarkness} />
      </Row>
    </Panel>
  );
}

export function ToggleSwitchDemo() {
  const [sound, setSound] = useState(true);
  const [fireworks, setFireworks] = useState(false);
  return (
    <Panel>
      <Row label="On">
        <ToggleSwitch label="Sound" checked={sound} onChange={setSound} />
      </Row>
      <Row label="Off">
        <ToggleSwitch label="Fireworks" checked={fireworks} onChange={setFireworks} />
      </Row>
      <Row label="Disabled">
        <ToggleSwitch label="Disabled" checked onChange={() => {}} disabled />
      </Row>
    </Panel>
  );
}

export function TierSwatchDemo() {
  return (
    <Panel>
      {PRIZE_TIERS.map((tier) => (
        <Row key={tier} label={tier}>
          <TierSwatch tier={tier} className="h-3 w-48" />
        </Row>
      ))}
    </Panel>
  );
}

export function QueryBoundaryDemo() {
  return (
    <ConsoleGrid className="h-64 grid-cols-3">
      <ConsoleCell label="Loading" number="01">
        <QueryBoundary query={{ data: undefined, isError: false, error: null }}>{() => null}</QueryBoundary>
      </ConsoleCell>
      <ConsoleCell label="Error" number="02">
        <QueryBoundary query={{ data: undefined, isError: true, error: new Error("The server could not be reached.") }}>{() => null}</QueryBoundary>
      </ConsoleCell>
      <ConsoleCell label="Loaded" number="03">
        <QueryBoundary query={{ data: "Ready", isError: false, error: null }}>{(data) => <p className="text-xl font-semibold">{data}</p>}</QueryBoundary>
      </ConsoleCell>
    </ConsoleGrid>
  );
}

export function ConsoleKeyGroupDemo() {
  const [header, setHeader] = useState(true);
  return (
    <ConsoleGrid className="h-80 grid-cols-3">
      <ConsoleKeyGroup
        label="Header · H"
        number="02"
        keys={[
          { title: "In", sub: "Lucky Draw slides in", icon: <ArrowDownToLineIcon />, pressed: header, onClick: () => setHeader(true) },
          { title: "Out", sub: "Lucky Draw slides out", icon: <ArrowUpToLineIcon />, pressed: !header, onClick: () => setHeader(false) },
        ]}
      />
      <ConsoleKeyGroup
        label="New Board"
        number="04"
        keys={[
          { title: "In", sub: "Show board 02's page", icon: <Grid2x2PlusIcon />, onClick: () => {} },
          { title: "Out", sub: "No board yet", icon: <ArrowUpToLineIcon />, disabled: true, onClick: () => {} },
        ]}
      />
    </ConsoleGrid>
  );
}
