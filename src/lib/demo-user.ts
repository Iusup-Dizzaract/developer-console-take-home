// There is no sign-in page in this repository. The mock API accepts
// "Bearer demo.<user id>", and the header menu lets you switch between the
// demo users of the organization. Without a stored user the API answers as
// the organization owner.

const STORAGE_KEY = "demo-user";

export function getDemoUserId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setDemoUserId(id: string): void {
  window.localStorage.setItem(STORAGE_KEY, id);
}
