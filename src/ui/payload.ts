import type { HostSnapshot } from "./host.js";
import { unwrapPayload } from "./host.js";

export type ChartSystem = "ziwei" | "bazi" | "liuyao";

export interface ChartPayload {
  system: ChartSystem | null;
  viewModel: unknown;
  presentation: unknown | null;
}

const KIND_SYSTEM: Record<string, ChartSystem> = {
  "ziwei-view-model": "ziwei",
  "bazi-view-model": "bazi",
  "liuyao-view-model": "liuyao",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object";
}

/** Legacy-compatible resolution: view-model kind, else `data.system`; presentation only when schema and system match. */
export function resolveChartPayload(snapshot: HostSnapshot): ChartPayload {
  const data = unwrapPayload(snapshot.structured) as Record<string, unknown>;
  const viewModel = (isRecord(data) ? (data.viewModel ?? data.rawProfile) : undefined) ?? null;
  const kind = isRecord(viewModel) && typeof viewModel.kind === "string" ? KIND_SYSTEM[viewModel.kind] : undefined;
  const declared = isRecord(data) ? data.system : undefined;
  const system: ChartSystem | null =
    kind ?? (declared === "ziwei" || declared === "bazi" || declared === "liuyao" ? declared : null);
  const candidate = isRecord(snapshot.meta) ? snapshot.meta.chartPresentation : undefined;
  const presentation =
    system && isRecord(candidate) && candidate.schemaVersion === 1 && candidate.system === system ? candidate : null;
  return { system, viewModel, presentation };
}
