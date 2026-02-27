import { motion } from "framer-motion";

// Shimmer animation keyframes
const shimmer = {
    initial: { x: '-100%' },
    animate: { x: '100%' },
    transition: { repeat: Infinity, duration: 1.5, ease: 'linear' }
};

// Base skeleton block
function SkeletonBlock({ className = "", rounded = "rounded-lg" }) {
    return (
        <div className={`relative overflow-hidden bg-white/5 ${rounded} ${className}`}>
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                initial={shimmer.initial}
                animate={shimmer.animate}
                transition={shimmer.transition}
            />
        </div>
    );
}

// Post card skeleton matching GlassCard layout
export function PostCardSkeleton() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-sm overflow-hidden h-full flex flex-col"
        >
            {/* Image Area */}
            <SkeletonBlock className="h-48 w-full shrink-0" rounded="rounded-none" />

            {/* Content Area */}
            <div className="p-5 flex-1 flex flex-col space-y-4">
                {/* Title */}
                <SkeletonBlock className="h-6 w-3/4" />

                {/* Preview text */}
                <div className="space-y-2 flex-1">
                    <SkeletonBlock className="h-3 w-full" />
                    <SkeletonBlock className="h-3 w-full" />
                    <SkeletonBlock className="h-3 w-2/3" />
                </div>

                {/* Footer (Avatar + Stats) */}
                <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <SkeletonBlock className="w-6 h-6 rounded-full" />
                        <SkeletonBlock className="h-3 w-20" />
                    </div>
                    <div className="flex gap-3">
                         <SkeletonBlock className="h-3 w-8" />
                         <SkeletonBlock className="h-3 w-8" />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

// Profile header skeleton
export function ProfileHeaderSkeleton() {
    return (
        <div className="rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-sm overflow-hidden">
            {/* Banner */}
            <SkeletonBlock className="h-36" rounded="rounded-none" />

            <div className="px-6 pb-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-16">
                    {/* Avatar */}
                    <SkeletonBlock className="w-28 h-28 border-4 border-gray-900" rounded="rounded-2xl" />

                    <div className="flex-1 text-center sm:text-left mt-2 sm:mt-0 space-y-2">
                        <SkeletonBlock className="h-7 w-48 mx-auto sm:mx-0" />
                        <SkeletonBlock className="h-4 w-32 mx-auto sm:mx-0" />
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                            <SkeletonBlock className="h-7 w-12 mx-auto mb-1" />
                            <SkeletonBlock className="h-3 w-16 mx-auto" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// Sidebar profile skeleton
export function SidebarProfileSkeleton() {
    return (
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
            <div className="flex items-center gap-4">
                <SkeletonBlock className="w-16 h-16" rounded="rounded-xl" />
                <div className="flex-1 space-y-2">
                    <SkeletonBlock className="h-5 w-28" />
                    <SkeletonBlock className="h-3 w-20" />
                </div>
            </div>

            {/* Level bar */}
            <div className="p-3 rounded-lg bg-white/5">
                <div className="flex justify-between mb-2">
                    <SkeletonBlock className="h-4 w-16" />
                    <SkeletonBlock className="h-3 w-12" />
                </div>
                <SkeletonBlock className="h-2 w-full" />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-white/5 text-center">
                    <SkeletonBlock className="h-6 w-8 mx-auto mb-1" />
                    <SkeletonBlock className="h-3 w-12 mx-auto" />
                </div>
                <div className="p-3 rounded-lg bg-white/5 text-center">
                    <SkeletonBlock className="h-6 w-8 mx-auto mb-1" />
                    <SkeletonBlock className="h-3 w-12 mx-auto" />
                </div>
            </div>
        </div>
    );
}

// Table row skeleton
export function TableRowSkeleton({ columns = 4 }) {
    return (
        <div className="flex items-center gap-4 p-4 border-b border-white/5">
            {[...Array(columns)].map((_, i) => (
                <SkeletonBlock
                    key={i}
                    className={`h-4 ${i === 0 ? 'w-32' : i === columns - 1 ? 'w-20' : 'flex-1'}`}
                />
            ))}
        </div>
    );
}

// Comment skeleton
export function CommentSkeleton() {
    return (
        <div className="flex gap-3">
            <SkeletonBlock className="w-10 h-10 shrink-0" rounded="rounded-lg" />
            <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                    <SkeletonBlock className="h-4 w-24" />
                    <SkeletonBlock className="h-3 w-16" />
                </div>
                <SkeletonBlock className="h-3 w-full" />
                <SkeletonBlock className="h-3 w-4/5" />
            </div>
        </div>
    );
}

// Achievement card skeleton  
export function AchievementSkeleton() {
    return (
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-start gap-3">
                <SkeletonBlock className="w-12 h-12" rounded="rounded-xl" />
                <div className="flex-1 space-y-2">
                    <SkeletonBlock className="h-4 w-24" />
                    <SkeletonBlock className="h-3 w-full" />
                </div>
            </div>
            <div className="flex justify-between mt-3 pt-2 border-t border-white/5">
                <SkeletonBlock className="h-3 w-16" />
                <SkeletonBlock className="h-3 w-12" />
            </div>
        </div>
    );
}

// List skeleton wrapper
export function ListSkeleton({ count = 5, children, stagger = 0.05 }) {
    return (
        <div className="space-y-3">
            {[...Array(count)].map((_, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * stagger }}
                >
                    {children}
                </motion.div>
            ))}
        </div>
    );
}

export { SkeletonBlock };
export default {
    PostCardSkeleton,
    ProfileHeaderSkeleton,
    SidebarProfileSkeleton,
    TableRowSkeleton,
    CommentSkeleton,
    AchievementSkeleton,
    ListSkeleton,
    SkeletonBlock
};
