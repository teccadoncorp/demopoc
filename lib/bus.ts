"use client";

// Cross-tab event bus that simulates a WebSocket / Kafka subscription per tenant.
// Uses BroadcastChannel so mobile / dashboard / station tabs stay in sync,
// and localStorage for persistence so a newly opened tab sees active incidents.

export type Incident = {
  id: string;
  tenantId: string;
  type: "sos" | "health" | "station";
  user: string;
  userInitials: string;
  location: string;
  stationId?: string;
  x: number; // % on site map
  y: number;
  lat?: number;
  lng?: number;
  hr?: number;
  createdAt: number;
  status: "active" | "ack" | "resolved";
  ackBy?: string;
  detail: string;
};

type BusMessage =
  | { kind: "incident:new"; incident: Incident }
  | { kind: "incident:update"; id: string; patch: Partial<Incident> }
  | { kind: "incident:clear"; tenantId: string };

const STORAGE_KEY = "safeguard_incidents_v1";
const CHANNEL = "safeguard_bus_v1";

function readAll(): Incident[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Incident[];
  } catch {
    return [];
  }
}

function writeAll(list: Incident[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

let chan: BroadcastChannel | null = null;
function getChan(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (chan) return chan;
  try {
    chan = new BroadcastChannel(CHANNEL);
    return chan;
  } catch {
    return null;
  }
}

export function publishIncident(incident: Incident) {
  const list = readAll();
  list.unshift(incident);
  writeAll(list.slice(0, 50));
  getChan()?.postMessage({ kind: "incident:new", incident } as BusMessage);
}

export function updateIncident(id: string, patch: Partial<Incident>) {
  const list = readAll();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return;
  list[idx] = { ...list[idx], ...patch };
  writeAll(list);
  getChan()?.postMessage({ kind: "incident:update", id, patch } as BusMessage);
}

export function clearTenant(tenantId: string) {
  const list = readAll().filter((x) => x.tenantId !== tenantId);
  writeAll(list);
  getChan()?.postMessage({ kind: "incident:clear", tenantId } as BusMessage);
}

export function subscribeIncidents(
  tenantId: string,
  onChange: (all: Incident[]) => void
): () => void {
  // Prime
  onChange(readAll().filter((x) => x.tenantId === tenantId));

  const c = getChan();
  const handler = () => {
    onChange(readAll().filter((x) => x.tenantId === tenantId));
  };

  // Storage events fire across tabs even without BroadcastChannel.
  const storageHandler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      onChange(readAll().filter((x) => x.tenantId === tenantId));
    }
  };

  c?.addEventListener("message", handler);
  window.addEventListener("storage", storageHandler);
  return () => {
    c?.removeEventListener("message", handler);
    window.removeEventListener("storage", storageHandler);
  };
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}
