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
    BadgeCheck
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
    BadgeCheck
};

export default function RankBadge({
    rank,
    size = "sm", // sm, md, lg
    showName = true,
    className = ""
}) {
    if (!rank) return null;

    const Icon = iconMap[rank.icon] || Star;

    const sizeClasses = {
        sm: "px-2 py-0.5 text-xs gap-1",
        md: "px-3 py-1 text-sm gap-1.5",
        lg: "px-4 py-1.5 text-base gap-2"
    };

    const iconSizes = {
        sm: "w-3 h-3",
        md: "w-4 h-4",
        lg: "w-5 h-5"
    };

    // Generate gradient or solid background
    const getBackground = () => {
        if (rank.style === 'gradient' && rank.gradientFrom && rank.gradientTo) {
            return `linear-gradient(135deg, ${rank.gradientFrom}, ${rank.gradientTo})`;
        }
        if (rank.style === 'outline') {
            return 'transparent';
        }
        return `${rank.color}20`;
    };

    // Generate border style
    const getBorder = () => {
        if (rank.style === 'outline') {
            return `2px solid ${rank.color}`;
        }
        if (rank.style === 'gradient' && rank.gradientFrom) {
            return `1px solid ${rank.gradientFrom}50`;
        }
        return `1px solid ${rank.color}40`;
    };

    // Generate text color
    const getTextColor = () => {
        if (rank.style === 'gradient') {
            return '#ffffff';
        }
        return rank.color;
    };

    // Generate glow/shadow
    const getGlow = () => {
        if (rank.style === 'glow' || rank.style === 'animated') {
            return `0 0 12px ${rank.glowColor || rank.color}50, 0 0 24px ${rank.glowColor || rank.color}30`;
        }
        return 'none';
    };

    const badgeStyles = {
        background: getBackground(),
        border: getBorder(),
        color: getTextColor(),
        boxShadow: getGlow()
    };

    // Animation variants for animated style
    const animatedVariants = {
        animate: rank.style === 'animated' ? {
            boxShadow: [
                `0 0 10px ${rank.glowColor || rank.color}30`,
                `0 0 20px ${rank.glowColor || rank.color}50`,
                `0 0 10px ${rank.glowColor || rank.color}30`
            ]
        } : {}
    };

    return (
        <motion.span
            className={`inline-flex items-center rounded-full font-semibold ${sizeClasses[size]} ${className}`}
            style={badgeStyles}
            variants={animatedVariants}
            animate={rank.style === 'animated' ? 'animate' : undefined}
            transition={rank.style === 'animated' ? { duration: 2, repeat: Infinity } : undefined}
            title={rank.description}
        >
            <Icon className={iconSizes[size]} style={{ color: getTextColor() }} />
            {showName && <span>{rank.name}</span>}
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
