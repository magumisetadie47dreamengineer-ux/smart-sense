"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addSediment,
  commandFlush,
  createPlant,
  detectionHits,
  formatClock,
  isClogged,
  mutateCell,
  plantHealth,
  recoveryPct,
  TARGET,
  tickPlant,
  type Cell,
  type CellId,
  type Rig,
  type Sample,
} from "@/lib/smart-sense";
import { cn } from "@/lib/utils";

function lampFor(cell: Cell) {
  if (cell.flushing > 0) return "ss-lamp on-watch";
  if (isClogged(cell)) return "ss-lamp on-bad";
  return "ss-lamp on-ok";
}

function Spark({ samples, keyName }: { samples: Sample[]; keyName: keyof Sample }) {
  const path = useMemo(() => {
    if (samples.length < 2) return "";
    const max = Math.max(...samples.map((s) => Math.abs(s[keyName])), 1);
    return samples
      .map((sample, index) => {
        const x = (index / (samples.length - 1)) * 140;
        const y = 28 - (Math.abs(sample[keyName]) / max) * 22;
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  }, [samples, keyName]);

  return (
    <svg viewBox="0 0 140 32" className="h-8 w-full">
      <path d={path} fill="none" stroke="#2a241c" strokeWidth="1.4" />
    </svg>
  );
}

function Screws() {
  return (
    <>
      <span className="ss-screw absolute left-2 top-2" />
      <span className="ss-screw absolute right-2 top-2" />
      <span className="ss-screw absolute bottom-2 left-2" />
      <span className="ss-screw absolute bottom-2 right-2" />
    </>
  );
}

export function SmartSenseConsole() {
  const [rig, setRig] = useState<Rig>(() => createPlant());
  const [selected, setSelected] = useState<CellId>("A1");
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setRig((current) => tickPlant(current)), 400);
    return () => window.clearInterval(id);
  }, [running]);

  const cell = rig.cells.find((item) => item.id === selected) ?? rig.cells[0];
  const health = plantHealth(rig);
  const accuracy = detectionHits(rig);

  function update(next: Rig) {
    setRig(next);
  }

  return (
    <div className="ss-shell px-3 py-4 md:px-6 md:py-6">
      <div className="mx-auto max-w-6xl">
        <header className="ss-plate relative px-6 py-4 pr-28">
          <Screws />
          <p className="text-[11px] text-[#6b574c]">
            NUST · civil / SUDS lab · Smart-Sense CCS for permeable roadways
          </p>
          <h1 className="mt-1 font-serif text-[1.7rem] leading-none text-[#1c1410] md:text-[2.05rem]">
            Smart-Sense
            <span className="ml-2 font-sans text-lg font-normal text-[#6b574c]">clogging control</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-5 text-[#5a4a3e]">
            Moisture and pore-pressure on a PICP slab, ESP32 threshold, then a local air pulse under
            the clogged bay — not a sweep of the whole carriageway.
          </p>
          <div className="absolute right-8 top-5 w-20 rotate-6 border-2 border-[#c23c22] px-1 py-1 text-center text-[10px] font-bold uppercase leading-tight text-[#c23c22]">
            Rev C
            <br />
            Lab
          </div>
        </header>

        <ol className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#5a4a3e]">
          {["1 Prototype", "2 Baseline I", "3 Sediment", "4 Threshold", "5 Air flush", "6 Recover"].map((phase) => (
            <li key={phase} className="ss-plate px-2 py-1">
              {phase}
            </li>
          ))}
        </ol>

        <div className="mt-3 ss-plate relative flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3">
          <Screws />
          <Reading label="mean I" value={`${health.meanI.toFixed(0)} mm/h`} />
          <Reading label="target" value={`${health.target} mm/h`} />
          <Reading label="clogged bays" value={String(health.clogged)} hot={health.clogged > 0} />
          <Reading label="detection" value={`${accuracy.toFixed(0)}%`} />
          <Reading label="energy" value={`${rig.energyWh.toFixed(2)} Wh`} />
          <Reading label="flushes" value={String(rig.flushes)} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className={cn("ss-lamp", running ? "on-ok" : "off")} />
            <span className="text-xs text-[#6b574c]">{rig.compressor ? "compressor" : "idle"}</span>
            <button type="button" className="ss-key" onClick={() => setRunning((value) => !value)}>
              {running ? "Live" : "Hold"}
            </button>
            <button
              type="button"
              className={cn("ss-key", !rig.plantAuto && "primary")}
              onClick={() => update({ ...rig, plantAuto: !rig.plantAuto })}
            >
              {rig.plantAuto ? "Auto" : "Manual"}
            </button>
          </div>
        </div>

        <div className="mt-3 grid items-start gap-3 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="ss-plate ss-paper relative p-4 pt-5">
            <Screws />
            <div className="mb-1 flex items-end justify-between gap-3 px-2">
              <h2 className="font-serif text-xl">Specimen 01 · 1.2 m square</h2>
              <label className="flex items-center gap-2 text-xs text-[#5a4a3e]">
                rainfall
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={1}
                  value={rig.rainfall}
                  onChange={(event) => update({ ...rig, rainfall: Number(event.target.value) })}
                />
                <span className="w-14 font-mono">{rig.rainfall.toFixed(0)} mm/h</span>
              </label>
            </div>
            <Specimen cells={rig.cells} selected={selected} onSelect={setSelected} rainfall={rig.rainfall} />
            <ul className="mt-2 space-y-1 px-1 text-sm">
              {rig.cells.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.id)}
                    className={cn(
                      "flex w-full items-baseline gap-3 border-b border-[#d7ccb6] px-1 py-1.5 text-left",
                      selected === item.id && "bg-[#efe4c8]",
                    )}
                  >
                    <span className={lampFor(item)} />
                    <span className="w-8 font-mono text-xs">{item.id}</span>
                    <span className="flex-1">{item.name}</span>
                    <span className="text-[#6b574c]">{item.sediment.toFixed(0)} g/m²</span>
                    <span className="w-16 text-right font-mono">{item.infiltration.toFixed(0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="ss-plate relative p-4 pt-5">
            <Screws />
            <p className="text-xs text-[#6b574c]">
              Cell {cell.id} · moisture + pressure → ESP32 → solenoid
            </p>
            <div className="flex items-end justify-between gap-2">
              <h2 className="font-serif text-2xl leading-none">{cell.name}</h2>
              <span className="flex items-center gap-2 text-sm">
                <span className={lampFor(cell)} />
                {cell.flushing > 0 ? "air pulse" : isClogged(cell) ? "below 90 mm/h" : "passing"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <FaceMeter label="I mm/h" value={cell.infiltration.toFixed(0)} />
              <FaceMeter label="θ moist %" value={cell.moisture.toFixed(0)} />
              <FaceMeter label="P kPa" value={cell.pressure.toFixed(1)} />
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <Bar label="sediment" value={(cell.sediment / 700) * 100} hint={`${cell.sediment.toFixed(0)} g/m²`} />
              <Bar label="ponding" value={(cell.ponding / 25) * 100} hint={`${cell.ponding.toFixed(1)} mm`} />
              <Bar
                label="vs baseline 320"
                value={(cell.infiltration / 320) * 100}
                hint={`${((cell.infiltration / 320) * 100).toFixed(0)}%`}
              />
            </dl>

            <p className="mt-3 text-sm leading-5 text-[#5a4a3e]">
              Trigger is θ &gt; 36% and P &gt; 3.8 kPa while I &lt; {TARGET} mm/h. Last recovery on this bay{" "}
              <b>{recoveryPct(cell).toFixed(0)}%</b> of the lost infiltration.
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#d7ccb6] pt-3">
              <Trace title="I" samples={cell.history} keyName="inf" />
              <Trace title="moisture" samples={cell.history} keyName="moist" />
              <Trace title="pressure" samples={cell.history} keyName="press" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="ss-key danger" onClick={() => update(addSediment(rig, cell.id))}>
                Load sediment
              </button>
              <button type="button" className="ss-key primary" onClick={() => update(commandFlush(rig, cell.id))}>
                Open solenoid
              </button>
              <button
                type="button"
                className="ss-key"
                onClick={() =>
                  update(mutateCell(rig, cell.id, { auto: !cell.auto }, `${cell.id} auto ${cell.auto ? "off" : "on"}`))
                }
              >
                Bay auto {cell.auto ? "on" : "off"}
              </button>
              <button
                type="button"
                className="ss-key"
                onClick={() =>
                  update(
                    mutateCell(
                      rig,
                      cell.id,
                      { sediment: 12, ponding: 0, lastClogged: 0, lastRecovered: 0 },
                      `${cell.id} reset to clean`,
                    ),
                  )
                }
              >
                Reset bay
              </button>
            </div>
          </section>
        </div>

        <section className="ss-plate relative mt-3 p-4 pt-5">
          <Screws />
          <h2 className="font-serif text-xl">Lab book</h2>
          <ul className="ss-log mt-2 max-h-52 overflow-auto px-2 py-1 text-[13px] leading-[22px]">
            {rig.events.map((event) => (
              <li key={event.id} className="flex gap-3">
                <span className="w-12 font-mono text-[#6b574c]">{formatClock(event.t)}</span>
                <span
                  className={cn(
                    "w-12",
                    event.level === "alarm" ? "text-[#c23c22]" : event.level === "warn" ? "text-[#9b6b12]" : "text-[#3d6b45]",
                  )}
                >
                  {event.level}
                </span>
                <span>{event.message}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-3 px-1 text-center text-xs text-[#6b574c]">
          Bench model of the proposal: sensor-guided local air flushing on a permeable specimen. Not a field
          carriageway.
        </p>
      </div>
    </div>
  );
}

function Reading({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div>
      <p className="text-[11px] text-[#6b574c]">{label}</p>
      <p className={cn("font-mono text-lg leading-none", hot && "text-[#c23c22]")}>{value}</p>
    </div>
  );
}

function FaceMeter({ label, value }: { label: string; value: string }) {
  return (
    <div className="ss-meter px-2 py-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-[#cbb56a]">{label}</p>
      <p className="font-mono text-2xl leading-none">{value}</p>
    </div>
  );
}

function Bar({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-[#6b574c]">
        <span>{label}</span>
        <span>{hint ?? `${value.toFixed(0)}%`}</span>
      </div>
      <div className="ss-bar">
        <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

function Trace({ title, samples, keyName }: { title: string; samples: Sample[]; keyName: keyof Sample }) {
  return (
    <div>
      <p className="text-[11px] text-[#6b574c]">{title}</p>
      <Spark samples={samples} keyName={keyName} />
    </div>
  );
}

function Specimen({
  cells,
  selected,
  onSelect,
  rainfall,
}: {
  cells: Cell[];
  selected: CellId;
  onSelect: (id: CellId) => void;
  rainfall: number;
}) {
  const byId = Object.fromEntries(cells.map((cell) => [cell.id, cell])) as Record<CellId, Cell>;

  return (
    <svg viewBox="0 0 560 300" className="w-full">
      <text x="24" y="22" fontSize="11" fill="#6b574c">
        plan · perforated laterals dashed · sensors as ticks
      </text>
      <rect x="70" y="36" width="360" height="230" fill="#cfc3a6" stroke="#2a241c" strokeWidth="1.6" />
      <line x1="250" y1="36" x2="250" y2="266" stroke="#2a241c" strokeWidth="1" />
      <line x1="70" y1="151" x2="430" y2="151" stroke="#2a241c" strokeWidth="1" />

      <path d="M90 70 H230 M90 110 H230" fill="none" stroke="#5c5346" strokeWidth="1.6" strokeDasharray="5 4" />
      <path d="M270 70 H410 M270 110 H410" fill="none" stroke="#5c5346" strokeWidth="1.6" strokeDasharray="5 4" />
      <path d="M90 185 H230 M90 225 H230" fill="none" stroke="#5c5346" strokeWidth="1.6" strokeDasharray="5 4" />
      <path d="M270 185 H410 M270 225 H410" fill="none" stroke="#5c5346" strokeWidth="1.6" strokeDasharray="5 4" />

      <Bay x={90} y={55} cell={byId.A1} selected={selected} onSelect={onSelect} />
      <Bay x={270} y={55} cell={byId.A2} selected={selected} onSelect={onSelect} />
      <Bay x={90} y={170} cell={byId.B1} selected={selected} onSelect={onSelect} />
      <Bay x={270} y={170} cell={byId.B2} selected={selected} onSelect={onSelect} />

      <rect x="456" y="70" width="82" height="54" fill="#efe4c8" stroke="#2a241c" strokeWidth="1.4" />
      <text x="466" y="92" fontSize="11" fill="#2a241c">
        compressor
      </text>
      <text x="466" y="108" fontSize="10" fill="#6b574c">
        12 V pump
      </text>
      <path d="M456 97 H430" fill="none" stroke="#2a241c" strokeWidth="2" />

      <rect x="456" y="150" width="82" height="54" fill="#efe4c8" stroke="#2a241c" strokeWidth="1.4" />
      <text x="466" y="172" fontSize="11" fill="#2a241c">
        ESP32
      </text>
      <text x="466" y="188" fontSize="10" fill="#6b574c">
        θ + P
      </text>

      <text x="24" y="32" fontSize="10" fill="#4a7ea8">
        rain {rainfall.toFixed(0)} mm/h
      </text>
    </svg>
  );
}

function Bay({
  x,
  y,
  cell,
  selected,
  onSelect,
}: {
  x: number;
  y: number;
  cell: Cell;
  selected: CellId;
  onSelect: (id: CellId) => void;
}) {
  const fill = isClogged(cell) ? "#d8b49a" : "#ddd3bc";
  return (
    <g className="cursor-pointer" onClick={() => onSelect(cell.id)}>
      <rect
        x={x}
        y={y}
        width="140"
        height="88"
        fill={fill}
        stroke={selected === cell.id ? "#c23c22" : "transparent"}
        strokeWidth="2"
      />
      <text x={x + 10} y={y + 20} fontSize="12" fill="#2a241c">
        {cell.id} {cell.name}
      </text>
      <text x={x + 10} y={y + 40} fontSize="11" fill="#2a241c" fontFamily="ui-monospace, monospace">
        {cell.infiltration.toFixed(0)} mm/h
      </text>
      <text x={x + 10} y={y + 56} fontSize="10" fill="#6b574c">
        θ {cell.moisture.toFixed(0)}% · {cell.pressure.toFixed(1)} kPa
      </text>
      <rect x={x + 118} y={y + 12} width="8" height="10" fill="#2a241c" />
      <rect x={x + 118} y={y + 28} width="8" height="10" fill="#4a453c" />
    </g>
  );
}
