"use client";

import { useEffect, useRef, useState } from "react";
import { notFound, useParams } from "next/navigation";
import Link from "next/link";
import { TENANTS, getTenant } from "@/lib/tenants";
import { Chip, Dot } from "@/components/ui";
import {
  Incident,
  publishIncident,
  subscribeIncidents,
  uid,
  updateIncident,
} from "@/lib/bus";

const BLE_DEVICES = [
  { id: "fb-001", name: "FitBeat Pulse", rssi: -54, battery: 87, type: "wearable" },
  { id: "gd-042", name: "GuardBand Mini", rssi: -67, battery: 62, type: "panic-button" },
  { id: "hs-109", name: "HealthStrap Pro", rssi: -72, battery: 45, type: "wearable" },
];

const FEED = [
  { id: 1, tag: "SPONSORED", sponsor: "HydrateCo", title: "Stay hydrated on long shifts", body: "Workers who hydrate every 30 min report 18% fewer fatigue incidents.", color: "from-sky-600 to-cyan-500" },
  { id: 2, tag: "SAFETY TIP", sponsor: "SafeGuard", title: "Share your live location", body: "Heading home late? Tap 'Share Trip' to stream your route to a trusted contact.", color: "from-indigo-600 to-purple-500" },
  { id: 3, tag: "SPONSORED", sponsor: "FitBeat Wearables", title: "30% off FitBeat Pulse", body: "Pair your FitBeat via Bluetooth for continuous heart-rate alerts.", color: "from-rose-600 to-orange-500" },
  { id: 4, tag: "HEALTH", sponsor: "SafeGuard", title: "Recognize heat stroke early", body: "Know the 4 warning signs before they turn into an emergency.", color: "from-emerald-600 to-teal-500" },
];

export default function MobilePage() {
  const params = useParams<{ tenant: string }>();
  const tenantId = params.tenant;
  const tenant = getTenant(tenantId);
  const tenantExists = !!TENANTS[tenantId];

  const [tab, setTab] = useState<"home" | "map" | "feed" | "profile">("home");
  const [sosActive, setSosActive] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(0);
  const [pairedDevice, setPairedDevice] = useState<(typeof BLE_DEVICES)[number] | null>(BLE_DEVICES[0]);
  const [showBle, setShowBle] = useState(false);
  const [myIncidents, setMyIncidents] = useState<Incident[]>([]);
  const currentIncidentRef = useRef<string | null>(null);

  useEffect(() => {
    if (!tenantExists) return;
    const unsub = subscribeIncidents(tenant.id, (list) => {
      const mine = list.filter((x) => x.user === tenant.sampleUser.name);
      setMyIncidents(mine);
      const active = mine.find((x) => x.id === currentIncidentRef.current);
      if (active && active.status !== "active") {
        setSosActive(false);
      }
    });
    return unsub;
  }, [tenant.id, tenant.sampleUser.name, tenantExists]);

  if (!tenantExists) return notFound();

  const triggerSOS = () => {
    if (sosActive || sosCountdown > 0) return;
    setSosCountdown(3);
    let n = 3;
    const timer = setInterval(() => {
      n--;
      setSosCountdown(n);
      if (n <= 0) {
        clearInterval(timer);
        fireSOS();
      }
    }, 700);
  };

  const cancelCountdown = () => {
    setSosCountdown(0);
  };

  const fireSOS = () => {
    setSosActive(true);
    const station = tenant.stations[Math.floor(Math.random() * tenant.stations.length)];
    const incident: Incident = {
      id: uid(),
      tenantId: tenant.id,
      type: "sos",
      user: tenant.sampleUser.name,
      userInitials: tenant.sampleUser.initials,
      location: `${station.name} · ${tenant.name}`,
      stationId: station.id,
      x: station.x,
      y: station.y,
      hr: 112 + Math.floor(Math.random() * 20),
      createdAt: Date.now(),
      status: "active",
      detail: `Panic button · HR ${112 + Math.floor(Math.random() * 20)} bpm · GPS ±4m`,
    };
    currentIncidentRef.current = incident.id;
    publishIncident(incident);
  };

  const cancelSOS = () => {
    if (currentIncidentRef.current) {
      updateIncident(currentIncidentRef.current, { status: "resolved", ackBy: "user (cancelled)" });
    }
    setSosActive(false);
    currentIncidentRef.current = null;
  };

  const myActive = myIncidents.find((x) => x.status !== "resolved");

  return (
    <main className="min-h-screen flex flex-col items-center py-8 px-4">
      <TopBar tenant={tenant} />

      <div className="phone-frame w-[340px] h-[700px] overflow-hidden flex flex-col">
        {/* Notch */}
        <div className="h-6 bg-slate-900 flex items-center justify-center shrink-0">
          <div className="w-24 h-4 bg-black rounded-b-2xl" />
        </div>
        {/* Status */}
        <div className="bg-slate-900 text-[10px] text-slate-400 px-4 py-1 flex justify-between shrink-0">
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <Dot color="#10b981" /> GPS · BLE · {tenant.name}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 bg-slate-900 overflow-y-auto scrollbar">
          {tab === "home" && (
            <HomeTab
              tenant={tenant}
              sosActive={sosActive}
              sosCountdown={sosCountdown}
              triggerSOS={triggerSOS}
              cancelCountdown={cancelCountdown}
              cancelSOS={cancelSOS}
              pairedDevice={pairedDevice}
              openBle={() => setShowBle(true)}
              myActive={myActive}
            />
          )}
          {tab === "map" && <MapTab sosActive={sosActive} tenant={tenant} />}
          {tab === "feed" && <FeedTab />}
          {tab === "profile" && <ProfileTab tenant={tenant} pairedDevice={pairedDevice} />}
        </div>

        {/* Nav */}
        <div className="bg-slate-800 border-t border-slate-700 flex shrink-0">
          {[
            { k: "home", label: "Home", icon: "🏠" },
            { k: "map", label: "Map", icon: "📍" },
            { k: "feed", label: "Feed", icon: "📰" },
            { k: "profile", label: "Me", icon: "👤" },
          ].map((x) => (
            <button
              key={x.k}
              onClick={() => setTab(x.k as typeof tab)}
              className="flex-1 py-2 text-[10px]"
              style={{ color: tab === x.k ? tenant.primary : "#94a3b8" }}
            >
              <div className="text-base">{x.icon}</div>
              {x.label}
            </button>
          ))}
        </div>

        {showBle && (
          <BlePairSheet
            onClose={() => setShowBle(false)}
            onPair={(d) => {
              setPairedDevice(d);
              setShowBle(false);
            }}
          />
        )}
      </div>

      <HelpBar />
    </main>
  );
}

