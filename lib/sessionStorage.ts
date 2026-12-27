// Supabase stores the session and PKCE verifier under distinct keys. Keep
// both in SecureStore, including when the user metadata exceeds 2 KiB.
type Vault = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, data: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};
const prefix = "skillbox.parts.v1:";
const limit = 512;
const maxParts = 256;

function parts(key: string, value: string | null) {
  if (!value?.startsWith(prefix)) return null;
  const match = /^([01]):(\d+):(\d+)$/.exec(value.slice(prefix.length));
  if (!match || +match[2] < 1 || +match[2] > maxParts)
    throw Error("Unable to read saved sign-in.");
  const slot = Number(match[1]);
  return {
    slot,
    size: Number(match[3]),
    keys: Array.from({ length: Number(match[2]) }, (_, i) =>
      [key, "part", slot, i].join("."),
    ),
  };
}

export function sessionStorage(vault: Vault) {
  // Serialize reads with rotations so they never see partially retired parts.
  let tail = Promise.resolve();
  function run<T>(work: () => Promise<T>) {
    const result = tail.then(work);
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  const retire = async (keys: string[]) => {
    await Promise.allSettled(keys.map((key) => vault.deleteItemAsync(key)));
  };
  return {
    getItem: (key: string) =>
      run(async () => {
        const stored = await vault.getItemAsync(key);
        const manifest = parts(key, stored);
        if (!manifest) return stored; // Read existing single-entry sessions.
        const chunks = await Promise.all(
          manifest.keys.map((k) => vault.getItemAsync(k)),
        );
        const value = chunks.join("");
        if (chunks.includes(null) || value.length !== manifest.size)
          throw Error("Saved sign-in is incomplete. Please sign in again.");
        return value;
      }),
    setItem: (key: string, value: string) =>
      run(async () => {
        const old = parts(key, await vault.getItemAsync(key));
        if (value.length <= limit && !value.startsWith(prefix)) {
          await vault.setItemAsync(key, value);
        } else {
          const chunks: string[] = [];
          for (let start = 0; start < value.length;) {
            let end = Math.min(start + limit, value.length);
            if (end < value.length && /[\uD800-\uDBFF]/.test(value[end - 1]))
              end--;
            chunks.push(value.slice(start, end));
            if (chunks.length > maxParts)
              throw Error("Sign-in data too large.");
            start = end;
          }
          const slot = old?.slot === 0 ? 1 : 0;
          const manifest =
            prefix + [slot, chunks.length, value.length].join(":");
          const next = parts(key, manifest)!;
          try {
            for (const [i, k] of next.keys.entries())
              await vault.setItemAsync(k, chunks[i]);
            // Publish only after all parts were written. A failed rotation
            // leaves the previous session readable.
            await vault.setItemAsync(key, manifest);
          } catch (err) {
            await retire(next.keys);
            throw err;
          }
        }
        if (old) await retire(old.keys);
      }),
    removeItem: (key: string) =>
      run(async () => {
        const value = await vault.getItemAsync(key);
        await vault.deleteItemAsync(key);
        let old;
        try {
          old = parts(key, value);
        } catch {
          // A malformed index cannot tell us which slot is active. Only an
          // explicit removal should retire both slots in that case.
          for (const slot of [0, 1]) {
            for (let start = 0; start < maxParts; start += 16)
              await retire(
                Array.from({ length: 16 }, (_, i) =>
                  [key, "part", slot, start + i].join("."),
                ),
              );
          }
          return;
        }
        if (old) await retire(old.keys);
      }),
  };
}
