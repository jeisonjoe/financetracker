/**
 * Single source of truth for category icons, colors, and transfer detection
 * across Home, Activity, Plan, and Categories.
 */

export const CATEGORY_PALETTE_HEX = [
  "#38bdf8", // Sky
  "#4ade80", // Green
  "#fb923c", // Orange
  "#a78bfa", // Violet
  "#f472b6", // Pink
  "#facc15", // Yellow
  "#2dd4bf", // Teal
  "#e879f9", // Fuchsia
  "#94a3b8", // Slate
  "#818cf8", // Indigo
];

export const DEFAULT_CATEGORY_ICON_RULES = [
  { match: ["food", "dining", "restaurant", "meal"], icon: "BiRestaurant" },
  { match: ["coffee", "cafe", "tea"], icon: "BiCoffee" },
  { match: ["grocer", "supermarket", "mart"], icon: "BiCart" },
  { match: ["shop", "cloth", "retail", "mall"], icon: "BiShoppingBag" },
  { match: ["travel", "transport", "fuel", "cab", "uber", "flight"], icon: "BiCar" },
  { match: ["bill", "utilit", "electric", "water", "internet", "phone"], icon: "BiReceipt" },
  { match: ["rent", "home", "housing", "mortgage"], icon: "BiHomeAlt" },
  { match: ["entertain", "movie", "music", "game", "subscri"], icon: "BiMoviePlay" },
  { match: ["health", "medic", "doctor", "pharmacy", "gym", "fitness"], icon: "BiPlusMedical" },
  { match: ["invest", "stock", "mutual", "sip", "saving"], icon: "BiTrendingUp" },
  { match: ["transfer", "send"], icon: "BiTransfer" },
  { match: ["salary", "income", "payroll", "freelance", "bonus"], icon: "BiWallet" },
  { match: ["educat", "book", "course", "tuition"], icon: "BiBook" },
];

export function isTransferCategoryName(name = "") {
  return /^(self\s+)?transfer(s)?$/i.test(String(name || "").trim());
}

export function resolveCategoryHex(color, index = 0) {
  if (typeof color === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color.trim())) {
    return color.trim();
  }
  return CATEGORY_PALETTE_HEX[Math.abs(Number(index) || 0) % CATEGORY_PALETTE_HEX.length];
}

export function resolveCategoryIconName(icon, categoryName = "") {
  const explicitName = typeof icon === "string" ? icon : icon?.name;
  if (explicitName) return explicitName;

  const normalized = String(categoryName || "").trim().toLowerCase();
  if (normalized) {
    const matched = DEFAULT_CATEGORY_ICON_RULES.find((rule) =>
      rule.match.some((keyword) => normalized.includes(keyword))
    );
    if (matched) return matched.icon;
  }

  return "BiCategory";
}

/**
 * Deterministic fallback palette index derived from a category name so
 * the same category keeps the same color even outside ordered lists.
 */
function hashCategoryIndex(name = "") {
  const str = String(name || "").trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % CATEGORY_PALETTE_HEX.length;
}

/**
 * Builds a lowercase lookup map from registered parent & child categories.
 * Subcategories inherit their parent's icon and color when not explicitly set.
 */
export function buildCategoryVisualLookup(categories = []) {
  const map = new Map();
  const parents = (categories || []).filter((c) => !c.parent_id && !c.parentId);
  const parentById = new Map();

  parents.forEach((parent, idx) => {
    const color = resolveCategoryHex(parent.color || parent.icon?.color, idx);
    const entry = {
      id: parent.id,
      name: parent.name,
      icon: parent.icon || null,
      iconName: resolveCategoryIconName(parent.icon, parent.name),
      color,
    };
    parentById.set(String(parent.id), entry);
    map.set(String(parent.name || "").trim().toLowerCase(), entry);
  });

  for (const cat of categories || []) {
    const pId = cat.parent_id || cat.parentId;
    if (!pId) continue;
    const parentEntry = parentById.get(String(pId));
    const explicitColor = cat.color || cat.icon?.color;
    const color = explicitColor
      ? resolveCategoryHex(explicitColor, hashCategoryIndex(cat.name))
      : parentEntry?.color || resolveCategoryHex(null, hashCategoryIndex(cat.name));
    const icon = cat.icon || parentEntry?.icon || null;
    map.set(String(cat.name || "").trim().toLowerCase(), {
      id: cat.id,
      name: cat.name,
      icon,
      iconName: resolveCategoryIconName(icon, cat.name),
      color,
    });
  }

  return map;
}

/**
 * Resolves consistent visual metadata (icon, color, flags) for any category name.
 */
export function resolveCategoryVisual(
  categoryName = "",
  { lookup = null, categories = null, subcategoryName = "", explicitColor = null, explicitIcon = null, fallbackIndex = null } = {}
) {
  const resolvedLookup = lookup || (categories ? buildCategoryVisualLookup(categories) : null);
  const catKey = String(categoryName || "").trim().toLowerCase();
  const subKey = String(subcategoryName || "").trim().toLowerCase();
  const entry =
    (resolvedLookup && subKey && resolvedLookup.get(subKey)) ||
    (resolvedLookup && catKey && resolvedLookup.get(catKey)) ||
    null;

  const isTransfer = isTransferCategoryName(categoryName);
  const isUncategorized = !catKey || catKey === "uncategorized";
  const icon = explicitIcon || entry?.icon || null;
  const color = explicitColor
    ? resolveCategoryHex(explicitColor, fallbackIndex ?? hashCategoryIndex(categoryName))
    : entry?.color || resolveCategoryHex(null, fallbackIndex ?? hashCategoryIndex(categoryName));

  return {
    name: entry?.name || categoryName || "Uncategorized",
    icon,
    iconName: resolveCategoryIconName(icon, subcategoryName || categoryName),
    color,
    isTransfer,
    isUncategorized,
  };
}
