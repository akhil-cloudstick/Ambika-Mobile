/* Web build of secureStorage.ts — expo-secure-store has no web
 * implementation, so the browser's localStorage stands in. Not encrypted:
 * it is the same place the web staff app keeps its session. Guarded for
 * environments with no window (static rendering). */
function store(): Storage | null {
  return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
}

export async function getItemAsync(key: string): Promise<string | null> {
  return store()?.getItem(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  store()?.setItem(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  store()?.removeItem(key);
}
