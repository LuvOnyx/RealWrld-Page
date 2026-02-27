import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams, useParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Badge } from "@/components/ui/badge";
import RankBadge from "@/components/ui/RankBadge";
import {
  User,
  Users,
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
  Lock,
  Plus,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import axios from "axios";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { ClickableImage } from "@/components/ui/ImageViewer";
import { FileAttachments } from "@/components/ui/FileUploader";
import {
  ProfileHeaderSkeleton,
  PostCardSkeleton,
  ListSkeleton,
} from "@/components/ui/Skeletons";
import EmptyState from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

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

export default function Profile() {
  const { user: authUser, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("posts");
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const profileId = paramId || searchParams.get("id");
  // Check both id and _id for compatibility
  const isOwnProfile =
    !profileId ||
    (authUser &&
      (authUser.id === profileId ||
        authUser._id === profileId ||
        authUser.username === profileId ||
        authUser.username === profileId?.replace("@", "")));

  // Fetch other user profile if not viewing own
  // Fetch other user profile if not viewing own
  const {
    data: otherUser,
    isLoading: loadingOtherUser,
    isError: isOtherUserError,
    error: otherUserError,
  } = useQuery({
    queryKey: ["userProfile", profileId],
    queryFn: async () => {
      const response = await api.get(`/users/${profileId}`);
      return response.data;
    },
    enabled: !!profileId && !isOwnProfile,
    retry: 1,
  });

  const currentUser = isOwnProfile ? authUser : otherUser;
  const isLoading =
    authLoading ||
    (!!profileId &&
      !isOwnProfile &&
      (loadingOtherUser || (!otherUser && !isOtherUserError)));

  // Get user's posts
  const { data: userPostsData = { posts: [] }, isLoading: loadingPosts } =
    useQuery({
      queryKey: ["userPosts", currentUser?._id || currentUser?.id],
      queryFn: async () => {
        const userId = currentUser?._id || currentUser?.id;
        if (!userId) return { posts: [] };
        const response = await api.get(`/posts/user/${userId}?limit=20`);
        return response.data;
      },
      enabled: !!(currentUser?._id || currentUser?.id),
    });

  // Get user's replies/comments
  const { data: userReplies = [], isLoading: loadingReplies } = useQuery({
    queryKey: ["userReplies", currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const response = await api.get(
        `/replies/user/${currentUser.id}?limit=20`,
      );
      return response.data.replies || [];
    },
    enabled: !!currentUser?.id && activeTab === "replies",
  });

  // Get user's achievements
  const { data: achievementsData, isLoading: loadingAchievements } = useQuery({
    queryKey: ["userAchievements", currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return null;
      const response = await api.get("/achievements/me");
      return response.data;
    },
    enabled:
      !!currentUser?.id &&
      activeTab === "achievements" &&
      (isOwnProfile || currentUser.show_achievements !== false),
  });

  // Get user's followers
  const { data: userFollowers = [], isLoading: loadingFollowers } = useQuery({
    queryKey: ["userFollowers", currentUser?._id || currentUser?.id],
    queryFn: async () => {
      const userId = currentUser?._id || currentUser?.id;
      if (!userId) return [];
      return await base44.entities.User.getFollowers(userId);
    },
    enabled:
      !!(currentUser?._id || currentUser?.id) && activeTab === "followers",
  });

  // Follow System State
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  // Initialize follow state from user data
  useEffect(() => {
    if (currentUser) {
      setFollowersCount(currentUser.followers_count || 0);
      setFollowingCount(currentUser.following_count || 0);

      // Check if logged-in user is following this profile
      if (authUser && currentUser.followers) {
        setIsFollowing(
          currentUser.followers.includes(authUser.id || authUser._id),
        );
      }
    }
  }, [currentUser, authUser]);

  const followMutation = useMutation({
    mutationFn: () =>
      base44.entities.User.follow(currentUser._id || currentUser.id),
    onMutate: async () => {
      // Optimistic update
      setIsFollowing(true);
      setFollowersCount((prev) => prev + 1);
    },
    onError: () => {
      // Revert on error
      setIsFollowing(false);
      setFollowersCount((prev) => prev - 1);
      toast.error("Failed to follow user");
    },
    onSuccess: () => {
      toast.success(`You are now following ${currentUser.username}`);
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: () =>
      base44.entities.User.unfollow(currentUser._id || currentUser.id),
    onMutate: async () => {
      setIsFollowing(false);
      setFollowersCount((prev) => prev - 1);
    },
    onError: () => {
      setIsFollowing(true);
      setFollowersCount((prev) => prev + 1);
      toast.error("Failed to unfollow user");
    },
    onSuccess: () => {
      toast.success(`Unfollowed ${currentUser.username}`);
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });

  const handleFollowToggle = () => {
    if (!authUser) {
      toast.error("Please sign in to follow users");
      return;
    }
    if (isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const userPosts = userPostsData.posts || userPostsData || [];

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Link
          to={createPageUrl("Home")}
          className="inline-flex items-center text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
        <ProfileHeaderSkeleton />
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex-1 h-12 rounded-lg bg-white/5" />
          ))}
        </div>
        <ListSkeleton count={3}>
          <PostCardSkeleton />
        </ListSkeleton>
      </div>
    );
  }

  if (isOtherUserError) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-full bg-red-500/20 text-red-500">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-8 h-8"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
            <line x1="12" x2="12.01" y1="16" y2="16" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          Error Loading Profile
        </h2>
        <p className="text-gray-400 mb-6">
          {otherUserError?.response?.data?.error ||
            otherUserError.message ||
            "Could not fetch user data"}
        </p>
        <Link to={createPageUrl("Home")}>
          <NeonButton>Back to Home</NeonButton>
        </Link>
      </GlassCard>
    );
  }

  if (!currentUser) {
    if (profileId) {
      return (
        <GlassCard className="p-12 text-center" glow>
          <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">User Not Found</h2>
          <p className="text-gray-400 mb-6">
            The profile you are looking for does not exist (ID: {profileId}).
          </p>
          <Link to={createPageUrl("Home")}>
            <NeonButton>Back to Home</NeonButton>
          </Link>
        </GlassCard>
      );
    } else {
      return (
        <GlassCard className="p-12 text-center" glow>
          <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">
            Sign In Required
          </h2>
          <p className="text-gray-400 mb-6">
            Please sign in to view your profile.
          </p>
          <Link to={createPageUrl("Login")}>
            <NeonButton>Sign In</NeonButton>
          </Link>
        </GlassCard>
      );
    }
  }

  // Calculate stats
  const totalPosts = userPosts.length;
  const totalLikes = userPosts.reduce(
    (acc, post) => acc + (post.likes?.length || 0),
    0,
  );
  const totalHearts = userPosts.reduce(
    (acc, post) => acc + (post.hearts?.length || 0),
    0,
  );
  const totalViews = userPosts.reduce(
    (acc, post) => acc + (post.views || 0),
    0,
  );
  const totalComments = userPosts.reduce(
    (acc, post) => acc + (post.comments_count || 0),
    0,
  );

  const tabs = [
    { id: "posts", label: "Posts", count: totalPosts, icon: MessageSquare },
    ...(isOwnProfile || currentUser.show_replies !== false
      ? [
          {
            id: "replies",
            label: "Replies",
            count: currentUser.replies_count || 0,
            icon: MessageSquare,
          },
        ]
      : []),
    ...(isOwnProfile || currentUser.show_followers !== false
      ? [
          {
            id: "followers",
            label: "Followers",
            count: followersCount || 0,
            icon: Users,
          },
        ]
      : []),
    ...(isOwnProfile || currentUser.show_achievements !== false
      ? [
          {
            id: "achievements",
            label: "Achievements",
            count: currentUser.achievements_count || 0,
            icon: Trophy,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <Link
        to={createPageUrl("Home")}
        className="inline-flex items-center text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Home
      </Link>

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl"
      >
        <GlassCard className="relative overflow-hidden p-0 rounded-3xl" glow>
          {/* Hero Image Background */}
          <div className="absolute inset-0 bg-gray-900/50">
            {currentUser.cover_image ? (
              <img
                src={
                  currentUser.cover_image.startsWith("/api")
                    ? `${import.meta.env.VITE_API_URL || "https://digitalrizz.com"}${currentUser.cover_image}`
                    : currentUser.cover_image
                }
                alt="Cover"
                className="w-full h-full object-cover opacity-40 transition-all duration-500"
                style={{
                  objectPosition: `center ${currentUser.cover_offset_y ?? 50}%`,
                }}
              />
            ) : (
              <div
                className="w-full h-full opacity-40"
                style={{
                  background:
                    "linear-gradient(to right, rgba(147, 51, 234, 0.4), rgba(37, 99, 235, 0.3), rgba(147, 51, 234, 0.4))",
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/60 to-transparent" />
          </div>

          {/* Top Right Actions (Removed absolute positioned buttons) */}
          <div className="absolute top-2 right-2 md:top-4 md:right-4 z-20 flex gap-2"></div>

          {/* Content */}
          <div className="relative z-10 p-4 md:p-8">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6">
              {/* Avatar */}
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200" />
                <div className="relative">
                  {currentUser.avatar ? (
                    <img
                      src={
                        currentUser.avatar.startsWith("/api")
                          ? `${import.meta.env.VITE_API_URL || "https://digitalrizz.com"}${currentUser.avatar}`
                          : currentUser.avatar
                      }
                      alt="Avatar"
                      className="w-24 h-24 md:w-32 md:h-32 rounded-2xl object-cover aspect-square shadow-2xl bg-gray-800"
                    />
                  ) : (
                    <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl aspect-square bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-3xl md:text-4xl shadow-2xl">
                      {currentUser.username?.[0]?.toUpperCase() ||
                        currentUser.full_name?.[0]?.toUpperCase() ||
                        "?"}
                    </div>
                  )}
                  {/* Online indicator */}
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-green-500 border-4 border-gray-900" />
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 text-center md:text-left min-w-0">
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-2 justify-center md:justify-start">
                  <h1 className="text-2xl md:text-3xl font-bold text-white truncate drop-shadow-lg leading-tight flex items-center justify-center md:justify-start gap-3">
                    {currentUser.full_name || currentUser.username || "User"}
                  </h1>
                  {currentUser.primaryRank ? (
                    <RankBadge
                      rank={currentUser.primaryRank}
                      size="md"
                      className="self-center md:self-auto"
                    />
                  ) : (
                    <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 capitalize backdrop-blur-md self-center md:self-auto">
                      <Crown className="w-3 h-3 mr-1" />
                      {currentUser.role || "member"}
                    </Badge>
                  )}
                </div>

                <p className="text-purple-200/80 font-medium mb-3 md:mb-4">
                  @{currentUser.username || currentUser.email?.split("@")[0]}
                </p>

                {currentUser.bio && (
                  <p className="text-gray-300 text-sm max-w-2xl mx-auto md:mx-0 leading-relaxed mb-4 md:mb-6 drop-shadow line-clamp-2 md:line-clamp-none">
                    {currentUser.bio}
                  </p>
                )}

                {/* Stats Grid - Compact */}
                <div className="grid grid-cols-5 gap-1 sm:gap-3 pb-2 sm:pb-0">
                  {[
                    {
                      icon: Users,
                      value: followersCount,
                      label: "Followers",
                      color: "text-pink-400",
                    },
                    {
                      icon: User,
                      value: followingCount,
                      label: "Following",
                      color: "text-cyan-400",
                    },
                    {
                      icon: MessageSquare,
                      value: totalPosts,
                      label: "Posts",
                      color: "text-purple-400",
                    },
                    {
                      icon: ThumbsUp,
                      value: totalLikes,
                      label: "Likes",
                      color: "text-blue-400",
                    },
                    {
                      icon: Heart,
                      value: totalHearts,
                      label: "Hearts",
                      color: "text-red-400",
                    },
                  ].map((stat, i) => (
                    <div
                      key={i}
                      className="p-1.5 sm:p-3 rounded-xl bg-gray-950/40 border border-white/5 backdrop-blur-sm text-center flex flex-col justify-center min-w-0"
                    >
                      <div className="flex items-center justify-center gap-1 mb-0.5">
                        <stat.icon
                          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${stat.color}`}
                        />
                        <span className="text-xs sm:text-lg font-bold text-white">
                          {isOwnProfile || currentUser.show_stats !== false
                            ? stat.value
                            : "-"}
                        </span>
                      </div>
                      <p className="text-[8px] sm:text-[10px] text-gray-400 uppercase tracking-wider truncate px-0">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Member Since */}
                <div className="mt-4 flex items-center justify-center md:justify-start gap-2 text-xs text-gray-500 font-medium pb-4">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    Joined{" "}
                    {currentUser.created_at
                      ? format(new Date(currentUser.created_at), "MMMM yyyy")
                      : "recently"}
                  </span>
                </div>

                {/* Profile Actions (Follow, Message, Edit) */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-2">
                  {!isOwnProfile && currentUser && (
                    <>
                      <button
                        onClick={handleFollowToggle}
                        disabled={
                          followMutation.isPending || unfollowMutation.isPending
                        }
                        className={`
                          px-6 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shadow-lg
                          ${
                            isFollowing
                              ? "bg-white/10 text-white hover:bg-red-500/20 hover:text-red-400 border border-white/10"
                              : "bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] border border-transparent hover:scale-105"
                          }
                        `}
                      >
                        {isFollowing ? (
                          <>
                            <Check className="w-4 h-4" />
                            Following
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            Follow
                          </>
                        )}
                      </button>
                      {(currentUser.accepts_message_requests !== false ||
                        isFollowing) && (
                        <Link
                          to={createPageUrl(
                            `Messages?userId=${currentUser._id || currentUser.id}`,
                          )}
                        >
                          <NeonButton
                            variant="secondary"
                            className="px-6 py-2 text-sm shadow-lg hover:scale-105"
                          >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Message
                          </NeonButton>
                        </Link>
                      )}
                    </>
                  )}
                  {isOwnProfile && (
                    <Link to={createPageUrl("edit-profile")}>
                      <NeonButton
                        variant="secondary"
                        className="px-6 py-2 text-sm shadow-lg hover:scale-105"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Profile
                      </NeonButton>
                    </Link>
                  )}
                </div>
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
        <div className="grid grid-cols-4 gap-1 p-1 bg-white/5 rounded-xl border border-white/10">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center gap-1.5 px-1 py-2 lg:px-2 lg:py-2.5 rounded-lg text-[10px] sm:text-xs md:text-sm font-medium transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 w-full">
                  <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="hidden xs:inline truncate text-ellipsis">
                    {tab.label === "Achievements" ? "Awards" : tab.label}
                  </span>
                  <span className="xs:hidden truncate">
                    {tab.label === "Achievements" ? "Awards" : tab.label}
                  </span>
                  {tab.count > 0 && (
                    <span
                      className={`hidden sm:flex px-1.5 py-0.5 rounded-full text-[10px] sm:text-xs transition-colors shrink-0 ${
                        isActive ? "bg-white/20" : "bg-white/10"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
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
          {activeTab === "posts" && (
            <div className="space-y-4">
              {loadingPosts ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : userPosts.length === 0 ? (
                <GlassCard className="p-8 text-center">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    No posts yet
                  </h3>
                  <p className="text-gray-400 mb-4">
                    Start a discussion in the forums!
                  </p>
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
                          {post.content
                            ?.replace(/<[^>]*>/g, "")
                            .substring(0, 150)}
                        </p>

                        <div className="flex items-center flex-wrap gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(
                              new Date(post.createdAt || post.created_date),
                              { addSuffix: true },
                            )}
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

          {activeTab === "replies" && (
            <div className="space-y-4">
              {loadingReplies ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : userReplies.length === 0 ? (
                <GlassCard className="p-8 text-center">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    No replies yet
                  </h3>
                  <p className="text-gray-400">
                    Join discussions and share your thoughts!
                  </p>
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
                        {reply.content
                          ?.replace(/<[^>]*>/g, "")
                          .substring(0, 200)}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(reply.createdAt), {
                            addSuffix: true,
                          })}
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

          {activeTab === "followers" && (
            <div className="space-y-4">
              {loadingFollowers ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : userFollowers.length === 0 ? (
                <GlassCard className="p-8 text-center">
                  <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    No followers yet
                  </h3>
                  <p className="text-gray-400">Followers will appear here.</p>
                </GlassCard>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {userFollowers.map((follower, i) => (
                    <motion.div
                      key={follower._id || follower.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link
                        to={createPageUrl(`Profile?id=${follower.username}`)}
                      >
                        <GlassCard className="p-4 flex items-center gap-4 hover:border-purple-500/30 transition-all cursor-pointer">
                          {follower.avatar ? (
                            <img
                              src={
                                follower.avatar.startsWith("/api")
                                  ? `${import.meta.env.VITE_API_URL || "https://digitalrizz.com"}${follower.avatar}`
                                  : follower.avatar
                              }
                              alt={follower.username}
                              className="w-12 h-12 rounded-xl object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex flex-shrink-0 items-center justify-center text-white font-bold text-lg">
                              {follower.username?.[0]?.toUpperCase() || "?"}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-white truncate flex items-center gap-2">
                              {follower.full_name || follower.username}
                              {follower.primaryRank && (
                                <RankBadge
                                  rank={follower.primaryRank}
                                  size="sm"
                                />
                              )}
                            </h4>
                            <p className="text-sm text-gray-400 truncate">
                              @{follower.username}
                            </p>
                          </div>
                        </GlassCard>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "achievements" && (
            <div className="space-y-4">
              {loadingAchievements ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                </div>
              ) : !achievementsData?.achievements?.length ? (
                <GlassCard className="p-8 text-center">
                  <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    No achievements yet
                  </h3>
                  <p className="text-gray-400">
                    Start posting and engaging to unlock achievements!
                  </p>
                </GlassCard>
              ) : (
                <>
                  {/* Stats summary */}
                  {achievementsData.stats && (
                    <GlassCard className="p-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                        <div>
                          <p className="text-2xl font-bold text-white">
                            {achievementsData.stats.level}
                          </p>
                          <p className="text-xs text-gray-500">Level</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">
                            {achievementsData.stats.xp}
                          </p>
                          <p className="text-xs text-gray-500">Total XP</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-orange-400">
                            {achievementsData.stats.currentStreak}🔥
                          </p>
                          <p className="text-xs text-gray-500">Streak</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-purple-400">
                            {
                              achievementsData.achievements.filter(
                                (a) => a.isUnlocked,
                              ).length
                            }
                            /{achievementsData.achievements.length}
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
                        common: {
                          bg: "from-gray-600/20 to-gray-700/10",
                          border: "border-gray-500/30",
                          text: "text-gray-400",
                        },
                        uncommon: {
                          bg: "from-green-600/20 to-green-700/10",
                          border: "border-green-500/30",
                          text: "text-green-400",
                        },
                        rare: {
                          bg: "from-blue-600/20 to-blue-700/10",
                          border: "border-blue-500/30",
                          text: "text-blue-400",
                        },
                        epic: {
                          bg: "from-purple-600/20 to-purple-700/10",
                          border: "border-purple-500/30",
                          text: "text-purple-400",
                        },
                        legendary: {
                          bg: "from-yellow-600/20 to-yellow-700/10",
                          border: "border-yellow-500/30",
                          text: "text-yellow-400",
                        },
                      };
                      const colors =
                        tierColors[achievement.tier] || tierColors.common;

                      return (
                        <motion.div
                          key={achievement._id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                        >
                          <GlassCard
                            className={`p-4 relative overflow-hidden ${!achievement.isUnlocked ? "opacity-50 grayscale" : ""}`}
                          >
                            <div
                              className={`absolute inset-0 bg-gradient-to-br ${colors.bg} pointer-events-none`}
                            />
                            <div className="relative">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colors.border} border`}
                                  style={{
                                    backgroundColor: achievement.color + "20",
                                  }}
                                >
                                  {achievement.isUnlocked ? (
                                    <span style={{ color: achievement.color }}>
                                      {achievement.icon === "Trophy" && "🏆"}
                                      {achievement.icon === "Star" && "⭐"}
                                      {achievement.icon === "Heart" && "❤️"}
                                      {achievement.icon === "Flame" && "🔥"}
                                      {achievement.icon === "Crown" && "👑"}
                                      {achievement.icon === "Zap" && "⚡"}
                                      {achievement.icon === "Shield" && "🛡️"}
                                      {achievement.icon === "Award" && "🎖️"}
                                      {achievement.icon === "MessageSquare" &&
                                        "💬"}
                                      {achievement.icon === "MessageCircle" &&
                                        "💬"}
                                      {achievement.icon === "Calendar" && "📅"}
                                      {achievement.icon === "Clock" && "⏰"}
                                      {achievement.icon === "Users" && "👥"}
                                      {achievement.icon === "PenLine" && "✏️"}
                                      {achievement.icon === "FileText" && "📄"}
                                      {achievement.icon === "BookOpen" && "📖"}
                                      {achievement.icon === "TrendingUp" &&
                                        "📈"}
                                      {achievement.icon === "Gem" && "💎"}
                                      {achievement.icon === "Sparkles" && "✨"}
                                      {![
                                        "Trophy",
                                        "Star",
                                        "Heart",
                                        "Flame",
                                        "Crown",
                                        "Zap",
                                        "Shield",
                                        "Award",
                                        "MessageSquare",
                                        "MessageCircle",
                                        "Calendar",
                                        "Clock",
                                        "Users",
                                        "PenLine",
                                        "FileText",
                                        "BookOpen",
                                        "TrendingUp",
                                        "Gem",
                                        "Sparkles",
                                      ].includes(achievement.icon) && "🏅"}
                                    </span>
                                  ) : (
                                    <Lock className="w-5 h-5 text-gray-500" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold text-white truncate">
                                    {achievement.name}
                                  </h4>
                                  <p className="text-xs text-gray-400 line-clamp-2">
                                    {achievement.description}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5">
                                <span
                                  className={`text-xs capitalize ${colors.text}`}
                                >
                                  {achievement.tier}
                                </span>
                                <span className="text-xs text-purple-400">
                                  +{achievement.xpReward} XP
                                </span>
                              </div>
                              {achievement.isUnlocked &&
                                achievement.unlockedAt && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Unlocked{" "}
                                    {formatDistanceToNow(
                                      new Date(achievement.unlockedAt),
                                      { addSuffix: true },
                                    )}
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
