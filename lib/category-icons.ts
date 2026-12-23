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
  bg: "bg-[#e3f0ee]",
  color: "text-[#256057]",
  label: "OTHER",
};

export function getCategoryIcon(category: string): CategoryIconConfig {
  return (
    categoryMap[category] ?? {
      ...defaultConfig,
      label:
        category?.split(" ")[0]?.toUpperCase().slice(0, 12) || "OTHER",
    }
  );
}
