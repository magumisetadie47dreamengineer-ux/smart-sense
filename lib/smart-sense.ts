export type CellId = "A1" | "A2" | "B1" | "B2";
export type EventLevel = "info" | "warn" | "alarm";
export type Sample = { inf: number; moist: number; press: number };

export type Cell = {
  id: CellId;
  name: string;
  sediment: number;
  infiltration: number;
  moisture: number;
  pressure: number;
  ponding: number;
  flushing: number;
  auto: boolean;
  baseline: number;
  lastClogged: number;
  lastRecovered: number;
  history: Sample[];
};

export type PlantEvent = {
  id: number;
  t: number;
  cell: CellId | "rig";
  level: EventLevel;
  message: string;
};

export type Rig = {
  clock: number;
  rainfall: number;
  plantAuto: boolean;
  compressor: boolean;
  energyWh: number;
  flushes: number;
  eventSeq: number;
  cells: Cell[];
  events: PlantEvent[];
};

const HISTORY = 48;
const I0 = 320;
const TARGET = 90;
const DT_H = 0.4 / 3600;

const NAMES: Record<CellId, string> = {
  A1: "NW bay",
  A2: "NE bay",
  B1: "SW bay",
  B2: "SE bay",
};

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

function noise(spread: number) {
  return (Math.random() - 0.5) * spread;
}

function infiltrationFromSediment(sediment: number) {
  return clamp(I0 * Math.exp(-0.00405 * sediment) + noise(4), 8, 360);
}

function log(rig: Rig, cell: CellId | "rig", level: EventLevel, message: string) {
  rig.eventSeq += 1;
  rig.events.unshift({ id: rig.eventSeq, t: rig.clock, cell, level, message });
  if (rig.events.length > 42) rig.events.length = 42;
}

function pushHistory(cell: Cell) {
  cell.history.push({ inf: cell.infiltration, moist: cell.moisture, press: cell.pressure });
  if (cell.history.length > HISTORY) cell.history.shift();
}

export function createPlant(): Rig {
  const cells: Cell[] = (Object.keys(NAMES) as CellId[]).map((id) => {
    const infiltration = I0 + noise(6);
    const cell: Cell = {
      id,
      name: NAMES[id],
      sediment: id === "A1" ? 95 : 18,
      infiltration,
      moisture: 18,
      pressure: 1.2,
      ponding: 0,
      flushing: 0,
      auto: true,
      baseline: I0,
      lastClogged: 0,
      lastRecovered: 0,
      history: [],
    };
    cell.infiltration = infiltrationFromSediment(cell.sediment);
    for (let i = 0; i < HISTORY; i += 1) {
      cell.history.push({ inf: cell.infiltration, moist: 18, press: 1.2 });
    }
    return cell;
  });

  return {
    clock: 0,
    rainfall: 28,
    plantAuto: true,
    compressor: false,
    energyWh: 0,
    flushes: 0,
    eventSeq: 1,
    cells,
    events: [
      {
        id: 1,
        t: 0,
        cell: "rig",
        level: "info",
        message: "Lab rig online · PICP specimen 1.2 m × 1.2 m · ESP32 armed · four local air laterals",
      },
    ],
  };
}

export function isClogged(cell: Cell) {
  return cell.infiltration < TARGET;
}

export function recoveryPct(cell: Cell) {
  const lost = cell.baseline - (cell.lastClogged || cell.infiltration);
  if (lost <= 1) return 0;
  const gained = (cell.lastRecovered || cell.infiltration) - (cell.lastClogged || cell.infiltration);
  return clamp((gained / lost) * 100);
}

export function detectionHits(rig: Rig) {
  let correct = 0;
  for (const cell of rig.cells) {
    const flagged = cell.moisture > 36 && cell.pressure > 3.8;
    const truth = isClogged(cell);
    if (flagged === truth) correct += 1;
  }
  return (correct / rig.cells.length) * 100;
}

function shouldFlush(cell: Cell) {
  return cell.moisture > 36 && cell.pressure > 3.8 && cell.infiltration < TARGET;
}

