// Five stops per gradient, in the order printed by Damir Sokolovsky:
// https://x.com/heydamir/status/2127852614994075657
export interface Palette {
  name: string;
  texture: string;
  colors: [string, string, string, string, string];
  appearance: "dark" | "light";
  accent: number;
}

export const palettes: Palette[] = [
  { name: "Indigo hour", texture: "Hatching", colors: ["#23284F", "#403D6E", "#826897", "#DBA29E", "#F4C99E"], appearance: "dark", accent: 3 },
  { name: "Cedar smoke", texture: "Flow lines", colors: ["#1E1A17", "#3A312A", "#685B50", "#A09487", "#CFC6BA"], appearance: "dark", accent: 3 },
  { name: "Moon haze", texture: "Film grain", colors: ["#3A404E", "#A19D98", "#E2D8C7", "#747883", "#232836"], appearance: "dark", accent: 2 },
  { name: "Kyoto dusk", texture: "Digits", colors: ["#0A1633", "#1E3D6E", "#8294A8", "#EBAE7E", "#E66C27"], appearance: "dark", accent: 4 },
  { name: "Harbor dawn", texture: "Ring halftone", colors: ["#0F1A30", "#263953", "#62687C", "#B28887", "#D9AB9E"], appearance: "dark", accent: 3 },
  { name: "Moss light", texture: "Engraving", colors: ["#DFE3D3", "#A6B79C", "#5D765D", "#223225", "#090D0A"], appearance: "light", accent: 2 },
  { name: "Yuzu grove", texture: "Triangle dots", colors: ["#F3EFD2", "#E9DEA1", "#CFC770", "#99A454", "#5B6E3B"], appearance: "light", accent: 4 },
  { name: "Aurora field", texture: "LED matrix", colors: ["#8AAEDB", "#9BC79F", "#487F48", "#0F271A", "#050807"], appearance: "light", accent: 2 },
  { name: "Sage horizon", texture: "Hex dots", colors: ["#0E1A31", "#2B4872", "#7C9FC4", "#9DBB87", "#6F9658"], appearance: "dark", accent: 3 },
  { name: "Kelp forest", texture: "Fluted glass", colors: ["#08130F", "#15332F", "#51664D", "#A5A36E", "#E3D7A4"], appearance: "dark", accent: 3 },
  { name: "Low tide", texture: "Wave lines", colors: ["#C8D5C7", "#86B1AC", "#3E767E", "#173C4A", "#0A1A24"], appearance: "light", accent: 2 },
  { name: "Fuji morning", texture: "Contour bands", colors: ["#F4EAE2", "#ECC8B8", "#C0B7BE", "#7989A7", "#3E5079"], appearance: "light", accent: 4 },
  { name: "Snow country", texture: "ASCII", colors: ["#D6DADF", "#C7CDD4", "#9BA2AC", "#59606B", "#252A32"], appearance: "light", accent: 3 },
  { name: "Lantern dusk", texture: "Braille", colors: ["#28344F", "#65637A", "#C1AC9A", "#BDA6A3", "#8E939E"], appearance: "dark", accent: 2 },
  { name: "Tottori dunes", texture: "Mezzotint", colors: ["#1A2B4A", "#476285", "#B2B4AF", "#CCA371", "#A9733F"], appearance: "dark", accent: 3 },
  { name: "Autumn ridge", texture: "Diamond dots", colors: ["#24160F", "#5D2E1C", "#A45631", "#D38D5C", "#EAC08C"], appearance: "dark", accent: 3 },
  { name: "Persimmon haze", texture: "Bayer dither", colors: ["#C4CCD3", "#D3BEB8", "#E0A68F", "#E28058", "#D45530"], appearance: "light", accent: 4 },
  { name: "Plum ember", texture: "Pixel dither", colors: ["#2A0E16", "#8F302B", "#BB866C", "#8CBBC4", "#D8D3DC"], appearance: "dark", accent: 3 },
  { name: "Shrine gate", texture: "CRT scanlines", colors: ["#10121E", "#2D1827", "#7C2D32", "#C57B71", "#E2D3CE"], appearance: "dark", accent: 3 },
  { name: "Red horizon", texture: "Halftone", colors: ["#0C0B0C", "#7A2621", "#D7585E", "#EEB0BD", "#C2C6CD"], appearance: "dark", accent: 2 },
];

export function paletteId(palette: Palette) {
  return palette.name.toLowerCase().replaceAll(" ", "-");
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map(start => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function applyPalette(palette: Palette | null) {
  const root = document.documentElement;
  if (!palette) {
    root.dataset.theme = "dark";
    delete root.dataset.palette;
    return;
  }
  const { colors, accent } = palette;
  const byLuminance = [...colors].sort((a, b) => luminance(a) - luminance(b));
  const id = paletteId(palette);
  root.style.setProperty("--palette-base", colors[0]);
  root.style.setProperty("--palette-dark", byLuminance[0]);
  root.style.setProperty("--palette-light", byLuminance[4]);
  root.style.setProperty("--palette-shadow", byLuminance[1]);
  root.style.setProperty("--palette-mid", byLuminance[2]);
  root.style.setProperty("--palette-soft", byLuminance[3]);
  root.style.setProperty("--palette-accent", colors[accent]);
  root.style.setProperty("--palette-print", `url("/palettes/${id}.webp")`);
  root.dataset.theme = palette.appearance;
  root.dataset.palette = id;
}
