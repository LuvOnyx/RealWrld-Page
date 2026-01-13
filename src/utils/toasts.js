import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
    CheckCircle,
    XCircle,
    AlertCircle,
    Info,
    Sparkles,
    Trophy,
    Heart,
    Zap,
    Bell,
    MessageSquare,
    UserPlus,
    Star
} from "lucide-react";

// Custom toast styles matching your neon theme
const toastStyles = {
    success: {
        icon: CheckCircle,
        color: "#10B981",
        bgColor: "rgba(16, 185, 129, 0.1)",
        borderColor: "rgba(16, 185, 129, 0.3)"
    },
    error: {
        icon: XCircle,
        color: "#EF4444",
        bgColor: "rgba(239, 68, 68, 0.1)",
        borderColor: "rgba(239, 68, 68, 0.3)"
    },
    warning: {
        icon: AlertCircle,
        color: "#F59E0B",
        bgColor: "rgba(245, 158, 11, 0.1)",
        borderColor: "rgba(245, 158, 11, 0.3)"
    },
    info: {
        icon: Info,
        color: "#3B82F6",
        bgColor: "rgba(59, 130, 246, 0.1)",
        borderColor: "rgba(59, 130, 246, 0.3)"
    },
    achievement: {
        icon: Trophy,
        color: "#F59E0B",
        bgColor: "rgba(245, 158, 11, 0.1)",
        borderColor: "rgba(245, 158, 11, 0.3)"
    },
    levelUp: {
        icon: Sparkles,
        color: "#8B5CF6",
        bgColor: "rgba(139, 92, 246, 0.1)",
        borderColor: "rgba(139, 92, 246, 0.3)"
    },
    like: {
        icon: Heart,
        color: "#EC4899",
        bgColor: "rgba(236, 72, 153, 0.1)",
        borderColor: "rgba(236, 72, 153, 0.3)"
    },
    mention: {
        icon: MessageSquare,
        color: "#06B6D4",
        bgColor: "rgba(6, 182, 212, 0.1)",
        borderColor: "rgba(6, 182, 212, 0.3)"
    },
    follow: {
        icon: UserPlus,
        color: "#8B5CF6",
        bgColor: "rgba(139, 92, 246, 0.1)",
        borderColor: "rgba(139, 92, 246, 0.3)"
    },
    newRank: {
        icon: Star,
        color: "#FFD700",
        bgColor: "rgba(255, 215, 0, 0.1)",
        borderColor: "rgba(255, 215, 0, 0.3)"
    }
};

// Enhanced toast functions
export const neonToast = {
    // Basic toasts
    success: (message, description) => {
        toast.success(message, {
            description,
            duration: 4000,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    error: (message, description) => {
        toast.error(message, {
            description,
            duration: 5000,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    info: (message, description) => {
        toast.info(message, {
            description,
            duration: 4000,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(59, 130, 246, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    warning: (message, description) => {
        toast.warning(message, {
            description,
            duration: 4000,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    // Special toasts
    achievement: (title, description) => {
        toast(title, {
            description,
            duration: 6000,
            icon: <Trophy className="w-5 h-5 text-yellow-400" />,
            style: {
                background: "linear-gradient(135deg, rgba(17, 24, 39, 0.95), rgba(245, 158, 11, 0.1))",
                border: "1px solid rgba(245, 158, 11, 0.4)",
                color: "#fff",
                backdropFilter: "blur(12px)",
                boxShadow: "0 0 20px rgba(245, 158, 11, 0.2)"
            }
        });
    },

    levelUp: (level) => {
        toast(`Level Up!`, {
            description: `You've reached level ${level}! Keep up the great work.`,
            duration: 6000,
            icon: <Sparkles className="w-5 h-5 text-purple-400" />,
            style: {
                background: "linear-gradient(135deg, rgba(17, 24, 39, 0.95), rgba(139, 92, 246, 0.1))",
                border: "1px solid rgba(139, 92, 246, 0.4)",
                color: "#fff",
                backdropFilter: "blur(12px)",
                boxShadow: "0 0 20px rgba(139, 92, 246, 0.2)"
            }
        });
    },

    newRank: (rankName, rankColor) => {
        toast("New Rank Unlocked!", {
            description: `You've earned the ${rankName} badge!`,
            duration: 7000,
            icon: <Star className="w-5 h-5" style={{ color: rankColor || "#FFD700" }} />,
            style: {
                background: `linear-gradient(135deg, rgba(17, 24, 39, 0.95), ${rankColor}15)`,
                border: `1px solid ${rankColor || "#FFD700"}40`,
                color: "#fff",
                backdropFilter: "blur(12px)",
                boxShadow: `0 0 20px ${rankColor || "#FFD700"}20`
            }
        });
    },

    like: (username) => {
        toast(`${username} liked your post`, {
            duration: 3000,
            icon: <Heart className="w-5 h-5 text-pink-400" />,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(236, 72, 153, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    mention: (username, postTitle) => {
        toast(`${username} mentioned you`, {
            description: `in "${postTitle}"`,
            duration: 5000,
            icon: <MessageSquare className="w-5 h-5 text-cyan-400" />,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(6, 182, 212, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    follow: (username) => {
        toast(`${username} started following you`, {
            duration: 4000,
            icon: <UserPlus className="w-5 h-5 text-purple-400" />,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    // Action toast with buttons
    action: (message, description, actionLabel, actionFn, cancelLabel = "Dismiss") => {
        toast(message, {
            description,
            duration: 10000,
            action: {
                label: actionLabel,
                onClick: actionFn
            },
            cancel: {
                label: cancelLabel,
                onClick: () => { }
            },
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    // Promise toast for async operations
    promise: async (promise, messages = {}) => {
        const { loading = "Loading...", success = "Success!", error = "Something went wrong" } = messages;

        return toast.promise(promise, {
            loading,
            success,
            error,
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    // Loading toast that can be updated
    loading: (message) => {
        return toast.loading(message, {
            style: {
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "#fff",
                backdropFilter: "blur(12px)"
            }
        });
    },

    // Dismiss a specific toast
    dismiss: (toastId) => toast.dismiss(toastId),

    // Dismiss all toasts
    dismissAll: () => toast.dismiss()
};

// Helper to show notification from backend notification object
export const showNotificationToast = (notification) => {
    switch (notification.type) {
        case 'like':
        case 'heart':
            neonToast.like(notification.relatedUser?.username || 'Someone');
            break;
        case 'reply':
        case 'mention':
            neonToast.mention(
                notification.relatedUser?.username || 'Someone',
                notification.relatedPost?.title || 'a post'
            );
            break;
        case 'follow':
            neonToast.follow(notification.relatedUser?.username || 'Someone');
            break;
        case 'rank':
            neonToast.newRank(notification.message, '#8B5CF6');
            break;
        default:
            neonToast.info(notification.message);
    }
};

export default neonToast;
