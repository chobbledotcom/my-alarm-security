import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";

const GALLERY_PAGE_PATH = fileURLToPath(
  new URL("../pages/gallery.md", import.meta.url),
);
const TRAILING_EXT_ARTIFACT = /-(?:jpe?g|png|webp)$/i;
const TOKEN_PATTERN =
  /\bi-on16\b|\bi-on\b|\b9427-9448\b|\bts900-ts900e\b|[^-\s]+/gi;

const EXACT_TOKENS = {
  pyronix: "Pyronix",
  texecom: "Texecom",
  scantronic: "Scantronic",
  honeywell: "Honeywell",
  menvier: "Menvier",
  visonic: "Visonic",
  eaton: "Eaton",
  intellisense: "Intellisense",
  optima: "Optima",
  paragon: "Paragon",
  risco: "Risco",
  accenta: "Accenta",
  galaxy: "Galaxy",
  compact: "Compact",
  enforcer: "Enforcer",
  premier: "Premier",
  elite: "Elite",
  veritas: "Veritas",
  smartcom: "SmartCom",
  powermaster: "PowerMaster",
  powermax: "PowerMax",
  g3: "G3",
  gen4: "Gen4",
  r8: "R8",
  "76s": "76s",
  ts400: "TS400",
  ts900: "TS900",
  ts900e: "TS900e",
  "i-on": "i-on",
  "i-on16": "i-on16",
  "9427-9448": "9427 / 9448",
  "ts900-ts900e": "TS900 / TS900e",
};

const capitaliseWord = (word) =>
  word ? `${word[0].toUpperCase()}${word.slice(1)}` : word;

const formatPanelLabel = (imagePath) => {
  const stem = path
    .basename(imagePath, path.extname(imagePath))
    .replace(TRAILING_EXT_ARTIFACT, "");
  const tokens = stem.match(TOKEN_PATTERN) || [];

  return tokens
    .map((token, index) => {
      const lower = token.toLowerCase();
      if (EXACT_TOKENS[lower]) return EXACT_TOKENS[lower];
      return index === 0 ? capitaliseWord(lower) : lower;
    })
    .join(" ");
};

const normaliseAssetPath = (value) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return null;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
};

const slugifyBrand = (name, usedSlugs) => {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "brand";

  let candidate = base;
  let suffix = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
};

const buildPanelGallery = () => {
  if (!fs.existsSync(GALLERY_PAGE_PATH)) {
    throw new Error(`Gallery page not found: ${GALLERY_PAGE_PATH}`);
  }

  const { data } = matter.read(GALLERY_PAGE_PATH);
  if (!Array.isArray(data.panel_brands)) {
    throw new Error(
      `Expected panel_brands array in ${GALLERY_PAGE_PATH} frontmatter`,
    );
  }

  const usedSlugs = new Set();
  let globalIndex = 0;

  const brands = data.panel_brands
    .map((entry) => {
      const name = typeof entry?.name === "string" ? entry.name.trim() : "";
      if (!name) return null;

      const slug = slugifyBrand(name, usedSlugs);
      const logo = normaliseAssetPath(entry.logo);
      const summary =
        typeof entry.summary === "string" && entry.summary.trim()
          ? entry.summary.trim()
          : null;

      const rawPanels = Array.isArray(entry.panels) ? entry.panels : [];
      const panels = rawPanels
        .map((panel) => {
          const image = normaliseAssetPath(panel?.image);
          if (!image) return null;
          const customLabel =
            typeof panel.label === "string" ? panel.label.trim() : "";
          const label = customLabel || formatPanelLabel(image);
          return {
            image,
            label,
            alt: label,
            brand: name,
            brandSlug: slug,
            index: globalIndex++,
          };
        })
        .filter(Boolean);

      if (panels.length === 0) return null;

      return {
        slug,
        name,
        logo,
        summary,
        count: panels.length,
        panels,
      };
    })
    .filter(Boolean);

  return {
    total: globalIndex,
    brands,
  };
};

export default () => buildPanelGallery();
