import { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import NeonButton from "@/components/ui/NeonButton";
import GlassCard from "@/components/ui/GlassCard";
import NotificationBell from "@/components/notifications/NotificationBell";
import RankBadge from "@/components/ui/RankBadge";
import LevelBadge from "@/components/gamification/LevelBadge";
import LevelProgressBar from "@/components/gamification/LevelProgressBar";
import {
  calculateLevel,
  calculateXpForLevel,
  getNextLevelXp,
  getLevelProgress,
} from "@/utils/levelUtils";
import {
  User,
  LogOut,
  Crown,
  MessageSquare,
  Clock,
  Settings,
  AlertCircle,
  Mail,
  Zap,
  TrendingUp,
  Trophy,
  Sparkles,
} from "lucide-react";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";
import logoIcon from "@/assets/logo-icon.png";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function AuthSidebar({ onItemClick }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get unread message count
  const { data: messageCountData } = useQuery({
    queryKey: ["unreadMessages", user?.id],
    queryFn: async () => {
      const response = await api.get("/messages/unread-count");
      return response.data;
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  // Fetch recent activity
  const [activities, setActivities] = useState([]);

  const fetchActivities = async () => {
    try {
      const response = await api.get("/activity/recent");
      setActivities(response.data);
    } catch (e) {
      console.error("Failed to fetch activity:", e);
    }
  };

  useEffect(() => {
    fetchActivities();
    const interval = setInterval(fetchActivities, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  const getAvatarUrl = (avatarPath) => {
    if (!avatarPath) return null;
    if (avatarPath.startsWith("http") || avatarPath.startsWith("data:"))
      return avatarPath;

    // Handle relative paths
    const baseUrl = API_URL.endsWith("/api") ? API_URL.slice(0, -4) : API_URL;
    const cleanPath = avatarPath.startsWith("/")
      ? avatarPath
      : `/${avatarPath}`;
    return `${baseUrl}${cleanPath}`;
  };

  const unreadMessages = messageCountData?.unreadCount || 0;

  const checkAuth = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          localStorage.setItem("user", JSON.stringify(userData));
        } else if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        }
      } catch (fetchError) {
        console.error("Failed to validate token:", fetchError);
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch (e) {}
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    // Listen for auth changes from other components (like EditProfile)
    const handleAuthChange = (event) => {
      if (event.detail?.user) {
        setUser(event.detail.user);
      }
    };

    window.addEventListener("auth-change", handleAuthChange);

    const refreshInterval = setInterval(
      () => {
        const token = localStorage.getItem("token");
        if (token) checkAuth();
      },
      5 * 60 * 1000,
    );

    return () => {
      clearInterval(refreshInterval);
      window.removeEventListener("auth-change", handleAuthChange);
    };
  }, [checkAuth]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    navigate("/home");
  };

  if (isLoading) {
    return (
      <aside className="fixed right-0 top-0 h-full w-72 z-40">
        <div className="h-full bg-gradient-to-b from-black/80 via-blue-950/20 to-black/80 backdrop-blur-2xl border-l border-white/5 p-6">
          {/* Logo skeleton */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 flex items-center justify-center"
          >
            <div className="h-10 w-36 rounded-lg bg-white/5 animate-pulse" />
          </motion.div>

          {/* Profile card skeleton */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white/5 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-28 rounded bg-white/5 animate-pulse" />
                <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white/5">
              <div className="flex justify-between mb-2">
                <div className="h-4 w-16 rounded bg-white/5 animate-pulse" />
                <div className="h-3 w-12 rounded bg-white/5 animate-pulse" />
              </div>
              <div className="h-2 w-full rounded bg-white/5 animate-pulse" />
            </div>
          </motion.div>

          {/* Nav skeleton */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 space-y-2"
          >
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-white/[0.02] border border-white/10 animate-pulse"
              />
            ))}
          </motion.div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="fixed right-0 top-0 h-full w-72 z-40 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
      <div className="min-h-full bg-gradient-to-b from-black/80 via-blue-950/20 to-black/80 backdrop-blur-2xl border-l border-white/5 p-6">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-red-400">{error}</p>
              <button
                onClick={checkAuth}
                className="text-xs text-red-300 hover:text-red-200 underline mt-1"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Notification Bell moved to Header */}

        {user ? (
          <div className="space-y-6">
            {/* Enhanced Profile Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative"
            >
              <GlassCard className="p-0 overflow-hidden" hover={false} glow>
                {/* Cover Image or Gradient Background */}
                <div className="absolute inset-0 overflow-hidden">
                  {/* Base: gradient fallback or cover image */}
                  {user.cover_image ? (
                    <img
                      src={
                        user.cover_image.startsWith("/api")
                          ? API_URL + user.cover_image
                          : user.cover_image
                      }
                      alt="Cover"
                      className="absolute inset-0 w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(135deg, ${user.card_glow_color || "#8B5CF6"}20, transparent)`,
                      }}
                    />
                  )}
                  {/* Overlay gradient for readability */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/50 to-gray-900/90" />

                  {/* Glow color tint overlay - ON TOP of everything */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(135deg, ${user.card_glow_color || "#8B5CF6"}, ${user.card_glow_color || "#8B5CF6"}80 50%, transparent)`,
                      opacity: user.glow_opacity ?? 0.7,
                    }}
                  />

                  {/* Animated neon glow orbs */}
                  <motion.div
                    className="absolute -top-20 -right-20 w-40 h-40 rounded-full"
                    style={{
                      background: `radial-gradient(circle, ${user.card_glow_color || "#8B5CF6"}40, transparent 70%)`,
                    }}
                    animate={{
                      scale: [1, 1.3, 1],
                      opacity: [0.4, 0.7, 0.4],
                    }}
                    transition={{ duration: 4, repeat: Infinity }}
                  />
                  <motion.div
                    className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full"
                    style={{
                      background: `radial-gradient(circle, ${user.card_glow_color || "#8B5CF6"}30, transparent 70%)`,
                    }}
                    animate={{
                      scale: [1, 1.2, 1],
                      opacity: [0.3, 0.6, 0.3],
                    }}
                    transition={{ duration: 5, repeat: Infinity, delay: 1 }}
                  />
                </div>

                <div className="relative p-5">
                  {/* Avatar with glow */}
                  <div className="flex items-center gap-4 mb-4">
                    <motion.div
                      className="relative"
                      whileHover={{ scale: 1.05 }}
                    >
                      <div
                        className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg overflow-hidden"
                        style={{
                          background: user.primaryRank?.gradientFrom
                            ? `linear-gradient(135deg, ${user.primaryRank.gradientFrom}, ${user.primaryRank.gradientTo || user.primaryRank.color})`
                            : user.primaryRank?.color
                              ? `linear-gradient(135deg, ${user.primaryRank.color}, ${user.primaryRank.color}80)`
                              : "linear-gradient(135deg, #8B5CF6, #3B82F6)",
                          boxShadow: user.primaryRank?.color
                            ? `0 0 20px ${user.primaryRank.color}40`
                            : "0 0 20px rgba(139, 92, 246, 0.4)",
                        }}
                      >
                        {user.avatar ? (
                          <img
                            src={
                              user.avatar.startsWith("/api")
                                ? API_URL + user.avatar
                                : user.avatar
                            }
                            alt={user.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>
                            {(user.username ||
                              user.email)?.[0]?.toUpperCase() || "U"}
                          </span>
                        )}
                      </div>
                      {/* Online indicator */}
                      <motion.div
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-gray-900"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    </motion.div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white truncate text-lg">
                        {user.full_name || user.username || "User"}
                      </h3>
                      <p className="text-xs text-gray-400 truncate">
                        @{user.username}
                      </p>

                      {/* Primary Rank Badge */}
                      {user.primaryRank && (
                        <div className="mt-1">
                          <RankBadge rank={user.primaryRank} size="sm" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* All Ranks */}
                  {user.ranks && user.ranks.length > 1 && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2">All Ranks</p>
                      <div className="flex flex-wrap gap-1">
                        {user.ranks.map((rank) => (
                          <RankBadge
                            key={rank._id}
                            rank={rank}
                            size="sm"
                            showName={false}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Level Progress */}
                  <div className="mb-4 p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 group">
                    <div className="flex items-center gap-2 mb-2">
                      <LevelBadge
                        level={calculateLevel(user.xp || 0) || user.level || 1}
                        size="sm"
                      />
                      <span className="text-sm font-bold text-white">
                        Level {calculateLevel(user.xp || 0) || user.level || 1}
                      </span>
                    </div>
                    <LevelProgressBar
                      progress={getLevelProgress(user.xp || 0)}
                      currentXp={user.xp || 0}
                      nextLevelXp={getNextLevelXp(
                        calculateLevel(user.xp || 0) || 1,
                      )}
                      className="mb-2"
                    />

                    {/* Streak indicator */}
                    {user.current_streak > 0 && (
                      <div className="flex items-center gap-2 mt-2 text-xs">
                        <span className="text-orange-400">
                          🔥 {user.current_streak} day streak
                        </span>
                        {user.achievements_count > 0 && (
                          <span className="text-purple-400">
                            🏆 {user.achievements_count}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <motion.div
                      className="text-center p-3 rounded-lg bg-white/5 border border-white/10"
                      whileHover={{
                        scale: 1.02,
                        borderColor: "rgba(139, 92, 246, 0.3)",
                      }}
                    >
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <MessageSquare className="w-4 h-4 text-purple-400" />
                        <p className="text-xl font-bold text-white">
                          {user.posts_count || 0}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">Posts</p>
                    </motion.div>
                    <motion.div
                      className="text-center p-3 rounded-lg bg-white/5 border border-white/10"
                      whileHover={{
                        scale: 1.02,
                        borderColor: "rgba(59, 130, 246, 0.3)",
                      }}
                    >
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Zap className="w-4 h-4 text-blue-400" />
                        <p className="text-xl font-bold text-white">
                          {user.replies_count || 0}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">Replies</p>
                    </motion.div>
                  </div>
                </div>
              </GlassCard>
            </motion.div>

            {/* Quick Actions */}
            <div className="space-y-2">
              <NeonButton
                variant="secondary"
                className="w-full flex items-center justify-center gap-2"
                onClick={(e) => {
                  navigate(createPageUrl("Profile"));
                  onItemClick && onItemClick();
                }}
              >
                <User className="w-4 h-4" />
                My Profile
              </NeonButton>
              <NeonButton
                variant="secondary"
                className="w-full flex items-center justify-center gap-2 relative"
                onClick={(e) => {
                  navigate(createPageUrl("messages"));
                  onItemClick && onItemClick();
                }}
              >
                <Mail className="w-4 h-4" />
                Messages
                {unreadMessages > 0 && (
                  <motion.span
                    className="absolute -top-1 -right-1 px-1.5 py-0.5 min-w-[20px] bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-lg"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500 }}
                  >
                    {unreadMessages > 99 ? "99+" : unreadMessages}
                  </motion.span>
                )}
              </NeonButton>
              <NeonButton
                variant="secondary"
                className="w-full flex items-center justify-center gap-2"
                onClick={(e) => {
                  navigate(createPageUrl("edit-profile"));
                  onItemClick && onItemClick();
                }}
              >
                <Settings className="w-4 h-4" />
                Settings
              </NeonButton>

              {/* Admin Panel Link */}
              {(user.role === "admin" || user.role === "moderator") && (
                <NeonButton
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400"
                  onClick={(e) => {
                    navigate(createPageUrl("admin"));
                    onItemClick && onItemClick();
                  }}
                >
                  <Crown className="w-4 h-4" />
                  Admin Panel
                </NeonButton>
              )}

              <NeonButton
                variant="ghost"
                className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300"
                onClick={(e) => {
                  handleLogout();
                  onItemClick && onItemClick();
                }}
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </NeonButton>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <GlassCard className="p-6" hover={false} glow>
              <div className="text-center mb-6">
                <motion.div
                  className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/30"
                  animate={{
                    boxShadow: [
                      "0 10px 40px rgba(139, 92, 246, 0.3)",
                      "0 10px 40px rgba(139, 92, 246, 0.5)",
                      "0 10px 40px rgba(139, 92, 246, 0.3)",
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <User className="w-8 h-8 text-white" />
                </motion.div>
                <h3 className="text-lg font-bold text-white mb-1">
                  Welcome Back
                </h3>
                <p className="text-sm text-gray-400">
                  Sign in to join the community
                </p>
              </div>

              <NeonButton onClick={() => navigate("/login")} className="w-full">
                Sign In / Register
              </NeonButton>
            </GlassCard>

            <GlassCard className="p-5" hover={false}>
              <h4 className="text-sm font-semibold text-gray-400 mb-4 uppercase tracking-wider">
                Community Stats
              </h4>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                      <User className="w-5 h-5 text-purple-400" />
                    </div>
                    <span className="text-gray-300">Members</span>
                  </div>
                  <span className="text-xl font-bold text-white">2,458</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-blue-400" />
                    </div>
                    <span className="text-gray-300">Posts</span>
                  </div>
                  <span className="text-xl font-bold text-white">12.4K</span>
                </div>
              </div>
            </GlassCard>
          </div>
        )}

        {/* Recent Activity */}
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-gray-400 mb-4 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Recent Activity
          </h4>
          <div className="space-y-3">
            {activities.length > 0 ? (
              activities.slice(0, 5).map((activity, i) => (
                <motion.div
                  key={activity.id || i}
                  onClick={() => {
                    if (activity.type === "user") {
                      navigate(`/profile?id=${activity.id}`);
                    } else if (activity.targetId) {
                      navigate(`/post?id=${activity.targetId}`);
                    }
                    if (onItemClick) onItemClick();
                  }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/5 transition-colors cursor-pointer group"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/50 to-blue-500/50 flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden border border-white/10 group-hover:border-purple-500/30 transition-colors">
                    {activity.user?.avatar ? (
                      <img
                        src={getAvatarUrl(activity.user.avatar)}
                        alt={activity.user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (activity.user?.username || "U")[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white truncate">
                      <span className="font-medium text-purple-400 hover:text-purple-300 transition-colors">
                        {activity.user?.username || "User"}
                      </span>{" "}
                      {activity.action}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                      <Clock className="w-3 h-3" />
                      {activity.time
                        ? formatDistanceToNow(new Date(activity.time), {
                            addSuffix: true,
                          })
                        : "Just now"}
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="p-4 text-center">
                <p className="text-xs text-gray-500">No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
