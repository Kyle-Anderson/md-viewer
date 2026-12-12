export type Appearance = "system" | "light" | "dark";

export type PaletteId =
  | "default"
  | "accessible"
  | "maroon"
  | "navy"
  | "sage"
  | "slate"
  | "sepia";

export interface ThemeColors {
  canvasDefault: string;
  canvasSubtle: string;
  canvasInset: string;

  borderDefault: string;
  borderMuted: string;

  fgDefault: string;
  fgMuted: string;
  fgSubtle: string;

  accentFg: string;
  accentSubtle: string;

  successFg: string;
  warningFg: string;
  dangerFg: string;
  infoFg: string;

  buttonBg: string;
  buttonHover: string;

  focusRing: string;
  shadow: string;
}

export interface ThemePalette {
  id: PaletteId;
  name: string;
  description: string;
  light: ThemeColors;
  dark: ThemeColors;
}

export interface ThemePreferences {
  appearance: Appearance;
  palette: PaletteId;
}
