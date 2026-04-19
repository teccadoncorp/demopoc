"use client";

import { useEffect, useState } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { TENANTS, TENANT_LIST, getTenant } from "@/lib/tenants";
import { Chip, Dot, formatRelative } from "@/components/ui";
import {
  Incident,
  clearTenant,
  subscribeIncidents,
  updateIncident,
} from "@/lib/bus";

export default function DashboardPage() {
  const params = useParams<{ tenant: string }>();
  const router = useRouter();
  const tenantId = params.tenant;
  const tenant = getTenant(tenantId);
  const tenantExists = !!TENANTS[tenantId];

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [nav, setNav] = useState<"alerts" | "stations" | "users" | "billing" | "settings">("alerts");

  useEffect(() => {
    if (!tenantExists) return;
    const unsub = subscribeIncidents(tenant.id, (list) => setIncidents(list));
    return unsub;
  }, [tenant.id, tenantExists]);

  if (!tenantExists) return notFound();

  const activeCount = incidents.filter((x) => x.status === "active").length;

  return (
    <main className="min-h-screen flex flex-col p-3 md:p-5">
      <div className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col lg:flex-row">
        <Sidebar
          tenantId={tenant.id}
          active={nav}
          setActive={setNav}
          onSwitch={(id) => router.push(`/dashboard/${id}`)}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar tenant={tenant} activeCount={activeCount} />
          <div className="flex-1 overflow-auto p-4">
            {nav === "alerts" && (
              <AlertsView tenant={tenant} incidents={incidents} />
            )}
            {nav === "stations" && <StationsView tenant={tenant} incidents={incidents} />}
            {nav === "users" && <UsersView tenant={tenant} />}
            {nav === "billing" && <BillingView tenant={tenant} />}
            {nav === "settings" && <SettingsView tenant={tenant} />}
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---- Sidebar ---- */
type NavKey = "alerts" | "stations" | "users" | "billing" | "settings";

function Sidebar({
  tenantId,
  active,
  setActive,
  onSwitch,
}: {
  tenantId: string;
  active: NavKey;
  setActive: (k: NavKey) => void;
  onSwitch: (id: string) => void;
}) {
  return (
    <div className="w-full lg:w-60 bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col">
      <div className="p-4 border-b border-slate-800">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white font-bold">
            S
          </div>
          <div>
            <div className="font-semibold text-sm">SafeGuard</div>
            <div className="text-[10px] text-slate-400">Enterprise Console</div>
          </div>
        </Link>
      </div>

      <div className="p-3">
        <div className="text-[10px] uppercase tracking-wide text-slate-500 mb-2 px-1">
          Tenants
        </div>
        {TENANT_LIST.map((t) => (
          <button
            key={t.id}
            onClick={() => onSwitch(t.id)}
            className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-xs mb-1 transition ${
              tenantId === t.id ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-800/60"
            }`}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: t.primary }} />
            <span className="flex-1 text-left truncate">{t.name}</span>
            <Chip className="bg-slate-700 text-slate-300">{t.plan.slice(0, 1)}</Chip>
          </button>
        ))}
      </div>

      <div className="p-3 border-t border-slate-800">
        {[
          { k: "alerts", label: "Live alerts", icon: "🚨" },
          { k: "stations", label: "Stations", icon: "📡" },
          { k: "users", label: "Users", icon: "👥" },
          { k: "billing", label: "Billing", icon: "💳" },
          { k: "settings", label: "Settings", icon: "⚙️" },
        ].map((n) => (
          <button
            key={n.k}
            onClick={() => setActive(n.k as NavKey)}
            className={`w-full flex items-center gap-2 text-xs py-1.5 px-2 rounded cursor-pointer transition ${
              active === n.k ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <span>{n.icon}</span> {n.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TopBar({
  tenant,
  activeCount,
}: {
  tenant: ReturnType<typeof getTenant>;
  activeCount: number;
}) {
  return (
    <div
      className="h-14 border-b border-slate-800 px-4 flex items-center justify-between shrink-0"
      style={{ background: activeCount > 0 ? "rgba(127,29,29,0.2)" : "rgba(15,23,42,0.5)" }}
    >
      <div>
        <div className="text-xs text-slate-400">Tenant</div>
        <div className="font-semibold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: tenant.primary }} />
          {tenant.name}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {activeCount > 0 && (
          <span className="flex items-center gap-2 text-red-300 text-sm font-semibold">
            <Dot color="#ef4444" pulse /> {activeCount} active
          </span>
        )}
        <Chip className="bg-emerald-900/50 text-emerald-300">{tenant.plan}</Chip>
        <div className="text-xs text-slate-400 hidden md:block">
          {tenant.sites} sites · {tenant.seats.toLocaleString()} users
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-[11px] font-semibold">
          AK
        </div>
      </div>
    </div>
  );
}

/* ---- Alerts view ---- */
function AlertsView({
  tenant,
  incidents,
}: {
  tenant: ReturnType<typeof getTenant>;
  incidents: Incident[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full min-h-0">
      <div className="lg:col-span-2 flex flex-col gap-4 min-h-0">
        <SiteMap tenant={tenant} incidents={incidents} />
        <KPIStrip tenant={tenant} incidents={incidents} />
      </div>
      <IncidentFeed incidents={incidents} onResolve={(id, s) => updateIncident(id, { status: s, ackBy: "Operator AK" })} onClearAll={() => clearTenant(tenant.id)} />
    </div>
  );
}

function SiteMap({
  tenant,
  incidents,
}: {
  tenant: ReturnType<typeof getTenant>;
  incidents: Incident[];
}) {
  const activeIncidents = incidents.filter((x) => x.status !== "resolved");
  return (
    <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 relative overflow-hidden min-h-[340px]">
      <div className="absolute top-0 left-0 right-0 p-3 flex justify-between items-center z-10 bg-gradient-to-b from-slate-900 to-transparent">
        <div>
          <div className="text-xs text-slate-400">Live site map</div>
          <div className="text-sm font-semibold text-white">{tenant.name} — Campus View</div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-white">
          <span className="flex items-center gap-1">
            <Dot color="#10b981" /> OK
          </span>
          <span className="flex items-center gap-1">
            <Dot color="#f59e0b" /> ACK
          </span>
          <span className="flex items-center gap-1">
            <Dot color="#ef4444" pulse={activeIncidents.some((x) => x.status === "active")} /> SOS
          </span>
        </div>
      </div>
      <div className="absolute inset-0 map-bg" />

      {tenant.stations.map((s) => {
        const hasActive = activeIncidents.some((i) => i.stationId === s.id);
        return (
          <div
            key={s.id}
            className="absolute"
            style={{ left: `${s.x}%`, top: `${s.y}%`, transform: "translate(-50%,-50%)" }}
          >
            <div className="flex flex-col items-center">
              <div
                className="w-3 h-3 rounded-sm border border-white"
                style={{ background: hasActive ? "#ef4444" : "#10b981" }}
              />
              <div className="text-[9px] text-slate-200 mt-1 bg-slate-900/70 px-1 rounded">
                {s.name}
              </div>
            </div>
          </div>
        );
      })}

      {activeIncidents.map((i) => (
        <div
          key={i.id}
          className="absolute"
          style={{ left: `${i.x}%`, top: `${i.y}%`, transform: "translate(-50%,-50%)" }}
        >
          <div className="relative">
            <div
              className="w-5 h-5 rounded-full border-2 border-white"
              style={{ background: i.status === "active" ? "#ef4444" : "#f59e0b" }}
            />
            {i.status === "active" && (
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: "#ef4444",
                  animation: "pulseRing 1.8s cubic-bezier(0.215,0.61,0.355,1) infinite",
                }}
              />
            )}
          </div>
          <div
            className="text-[10px] text-white px-2 py-0.5 rounded mt-1 whitespace-nowrap"
            style={{ background: i.status === "active" ? "#dc2626" : "#d97706" }}
          >
            {i.status === "active" ? "SOS" : "ACK"} · {i.user}
          </div>
        </div>
      ))}
    </div>
  );
}

function KPIStrip({
  tenant,
  incidents,
}: {
  tenant: ReturnType<typeof getTenant>;
  incidents: Incident[];
}) {
  const kpis = [
    {
      label: "Active users",
      value: Math.round(tenant.seats * 0.31).toLocaleString(),
      delta: "+4.2%",
    },
    {
      label: "Alerts (session)",
      value: String(incidents.length),
      delta: incidents.length > 0 ? "live" : "—",
    },
    { label: "Avg response", value: "38s", delta: "-6s" },
    {
      label: "Stations online",
      value: `${tenant.stations.length}/${tenant.stations.length}`,
      delta: "100%",
    },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {kpis.map((k) => (
        <div key={k.label} className="bg-slate-900 border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase tracking-wide">{k.label}</div>
          <div className="text-xl font-semibold mt-1 text-white">{k.value}</div>
          <div className="text-[10px] text-emerald-400 mt-0.5">{k.delta}</div>
        </div>
      ))}
    </div>
  );
}

function IncidentFeed({
  incidents,
  onResolve,
  onClearAll,
}: {
  incidents: Incident[];
  onResolve: (id: string, s: Incident["status"]) => void;
  onClearAll: () => void;
}) {
  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 flex flex-col min-h-[340px]">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Live incident feed</div>
          <div className="text-[10px] text-slate-400">Real-time · cross-tab bus</div>
        </div>
        <div className="flex items-center gap-2">
          <Dot color="#10b981" pulse />
          {incidents.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-[10px] text-slate-400 hover:text-white"
            >
              clear
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar p-3 space-y-2">
        {incidents.length === 0 && (
          <div className="text-xs text-slate-500 text-center py-10">
            No incidents yet.
            <br />
            Trigger an SOS from the mobile app.
          </div>
        )}
        {incidents.map((i) => {
          const cardStyle =
            i.status === "active"
              ? "bg-red-950/40 border-red-800"
              : i.status === "ack"
              ? "bg-amber-950/30 border-amber-800"
              : "bg-slate-800/40 border-slate-700";
          return (
            <div key={i.id} className={`rounded-lg p-3 border slide-in ${cardStyle}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-white">
                  🚨 SOS · {i.user}
                </span>
                <Chip
                  className={
                    i.status === "active"
                      ? "bg-red-800 text-red-100"
                      : i.status === "ack"
                      ? "bg-amber-800 text-amber-100"
                      : "bg-slate-700 text-slate-300"
                  }
                >
                  {i.status.toUpperCase()}
                </Chip>
              </div>
              <div className="text-[11px] text-slate-400 mb-2">
                {i.location} · {formatRelative(i.createdAt)}
              </div>
              <div className="text-[11px] text-slate-300 mb-2">{i.detail}</div>
              {i.status === "active" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => onResolve(i.id, "ack")}
                    className="flex-1 text-[11px] py-1 rounded bg-amber-700 hover:bg-amber-600 text-white"
                  >
                    Acknowledge
                  </button>
                  <button
                    onClick={() => onResolve(i.id, "resolved")}
                    className="flex-1 text-[11px] py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white"
                  >
                    Resolve
                  </button>
                </div>
              )}
              {i.status === "ack" && (
                <button
                  onClick={() => onResolve(i.id, "resolved")}
                  className="w-full text-[11px] py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white"
                >
                  Resolve
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---- Stations view ---- */
function StationsView({
  tenant,
  incidents,
}: {
  tenant: ReturnType<typeof getTenant>;
  incidents: Incident[];
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 text-white">Alert stations</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {tenant.stations.map((s) => {
          const activeNearby = incidents.some(
            (i) => i.stationId === s.id && i.status !== "resolved"
          );
          return (
            <div
              key={s.id}
              className={`rounded-xl border p-4 transition ${
                activeNearby
                  ? "bg-red-950/30 border-red-900"
                  : "bg-slate-900 border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-white">{s.name}</span>
                <Dot color={activeNearby ? "#ef4444" : "#10b981"} pulse={activeNearby} />
              </div>
              <div className="text-[11px] text-slate-400 mb-3">
                ID {s.id} · MQTT · firmware 1.4.2
              </div>
              <Link
                href={`/station/${tenant.id}/${s.id}`}
                target="_blank"
                className="text-xs text-sky-400 hover:underline"
              >
                Open station display →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---- Users view ---- */
function UsersView({ tenant }: { tenant: ReturnType<typeof getTenant> }) {
  const users = [
    { n: tenant.sampleUser.name, r: "User", dev: "FitBeat Pulse", last: "Active now" },
    { n: "Kiran Patel", r: "Operator", dev: "—", last: "2m ago" },
    { n: "Maya Chen", r: "Admin", dev: "—", last: "1h ago" },
    { n: "Marco Rossi", r: "User", dev: "GuardBand Mini", last: "5m ago" },
    { n: "Aisha Bakare", r: "User", dev: "HealthStrap Pro", last: "12m ago" },
  ];
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 text-white">Users</h2>
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Role</th>
              <th className="text-left p-3">Paired device</th>
              <th className="text-left p-3">Last seen</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.n} className="border-t border-slate-800">
                <td className="p-3 text-white">{u.n}</td>
                <td className="p-3 text-slate-300">{u.r}</td>
                <td className="p-3 text-slate-300">{u.dev}</td>
                <td className="p-3 text-slate-400 text-xs">{u.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-3 text-xs text-slate-500 border-t border-slate-800">
          {tenant.seats.toLocaleString()} total users on this tenant · showing 5
        </div>
      </div>
    </div>
  );
}

/* ---- Billing view ---- */
function BillingView({ tenant }: { tenant: ReturnType<typeof getTenant> }) {
  const perSeat = tenant.plan === "Enterprise" ? 2.9 : 1.4;
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 text-white">Billing & subscription</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400 uppercase">Current plan</div>
          <div className="text-2xl font-bold mt-1 text-white">{tenant.plan}</div>
          <div className="text-xs text-slate-400 mt-1">Billed monthly · Stripe</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400 uppercase">Active seats</div>
          <div className="text-2xl font-bold mt-1 text-white">
            {tenant.seats.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            @ ${perSeat.toFixed(2)}/seat/mo
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400 uppercase">MRR</div>
          <div className="text-2xl font-bold mt-1 text-white">
            ${tenant.mrr.toLocaleString()}
          </div>
          <div className="text-xs text-emerald-400 mt-1">On track</div>
        </div>
      </div>
      <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-3 border-b border-slate-800 text-white font-semibold text-sm">
          Recent invoices
        </div>
        <table className="w-full text-sm">
          <tbody>
            {[
              ["INV-2026-04", "Apr 1, 2026", `$${tenant.mrr.toLocaleString()}`, "Paid"],
              ["INV-2026-03", "Mar 1, 2026", `$${tenant.mrr.toLocaleString()}`, "Paid"],
              ["INV-2026-02", "Feb 1, 2026", `$${(tenant.mrr * 0.96).toFixed(0)}`, "Paid"],
            ].map((r) => (
              <tr key={r[0]} className="border-t border-slate-800">
                <td className="p-3 text-white">{r[0]}</td>
                <td className="p-3 text-slate-300">{r[1]}</td>
                <td className="p-3 text-slate-300">{r[2]}</td>
                <td className="p-3">
                  <Chip className="bg-emerald-900/50 text-emerald-300">{r[3]}</Chip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---- Settings ---- */
function SettingsView({ tenant }: { tenant: ReturnType<typeof getTenant> }) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 text-white">Tenant settings</h2>
      <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
        {[
          ["Tenant ID", tenant.id],
          ["Display name", tenant.name],
          ["Brand primary", tenant.primary],
          ["Data residency", "us-east-1"],
          ["SSO", "Okta (SAML 2.0) — connected"],
          ["Audit log retention", "2 years"],
          ["Tenant isolation", "Postgres RLS + tenant-scoped Redis topics"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between p-3 text-sm">
            <span className="text-slate-400">{k}</span>
            <span className="text-white flex items-center gap-2">
              {k === "Brand primary" && (
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ background: v as string }}
                />
              )}
              {v}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
