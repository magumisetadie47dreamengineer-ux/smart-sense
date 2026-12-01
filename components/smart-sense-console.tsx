"use client";

import { FormEvent, useEffect, useState } from "react";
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
  type CellId,
  type Rig,
} from "@/lib/smart-sense";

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

  function onSubmit(event: FormEvent) {
    event.preventDefault();
  }

  return (
    <div className="ss-page">
      <h1>Smart-Sense clogging control</h1>
      <p>
        Sensor-guided local air flushing on a permeable pavement specimen. Moisture and pressure
        readings trigger a solenoid when infiltration falls below {TARGET} mm/h.
      </p>

      <form onSubmit={onSubmit}>
        <fieldset>
          <legend>Run</legend>
          <label className="inline">
            <input type="checkbox" checked={running} onChange={() => setRunning((value) => !value)} /> Live
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={rig.plantAuto}
              onChange={() => setRig({ ...rig, plantAuto: !rig.plantAuto })}
            />{" "}
            Plant auto
          </label>
          <label className="inline">
            Rainfall (mm/h)
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={rig.rainfall}
              onChange={(event) => setRig({ ...rig, rainfall: Number(event.target.value) })}
            />{" "}
            {rig.rainfall.toFixed(0)}
          </label>
          <p className="note">
            Time {formatClock(rig.clock)} · compressor {rig.compressor ? "on" : "off"}
          </p>
        </fieldset>

        <fieldset>
          <legend>Specimen summary</legend>
          <div className="row">
            <label className="field">
              <span>Mean infiltration (mm/h)</span>
              <input readOnly value={health.meanI.toFixed(0)} />
            </label>
            <label className="field">
              <span>Target (mm/h)</span>
              <input readOnly value={health.target} />
            </label>
            <label className="field">
              <span>Clogged bays</span>
              <input readOnly value={health.clogged} />
            </label>
            <label className="field">
              <span>Detection (%)</span>
              <input readOnly value={accuracy.toFixed(0)} />
            </label>
            <label className="field">
              <span>Energy (Wh)</span>
              <input readOnly value={rig.energyWh.toFixed(2)} />
            </label>
            <label className="field">
              <span>Flush cycles</span>
              <input readOnly value={rig.flushes} />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Bays</legend>
          <table>
            <thead>
              <tr>
                <th>Select</th>
                <th>Bay</th>
                <th>Name</th>
                <th className="num">Sediment g/m²</th>
                <th className="num">I mm/h</th>
                <th className="num">θ %</th>
                <th className="num">P kPa</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rig.cells.map((item) => (
                <tr key={item.id} className={selected === item.id ? "sel" : undefined}>
                  <td>
                    <input
                      type="radio"
                      name="bay"
                      checked={selected === item.id}
                      onChange={() => setSelected(item.id)}
                    />
                  </td>
                  <td>{item.id}</td>
                  <td>{item.name}</td>
                  <td className="num">{item.sediment.toFixed(0)}</td>
                  <td className="num">{item.infiltration.toFixed(0)}</td>
                  <td className="num">{item.moisture.toFixed(0)}</td>
                  <td className="num">{item.pressure.toFixed(1)}</td>
                  <td className={isClogged(item) ? "clogged" : undefined}>
                    {item.flushing > 0 ? "air pulse" : isClogged(item) ? "clogged" : "clear"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </fieldset>

        <fieldset>
          <legend>Selected bay {cell.id}</legend>
          <div className="row">
            <label className="field">
              <span>Infiltration I (mm/h)</span>
              <input readOnly value={cell.infiltration.toFixed(0)} />
            </label>
            <label className="field">
              <span>Moisture θ (%)</span>
              <input readOnly value={cell.moisture.toFixed(0)} />
            </label>
            <label className="field">
              <span>Pressure P (kPa)</span>
              <input readOnly value={cell.pressure.toFixed(1)} />
            </label>
            <label className="field">
              <span>Ponding (mm)</span>
              <input readOnly value={cell.ponding.toFixed(1)} />
            </label>
            <label className="field">
              <span>Recovery (%)</span>
              <input readOnly value={recoveryPct(cell).toFixed(0)} />
            </label>
            <label className="field">
              <span>Baseline I (mm/h)</span>
              <input readOnly value={cell.baseline.toFixed(0)} />
            </label>
          </div>
          <label className="inline">
            <input
              type="checkbox"
              checked={cell.auto}
              onChange={() =>
                setRig(mutateCell(rig, cell.id, { auto: !cell.auto }, `${cell.id} auto ${cell.auto ? "off" : "on"}`))
              }
            />{" "}
            Bay auto
          </label>
          <p className="note">
            Trigger: θ &gt; 36% and P &gt; 3.8 kPa and I &lt; {TARGET} mm/h.
          </p>
          <div className="actions">
            <button type="button" onClick={() => setRig(addSediment(rig, cell.id))}>
              Load sediment
            </button>
            <button type="button" className="primary" onClick={() => setRig(commandFlush(rig, cell.id))}>
              Open solenoid
            </button>
            <button
              type="button"
              onClick={() =>
                setRig(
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
        </fieldset>

        <fieldset>
          <legend>Event log</legend>
          <table className="log">
            <thead>
              <tr>
                <th>Time</th>
                <th>Level</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {rig.events.map((event) => (
                <tr key={event.id}>
                  <td>{formatClock(event.t)}</td>
                  <td>{event.level}</td>
                  <td>{event.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </fieldset>
      </form>
    </div>
  );
}
