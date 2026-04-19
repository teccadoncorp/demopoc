"use client";
import React from "react";

export function Dot({ color = "#10b981", pulse = false, size = 8 }: { color?: string; pulse?: boolean; size?: number }) {
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <span className="w-full h-full rounded-full" style={{ background: color }} />
      {pulse && (
        <span
          className="absolute inset-0 rounded-full"
          style={{
            background: color,
            animation: "pulseRing 1.8s cubic-bezier(0.215,0.61,0.355,1) infinite",
          }}
        />
      )}
    </span>
  );
}

export function Chip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${className}`}>
      {children}
    </span>
  );
}

export function TenantBadge({ name, color, plan }: { name: string; color: string; plan: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-slate-100">{name}</span>
        <span className="text-[10px] text-slate-400">{plan}</span>
      </div>
    </div>
  );
}

export function formatRelative(ts: number) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}