export function tickPlant(rig: Rig): Rig {
  const next: Rig = {
    ...rig,
    clock: rig.clock + 1,
    cells: rig.cells.map((cell) => ({ ...cell, history: [...cell.history] })),
    events: [...rig.events],
  };

  let compressor = false;

  for (const cell of next.cells) {
    if (cell.flushing > 0) {
      cell.flushing -= 1;
      cell.sediment = clamp(cell.sediment * 0.965 - 4.2, 0, 900);
      cell.infiltration = infiltrationFromSediment(cell.sediment);
      cell.ponding = clamp(cell.ponding - 1.8, 0, 40);
      next.energyWh += 0.085;
      compressor = true;
      if (cell.flushing === 0) {
        cell.lastRecovered = cell.infiltration;
        log(
          next,
          cell.id,
          "info",
          `Air flush ended on ${cell.name} · I = ${cell.infiltration.toFixed(0)} mm/h · recovery ${recoveryPct(cell).toFixed(0)}%`,
        );
      }
    } else {
      cell.sediment = clamp(cell.sediment + next.rainfall * 0.012 + noise(0.08), 0, 900);
      cell.infiltration = infiltrationFromSediment(cell.sediment);
      const surplus = (next.rainfall - cell.infiltration) * DT_H * 1000;
      cell.ponding = clamp(cell.ponding + surplus * 0.35 - cell.infiltration * DT_H * 80, 0, 40);
    }

    const wet = next.rainfall > cell.infiltration * 0.55;
    cell.moisture = clamp(cell.moisture * 0.92 + (wet ? 9.5 : 1.2) + cell.ponding * 0.9 + noise(0.6), 6, 55);
    cell.pressure = clamp(0.08 * cell.ponding + 0.0074 * cell.sediment + (cell.flushing > 0 ? 6 : 0) + noise(0.15), 0.4, 18);
    next.energyWh += 0.0008;

    if (next.plantAuto && cell.auto && cell.flushing === 0 && shouldFlush(cell)) {
      cell.lastClogged = cell.infiltration;
      cell.flushing = 9;
      next.flushes += 1;
      compressor = true;
      log(
        next,
        cell.id,
        "warn",
        `Threshold met on ${cell.id} (θ ${cell.moisture.toFixed(0)}% · P ${cell.pressure.toFixed(1)} kPa · I ${cell.infiltration.toFixed(0)} mm/h) · solenoid open`,
      );
    }

    pushHistory(cell);
  }

  next.compressor = compressor;
  return next;
}

export function addSediment(rig: Rig, id: CellId, mass = 140): Rig {
  const cell = rig.cells.find((item) => item.id === id);
  if (!cell) return rig;
  const next = {
    ...rig,
    cells: rig.cells.map((item) =>
      item.id === id
        ? {
            ...item,
            sediment: clamp(item.sediment + mass, 0, 900),
            lastClogged: item.infiltration,
          }
        : item,
    ),
    events: [...rig.events],
  };
  log(next, id, "info", `Sediment load +${mass} g/m² on ${cell.name} (Phase 3)`);
  return next;
}

export function commandFlush(rig: Rig, id: CellId): Rig {
  const cell = rig.cells.find((item) => item.id === id);
  if (!cell || cell.flushing > 0) return rig;
  const next = {
    ...rig,
    flushes: rig.flushes + 1,
    cells: rig.cells.map((item) =>
      item.id === id ? { ...item, lastClogged: item.infiltration, flushing: 9 } : item,
    ),
    events: [...rig.events],
  };
  log(next, id, "info", `Manual solenoid · ${cell.name} air lateral`);
  return next;
}

export function mutateCell(rig: Rig, id: CellId, patch: Partial<Cell>, message?: string): Rig {
  const next = {
    ...rig,
    cells: rig.cells.map((cell) => (cell.id === id ? { ...cell, ...patch } : cell)),
    events: [...rig.events],
  };
  if (message) log(next, id, "info", message);
  return next;
}

export function plantHealth(rig: Rig) {
  const meanI = rig.cells.reduce((sum, cell) => sum + cell.infiltration, 0) / rig.cells.length;
  const clogged = rig.cells.filter((cell) => isClogged(cell)).length;
  const worst = Math.min(...rig.cells.map((cell) => cell.infiltration));
  return { meanI, clogged, worst, score: clamp((meanI / I0) * 100), target: TARGET, baseline: I0 };
}

export function formatClock(ticks: number) {
  const seconds = ticks * 0.4;
  const mm = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mm}:${ss}`;
}

export { TARGET, I0 };
