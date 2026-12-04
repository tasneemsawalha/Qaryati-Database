// The map page's data, kept for the session so coming back to the map is
// instant. Cleared after an import so new villages show up.
let value: unknown = null;
export const atlasCache = {
  get: <T>() => value as T | null,
  set: (next: unknown) => {
    value = next;
  },
};
export const clearAtlasCache = () => {
  value = null;
};
