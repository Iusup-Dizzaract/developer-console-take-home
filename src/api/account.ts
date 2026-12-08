import { request } from "@/api/client";
import type { Billing, DemoUser, Member, Session, UsageReport } from "@/api/types";

export function getSession(): Promise<Session> {
  return request<Session>("/v1/session");
}

export function getUsage(): Promise<UsageReport> {
  return request<UsageReport>("/v1/usage");
}

export function listMembers(): Promise<{ items: Member[] }> {
  return request<{ items: Member[] }>("/v1/members");
}

export function getBilling(): Promise<Billing> {
  return request<Billing>("/v1/billing");
}

/** Mock-only endpoint behind the demo user switcher. */
export function listDemoUsers(): Promise<{ items: DemoUser[] }> {
  return request<{ items: DemoUser[] }>("/__mock/users");
}
