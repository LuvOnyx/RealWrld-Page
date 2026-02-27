import { motion } from "framer-motion";
import * as LucideIcons from "lucide-react";
import {
  MessageSquare,
  Megaphone,
  HelpCircle,
  BookOpen,
  Coffee,
  Lightbulb,
  Shield,
  Gamepad2,
  Trophy,
  ChevronRight,
  TrendingUp,
  Activity,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

const CATEGORY_CONFIG = {
  general: {
    icon: MessageSquare,
    title: "General",
    color: "from-purple-500 to-indigo-500",
    desc: "Everything & Anything",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(168, 85, 247, 0.15) 0%, transparent 50%)",
  },
  announcements: {
    icon: Megaphone,
    title: "Announcements",
    color: "from-amber-500 to-orange-500",
    desc: "Updates & News",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.15) 0%, transparent 50%)",
  },
  support: {
    icon: HelpCircle,
    title: "Support",
    color: "from-emerald-500 to-green-500",
    desc: "Technical Help",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(16, 185, 129, 0.15) 0%, transparent 50%)",
  },
  guides: {
    icon: BookOpen,
    title: "Guides",
    color: "from-blue-500 to-cyan-500",
    desc: "Tutorials & Tips",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(59, 130, 246, 0.15) 0%, transparent 50%)",
  },
  suggestions: {
    icon: Lightbulb,
    title: "Suggestions",
    color: "from-yellow-400 to-amber-400",
    desc: "Ideas & Feedback",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(250, 204, 21, 0.15) 0%, transparent 50%)",
  },
  "off-topic": {
    icon: Coffee,
    title: "Off-Topic",
    color: "from-slate-500 to-gray-500",
    desc: "Chill & Chat",
    bgPattern:
      "radial-gradient(circle at 100% 0%, rgba(100, 116, 139, 0.15) 0%, transparent 50%)",
  },
};

export default function CategoryGrid({
  categories,
  onSelect,
  selectedCategory,
}) {
  // If no categories from DB, use defaults
  const displayCategories =
    categories.length > 0
      ? categories
      : [
          { slug: "general", name: "General", count: 12 },
          { slug: "announcements", name: "Announcements", count: 5 },
          { slug: "support", name: "Support", count: 8 },
          { slug: "guides", name: "Guides", count: 15 },
          { slug: "suggestions", name: "Suggestions", count: 24 },
          { slug: "off-topic", name: "Off Topic", count: 42 },
        ];

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
        <Activity className="w-5 h-5 text-purple-400" /> Categories
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayCategories.map((cat, i) => {
          const config =
            CATEGORY_CONFIG[cat.slug] || CATEGORY_CONFIG["general"];
          // Resolve Icon: Prioritize DB icon (string) -> Lucide lookup -> Config icon (component)
          const IconComponent =
            cat.icon && LucideIcons[cat.icon]
              ? LucideIcons[cat.icon]
              : config.icon;

          const isSelected = selectedCategory === cat.slug;

          return (
            <motion.button
              key={cat.slug}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onSelect(cat.slug)}
              className={`
                relative overflow-hidden group rounded-xl p-3 text-left transition-all duration-300
                border border-white/5 hover:border-white/10
                flex flex-col h-full
                ${isSelected ? "bg-white/10 ring-1 ring-purple-500/50" : "bg-white/5 hover:bg-white/[0.07]"}
              `}
            >
              {/* Background Glow */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: config.bgPattern }}
              />

              {/* Icon */}
              <div
                className={`
                  w-10 h-10 rounded-lg mb-3 flex items-center justify-center shrink-0
                  shadow-lg group-hover:scale-105 transition-transform
                  ${!cat.color ? `bg-gradient-to-br ${config.color}` : ""}
                `}
                style={cat.color ? { backgroundColor: cat.color } : {}}
              >
                <IconComponent size={20} className="text-white" />
              </div>

              {/* Text */}
              <div className="relative z-10">
                <h3
                  className={`font-bold text-lg sm:text-base mb-0.5 ${isSelected ? "text-white" : "text-gray-200 group-hover:text-white"}`}
                >
                  {cat.name || config.title}
                </h3>
                <p className="text-sm sm:text-xs text-gray-400 group-hover:text-gray-300 truncate">
                  {config.desc}
                </p>
              </div>

              {/* Active Indicator */}
              {isSelected && (
                <motion.div
                  layoutId="activeCategory"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-blue-500"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
