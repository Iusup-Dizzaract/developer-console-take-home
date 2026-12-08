// In-memory data of the mock backend. One independent data set per provider.

export type ProviderId = "polarfox" | "brickyard";

export interface Permissions {
  keys_create: boolean;
  keys_update: boolean;
  keys_revoke: boolean;
  members_invite: boolean;
  billing_view: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  joined_at: string;
}

export interface KeyRecord {
  id: string;
  name: string;
  prefix: string;
  status: "active" | "revoked";
  created_at: string;
  last_used_at: string | null;
  created_by: { id: string; name: string };
  monthly_limit_nano: string | null;
  spent_this_month_nano: string;
}

export interface ProviderData {
  id: ProviderId;
  organization: { id: string; name: string };
  keyPrefix: string;
  features: { spend_limits: boolean };
  roles: Record<string, { label: string; permissions: Permissions; owner?: boolean }>;
  users: User[];
  keys: KeyRecord[];
  idempotency: Map<string, unknown>;
  nextKeyNumber: number;
}

const ALL: Permissions = {
  keys_create: true,
  keys_update: true,
  keys_revoke: true,
  members_invite: true,
  billing_view: true,
};
const NONE: Permissions = {
  keys_create: false,
  keys_update: false,
  keys_revoke: false,
  members_invite: false,
  billing_view: false,
};

const DAY = 24 * 60 * 60 * 1000;
const startedAt = Date.now();

function daysAgo(days: number, hour = 9): string {
  const date = new Date(startedAt - days * DAY);
  date.setUTCHours(hour, 30, 0, 0);
  return date.toISOString().replace(".000Z", "Z");
}

export function usd(amount: string): string {
  const [whole, cents = ""] = amount.split(".");
  return (BigInt(whole) * 1_000_000_000n + BigInt(cents.padEnd(9, "0"))).toString();
}

interface KeySeed {
  name: string;
  createdDaysAgo: number;
  usedDaysAgo: number | null;
  by: number;
  spent?: string;
  limit?: string;
  revoked?: boolean;
}

// Newest first.
const KEY_SEEDS: KeySeed[] = [
  { name: "ingest-eu-11", createdDaysAgo: 2, usedDaysAgo: 0, by: 1, spent: "3.07" },
  { name: "ingest-eu-10", createdDaysAgo: 3, usedDaysAgo: 0, by: 1, spent: "18.90" },
  { name: "support-chatbot", createdDaysAgo: 9, usedDaysAgo: 0, by: 0, spent: "96.12" },
  { name: "ingest-us-1", createdDaysAgo: 14, usedDaysAgo: 1, by: 1, spent: "41.55" },
  { name: "ingest-eu-2", createdDaysAgo: 21, usedDaysAgo: 0, by: 1, spent: "12.40" },
  { name: "ingest-eu-1", createdDaysAgo: 21, usedDaysAgo: 0, by: 1, spent: "57.31" },
  { name: "data-team-notebooks", createdDaysAgo: 30, usedDaysAgo: 2, by: 2, spent: "310.00", limit: "500.00" },
  { name: "ci-runner", createdDaysAgo: 44, usedDaysAgo: 0, by: 1, spent: "0.84" },
  { name: "mobile-app-staging", createdDaysAgo: 58, usedDaysAgo: 4, by: 0, spent: "7.02" },
  { name: "mobile-app-production", createdDaysAgo: 58, usedDaysAgo: 0, by: 0, spent: "1840.25" },
  { name: "checkout-service", createdDaysAgo: 73, usedDaysAgo: 0, by: 1, spent: "629.48" },
  { name: "local-dev", createdDaysAgo: 90, usedDaysAgo: null, by: 2 },
  { name: "partner-sandbox", createdDaysAgo: 120, usedDaysAgo: 61, by: 0, revoked: true },
  { name: "old-prototype", createdDaysAgo: 200, usedDaysAgo: 150, by: 0, revoked: true },
];

function seedKeys(provider: Omit<ProviderData, "keys" | "idempotency" | "nextKeyNumber">): KeyRecord[] {
  return KEY_SEEDS.map((seed, index) => {
    const author = provider.users[seed.by];
    return {
      id: `key_${provider.id.slice(0, 2)}${String(index + 1).padStart(3, "0")}`,
      name: seed.name,
      prefix: `${provider.keyPrefix}${(0x3f9a + index * 0x1c7).toString(16)}`,
      status: seed.revoked ? "revoked" : "active",
      created_at: daysAgo(seed.createdDaysAgo),
      last_used_at: seed.usedDaysAgo === null ? null : daysAgo(seed.usedDaysAgo, 14),
      created_by: { id: author.id, name: author.name },
      monthly_limit_nano: seed.limit && provider.features.spend_limits ? usd(seed.limit) : null,
      spent_this_month_nano: usd(seed.spent ?? "0"),
    };
  });
}

function build(base: Omit<ProviderData, "keys" | "idempotency" | "nextKeyNumber">): ProviderData {
  return { ...base, keys: seedKeys(base), idempotency: new Map(), nextKeyNumber: 100 };
}

function createProviders(): Record<ProviderId, ProviderData> {
  return {
    polarfox: build({
      id: "polarfox",
      organization: { id: "org_pf_lumen", name: "Lumen Robotics" },
      keyPrefix: "pf_live_",
      features: { spend_limits: true },
      roles: {
        owner: { label: "Owner", permissions: ALL, owner: true },
        admin: { label: "Admin", permissions: { ...ALL, billing_view: false } },
        developer: { label: "Developer", permissions: { ...NONE, keys_create: true } },
        viewer: { label: "Viewer", permissions: NONE },
      },
      users: [
        { id: "u_olivia", name: "Olivia Hart", email: "olivia@lumen.example", role: "owner", joined_at: daysAgo(400) },
        { id: "u_adam", name: "Adam Reyes", email: "adam@lumen.example", role: "admin", joined_at: daysAgo(310) },
        { id: "u_dana", name: "Dana Kim", email: "dana@lumen.example", role: "developer", joined_at: daysAgo(120) },
        { id: "u_victor", name: "Victor Mills", email: "victor@lumen.example", role: "viewer", joined_at: daysAgo(35) },
      ],
    }),
    brickyard: build({
      id: "brickyard",
      organization: { id: "org_by_tidewater", name: "Tidewater Logistics" },
      keyPrefix: "by_live_",
      features: { spend_limits: false },
      roles: {
        owner: { label: "Owner", permissions: ALL, owner: true },
        maintainer: { label: "Maintainer", permissions: { ...ALL, billing_view: false } },
        member: { label: "Member", permissions: { ...NONE, keys_create: true } },
        auditor: { label: "Auditor", permissions: { ...NONE, billing_view: true } },
      },
      users: [
        { id: "u_bea", name: "Bea Lindqvist", email: "bea@tidewater.example", role: "owner", joined_at: daysAgo(520) },
        { id: "u_marco", name: "Marco Silva", email: "marco@tidewater.example", role: "maintainer", joined_at: daysAgo(260) },
        { id: "u_mina", name: "Mina Okafor", email: "mina@tidewater.example", role: "member", joined_at: daysAgo(90) },
        { id: "u_arlo", name: "Arlo Novak", email: "arlo@tidewater.example", role: "auditor", joined_at: daysAgo(12) },
      ],
    }),
  };
}

let providers = createProviders();

export function getProvider(id: string | undefined): ProviderData {
  return id === "brickyard" ? providers.brickyard : providers.polarfox;
}

export function resetProvider(id: ProviderId): void {
  providers = { ...providers, [id]: createProviders()[id] };
}

export function nowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

export { daysAgo };
