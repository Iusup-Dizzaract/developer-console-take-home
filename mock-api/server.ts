// Mock backend. Stands in for the real API during development and in e2e tests.
// It keeps its data in memory, one independent data set per provider.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import {
  daysAgo,
  getProvider,
  nowIso,
  resetProvider,
  usd,
  type KeyRecord,
  type Permissions,
  type ProviderData,
  type User,
} from "./db.ts";

const PORT = Number(process.env.MOCK_API_PORT ?? 4000);

const CENT = 10_000_000n;
const MIN_LIMIT = 1_000_000_000n;
const MAX_LIMIT = 100_000_000_000_000n;

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

interface Context {
  provider: ProviderData;
  user: User;
  permissions: Permissions;
  query: URLSearchParams;
  headers: IncomingMessage["headers"];
  body: Record<string, unknown>;
}

type Handler = (ctx: Context, params: string[]) => { status: number; body: unknown };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Network and database time. Real requests do not come back in a fixed time.
function latency(pathname: string): number {
  if (pathname === "/v1/keys") return 60 + Math.random() * 240;
  return 30 + Math.random() * 40;
}

function requirePermission(ctx: Context, permission: keyof Permissions): void {
  if (!ctx.permissions[permission]) {
    throw new HttpError(403, "forbidden", `Missing permission ${permission}`);
  }
}

function findKey(ctx: Context, id: string): KeyRecord {
  const key = ctx.provider.keys.find((item) => item.id === id);
  if (!key) throw new HttpError(404, "key_not_found", `No key ${id}`);
  return key;
}

function validateName(ctx: Context, raw: unknown, exceptId?: string): string {
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new HttpError(400, "validation_failed", "Invalid name", { name: "required" });
  }
  const name = raw.trim();
  if (name.length > 40) {
    throw new HttpError(400, "validation_failed", "Invalid name", { name: "too_long" });
  }
  const taken = ctx.provider.keys.some(
    (key) => key.status === "active" && key.id !== exceptId && key.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new HttpError(409, "key_name_taken", `Name ${name} is in use`);
  return name;
}

function validateLimit(raw: unknown): string | null {
  if (raw === null) return null;
  const invalid = (reason: string) =>
    new HttpError(400, "validation_failed", "Invalid monthly_limit_nano", { monthly_limit_nano: reason });
  if (typeof raw !== "string" || !/^[0-9]+$/.test(raw)) throw invalid("invalid_format");
  const value = BigInt(raw);
  if (value % CENT !== 0n) throw invalid("invalid_format");
  if (value < MIN_LIMIT) throw invalid("too_small");
  if (value > MAX_LIMIT) throw invalid("too_large");
  return value.toString();
}

