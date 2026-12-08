import { Navigate, Route, Routes } from "react-router";
import { getSession } from "@/api/account";
import { brand } from "@/brands";
import { AppShell } from "@/components/app-shell";
import { shellCopy } from "@/components/app-shell.copy";
import { ErrorState } from "@/components/states";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useResource } from "@/hooks/use-resource";
import { SessionProvider } from "@/hooks/use-session";
import { BillingPage } from "@/pages/billing/billing-page";
import { KeysPage } from "@/pages/keys/keys-page";
import { MembersPage } from "@/pages/members/members-page";
import { UsagePage } from "@/pages/usage/usage-page";

export function App() {
  const session = useResource(getSession);

  if (session.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <TableSkeleton label={shellCopy.loading} />
      </div>
    );
  }
  if (session.status === "error") {
    return (
      <div className="mx-auto max-w-md p-8">
        <ErrorState message={session.message} retryLabel={shellCopy.retry} onRetry={session.reload} />
      </div>
    );
  }

  return (
    <SessionProvider session={session.data}>
      <AppShell>
        <Routes>
          <Route path="/keys" element={<KeysPage />} />
          <Route path="/usage" element={<UsagePage />} />
          <Route path="/members" element={<MembersPage />} />
          {brand.features.billing ? <Route path="/billing" element={<BillingPage />} /> : null}
          <Route path="*" element={<Navigate to="/keys" replace />} />
        </Routes>
      </AppShell>
    </SessionProvider>
  );
}
