"use client";

import Link from "next/link";
import { useState } from "react";
import { TENANT_LIST } from "@/lib/tenants";
import { Chip } from "@/components/ui";

export default function Landing() {
  const [tenant, setTenant] = useState(TENANT_LIST[0].id);
  const t = TENANT_LIST.find((x) => x.id === tenant)!;

  return (
    <main className="min-h-screen text-slate-100">
      {/* Top bar */}
      <header className="border-b border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white font-bold text-lg"
              style={{ boxShadow: "0 4px 20px rgba(239,68,68,0.4)" }}
            >
              S
            </div>
            <div>
              <div className="text-xl font-bold">SafeGuard Platform</div>
              <div className="text-xs text-slate-400">
                Interactive POC · Next.js · Multi-tenant
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Chip className="bg-emerald-900/50 text-emerald-300">
              ● All systems live
            </Chip>
            <Chip className="bg-slate-800 text-slate-300">v0.2 · Demo</Chip>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="max-w-3xl mb-10">
          <div className="text-xs font-semibold text-rose-400 tracking-widest mb-3">
            PERSONAL SAFETY + HEALTH
          </div>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
            One backend. Two products.
            <br />
            <span className="text-rose-400">Real-time everywhere.</span>
          </h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Tap SOS on the phone. Watch the corporate dashboard receive the
            alert and the nearest physical alert station light up — live, in a
            separate browser tab. Switch tenants to see true multi-tenant
            isolation: different data, different theme, isolated incident
            streams.
          </p>
        </div>

        {/* Tenant picker */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 mb-8">
          <div className="text-xs text-slate-400 uppercase tracking-wider mb-3">
            Active tenant
          </div>
          <div className="flex flex-wrap gap-2">
            {TENANT_LIST.map((x) => (
              <button
                key={x.id}
                onClick={() => setTenant(x.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition ${
                  tenant === x.id
                    ? "bg-slate-800 text-white ring-2"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
                style={
                  tenant === x.id
                    ? ({ "--tw-ring-color": x.primary } as React.CSSProperties)
                    : undefined
                }
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: x.primary }}
                />
                <span className="font-medium">{x.name}</span>
                <Chip className="bg-slate-700 text-slate-300">{x.plan}</Chip>
              </button>
            ))}
          </div>
        </div>

        {/* Three launch cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <LaunchCard
            title="Consumer mobile app"
            subtitle="Free tier"
            desc="SOS button · live GPS · BLE wearable pairing · sponsored feed. Open on your phone for full effect."
            href={`/m/${t.id}`}
            tenant={t.name}
            color={t.primary}
            cta="Open mobile app"
            icon="📱"
          />
          <LaunchCard
            title="Corporate dashboard"
            subtitle="Paid SaaS"
            desc="Multi-tenant console · live site map · incident feed · billing. Leave this open in one tab."
            href={`/dashboard/${t.id}`}
            tenant={t.name}
            color={t.primary}
            cta="Open dashboard"
            icon="🖥️"
          />
          <LaunchCard
            title="Alert station"
            subtitle="Physical device"
            desc={`Station display at ${t.stations[0].name}. Goes red when SOS fires nearby. MQTT-style push.`}
            href={`/station/${t.id}/${t.stations[0].id}`}
            tenant={t.name}
            color={t.primary}
            cta="Open station display"
            icon="🚨"
          />
        </div>

        {/* How to demo */}
        <div className="bg-gradient-to-r from-rose-950/40 to-slate-900 border border-rose-900/50 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center text-xl shrink-0">
              ▶
            </div>
            <div>
              <div className="font-semibold mb-2 text-lg">
                How to run the demo (30 seconds)
              </div>
              <ol className="space-y-1.5 text-sm text-slate-300 list-decimal list-inside">
                <li>
                  Open <span className="text-rose-300">dashboard</span> and{" "}
                  <span className="text-rose-300">alert station</span> in two
                  new browser tabs.
                </li>
                <li>
                  Come back to this tab, open the{" "}
                  <span className="text-rose-300">mobile app</span>.
                </li>
                <li>
                  Tap the red <strong>SOS</strong> button. All three views
                  update live over the cross-tab event bus — this is what a
                  real WebSocket push looks like.
                </li>
                <li>
                  On the dashboard, click <em>Acknowledge</em> then{" "}
                  <em>Resolve</em>. The station updates in real time.
                </li>
                <li>
                  Switch tenants to prove data isolation: Acme&apos;s incidents
                  never appear on Helios.
                </li>
              </ol>
            </div>
          </div>
        </div>

        {/* Tech under the hood */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-slate-400">
          <TechCard
            title="Next.js 14 App Router"
            body="/m, /dashboard, /station — dynamic [tenant] segment = real multi-tenant routing"
          />
          <TechCard
            title="Event bus"
            body="BroadcastChannel + storage events simulate tenant-scoped WebSocket topics"
          />
          <TechCard
            title="Per-tenant theming"
            body="Color, plan, users, stations all change with URL — zero leak across tenants"
          />
          <TechCard
            title="In production"
            body="Next → NestJS + Postgres RLS + Redis Streams + MQTT for physical stations"
          />
        </div>
      </div>

      <footer className="border-t border-slate-800 mt-16 py-6 text-center text-xs text-slate-500">
        SafeGuard Platform POC · shared event bus simulates the production WebSocket layer.
      </footer>
    </main>
  );
}

function LaunchCard({
  title,
  subtitle,
  desc,
  href,
  tenant,
  color,
  cta,
  icon,
}: {
  title: string;
  subtitle: string;
  desc: string;
  href: string;
  tenant: string;
  color: string;
  cta: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      target="_blank"
      className="group relative bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 transition block"
    >
      <div
        className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
        style={{ background: color }}
      />
      <div className="flex items-center justify-between mb-3">
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-2xl">
          {icon}
        </div>
        <Chip className="bg-slate-800 text-slate-300">{subtitle}</Chip>
      </div>
      <div className="text-lg font-semibold mb-1">{title}</div>
      <div className="text-xs text-slate-400 mb-3">Tenant: {tenant}</div>
      <p className="text-sm text-slate-300 mb-4 leading-relaxed">{desc}</p>
      <div
        className="inline-flex items-center gap-2 text-sm font-semibold group-hover:gap-3 transition-all"
        style={{ color }}
      >
        {cta} <span>→</span>
      </div>
    </Link>
  );
}

function TechCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3">
      <div className="text-slate-200 font-semibold mb-1">{title}</div>
      <div className="leading-snug">{body}</div>
    </div>
  );
}
