import { motion } from "framer-motion";
import {
    MessageSquare,
    Users,
    Search,
    Trophy,
    Bell,
    FileText,
    Inbox,
    Heart,
    Zap,
    FolderOpen
} from "lucide-react";
import NeonButton from "./NeonButton";

const ICONS = {
    posts: MessageSquare,
    users: Users,
    search: Search,
    achievements: Trophy,
    notifications: Bell,
    files: FileText,
    inbox: Inbox,
    likes: Heart,
    activity: Zap,
    folder: FolderOpen
};

export default function EmptyState({
    icon = "posts",
    title = "Nothing here yet",
    description = "Be the first to add something!",
    actionLabel,
    onAction,
    className = ""
}) {
    const IconComponent = ICONS[icon] || MessageSquare;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}
        >
            {/* Animated icon container */}
            <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                className="relative mb-6"
            >
                {/* Glow rings */}
                <motion.div
                    className="absolute inset-0 rounded-full bg-purple-500/20 blur-xl"
                    animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.3, 0.5, 0.3]
                    }}
                    transition={{ duration: 3, repeat: Infinity }}
                />
                <motion.div
                    className="absolute inset-0 rounded-full bg-blue-500/10 blur-2xl"
                    animate={{
                        scale: [1.2, 1, 1.2],
                        opacity: [0.2, 0.4, 0.2]
                    }}
                    transition={{ duration: 4, repeat: Infinity, delay: 0.5 }}
                />

                {/* Icon circle */}
                <div className="relative w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-500/20 flex items-center justify-center">
                    <IconComponent className="w-10 h-10 text-purple-400" />
                </div>
            </motion.div>

            {/* Text content */}
            <motion.h3
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-xl font-bold text-white mb-2"
            >
                {title}
            </motion.h3>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-gray-400 max-w-sm mb-6"
            >
                {description}
            </motion.p>

            {/* Action button */}
            {actionLabel && onAction && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <NeonButton onClick={onAction}>
                        {actionLabel}
                    </NeonButton>
                </motion.div>
            )}
        </motion.div>
    );
}

// Inline variant for smaller spaces
export function EmptyStateInline({
    icon = "posts",
    message = "No items found",
    className = ""
}) {
    const IconComponent = ICONS[icon] || MessageSquare;

    return (
        <div className={`flex items-center justify-center gap-3 py-8 text-gray-500 ${className}`}>
            <IconComponent className="w-5 h-5" />
            <span>{message}</span>
        </div>
    );
}

// Error state variant
export function ErrorState({
    title = "Something went wrong",
    description = "Please try again later.",
    onRetry,
    className = ""
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col items-center justify-center py-12 px-6 text-center ${className}`}
        >
            <div className="w-16 h-16 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center mb-4">
                <span className="text-3xl">😕</span>
            </div>

            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
            <p className="text-gray-400 text-sm mb-4 max-w-xs">{description}</p>

            {onRetry && (
                <NeonButton variant="secondary" onClick={onRetry}>
                    Try Again
                </NeonButton>
            )}
        </motion.div>
    );
}
