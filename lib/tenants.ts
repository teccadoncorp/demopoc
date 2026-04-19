// Multi-tenant seed data. In production this comes from Postgres with RLS.
export type Tenant = {
  id: string;
  name: string;
  plan: "Enterprise" | "Business" | "Free";
  primary: string;    // tailwind-compatible hex
  accent: string;
  sites: number;
  seats: number;
  mrr: number;
  stations: { id: string; name: string; x: number; y: number }[];
  sampleUser: { name: string; initials: string };
};

export const TENANTS: Record<string, Tenant> = {
  acme: {
    id: "acme",
    name: "Acme Industries",
    plan: "Enterprise",
    primary: "#f97316",
    accent: "#fb923c",
    sites: 12,
    seats: 1842,
    mrr: 5342,
    stations: [
      { id: "s1", name: "Gate A", x: 18, y: 30 },
      { id: "s2", name: "Warehouse 3", x: 42, y: 55 },
      { id: "s3", name: "Loading Dock", x: 68, y: 22 },
      { id: "s4", name: "Cold Storage", x: 78, y: 68 },
      { id: "s5", name: "Parking Lot B", x: 28, y: 78 },
    ],
    sampleUser: { name: "Priya Sharma", initials: "PS" },
  },
  helios: {
    id: "helios",
    name: "Helios Healthcare",
    plan: "Enterprise",
    primary: "#10b981",
    accent: "#34d399",
    sites: 22,
    seats: 3106,
    mrr: 9007,
    stations: [
      { id: "h1", name: "ER Entrance", x: 22, y: 28 },
      { id: "h2", name: "Ward 4 South", x: 48, y: 48 },
      { id: "h3", name: "Pharmacy", x: 70, y: 32 },
      { id: "h4", name: "Staff Parking", x: 32, y: 72 },
      { id: "h5", name: "Loading Bay", x: 80, y: 70 },
    ],
    sampleUser: { name: "Dr. Ravi Menon", initials: "RM" },
  },
  northwind: {
    id: "northwind",
    name: "Northwind Logistics",
    plan: "Business",
    primary: "#3b82f6",
    accent: "#60a5fa",
    sites: 5,
    seats: 412,
    mrr: 577,
    stations: [
      { id: "n1", name: "Hub Gate", x: 25, y: 35 },
      { id: "n2", name: "Depot A", x: 55, y: 52 },
      { id: "n3", name: "Fueling", x: 75, y: 28 },
      { id: "n4", name: "Driver Rest", x: 35, y: 75 },
    ],
    sampleUser: { name: "Carlos Mendes", initials: "CM" },
  },
};

export const TENANT_LIST = Object.values(TENANTS);

export function getTenant(id: string): Tenant {
  return TENANTS[id] ?? TENANTS.acme;
}
