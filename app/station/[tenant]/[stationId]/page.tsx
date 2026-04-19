"use client";

import { useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import Link from "next/link";
import { TENANTS, getTenant } from "@/lib/tenants";
import { Dot, formatRelative } from "@/components/ui";
import { Incident, subscribeIncidents, updateIncident } from "@/lib/bus";

export default function StationPage() {
  const params = useParams<{ tenant: string; stationId: string }>();
  const tenantId = params.tenant;
  const tenant = getTenant(tenantId);
  const tenantExists = !!TENANTS[tenantId];
  const station = tenant.stations.find((s) => s.id === params.stationId);

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    if (!tenantExists) return;
    const unsub = subscribeIncidents(tenant.id, (list) => setIncidents(list));
    return unsub;
  }, [tenant.id, tenantExists]);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!tenantExists) return notFound();
  if (!station) return notFound();

  // The station cares about: incidents routed to this specific station
  // (by stationId) and that aren't yet resolved.
  const mine = incidents.filter(
    (i) => i.stationId === station.id && i.status !== "resolved"
  );
  const activeSOS = mine.find((i) => i.status === "active");
  const ackedSOS = mine.find((i) => i.status === "ack");

  const mode: "idle" | "alert" | "ack" = activeSOS ? "alert" : ackedSOS ? "ack" : "idle";

  const bg =
    mode === "alert"
      ? "bg-red-700"
      : mode === "ack"
      ? "bg-amber-700"
      : "bg-slate-900";

  return (
    <main className="min-h-screen flex flex-col items-center py-8 px-4">
      <Header tenant={tenant} stationName={station.name} />

      <div
        className="station-frame w-full max-w-[720px] aspect-[16/10] flex flex-col overflow-hidden"
        style={{
          transition: "background-color 200ms",
        }}
      >
        {/* Screen */}
        <div
          className={`flex-1 ${bg} relative transition-colors duration-300 ${
            mode === "alert" ? "flash-red" : ""
          }`}
        >
          {mode === "idle" && <IdleScreen station={station} tenant={tenant} clock={clock} />}
          {mode === "alert" && activeSOS && (
            <AlertScreen
              incident={activeSOS}
              onAck={() => updateIncident(activeSOS.id, { status: "ack", ackBy: `Station ${station.name}` })}
            />
          )}
          {mode === "ack" && ackedSOS && (
            <AckedScreen
              incident={ackedSOS}
              onResolve={() => updateIncident(ackedSOS.id, { status: "resolved", ackBy: `Station ${station.name}` })}
            />
          )}
        </div>
        {/* Bezel info strip */}
        <div className="bg-slate-950 text-slate-400 text-[11px] px-4 py-2 flex justify-between border-t border-slate-800">
          <span>Station {station.id.toUpperCase()} · {tenant.name}</span>
          <span>MQTT connected · FW 1.4.2</span>
          <span className="text-emerald-400">● online</span>
        </div>
      </div>

      <FooterHint tenantId={tenant.id} />
    </main>
  );
}

function Header({
  tenant,
  stationName,
}: {
  tenant: ReturnType<typeof getTenant>;
  stationName: string;
}) {
  return (
    <div className="w-full max-w-[720px] mb-4 flex items-center justify-between text-xs">
      <Link href="/" className="text-slate-400 hover:text-white">
        ← SafeGuard POC
      </Link>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Station display:</span>
        <span className="w-2 h-2 rounded-full" style={{ background: tenant.primary }} />
        <span className="text-white font-semibold">
          {tenant.name} · {stationName}
        </span>
      </div>
    </div>
  );
}

function FooterHint({ tenantId }: { tenantId: string }) {
  return (
    <div className="mt-4 max-w-[720px] w-full text-xs text-slate-400 text-center">
      This is the physical station display. Trigger SOS on the{" "}
      <Link href={`/m/${tenantId}`} target="_blank" className="text-rose-400 underline">
        mobile app
      </Link>{" "}
      to see it react. An acknowledgement here updates the{" "}
      <Link href={`/dashboard/${tenantId}`} target="_blank" className="text-rose-400 underline">
        dashboard
      </Link>{" "}
      and phone in real time.
    </div>
  );
}

