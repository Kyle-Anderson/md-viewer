import type {
  Appearance,
  PaletteId,
  ThemePreferences
} from "./themes/types";

import {
  defaultPreferences,
  palettes
} from "./themes/palettes";

const STORAGE_KEY = "markdown-workspace-theme-settings";
const LEGACY_STORAGE_KEY = "markdown-workspace-theme";

type ResolvedAppearance = "light" | "dark";

const validAppearances: Appearance[] = [
  "system",
  "light",
  "dark"
];

const validPalettes: PaletteId[] = [
  "default",
  "accessible",
  "maroon",
  "navy",
  "sage",
  "slate",
  "sepia"
];

export function createThemeManager(
  root: HTMLElement,
  button: HTMLButtonElement
) {
  const systemPreference = window.matchMedia(
    "(prefers-color-scheme: dark)"
  );

  let preferences = readStoredPreferences();

  function readStoredPreferences(): ThemePreferences {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Partial<ThemePreferences>;

        return {
          appearance: validAppearances.includes(
            parsed.appearance as Appearance
          )
            ? parsed.appearance as Appearance
            : defaultPreferences.appearance,

          palette: validPalettes.includes(
            parsed.palette as PaletteId
          )
            ? parsed.palette as PaletteId
            : defaultPreferences.palette
        };
      } catch {
        // Invalid stored settings fall back to defaults.
      }
    }

    // Migrate the previous light/dark preference.
    const legacyTheme = localStorage.getItem(LEGACY_STORAGE_KEY);

    if (legacyTheme === "light" || legacyTheme === "dark") {
      const migratedPreferences: ThemePreferences = {
        appearance: legacyTheme,
        palette: "default"
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(migratedPreferences)
      );

      localStorage.removeItem(LEGACY_STORAGE_KEY);

      return migratedPreferences;
    }

    return {
      appearance: defaultPreferences.appearance,
      palette: defaultPreferences.palette
    };
  }

  function savePreferences(): void {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(preferences)
    );
  }

  function currentTheme(): ResolvedAppearance {
    if (preferences.appearance === "system") {
      return systemPreference.matches ? "dark" : "light";
    }

    return preferences.appearance;
  }

  function currentPalette(): PaletteId {
    return preferences.palette;
  }

  function getPreferences(): ThemePreferences {
    return { ...preferences };
  }

  function applyTheme(): void {
    const appearance = currentTheme();
    const palette = palettes[currentPalette()];
    const colors = palette[appearance];

    // Apply appearance and palette identifiers.
    root.dataset.colorMode = appearance;
    root.dataset.colorPalette = palette.id;
    root.style.colorScheme = appearance;

    // Apply palette colors as CSS custom properties.
    for (const [name, value] of Object.entries(colors)) {
      const cssVariable = `--${name.replace(
        /[A-Z]/g,
        letter => `-${letter.toLowerCase()}`
      )}`;

      root.style.setProperty(cssVariable, value);
    }

    // Retain the existing toggle button behavior for now.
    const next = appearance === "dark" ? "light" : "dark";

    button.title = `Switch to ${next} appearance`;
    button.setAttribute(
      "aria-label",
      `Switch to ${next} appearance`
    );
  }

  function setAppearance(appearance: Appearance): void {
    if (!validAppearances.includes(appearance)) {
      return;
    }

    preferences.appearance = appearance;

    savePreferences();
    applyTheme();
  }

  function setPalette(palette: PaletteId): void {
    if (!validPalettes.includes(palette)) {
      return;
    }

    preferences.palette = palette;

    savePreferences();
    applyTheme();
  }

  function toggle(): void {
    setAppearance(
      currentTheme() === "dark" ? "light" : "dark"
    );
  }

  function followSystem(): void {
    setAppearance("system");
  }

  systemPreference.addEventListener("change", () => {
    if (preferences.appearance === "system") {
      applyTheme();
    }
  });

  applyTheme();

  return {
    toggle,
    followSystem,
    currentTheme,
    currentPalette,
    getPreferences,
    setAppearance,
    setPalette
  };
}