const routes: Array<{ method: string; pattern: RegExp; handler: Handler }> = [
  {
    method: "GET",
    pattern: /^\/v1\/session$/,
    handler: (ctx) => ({
      status: 200,
      body: {
        user: { id: ctx.user.id, name: ctx.user.name, email: ctx.user.email },
        organization: ctx.provider.organization,
        role: ctx.user.role,
        role_label: ctx.provider.roles[ctx.user.role].label,
        permissions: ctx.permissions,
      },
    }),
  },
  {
    method: "GET",
    pattern: /^\/v1\/keys$/,
    handler: (ctx) => {
      const search = (ctx.query.get("search") ?? "").trim().toLowerCase();
      const limit = Math.min(50, Math.max(1, Number(ctx.query.get("limit") ?? 10) || 10));
      const cursor = ctx.query.get("cursor");
      const offset = cursor ? Number(Buffer.from(cursor, "base64url").toString("utf8")) || 0 : 0;
      const matching = ctx.provider.keys.filter((key) => key.name.toLowerCase().includes(search));
      const items = matching.slice(offset, offset + limit);
      const next = offset + limit < matching.length ? offset + limit : null;
      return {
        status: 200,
        body: {
          items,
          next_cursor: next === null ? null : Buffer.from(String(next)).toString("base64url"),
        },
      };
    },
  },
  {
    method: "POST",
    pattern: /^\/v1\/keys$/,
    handler: (ctx) => {
      requirePermission(ctx, "keys_create");
      const idempotencyKey = ctx.headers["idempotency-key"];
      if (typeof idempotencyKey !== "string" || idempotencyKey === "") {
        throw new HttpError(400, "idempotency_key_required", "Idempotency-Key header is required");
      }
      const replay = ctx.provider.idempotency.get(idempotencyKey);
      if (replay) return { status: 201, body: replay };

      const name = validateName(ctx, ctx.body.name);
      const secretTail = randomUUID().replaceAll("-", "");
      const key: KeyRecord = {
        id: `key_${ctx.provider.id.slice(0, 2)}${ctx.provider.nextKeyNumber++}`,
        name,
        prefix: `${ctx.provider.keyPrefix}${secretTail.slice(0, 4)}`,
        status: "active",
        created_at: nowIso(),
        last_used_at: null,
        created_by: { id: ctx.user.id, name: ctx.user.name },
        monthly_limit_nano: null,
        spent_this_month_nano: "0",
      };
      ctx.provider.keys.unshift(key);
      const body = { ...key, secret: `${ctx.provider.keyPrefix}${secretTail}` };
      ctx.provider.idempotency.set(idempotencyKey, body);
      return { status: 201, body };
    },
  },
  {
    method: "PATCH",
    pattern: /^\/v1\/keys\/([^/]+)$/,
    handler: (ctx, [id]) => {
      requirePermission(ctx, "keys_update");
      const key = findKey(ctx, id);
      if (key.status === "revoked") throw new HttpError(409, "key_revoked", "Key is revoked");

      let name = key.name;
      let limit = key.monthly_limit_nano;
      if ("name" in ctx.body) name = validateName(ctx, ctx.body.name, key.id);
      if ("monthly_limit_nano" in ctx.body) {
        if (!ctx.provider.features.spend_limits) {
          throw new HttpError(403, "feature_not_enabled", "Spend limits are not enabled for this provider");
        }
        if (!ctx.provider.roles[ctx.user.role].owner) {
          throw new HttpError(403, "forbidden", "Only an owner can change a spend limit");
        }
        limit = validateLimit(ctx.body.monthly_limit_nano);
        if (limit !== null && BigInt(limit) < BigInt(key.spent_this_month_nano)) {
          throw new HttpError(422, "limit_below_spend", "The limit is below what the key has already spent");
        }
      }
      key.name = name;
      key.monthly_limit_nano = limit;
      return { status: 200, body: key };
    },
  },
  {
    method: "POST",
    pattern: /^\/v1\/keys\/([^/]+)\/revoke$/,
    handler: (ctx, [id]) => {
      requirePermission(ctx, "keys_revoke");
      const key = findKey(ctx, id);
      if (key.status === "revoked") throw new HttpError(409, "key_revoked", "Key is revoked");
      key.status = "revoked";
      return { status: 200, body: key };
    },
  },
  {
    method: "GET",
    pattern: /^\/v1\/usage$/,
    handler: () => {
      const models = [
        { model: "atlas-large", requests: 1840, input: 2_310_000, output: 412_000, cost: "38.416" },
        { model: "atlas-small", requests: 9120, input: 5_480_000, output: 1_930_000, cost: "6.2715" },
        { model: "embed-v2", requests: 22400, input: 11_200_000, output: 0, cost: "0.000448" },
      ];
      const items = [];
      let total = 0n;
      for (let day = 0; day < 7; day++) {
        for (const [index, row] of models.entries()) {
          const factor = 100n - BigInt(day * 9 + index * 4);
          const cost = (BigInt(usd(row.cost)) * factor) / 100n;
          total += cost;
          items.push({
            date: daysAgo(day).slice(0, 10),
            model: row.model,
            requests: Math.round((row.requests * Number(factor)) / 100),
            input_tokens: Math.round((row.input * Number(factor)) / 100),
            output_tokens: Math.round((row.output * Number(factor)) / 100),
            cost_nano: cost.toString(),
          });
        }
      }
      return { status: 200, body: { items, total_cost_nano: total.toString() } };
    },
  },
  {
    method: "GET",
    pattern: /^\/v1\/members$/,
    handler: (ctx) => ({
      status: 200,
      body: {
        items: ctx.provider.users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          role_label: ctx.provider.roles[user.role].label,
          joined_at: user.joined_at,
        })),
      },
    }),
  },
  {
    method: "GET",
    pattern: /^\/v1\/billing$/,
    handler: (ctx) => {
      requirePermission(ctx, "billing_view");
      return {
        status: 200,
        body: {
          balance_nano: usd("2412.861937"),
          purchases: [
            { id: "pur_0031", created_at: daysAgo(6, 23), amount_nano: usd("1000.00"), status: "succeeded" },
            { id: "pur_0030", created_at: daysAgo(19, 8), amount_nano: usd("250.00"), status: "refunded" },
            { id: "pur_0029", created_at: daysAgo(34, 16), amount_nano: usd("2500.00"), status: "succeeded" },
            { id: "pur_0028", created_at: daysAgo(34, 16), amount_nano: usd("2500.00"), status: "failed" },
          ],
        },
      };
    },
  },
  // Not part of the real API: lists the demo users for the user switcher.
  {
    method: "GET",
    pattern: /^\/__mock\/users$/,
    handler: (ctx) => ({
      status: 200,
      body: {
        items: ctx.provider.users.map((user) => ({
          id: user.id,
          name: user.name,
          role_label: ctx.provider.roles[user.role].label,
        })),
      },
    }),
  },
  // Not part of the real API: restores the seed data. Used by e2e tests.
  {
    method: "POST",
    pattern: /^\/__mock\/reset$/,
    handler: (ctx) => {
      resetProvider(ctx.provider.id);
      return { status: 200, body: { ok: true } };
    },
  },
];

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  if (chunks.length === 0) return {};
  try {
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, "validation_failed", "Body is not valid JSON");
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

