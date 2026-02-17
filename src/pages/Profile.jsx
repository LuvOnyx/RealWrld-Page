import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Badge } from "@/components/ui/badge";
import {
  User,
  MessageSquare,
  Crown,
  Calendar,
  ArrowLeft,
  Loader2,
  Edit,
  Heart,
  ThumbsUp,
  Repeat2,
  Eye,
  Settings,
  Clock,
  Trophy,
  Flame,
  Star,
  Lock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import axios from "axios";
import { ClickableImage } from "@/components/ui/ImageViewer";
import { FileAttachments } from "@/components/ui/FileUploader";
import { ProfileHeaderSkeleton, PostCardSkeleton, ListSkeleton } from "@/components/ui/Skeletons";
import EmptyState from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || 'https://digitalrizz.com/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function Profile() {
  const { user: authUser, loading: authLoading } = useAuth();
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [searchParams] = useSearchParams();

  const profileId = searchParams.get('id');
  const isOwnProfile = !profileId || (authUser && authUser.id === profileId);

  useEffect(() => {
    if (isOwnProfile) {
      setCurrentUser(authUser);
    } else if (profileId) {
      // Fetch other user's profile
      // For now, we don't have an endpoint for this in the provided code,
      // but assuming there might be one or we need to handle it.
      // If we only view own profile for now:
      setCurrentUser(null); 
    }
  }, [authUser, isOwnProfile, profileId]);

  const isLoading = authLoading;

  // Get user's posts
  const { data: userPostsData = { posts: [] }, isLoading: loadingPosts } = useQuery({
    queryKey: ['userPosts', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return { posts: [] };
      const response = await api.get(`/posts/user/${currentUser.id}?limit=20`);
      return response.data;
    },
    enabled: !!currentUser?.id
  });

  // Get user's replies/comments
  const { data: userReplies = [], isLoading: loadingReplies } = useQuery({
    queryKey: ['userReplies', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const response = await api.get(`/replies/user/${currentUser.id}?limit=20`);
      return response.data.replies || [];
    },
    enabled: !!currentUser?.id && activeTab === 'replies'
  });

  // Get user's achievements
  const { data: achievementsData, isLoading: loadingAchievements } = useQuery({
    queryKey: ['userAchievements', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return null;
      const response = await api.get('/achievements/me');
      return response.data;
    },
    enabled: !!currentUser?.id && activeTab === 'achievements' && (isOwnProfile || currentUser.show_achievements !== false)
  });

  const userPosts = userPostsData.posts || userPostsData || [];

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Link to={createPageUrl("Home")} className="inline-flex items-center text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
        <ProfileHeaderSkeleton />
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="flex-1 h-12 rounded-lg bg-white/5" />
          ))}
        </div>
        <ListSkeleton count={3}>
          <PostCardSkeleton />
        </ListSkeleton>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Sign In Required</h2>
        <p className="text-gray-400 mb-6">Please sign in to view your profile.</p>
        <Link to={createPageUrl("Login")}>
          <NeonButton>Sign In</NeonButton>
        </Link>
      </GlassCard>
    );
  }

  // Calculate stats
  const totalPosts = userPosts.length;
  const totalLikes = userPosts.reduce((acc, post) => acc + (post.likes?.length || 0), 0);
  const totalHearts = userPosts.reduce((acc, post) => acc + (post.hearts?.length || 0), 0);
  const totalViews = userPosts.reduce((acc, post) => acc + (post.views || 0), 0);
  const totalComments = userPosts.reduce((acc, post) => acc + (post.comments_count || 0), 0);

  const tabs = [
    { id: 'posts', label: 'Posts', count: totalPosts, icon: MessageSquare },
    { id: 'replies', label: 'Replies', count: currentUser.replies_count || 0, icon: MessageSquare },
    { id: 'likes', label: 'Liked', count: 0, icon: Heart },
    ...(isOwnProfile || currentUser.show_achievements !== false ? [{ id: 'achievements', label: 'Achievements', count: currentUser.achievements_count || 0, icon: Trophy }] : [])
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <Link to={createPageUrl("Home")} className="inline-flex items-center text-gray-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Home
      </Link>

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <GlassCard className="relative overflow-hidden" glow>
          {/* Banner with gradient or cover image - CLIPPED */}
          <div
            className="relative"
            style={{
              height: '144px',
              overflow: 'hidden',
              clipPath: 'inset(0 0 0 0)'
            }}
          >
            {currentUser.cover_image ? (
              <img
                src={currentUser.cover_image.startsWith('/api')
                  ? `${import.meta.env.VITE_API_URL || 'https://digitalrizz.com'}${currentUser.cover_image}`
                  : currentUser.cover_image
                }
                alt="Cover"
                className="w-full object-cover"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '144px',
                  objectFit: 'cover'
                }}
                loading="lazy"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to right, rgba(147, 51, 234, 0.4), rgba(37, 99, 235, 0.3), rgba(147, 51, 234, 0.4))' }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-transparent" />
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHoiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9nPjwvc3ZnPg==')] opacity-30" />
          </div>

          {/* Profile Content - positioned BELOW cover with z-index */}
          <div className="px-6 pb-6 relative" style={{ zIndex: 10, backgroundColor: 'transparent' }}>
            {/* Avatar - positioned to overlap banner */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-16">
              <div className="relative">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar.startsWith('/api')
                      ? `${import.meta.env.VITE_API_URL || 'https://digitalrizz.com'}${currentUser.avatar}`
                      : currentUser.avatar
                    }
                    alt="Avatar"
                    className="w-28 h-28 rounded-2xl object-cover border-4 border-gray-900 shadow-xl shadow-purple-500/20 shrink-0"
                  />
                ) : (
                  <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-4xl border-4 border-gray-900 shadow-xl">
                    {currentUser.username?.[0]?.toUpperCase() || currentUser.full_name?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
                {/* Online indicator */}
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-green-500 border-4 border-gray-900" />
              </div>

              <div className="flex-1 text-center sm:text-left mt-2 sm:mt-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-2">
                  <h1 className="text-2xl font-bold text-white">
                    {currentUser.full_name || currentUser.username || "User"}
                  </h1>
                  <div className="flex items-center gap-2 justify-center sm:justify-start">
                    <Badge className="bg-purple-500/20 text-purple-400 border border-purple-500/30 capitalize">
                      <Crown className="w-3 h-3 mr-1" />
                      {currentUser.role || 'member'}
                    </Badge>
                    {totalPosts >= 10 && (
                      <Badge className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                        <Star className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-gray-400 text-sm">@{currentUser.username || currentUser.email?.split('@')[0]}</p>
              </div>

              {/* Edit Profile Button */}
              {isOwnProfile && (
                <div className="flex gap-2 mt-4 sm:mt-0">
                  <Link to={createPageUrl("edit-profile")}>
                    <NeonButton variant="secondary" className="flex items-center gap-2">
                      <Edit className="w-4 h-4" />
                      Edit Profile
                    </NeonButton>
                  </Link>
                </div>
              )}
            </div>

            {/* Bio */}
            {currentUser.bio && (
              <p className="text-gray-300 mt-4 text-sm max-w-xl">
                {currentUser.bio}
              </p>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center hover:border-purple-500/30 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                  <span className="text-2xl font-bold text-white">{totalPosts}</span>
                </div>
                <p className="text-xs text-gray-500">Posts</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center hover:border-blue-500/30 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <ThumbsUp className="w-4 h-4 text-blue-400" />
                  <span className="text-2xl font-bold text-white">{totalLikes}</span>
                </div>
                <p className="text-xs text-gray-500">Likes</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center hover:border-red-500/30 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Heart className="w-4 h-4 text-red-400" />
                  <span className="text-2xl font-bold text-white">{totalHearts}</span>
                </div>
                <p className="text-xs text-gray-500">Hearts</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center hover:border-green-500/30 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Eye className="w-4 h-4 text-green-400" />
                  <span className="text-2xl font-bold text-white">{totalViews}</span>
                </div>
                <p className="text-xs text-gray-500">Views</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center hover:border-orange-500/30 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span className="text-2xl font-bold text-white">{totalComments}</span>
                </div>
                <p className="text-xs text-gray-500">Comments</p>
              </div>
            </div>

            {/* Member Since */}
            <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Joined {currentUser.created_at ? format(new Date(currentUser.created_at), "MMMM yyyy") : "recently"}</span>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-none sm:flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.count > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === tab.id ? 'bg-white/20' : 'bg-white/10'
                  }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {loadingPosts ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : userPosts.length === 0 ? (
                <GlassCard className="p-8 text-center">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No posts yet</h3>
                  <p className="text-gray-400 mb-4">Start a discussion in the forums!</p>
                  <Link to={createPageUrl("Discussions")}>
                    <NeonButton>Go to Discussions</NeonButton>
                  </Link>
                </GlassCard>
              ) : (
                userPosts.map((post, i) => (
                  <motion.div
                    key={post._id || post.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link to={createPageUrl(`Post?id=${post._id || post.id}`)}>
                      <GlassCard className="p-5 cursor-pointer group hover:border-purple-500/30 transition-all">
                        {post.retweetOf && (
                          <div className="flex items-center gap-2 text-green-400 text-sm mb-3">
                            <Repeat2 className="w-4 h-4" />
                            <span>Retweeted</span>
                          </div>
                        )}

                        <h3 className="font-semibold text-white group-hover:text-purple-400 transition-colors mb-2 line-clamp-1">
                          {post.title}
                        </h3>
                        <p className="text-sm text-gray-400 line-clamp-2 mb-3">
                          {post.content?.replace(/<[^>]*>/g, '').substring(0, 150)}
                        </p>

                        <div className="flex items-center flex-wrap gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(post.createdAt || post.created_date), { addSuffix: true })}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {post.comments_count || 0}
                          </span>
                          <span className="flex items-center gap-1 text-blue-400">
                            <ThumbsUp className="w-3 h-3" />
                            {post.likes?.length || 0}
                          </span>
                          <span className="flex items-center gap-1 text-red-400">
                            <Heart className="w-3 h-3" />
                            {post.hearts?.length || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {post.views || 0}
                          </span>
                        </div>
                      </GlassCard>
                    </Link>
                  </motion.div>
                ))
              )}
            </div>
          )}

          {activeTab === 'replies' && (
            <div className="space-y-4">
              {loadingReplies ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : userReplies.length === 0 ? (
                <GlassCard className="p-8 text-center">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No replies yet</h3>
                  <p className="text-gray-400">Join discussions and share your thoughts!</p>
                </GlassCard>
              ) : (
                userReplies.map((reply, i) => (
                  <motion.div
                    key={reply._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <GlassCard className="p-5">
                      <p className="text-sm text-gray-300 mb-3">
                        {reply.content?.replace(/<[^>]*>/g, '').substring(0, 200)}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                        </span>
                        <span className="flex items-center gap-1 text-blue-400">
                          <ThumbsUp className="w-3 h-3" />
                          {reply.likes?.length || 0}
                        </span>
                      </div>
                    </GlassCard>
                  </motion.div>
                ))
              )}
            </div>
          )}

          {activeTab === 'likes' && (
            <GlassCard className="p-8 text-center">
              <Heart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Liked posts</h3>
              <p className="text-gray-400">Coming soon!</p>
            </GlassCard>
          )}

          {activeTab === 'achievements' && (
            <div className="space-y-4">
              {loadingAchievements ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : !achievementsData?.achievements?.length ? (
                <GlassCard className="p-8 text-center">
                  <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No achievements yet</h3>
                  <p className="text-gray-400">Start posting and engaging to unlock achievements!</p>
                </GlassCard>
              ) : (
                <>
                  {/* Stats summary */}
                  {achievementsData.stats && (
                    <GlassCard className="p-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                        <div>
                          <p className="text-2xl font-bold text-white">{achievementsData.stats.level}</p>
                          <p className="text-xs text-gray-500">Level</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">{achievementsData.stats.xp}</p>
                          <p className="text-xs text-gray-500">Total XP</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-orange-400">{achievementsData.stats.currentStreak}🔥</p>
                          <p className="text-xs text-gray-500">Streak</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-purple-400">
                            {achievementsData.achievements.filter(a => a.isUnlocked).length}/{achievementsData.achievements.length}
                          </p>
                          <p className="text-xs text-gray-500">Unlocked</p>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* Achievement grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {achievementsData.achievements.map((achievement, i) => {
                      const tierColors = {
                        common: { bg: 'from-gray-600/20 to-gray-700/10', border: 'border-gray-500/30', text: 'text-gray-400' },
                        uncommon: { bg: 'from-green-600/20 to-green-700/10', border: 'border-green-500/30', text: 'text-green-400' },
                        rare: { bg: 'from-blue-600/20 to-blue-700/10', border: 'border-blue-500/30', text: 'text-blue-400' },
                        epic: { bg: 'from-purple-600/20 to-purple-700/10', border: 'border-purple-500/30', text: 'text-purple-400' },
                        legendary: { bg: 'from-yellow-600/20 to-yellow-700/10', border: 'border-yellow-500/30', text: 'text-yellow-400' }
                      };
                      const colors = tierColors[achievement.tier] || tierColors.common;

                      return (
                        <motion.div
                          key={achievement._id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                        >
                          <GlassCard
                            className={`p-4 relative overflow-hidden ${!achievement.isUnlocked ? 'opacity-50 grayscale' : ''}`}
                          >
                            <div className={`absolute inset-0 bg-gradient-to-br ${colors.bg} pointer-events-none`} />
                            <div className="relative">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colors.border} border`}
                                  style={{ backgroundColor: achievement.color + '20' }}
                                >
                                  {achievement.isUnlocked ? (
                                    <span style={{ color: achievement.color }}>
                                      {achievement.icon === 'Trophy' && '🏆'}
                                      {achievement.icon === 'Star' && '⭐'}
                                      {achievement.icon === 'Heart' && '❤️'}
                                      {achievement.icon === 'Flame' && '🔥'}
                                      {achievement.icon === 'Crown' && '👑'}
                                      {achievement.icon === 'Zap' && '⚡'}
                                      {achievement.icon === 'Shield' && '🛡️'}
                                      {achievement.icon === 'Award' && '🎖️'}
                                      {achievement.icon === 'MessageSquare' && '💬'}
                                      {achievement.icon === 'MessageCircle' && '💬'}
                                      {achievement.icon === 'Calendar' && '📅'}
                                      {achievement.icon === 'Clock' && '⏰'}
                                      {achievement.icon === 'Users' && '👥'}
                                      {achievement.icon === 'PenLine' && '✏️'}
                                      {achievement.icon === 'FileText' && '📄'}
                                      {achievement.icon === 'BookOpen' && '📖'}
                                      {achievement.icon === 'TrendingUp' && '📈'}
                                      {achievement.icon === 'Gem' && '💎'}
                                      {achievement.icon === 'Sparkles' && '✨'}
                                      {!['Trophy', 'Star', 'Heart', 'Flame', 'Crown', 'Zap', 'Shield', 'Award', 'MessageSquare', 'MessageCircle', 'Calendar', 'Clock', 'Users', 'PenLine', 'FileText', 'BookOpen', 'TrendingUp', 'Gem', 'Sparkles'].includes(achievement.icon) && '🏅'}
                                    </span>
                                  ) : (
                                    <Lock className="w-5 h-5 text-gray-500" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold text-white truncate">{achievement.name}</h4>
                                  <p className="text-xs text-gray-400 line-clamp-2">{achievement.description}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5">
                                <span className={`text-xs capitalize ${colors.text}`}>
                                  {achievement.tier}
                                </span>
                                <span className="text-xs text-purple-400">
                                  +{achievement.xpReward} XP
                                </span>
                              </div>
                              {achievement.isUnlocked && achievement.unlockedAt && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Unlocked {formatDistanceToNow(new Date(achievement.unlockedAt), { addSuffix: true })}
                                </p>
                              )}
                            </div>
                          </GlassCard>
                        </motion.div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
