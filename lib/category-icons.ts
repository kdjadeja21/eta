import {
  UtensilsCrossed,
  Car,
  ShoppingBag,
  Zap,
  HeartPulse,
  Film,
  GraduationCap,
  Home,
  Plane,
  Sparkles,
  Receipt,
  Gift,
  Wallet,
  Briefcase,
  Dumbbell,
  PawPrint,
  Music,
  Wrench,
  Tag,
  Camera,
  Moon,
  Leaf,
  Umbrella,
  Landmark,
  Headphones,
  type LucideIcon,
} from "lucide-react";

export interface CategoryIconConfig {
  icon: LucideIcon;
  bg: string;
  color: string;
  label: string;
}

const categoryMap: Record<string, CategoryIconConfig> = {
  "Food & Dining": {
    icon: UtensilsCrossed,
    bg: "bg-[#ffebe0]",
    color: "text-[#a54020]",
    label: "FOOD",
  },
  Transportation: {
    icon: Car,
    bg: "bg-[#e2eef9]",
    color: "text-[#375675]",
    label: "TRANSPORT",
  },
  Shopping: {
    icon: ShoppingBag,
    bg: "bg-[#fbe6ef]",
    color: "text-[#8f3a5f]",
    label: "SHOPPING",
  },
  Utilities: {
    icon: Zap,
    bg: "bg-[#fff1cf]",
    color: "text-[#8a5a05]",
    label: "UTILITIES",
  },
  Healthcare: {
    icon: HeartPulse,
    bg: "bg-[#fde5e3]",
    color: "text-[#a03a33]",
    label: "HEALTH",
  },
  Entertainment: {
    icon: Film,
    bg: "bg-[#eee8fb]",
    color: "text-[#5b4391]",
    label: "ENTERTAINMENT",
  },
  Education: {
    icon: GraduationCap,
    bg: "bg-[#e8eafc]",
    color: "text-[#3f4a93]",
    label: "EDUCATION",
  },
  Housing: {
    icon: Home,
    bg: "bg-[#e3f0ee]",
    color: "text-[#256057]",
    label: "HOUSING",
  },
  Travel: {
    icon: Plane,
    bg: "bg-[#e0f2fb]",
    color: "text-[#1f5f7d]",
    label: "TRAVEL",
  },
  "Personal Care": {
    icon: Sparkles,
    bg: "bg-[#fce9e7]",
    color: "text-[#96474a]",
    label: "PERSONAL",
  },
};

const defaultConfig: CategoryIconConfig = {
  icon: Receipt,
  bg: "bg-[#eceff1]",
  color: "text-[#546e7a]",
  label: "OTHER",
};

const keywordCategories: Array<{
  category: keyof typeof categoryMap;
  keywords: string[];
}> = [
  {
    category: "Food & Dining",
    keywords: ["food", "dining", "restaurant", "grocer", "cafe", "coffee", "snack"],
  },
  {
    category: "Transportation",
    keywords: [
      "transport",
      "fuel",
      "petrol",
      "taxi",
      "uber",
      "cab",
      "metro",
      "bus",
      "parking",
    ],
  },
  {
    category: "Shopping",
    keywords: ["shop", "cloth", "amazon", "electronic"],
  },
  {
    category: "Utilities",
    keywords: [
      "bill",
      "electric",
      "water",
      "internet",
      "phone",
      "mobile",
      "recharge",
      "gas",
    ],
  },
  {
    category: "Healthcare",
    keywords: ["health", "medical", "medicine", "doctor", "pharma", "hospital"],
  },
  {
    category: "Entertainment",
    keywords: ["movie", "entertain", "netflix", "subscription", "game"],
  },
  {
    category: "Education",
    keywords: ["educat", "course", "book", "school", "college"],
  },
  {
    category: "Housing",
    keywords: ["rent", "house", "home", "housing", "maintenance"],
  },
  {
    category: "Travel",
    keywords: ["travel", "flight", "hotel", "trip"],
  },
  {
    category: "Personal Care",
    keywords: ["personal", "salon", "beauty", "grooming"],
  },
];

