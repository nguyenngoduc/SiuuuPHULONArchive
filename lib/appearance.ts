export type Appearance = "glass" | "classic";
export type ColorScheme = "light" | "dark";
export type AppearancePreferences = { appearance: Appearance } & Record<Appearance, ColorScheme>;

const storageKey = "archive-appearance";
export const defaultAppearance: AppearancePreferences = {
  appearance: "glass",
  glass: "dark",
  classic: "dark",
};

export const appearanceScript = `
  try {
    const saved = JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)}) || "null");
    const root = document.documentElement;
    const appearance = saved?.appearance === "classic" ? "classic" : "glass";
    root.dataset.appearance = appearance;
    root.dataset.theme = saved?.[appearance] === "light" ? "light" : "dark";
    if (appearance === "classic") root.dataset.surface = "solid";
  } catch {}
`;

export function readAppearance(): AppearancePreferences {
  const root = document.documentElement;
  const appearance = root.dataset.appearance === "classic" ? "classic" : "glass";
  let saved: Partial<AppearancePreferences> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  } catch {
    // The current document still keeps its appearance when storage is blocked.
  }
  return {
    appearance,
    glass: saved?.glass === "light" ? "light" : "dark",
    classic: saved?.classic === "light" ? "light" : "dark",
    [appearance]: root.dataset.theme === "light" ? "light" : "dark",
  };
}

export function applyAppearance(preferences: AppearancePreferences) {
  const root = document.documentElement;
  root.dataset.appearance = preferences.appearance;
  root.dataset.theme = preferences[preferences.appearance];
  if (preferences.appearance === "classic") root.dataset.surface = "solid";
  else delete root.dataset.surface;

  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    // Theme changes still work for the current page.
  }
}
