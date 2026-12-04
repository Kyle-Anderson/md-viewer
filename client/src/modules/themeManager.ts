
const STORAGE_KEY = "markdown-workspace-theme";

type Theme = "light" | "dark";

export function createThemeManager(
  root: HTMLElement,
  button: HTMLButtonElement
) {
  const systemPreference = window.matchMedia(
    "(prefers-color-scheme: dark)"
  );

  let manualTheme = readStoredTheme();

  function readStoredTheme(): Theme | null {
    const stored = localStorage.getItem(STORAGE_KEY);

    return stored === "light" || stored === "dark"
      ? stored
      : null;
  }

  function currentTheme(): Theme {
    return manualTheme ??
      (systemPreference.matches ? "dark" : "light");
  }

  function applyTheme(): void {
    const theme = currentTheme();

    root.dataset.colorMode = theme;
    root.style.colorScheme = theme;

    const next = theme === "dark" ? "light" : "dark";

    button.title = `Switch to ${next} theme`;
    button.setAttribute(
      "aria-label",
      `Switch to ${next} theme`
    );
  }

  function toggle(): void {
    manualTheme = currentTheme() === "dark"
      ? "light"
      : "dark";

    localStorage.setItem(STORAGE_KEY, manualTheme);
    applyTheme();
  }

  function followSystem(): void {
    manualTheme = null;
    localStorage.removeItem(STORAGE_KEY);
    applyTheme();
  }

  systemPreference.addEventListener("change", () => {
    if (manualTheme === null) applyTheme();
  });

  applyTheme();

  return {
    toggle,
    followSystem,
    currentTheme
  };
}
