import { motion } from "framer-motion";
import {
  Star,
  Crown,
  Shield,
  ShieldCheck,
  Heart,
  Zap,
  Code,
  User,
  UserCheck,
  Award,
  Gem,
  Flame,
  Sparkles,
  BadgeCheck,
  Rocket,
  Skull,
  Ghost,
  Swords,
  Target,
  Trophy,
  Medal,
  Gamepad2,
  Headphones,
  Music,
  Camera,
  Video,
  Terminal,
  Cpu,
  Globe,
  Anchor,
} from "lucide-react";

// Icon mapping
const iconMap = {
  Star,
  Crown,
  Shield,
  ShieldCheck,
  Heart,
  Zap,
  Code,
  User,
  UserCheck,
  Award,
  Gem,
  Flame,
  Sparkles,
  BadgeCheck,
  Rocket,
  Skull,
  Ghost,
  Swords,
  Target,
  Trophy,
  Medal,
  Gamepad2,
  Headphones,
  Music,
  Camera,
  Video,
  Terminal,
  Cpu,
  Globe,
  Anchor,
};

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-0.5 text-sm",
  lg: "px-3 py-1 text-base",
};

const iconSizes = {
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-5 h-5",
};

export default function RankBadge({
  rank,
  size = "sm",
  showName = true,
  className = "",
}) {
  if (!rank) return null;

  let rankObj =
    typeof rank === "string"
      ? {
          name: rank.charAt(0).toUpperCase() + rank.slice(1),
          icon: "Shield",
          color: "#a855f7",
          style: "solid",
          effects: [],
        }
      : rank;

  const Icon = iconMap[rankObj.icon] || Star;
  const activeEffects = Array.isArray(rankObj.effects) ? rankObj.effects : [];

  // ── Base Styles ──────────────────────────────────────────────
  const getBackground = () => {
    switch (rankObj.style) {
      case "gradient":
        return rankObj.gradientFrom && rankObj.gradientTo
          ? `linear-gradient(135deg, ${rankObj.gradientFrom}, ${rankObj.gradientTo})`
          : `linear-gradient(135deg, ${rankObj.color}, ${rankObj.color}90)`;
      case "outline":
        return "transparent";
      case "glass":
        return `${rankObj.color}18`;
      case "soft":
        return `${rankObj.color}10`;
      case "neon":
        return "transparent";
      case "metallic":
        return `linear-gradient(135deg, #e2e8f0 0%, ${rankObj.color} 50%, #e2e8f0 100%)`;
      case "holographic":
        return `linear-gradient(135deg, ${rankObj.color}40, #ff00cc40, #3333ff40, #00ff8840)`;
      case "fire":
        return `linear-gradient(0deg, #ff0000 0%, #ff8800 50%, #ffff00 100%)`;
      case "pixel":
        return rankObj.color;
      case "cyberpunk":
        return `linear-gradient(135deg, #0f0f23, ${rankObj.color}60, #0f0f23)`;
      case "aurora":
        return `linear-gradient(135deg, #00ff8840, #00bfff40, ${rankObj.color}40, #ff00ff40)`;
      case "diamond":
        return `linear-gradient(135deg, #b9f2ff, #e0f7ff, ${rankObj.color}50, #b9f2ff)`;
      case "lava":
        return `linear-gradient(180deg, #1a0000 0%, #8b0000 40%, #ff4500 70%, #ffaa00 100%)`;
      case "ice":
        return `linear-gradient(135deg, #a8d8ea, #88c8e8, ${rankObj.color}40, #d6f0ff)`;
      case "cosmic":
        return `linear-gradient(135deg, #0d0221, #2a0845, ${rankObj.color}50, #0d0221)`;
      case "rainbow":
        return `linear-gradient(90deg, #ff0000, #ff8800, #ffff00, #00ff00, #0088ff, #8800ff)`;
      case "glow":
        return `${rankObj.color}15`;
      default:
        return activeEffects.includes("ghost")
          ? "transparent"
          : `${rankObj.color}20`;
    }
  };

  const getBorder = () => {
    switch (rankObj.style) {
      case "outline":
        return `2px solid ${rankObj.color}`;
      case "glass":
        return `1px solid ${rankObj.color}30`;
      case "neon":
        return `2px solid ${rankObj.color}`;
      case "metallic":
        return `1px solid ${rankObj.color}80`;
      case "holographic":
        return `1px solid rgba(255,255,255,0.3)`;
      case "pixel":
        return `2px dashed ${rankObj.color}`;
      case "cyberpunk":
        return `1px solid ${rankObj.color}`;
      case "aurora":
        return `1px solid rgba(0,255,136,0.3)`;
      case "diamond":
        return `1px solid rgba(185,242,255,0.6)`;
      case "lava":
        return `1px solid #ff4500`;
      case "ice":
        return `1px solid rgba(136,200,232,0.5)`;
      case "cosmic":
        return `1px solid rgba(138,43,226,0.4)`;
      case "rainbow":
        return `2px solid transparent`;
      default:
        if (activeEffects.includes("border"))
          return `2px solid ${rankObj.color}`;
        return `1px solid ${rankObj.color}00`;
    }
  };

  const getShadow = () => {
    let shadows = [];

    // Style-based shadows
    switch (rankObj.style) {
      case "neon":
        shadows.push(
          `0 0 5px ${rankObj.color}, inset 0 0 5px ${rankObj.color}40`,
        );
        break;
      case "metallic":
        shadows.push(`inset 0 0 20px rgba(255,255,255,0.5)`);
        break;
      case "fire":
        shadows.push(`0 -5px 10px ${rankObj.color}, 0 -10px 20px #ff8800`);
        break;
      case "cyberpunk":
        shadows.push(`0 0 8px ${rankObj.color}, 0 0 16px ${rankObj.color}40`);
        break;
      case "aurora":
        shadows.push(`0 0 12px #00ff8840, 0 0 24px #00bfff30`);
        break;
      case "diamond":
        shadows.push(
          `0 0 15px rgba(185,242,255,0.5), inset 0 0 10px rgba(255,255,255,0.3)`,
        );
        break;
      case "lava":
        shadows.push(`0 0 10px #ff450060, 0 4px 20px #8b000040`);
        break;
      case "ice":
        shadows.push(
          `0 0 10px rgba(136,200,232,0.4), inset 0 0 8px rgba(255,255,255,0.2)`,
        );
        break;
      case "cosmic":
        shadows.push(
          `0 0 15px rgba(138,43,226,0.4), 0 0 30px rgba(75,0,130,0.2)`,
        );
        break;
      case "rainbow":
        shadows.push(`0 0 10px rgba(255,0,0,0.2), 0 0 20px rgba(0,0,255,0.2)`);
        break;
    }

    // Effect-based shadows
    if (activeEffects.includes("glow") || rankObj.style === "glow") {
      shadows.push(`0 0 15px ${rankObj.glowColor || rankObj.color}60`);
      shadows.push(`0 0 30px ${rankObj.glowColor || rankObj.color}30`);
    }
    if (activeEffects.includes("neon")) {
      shadows.push(
        `0 0 5px ${rankObj.color}, inset 0 0 5px ${rankObj.color}40`,
      );
    }

    return shadows.length > 0 ? shadows.join(", ") : "none";
  };

  const getTextColor = () => {
    const whiteTextStyles = [
      "gradient",
      "fire",
      "pixel",
      "lava",
      "rainbow",
      "cyberpunk",
    ];
    if (whiteTextStyles.includes(rankObj.style)) return "white";
    if (rankObj.style === "diamond") return "#2c5f6f";
    if (rankObj.style === "ice") return "#1a6b8a";
    if (rankObj.style === "cosmic") return "#dda0ff";
    if (rankObj.style === "aurora") return "#00ff88";
    return rankObj.color;
  };

  const badgeStyles = {
    background: getBackground(),
    border: getBorder(),
    color: getTextColor(),
    boxShadow: getShadow(),
    backdropFilter: rankObj.style === "glass" ? "blur(8px)" : "none",
    fontFamily:
      rankObj.style === "pixel" ? '"Press Start 2P", monospace' : "inherit",
    letterSpacing:
      rankObj.style === "pixel"
        ? "0.05em"
        : rankObj.style === "cyberpunk"
          ? "0.1em"
          : "inherit",
    textTransform:
      rankObj.style === "pixel" || rankObj.style === "cyberpunk"
        ? "uppercase"
        : "none",
  };

  // ── Animation Variants ─────────────────────────────────────
  const getAnimation = () => {
    const anim = { scale: 1, rotate: 0, x: 0, y: 0, opacity: 1 };
    const transition = { duration: 2, repeat: Infinity, ease: "easeInOut" };

    if (activeEffects.includes("pulse")) {
      anim.scale = [1, 1.05, 1];
      anim.opacity = [1, 0.8, 1];
    }
    if (activeEffects.includes("glitch")) {
      anim.x = [0, -2, 2, -1, 0];
      transition.duration = 0.2;
      transition.repeatDelay = 3;
    }
    if (activeEffects.includes("bounce")) {
      anim.y = [0, -4, 0];
      transition.duration = 0.8;
    }
    if (activeEffects.includes("rotate")) {
      anim.rotate = [0, 360];
      transition.duration = 4;
      transition.ease = "linear";
    }
    if (activeEffects.includes("float")) {
      anim.y = [0, -3, 0, 3, 0];
      transition.duration = 3;
    }
    if (activeEffects.includes("shake")) {
      anim.x = [0, -1, 1, -1, 1, 0];
      transition.duration = 0.4;
      transition.repeatDelay = 2;
    }
    if (activeEffects.includes("wave")) {
      anim.rotate = [-2, 2, -2];
      transition.duration = 1.5;
    }
    if (activeEffects.includes("flip")) {
      anim.rotateY = [0, 180, 360];
      transition.duration = 3;
    }

    return { animate: anim, transition };
  };

  const { animate: animValues, transition: animTransition } = getAnimation();

  return (
    <motion.span
      className={`relative inline-flex items-center justify-center rounded-lg font-bold overflow-hidden ${sizeClasses[size]} ${className}`}
      style={badgeStyles}
      animate={animValues}
      transition={{ ...animTransition, repeat: Infinity }}
      title={rankObj.description}
    >
      {/* Shine Overlay */}
      {(activeEffects.includes("shine") ||
        rankObj.style === "holographic" ||
        rankObj.style === "diamond" ||
        rankObj.style === "metallic") && (
        <motion.div
          className="absolute inset-0 w-[200%] -translate-x-[150%] bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12"
          animate={{ translateX: ["150%", "-150%"] }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            repeatDelay: 3,
            ease: "linear",
          }}
        />
      )}

      {/* Sparkles Overlay */}
      {(activeEffects.includes("sparkles") || rankObj.style === "cosmic") && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1 left-2 w-0.5 h-0.5 bg-white animate-ping" />
          <div className="absolute bottom-1 right-2 w-0.5 h-0.5 bg-white animate-ping delay-700" />
          <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-white/50 blur-[1px] animate-pulse" />
        </div>
      )}

      {/* Aurora shimmer */}
      {rankObj.style === "aurora" && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-green-400/20 via-blue-400/20 to-purple-400/20"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Lava bubble effect */}
      {rankObj.style === "lava" && (
        <motion.div
          className="absolute bottom-0 left-1/4 w-1 h-1 bg-orange-400 rounded-full blur-[2px]"
          animate={{ y: [-2, -8], opacity: [1, 0], scale: [1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
        />
      )}

      {/* Cyberpunk scan line */}
      {rankObj.style === "cyberpunk" && (
        <motion.div
          className="absolute inset-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
          animate={{ top: ["0%", "100%"] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />
      )}

      {/* Rainbow hue shift for rainbow effect */}
      {activeEffects.includes("rainbow") && (
        <motion.div
          className="absolute inset-0 mix-blend-overlay"
          style={{
            background:
              "linear-gradient(90deg, #ff000030, #ff880030, #ffff0030, #00ff0030, #0088ff30, #8800ff30)",
          }}
          animate={{ backgroundPosition: ["0% 0%", "200% 0%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      )}

      {/* Content */}
      <span className="relative z-10 flex items-center gap-1.5">
        <Icon className={iconSizes[size]} />
        {showName && <span>{rankObj.name}</span>}
      </span>
    </motion.span>
  );
}

// Simple rank list display
export function RankList({ ranks = [], size = "sm" }) {
  if (!ranks || ranks.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {ranks.map((rank) => (
        <RankBadge key={rank._id || rank.slug} rank={rank} size={size} />
      ))}
    </div>
  );
}