const prefixKeywords = new Set([
  "grocer",
  "transport",
  "shop",
  "cloth",
  "electronic",
  "electric",
  "health",
  "pharma",
  "entertain",
  "educat",
  "personal",
]);

const fallbackPalette: Array<Pick<CategoryIconConfig, "icon" | "bg" | "color">> = [
  { icon: Gift, bg: "bg-[#f6ead4]", color: "text-[#8a5a12]" },
  { icon: Wallet, bg: "bg-[#e4f4e8]", color: "text-[#2f6b3c]" },
  { icon: Briefcase, bg: "bg-[#e7e4f2]", color: "text-[#4c4578]" },
  { icon: Dumbbell, bg: "bg-[#f8e6d6]", color: "text-[#8a4b22]" },
  { icon: PawPrint, bg: "bg-[#f3e4d6]", color: "text-[#7a4a32]" },
  { icon: Music, bg: "bg-[#f3e4f0]", color: "text-[#7a3d72]" },
  { icon: Wrench, bg: "bg-[#e7f0d4]", color: "text-[#4d6418]" },
  { icon: Tag, bg: "bg-[#f4ecd4]", color: "text-[#7a5c18]" },
  { icon: Camera, bg: "bg-[#efe4d4]", color: "text-[#6a4c28]" },
  { icon: Moon, bg: "bg-[#e2e6f6]", color: "text-[#3c4a86]" },
  { icon: Leaf, bg: "bg-[#e5f3d8]", color: "text-[#3d6a24]" },
  { icon: Umbrella, bg: "bg-[#d8eef4]", color: "text-[#1f6274]" },
  { icon: Landmark, bg: "bg-[#eadfd4]", color: "text-[#6b4530]" },
  { icon: Headphones, bg: "bg-[#ece4f8]", color: "text-[#5a3d86]" },
];

const normalizedCategoryMap: Record<string, CategoryIconConfig> =
  Object.fromEntries(
    Object.entries(categoryMap).map(([name, config]) => [
      normalizeCategoryName(name),
      config,
    ]),
  );

function normalizeCategoryName(category: string): string {
  return category
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackLabel(category: string): string {
  return category?.split(" ")[0]?.toUpperCase().slice(0, 12) || "OTHER";
}

function hashCategoryName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function wordMatchesKeyword(word: string, keyword: string): boolean {
  if (prefixKeywords.has(keyword)) {
    return word.startsWith(keyword);
  }

  return (
    word === keyword ||
    word === `${keyword}s` ||
    word === `${keyword}es` ||
    word === `${keyword}ing` ||
    word === `${keyword}al`
  );
}

function findKeywordConfig(normalized: string): CategoryIconConfig | undefined {
  const words = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  let best: { config: CategoryIconConfig; length: number } | undefined;

  for (const { category, keywords } of keywordCategories) {
    const config = categoryMap[category];
    for (const keyword of keywords) {
      if (
        words.some((word) => wordMatchesKeyword(word, keyword)) &&
        keyword.length > (best?.length ?? 0)
      ) {
        best = { config, length: keyword.length };
      }
    }
  }

  return best?.config;
}

export function getCategoryIcon(category: string): CategoryIconConfig {
  const unmatched = {
    ...defaultConfig,
    label: fallbackLabel(category),
  };

  if (!category?.trim()) {
    return unmatched;
  }

  const normalized = normalizeCategoryName(category);
  const exact = normalizedCategoryMap[normalized];
  if (exact) {
    return exact;
  }

  const keywordMatch = findKeywordConfig(normalized);
  if (keywordMatch) {
    return {
      ...keywordMatch,
      label: fallbackLabel(category),
    };
  }

  const palette =
    fallbackPalette[hashCategoryName(normalized) % fallbackPalette.length];
  return {
    ...palette,
    label: fallbackLabel(category),
  };
}
