import { useCallback, useEffect, useState } from "react";
import { listKeys } from "@/api/keys";
import type { ApiKey } from "@/api/types";
import { errorMessage } from "@/lib/error-messages";

export type KeysState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: ApiKey[]; nextCursor: string | null; loadingMore: boolean };

export function useKeys(search: string) {
  const [state, setState] = useState<KeysState>({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    listKeys({ search })
      .then((page) => {
        setState({ status: "ready", items: page.items, nextCursor: page.next_cursor, loadingMore: false });
      })
      .catch((error: unknown) => {
        setState({ status: "error", message: errorMessage(error) });
      });
  }, [search, reloadCount]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setReloadCount((count) => count + 1);
  }, []);

  const loadMore = useCallback(async () => {
    if (state.status !== "ready" || !state.nextCursor || state.loadingMore) return;
    setState({ ...state, loadingMore: true });
    try {
      const page = await listKeys({ search, cursor: state.nextCursor });
      setState({
        status: "ready",
        items: [...state.items, ...page.items],
        nextCursor: page.next_cursor,
        loadingMore: false,
      });
    } catch (error) {
      setState({ status: "error", message: errorMessage(error) });
    }
  }, [search, state]);

  /** Puts a changed key back into the list without loading the list again. */
  const replaceKey = useCallback((key: ApiKey) => {
    setState((current) =>
      current.status === "ready"
        ? { ...current, items: current.items.map((item) => (item.id === key.id ? key : item)) }
        : current,
    );
  }, []);

  return { state, reload, loadMore, replaceKey };
}
