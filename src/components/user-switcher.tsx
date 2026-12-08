import { useId } from "react";
import { listDemoUsers } from "@/api/account";
import { shellCopy } from "@/components/app-shell.copy";
import { useResource } from "@/hooks/use-resource";
import { setDemoUserId } from "@/lib/demo-user";

/** Demo only: lets you look at the console as another member of the organization. */
export function UserSwitcher({ currentUserId }: { currentUserId: string }) {
  const id = useId();
  const users = useResource(listDemoUsers);
  if (users.status !== "ready") return null;

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="hidden text-xs text-muted-foreground sm:block">
        {shellCopy.demoUser}
      </label>
      <select
        id={id}
        aria-label={shellCopy.demoUser}
        value={currentUserId}
        onChange={(event) => {
          setDemoUserId(event.target.value);
          window.location.reload();
        }}
        className="h-9 max-w-44 rounded-control border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
      >
        {users.data.items.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name} ({user.role_label})
          </option>
        ))}
      </select>
    </div>
  );
}