function authenticate(provider: ProviderData, header: string | undefined): User {
  // No header: the organization owner, so the app works without a sign-in page.
  if (!header) return provider.users[0];
  const match = /^Bearer demo\.(.+)$/.exec(header);
  const user = match && provider.users.find((item) => item.id === match[1]);
  if (!user) throw new HttpError(401, "unauthenticated", "Unknown demo user");
  return user;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const pathname = url.pathname.replace(/^\/api/, "");
  try {
    const providerHeader = req.headers["x-provider"];
    const provider = getProvider(typeof providerHeader === "string" ? providerHeader : undefined);
    const route = routes.find((item) => item.method === req.method && item.pattern.test(pathname));
    if (!route) throw new HttpError(404, "not_found", `No route ${req.method} ${pathname}`);

    const user = authenticate(provider, req.headers.authorization);
    const body = req.method === "GET" ? {} : await readBody(req);
    await sleep(latency(pathname));

    const params = route.pattern.exec(pathname)?.slice(1) ?? [];
    const result = route.handler(
      {
        provider,
        user,
        permissions: provider.roles[user.role].permissions,
        query: url.searchParams,
        headers: req.headers,
        body,
      },
      params,
    );
    send(res, result.status, result.body);
  } catch (error) {
    if (error instanceof HttpError) {
      send(res, error.status, {
        error: { code: error.code, message: error.message, ...(error.fields ? { fields: error.fields } : {}) },
      });
      return;
    }
    console.error(error);
    send(res, 500, { error: { code: "internal", message: "Unexpected error" } });
  }
});

server.listen(PORT, () => {
  console.log(`mock api listening on http://localhost:${PORT}`);
});