function TopBar({ tenant }: { tenant: ReturnType<typeof getTenant> }) {
  return (
    <div className="w-full max-w-md mb-6 flex items-center justify-between text-xs">
      <Link href="/" className="text-slate-400 hover:text-white">
        ← SafeGuard POC
      </Link>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Tenant:</span>
        <span className="w-2 h-2 rounded-full" style={{ background: tenant.primary }} />
        <span className="text-white font-semibold">{tenant.name}</span>
      </div>
    </div>
  );
}

function HelpBar() {
  const params = useParams<{ tenant: string }>();
  return (
    <div className="mt-5 w-full max-w-md text-xs text-slate-400 text-center">
      Open the{" "}
      <Link
        href={`/dashboard/${params.tenant}`}
        target="_blank"
        className="text-rose-400 underline"
      >
        dashboard
      </Link>{" "}
      and{" "}
      <Link
        href={`/station/${params.tenant}/${TENANTS[params.tenant]?.stations[0].id}`}
        target="_blank"
        className="text-rose-400 underline"
      >
        alert station
      </Link>{" "}
      in other tabs, then press SOS.
    </div>
  );
}

/* ---- Home tab ---- */
function HomeTab({
  tenant,
  sosActive,
  sosCountdown,
  triggerSOS,
  cancelCountdown,
  cancelSOS,
  pairedDevice,
  openBle,
  myActive,
}: {
  tenant: ReturnType<typeof getTenant>;
  sosActive: boolean;
  sosCountdown: number;
  triggerSOS: () => void;
  cancelCountdown: () => void;
  cancelSOS: () => void;
  pairedDevice: (typeof BLE_DEVICES)[number] | null;
  openBle: () => void;
  myActive?: Incident;
}) {
  return (
    <div className="p-4 text-slate-100">
      <div className="mb-4">
        <div className="text-[11px] text-slate-400">Good evening,</div>
        <div className="text-lg font-semibold">{tenant.sampleUser.name}</div>
      </div>

      {/* SOS button */}
      <div className="relative flex flex-col items-center mt-6 mb-6">
        {(sosActive || sosCountdown > 0) && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className="w-40 h-40 rounded-full"
              style={{
                background: "#ef4444",
                animation: "pulseRing 1.8s cubic-bezier(0.215,0.61,0.355,1) infinite",
              }}
            />
          </div>
        )}
        {sosCountdown > 0 ? (
          <button
            onClick={cancelCountdown}
            className="relative w-36 h-36 rounded-full font-bold text-3xl text-white shadow-2xl bg-gradient-to-br from-amber-500 to-red-600 active:scale-95"
          >
            <div>{sosCountdown}</div>
            <div className="text-[10px] font-normal mt-1 opacity-90">Tap to cancel</div>
          </button>
        ) : sosActive ? (
          <button
            onClick={cancelSOS}
            className="relative w-36 h-36 rounded-full font-bold text-xl text-white shadow-2xl bg-gradient-to-br from-red-600 to-red-800"
          >
            <div>SENT</div>
            <div className="text-[10px] font-normal mt-1 opacity-90">Tap to cancel</div>
          </button>
        ) : (
          <button
            onClick={triggerSOS}
            className="relative w-36 h-36 rounded-full font-bold text-2xl text-white shadow-2xl bg-gradient-to-br from-rose-500 to-red-600 active:scale-95"
          >
            <div>SOS</div>
            <div className="text-[10px] font-normal mt-1 opacity-90">Tap to trigger</div>
          </button>
        )}
        <div className="mt-4 text-center text-[11px] text-slate-400 px-4">
          3-sec countdown → alerts contacts, nearest station, and {tenant.name} dispatch
        </div>
      </div>

      {/* Active status panel */}
      {myActive && (
        <div className="mb-3 p-3 rounded-xl border slide-in" style={{
          borderColor: myActive.status === "active" ? "#7f1d1d" :
                       myActive.status === "ack" ? "#92400e" : "#065f46",
          background: myActive.status === "active" ? "rgba(127,29,29,0.3)" :
                      myActive.status === "ack" ? "rgba(146,64,14,0.3)" : "rgba(6,95,70,0.3)"
        }}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold">
              {myActive.status === "active" && "🚨 SOS broadcasting"}
              {myActive.status === "ack" && "✓ Acknowledged by dispatch"}
              {myActive.status === "resolved" && "✓ Resolved"}
            </span>
            <Dot color={
              myActive.status === "active" ? "#ef4444" :
              myActive.status === "ack" ? "#f59e0b" : "#10b981"
            } pulse={myActive.status !== "resolved"} />
          </div>
          <div className="text-[10px] text-slate-300">
            {myActive.location} · HR {myActive.hr} bpm
            {myActive.ackBy && ` · by ${myActive.ackBy}`}
          </div>
        </div>
      )}

      {/* Paired device */}
      <div className="bg-slate-800 rounded-xl p-3 mb-3 border border-slate-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold">Paired device</span>
          <Chip className="bg-emerald-900/50 text-emerald-300">BLE</Chip>
        </div>
        {pairedDevice ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm">{pairedDevice.name}</div>
              <div className="text-[10px] text-slate-400">
                Battery {pairedDevice.battery}% · HR 72 bpm
              </div>
            </div>
            <Dot color="#10b981" pulse />
          </div>
        ) : (
          <button
            onClick={openBle}
            className="w-full text-sm text-sky-400 py-2 border border-dashed border-slate-600 rounded-lg"
          >
            + Pair a wearable
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Share trip", icon: "🗺️" },
          { label: "Fake call", icon: "📞" },
          { label: "Check-in", icon: "✅" },
          { label: "Pair device", icon: "📶", onClick: openBle },
        ].map((a) => (
          <button
            key={a.label}
            onClick={a.onClick}
            className="bg-slate-800 rounded-xl py-3 text-xs border border-slate-700 active:bg-slate-700"
          >
            <div className="text-lg">{a.icon}</div>
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---- Map tab ---- */
function MapTab({ sosActive, tenant }: { sosActive: boolean; tenant: ReturnType<typeof getTenant> }) {
  return (
    <div className="h-full flex flex-col">
      <div className="p-3 text-slate-200 text-xs flex items-center justify-between border-b border-slate-800">
        <span>Live GPS · {tenant.name}</span>
        <Dot color="#10b981" pulse />
      </div>
      <div className="flex-1 map-bg relative">
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
        >
          <path
            d="M 10,80 Q 30,60 45,55 T 75,30"
            stroke={tenant.primary}
            strokeWidth="0.6"
            fill="none"
            strokeDasharray="1.5 1"
          />
        </svg>
        <div className="absolute" style={{ left: "72%", top: "28%" }}>
          <div className="relative">
            <div
              className="w-4 h-4 rounded-full border-2 border-white"
              style={{ background: sosActive ? "#ef4444" : tenant.primary }}
            />
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: sosActive ? "#ef4444" : tenant.primary,
                animation: "pulseRing 1.8s cubic-bezier(0.215,0.61,0.355,1) infinite",
              }}
            />
          </div>
        </div>
        {sosActive && (
          <div className="absolute top-3 left-3 right-3 bg-red-600 text-white text-xs p-2 rounded-lg slide-in">
            SOS broadcasting — 3 contacts + station notified
          </div>
        )}
      </div>
      <div className="p-3 bg-slate-800 text-[11px] text-slate-300 border-t border-slate-700">
        <Row k="Accuracy" v="±4 m" />
        <Row k="Update rate" v="1.2 s" />
        <Row k="Battery impact" v={<span className="text-emerald-400">Low</span>} />
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between mb-1">
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
}

/* ---- Feed tab ---- */
function FeedTab() {
  return (
    <div className="p-3 space-y-3">
      {FEED.map((item) => (
        <div
          key={item.id}
          className={`rounded-xl overflow-hidden bg-gradient-to-br ${item.color}`}
        >
          <div className="p-4 text-white">
            <div className="flex items-center justify-between mb-2">
              <Chip className="bg-black/30 text-white">{item.tag}</Chip>
              <span className="text-[10px] opacity-80">{item.sponsor}</span>
            </div>
            <div className="font-semibold text-sm mb-1">{item.title}</div>
            <div className="text-[11px] opacity-90">{item.body}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---- Profile tab ---- */
function ProfileTab({
  tenant,
  pairedDevice,
}: {
  tenant: ReturnType<typeof getTenant>;
  pairedDevice: (typeof BLE_DEVICES)[number] | null;
}) {
  const rows: [string, React.ReactNode][] = [
    ["Organization", tenant.name],
    ["Emergency contacts", "3 set"],
    ["Medical ID", "Allergies: Penicillin"],
    ["Paired device", pairedDevice?.name || "None"],
    ["Location sharing", "Always (SOS only)"],
    ["Plan", `Free · Consumer (sponsored by ${tenant.name})`],
  ];
  return (
    <div className="p-4 text-slate-100">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold"
          style={{ background: `linear-gradient(135deg, ${tenant.primary}, ${tenant.accent})` }}
        >
          {tenant.sampleUser.initials}
        </div>
        <div>
          <div className="font-semibold">{tenant.sampleUser.name}</div>
          <div className="text-[11px] text-slate-400">
            {tenant.sampleUser.name.toLowerCase().split(" ").join(".")}@{tenant.id}.com
          </div>
        </div>
      </div>
      <div className="bg-slate-800 rounded-xl border border-slate-700 divide-y divide-slate-700">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between p-3 text-xs">
            <span className="text-slate-400">{k}</span>
            <span className="text-right ml-3">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- BLE pairing sheet ---- */
function BlePairSheet({
  onClose,
  onPair,
}: {
  onClose: () => void;
  onPair: (d: (typeof BLE_DEVICES)[number]) => void;
}) {
  const [scanning, setScanning] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setScanning(false), 1600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div
      className="absolute inset-0 bg-black/60 flex items-end z-10"
      onClick={onClose}
    >
      <div
        className="w-full bg-slate-900 rounded-t-2xl p-4 slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold text-slate-100">Bluetooth pairing</span>
          <button onClick={onClose} className="text-slate-400">
            ✕
          </button>
        </div>
        <div className="text-[11px] text-slate-400 mb-3 flex items-center gap-2">
          {scanning ? (
            <>
              <span className="blink">●</span> Scanning nearby devices…
            </>
          ) : (
            "Devices found"
          )}
        </div>
        <div className="space-y-2">
          {!scanning &&
            BLE_DEVICES.map((d) => (
              <button
                key={d.id}
                onClick={() => onPair(d)}
                className="w-full flex items-center justify-between bg-slate-800 rounded-lg p-3 border border-slate-700"
              >
                <div className="text-left">
                  <div className="text-sm text-slate-100">{d.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {d.type} · RSSI {d.rssi} dBm · Battery {d.battery}%
                  </div>
                </div>
                <span className="text-xs text-sky-400">Pair</span>
              </button>
            ))}
          {scanning && <div className="h-20" />}
        </div>
      </div>
    </div>
  );
}