/* ---- Idle ---- */
function IdleScreen({
  station,
  tenant,
  clock,
}: {
  station: { name: string; id: string };
  tenant: ReturnType<typeof getTenant>;
  clock: Date;
}) {
  const time = clock.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="h-full w-full flex flex-col items-center justify-center text-center p-8 text-slate-200">
      <div
        className="w-16 h-16 rounded-xl flex items-center justify-center mb-4"
        style={{ background: tenant.primary }}
      >
        <span className="text-2xl">🛡️</span>
      </div>
      <div className="text-xs uppercase tracking-widest text-slate-400 mb-1">
        Alert station
      </div>
      <div className="text-3xl font-bold text-white mb-2">{station.name}</div>
      <div className="text-slate-400 text-sm mb-6">{tenant.name}</div>

      <div className="text-6xl font-light text-white mb-2 tabular-nums">{time}</div>

      <div className="flex items-center gap-2 text-xs text-slate-400 mt-6">
        <Dot color="#10b981" pulse /> System ready · awaiting alerts
      </div>
      <div className="mt-3 text-[10px] text-slate-500">
        Press emergency button or tap SOS on paired app
      </div>
    </div>
  );
}

/* ---- Alert ---- */
function AlertScreen({
  incident,
  onAck,
}: {
  incident: Incident;
  onAck: () => void;
}) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center text-center p-8 text-white slide-in">
      <div className="text-xs uppercase tracking-widest mb-2 flex items-center gap-2 font-semibold">
        <span className="w-3 h-3 rounded-full bg-white blink" />
        EMERGENCY — INCOMING SOS
      </div>
      <div className="text-7xl font-black mb-4 tracking-tight">SOS</div>

      <div className="bg-black/40 rounded-2xl px-6 py-4 mb-5 backdrop-blur-sm">
        <div className="text-sm opacity-80 mb-1">From</div>
        <div className="text-2xl font-bold mb-3">{incident.user}</div>
        <div className="grid grid-cols-3 gap-6 text-sm">
          <Stat k="HR" v={`${incident.hr} bpm`} />
          <Stat k="Location" v={incident.location.split(" · ")[0]} />
          <Stat k="Received" v={formatRelative(incident.createdAt)} />
        </div>
      </div>

      <button
        onClick={onAck}
        className="bg-white text-red-700 font-bold text-xl px-10 py-4 rounded-xl shadow-lg hover:scale-105 transition"
      >
        ACKNOWLEDGE
      </button>
      <div className="mt-3 text-xs opacity-80">
        Physical button on station also acks
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase opacity-60 tracking-wider">{k}</div>
      <div className="font-bold">{v}</div>
    </div>
  );
}

/* ---- Acked ---- */
function AckedScreen({
  incident,
  onResolve,
}: {
  incident: Incident;
  onResolve: () => void;
}) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center text-center p-8 text-white slide-in">
      <div className="text-xs uppercase tracking-widest mb-2 font-semibold">
        Acknowledged · Responder dispatched
      </div>
      <div className="text-5xl mb-4">✓</div>
      <div className="bg-black/40 rounded-2xl px-6 py-4 mb-5 backdrop-blur-sm">
        <div className="text-lg font-semibold mb-1">{incident.user}</div>
        <div className="text-sm opacity-80 mb-3">{incident.location}</div>
        <div className="text-xs opacity-80">
          Ack by {incident.ackBy ?? "dispatch"} · {formatRelative(incident.createdAt)}
        </div>
      </div>
      <button
        onClick={onResolve}
        className="bg-emerald-500 text-white font-bold text-lg px-8 py-3 rounded-xl shadow-lg hover:scale-105 transition"
      >
        MARK RESOLVED
      </button>
    </div>
  );
}
