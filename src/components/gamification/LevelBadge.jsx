import { motion } from "framer-motion";
import { Sparkles, Trophy, Star } from "lucide-react";

export default function LevelBadge({ level, size = "md", className = "" }) {
  // Size config
  const sizes = {
    sm: "w-6 h-6 text-[10px]",
    md: "w-8 h-8 text-xs",
    lg: "w-12 h-12 text-sm",
    xl: "w-16 h-16 text-xl",
  };

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-6 h-6",
    xl: "w-8 h-8",
  };

  // Determine color based on level
  const getLevelColor = (lvl) => {
    if (lvl >= 50)
      return {
        bg: "bg-amber-500",
        text: "text-amber-100",
        shadow: "shadow-amber-500/50",
        border: "border-amber-400",
      };
    if (lvl >= 30)
      return {
        bg: "bg-red-500",
        text: "text-red-100",
        shadow: "shadow-red-500/50",
        border: "border-red-400",
      };
    if (lvl >= 20)
      return {
        bg: "bg-purple-500",
        text: "text-purple-100",
        shadow: "shadow-purple-500/50",
        border: "border-purple-400",
      };
    if (lvl >= 10)
      return {
        bg: "bg-blue-500",
        text: "text-blue-100",
        shadow: "shadow-blue-500/50",
        border: "border-blue-400",
      };
    return {
      bg: "bg-gray-700",
      text: "text-gray-200",
      shadow: "shadow-gray-500/30",
      border: "border-gray-600",
    };
  };

  const colors = getLevelColor(level);

  return (
    <div
      className={`relative flex items-center justify-center font-bold font-mono tracking-tighter ${sizes[size]} ${className}`}
    >
      {/* Outer Hexagon/Shape */}
      <motion.div
        className={`absolute inset-0 rounded-lg rotate-45 border-2 ${colors.bg} ${colors.border} ${colors.shadow} shadow-lg`}
        initial={{ rotate: 45 }}
        whileHover={{ rotate: 225, scale: 1.1 }}
        transition={{ duration: 0.3 }}
      />

      {/* Inner Content - Counter-rotated so text stays striaght */}
      <div
        className={`relative z-10 ${colors.text} drop-shadow-md flex flex-col items-center justify-center leading-none`}
      >
        {level}
      </div>

      {/* Glow Effect */}
      <div className={`absolute inset-0 blur-md opacity-50 ${colors.bg}`} />
    </div>
  );
}
