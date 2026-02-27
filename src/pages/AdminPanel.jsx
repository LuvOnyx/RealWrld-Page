import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as LucideIcons from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import RankBadge from "@/components/ui/RankBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Shield,
  Users,
  MessageSquare,
  FolderOpen,
  TrendingUp,
  Loader2,
  Search,
  Pin,
  Lock,
  Trash2,
  Edit,
  Ban,
  Crown,
  UserCog,
  Plus,
  Eye,
  Clock,
  Unlock,
  CheckCircle,
  XCircle,
  ArrowLeft,
  LayoutDashboard,
  Settings,
  AlertTriangle,
  Megaphone,
  BarChart3,
  RefreshCw,
  Award,
  Star,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import axios from "axios";
import { TableRowSkeleton, ListSkeleton } from "@/components/ui/Skeletons";
import EmptyState from "@/components/ui/EmptyState";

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

export default function AdminPanel() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedPosts, setSelectedPosts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    color: "#8B5CF6",
    icon: "MessageSquare",
  });
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showRankModal, setShowRankModal] = useState(false);
  const [editingRank, setEditingRank] = useState(null);
  const [rankForm, setRankForm] = useState({
    name: "",
    description: "",
    color: "#8B5CF6",
    glowColor: "#8B5CF6",
    icon: "Star",
    style: "solid",
    effects: [],
  });
  const [showAssignRankModal, setShowAssignRankModal] = useState(false);
  const [selectedUserForRank, setSelectedUserForRank] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {}
    }
  }, []);

  // Check if user is admin/mod
  const isAdmin = currentUser?.role === "admin";
  const isMod = currentUser?.role === "moderator" || isAdmin;

  // Fetch dashboard stats
  const {
    data: stats,
    isLoading: loadingStats,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ["adminStats"],
    queryFn: async () => {
      const response = await api.get("/admin/stats");
      return response.data;
    },
    enabled: isMod,
  });

  // Fetch posts for moderation
  const { data: postsData, isLoading: loadingPosts } = useQuery({
    queryKey: ["adminPosts", searchQuery],
    queryFn: async () => {
      const response = await api.get(
        `/admin/posts?search=${searchQuery}&limit=50`,
      );
      return response.data;
    },
    enabled: isMod && activeTab === "posts",
  });

  // Fetch users
  const { data: usersData, isLoading: loadingUsers } = useQuery({
    queryKey: ["adminUsers", searchQuery],
    queryFn: async () => {
      const response = await api.get(
        `/admin/users?search=${searchQuery}&limit=50`,
      );
      return response.data;
    },
    enabled: isMod && activeTab === "users",
  });

  // Fetch categories
  const { data: categories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ["adminCategories"],
    queryFn: async () => {
      const response = await api.get("/admin/categories");
      return response.data;
    },
    enabled: isMod && activeTab === "categories",
  });

  // Fetch ranks
  const { data: ranks = [], isLoading: loadingRanks } = useQuery({
    queryKey: ["adminRanks"],
    queryFn: async () => {
      const response = await api.get("/ranks");
      return response.data;
    },
    enabled: isMod && (activeTab === "ranks" || activeTab === "users"),
  });

  // Mutations (note: assignRankMutation is defined below in ranks section)
  const bulkPostMutation = useMutation({
    mutationFn: async ({ action, postIds }) => {
      const response = await api.post("/admin/posts/bulk", { action, postIds });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["adminPosts"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      setSelectedPosts([]);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Action failed");
    },
  });

  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }) => {
      const response = await api.patch(`/admin/users/${userId}/role`, { role });
      return response.data;
    },
    onSuccess: () => {
      toast.success("User role updated");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      setShowUserModal(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to update role");
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ userId, banned, banReason }) => {
      const response = await api.patch(`/admin/users/${userId}/ban`, {
        banned,
        banReason,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("User ban status updated");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to update ban status");
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (categoryData) => {
      if (editingCategory) {
        const response = await api.patch(
          `/categories/${editingCategory._id}`,
          categoryData,
        );
        return response.data;
      } else {
        const response = await api.post("/categories", categoryData);
        return response.data;
      }
    },
    onSuccess: () => {
      toast.success(editingCategory ? "Category updated" : "Category created");
      queryClient.invalidateQueries({ queryKey: ["adminCategories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setShowCategoryModal(false);
      setCategoryForm({
        name: "",
        description: "",
        color: "#8B5CF6",
        icon: "MessageSquare",
      });
      setEditingCategory(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to save category");
    },
  });

  const toggleCategoryStatusMutation = useMutation({
    mutationFn: async ({ categoryId, isActive }) => {
      // Attempt to toggle status via PATCH
      const response = await api.patch(`/categories/${categoryId}`, {
        isActive,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Category status updated");
      queryClient.invalidateQueries({ queryKey: ["adminCategories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.error || "Failed to update category status",
      );
    },
  });

  // Rank mutations
  const createRankMutation = useMutation({
    mutationFn: async (rankData) => {
      if (editingRank) {
        const response = await api.patch(`/ranks/${editingRank._id}`, rankData);
        return response.data;
      } else {
        const response = await api.post("/ranks", rankData);
        return response.data;
      }
    },
    onSuccess: () => {
      toast.success(editingRank ? "Rank updated" : "Rank created");
      queryClient.invalidateQueries({ queryKey: ["adminRanks"] });
      setShowRankModal(false);
      setRankForm({
        name: "",
        description: "",
        color: "#8B5CF6",
        glowColor: "#8B5CF6",
        icon: "Star",
        style: "solid",
        effects: [],
      });
      setEditingRank(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to save rank");
    },
  });

  const deleteRankMutation = useMutation({
    mutationFn: async (rankId) => {
      const response = await api.delete(`/ranks/${rankId}`);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Rank deleted");
      queryClient.invalidateQueries({ queryKey: ["adminRanks"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to delete rank");
    },
  });

  const assignRankMutation = useMutation({
    mutationFn: async ({ userId, rankId, setPrimary }) => {
      const response = await api.post("/ranks/assign", {
        userId,
        rankId,
        setPrimary,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Rank assigned");
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      setShowAssignRankModal(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to assign rank");
    },
  });

  const seedRanksMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post("/ranks/seed");
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["adminRanks"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || "Failed to seed ranks");
    },
  });

  if (!currentUser) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <Shield className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Sign In Required</h2>
        <p className="text-gray-400 mb-6">
          Please sign in to access the admin panel.
        </p>
        <NeonButton asChild>
          <Link to={createPageUrl("Login")}>Sign In</Link>
        </NeonButton>
      </GlassCard>
    );
  }

  if (!isMod) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-gray-400 mb-6">
          You don't have permission to access this area.
        </p>
        <Link to={createPageUrl("Home")}>
          <NeonButton variant="secondary">Go Home</NeonButton>
        </Link>
      </GlassCard>
    );
  }

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "posts", label: "Posts", icon: MessageSquare },
    { id: "users", label: "Users", icon: Users },
    { id: "categories", label: "Categories", icon: FolderOpen },
    { id: "ranks", label: "Ranks", icon: Award },
  ];

  const handleBulkAction = (action) => {
    if (selectedPosts.length === 0) {
      toast.error("No posts selected");
      return;
    }
    bulkPostMutation.mutate({ action, postIds: selectedPosts });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3 flex-wrap"
      >
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link
            to={createPageUrl("Home")}
            className="text-gray-400 hover:text-white shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-white truncate">
                Admin Panel
              </h1>
              <p className="text-xs sm:text-sm text-gray-400">
                Manage your forum
              </p>
            </div>
          </div>
        </div>
        <Badge className="bg-red-500/20 text-red-400 border border-red-500/30 capitalize shrink-0">
          <Crown className="w-3 h-3 mr-1" />
          {currentUser.role}
        </Badge>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="grid grid-cols-5 gap-1 p-1 bg-white/5 rounded-xl border border-white/10">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSearchQuery("");
                setSelectedPosts([]);
              }}
              className={`flex items-center justify-center gap-2 aspect-square md:aspect-auto px-2 py-2 md:py-3 rounded-lg text-xs md:text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-lg"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
              title={tab.label}
            >
              <tab.icon className="w-5 h-5 md:w-4 md:h-4 shrink-0" />
              <span className="hidden md:inline truncate">{tab.label}</span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {loadingStats ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <GlassCard className="p-3 sm:p-6">
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-lg sm:text-2xl font-bold text-white">
                          {stats?.totalUsers || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-500">
                          Total Users
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-green-400 mt-2">
                      +{stats?.usersThisWeek || 0} this week
                    </p>
                  </GlassCard>

                  <GlassCard className="p-3 sm:p-6">
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-lg sm:text-2xl font-bold text-white">
                          {stats?.totalPosts || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-500">
                          Total Posts
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-green-400 mt-2">
                      +{stats?.postsThisWeek || 0} this week
                    </p>
                  </GlassCard>

                  <GlassCard className="p-3 sm:p-6">
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-green-500/20 flex items-center justify-center shrink-0">
                        <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
                      </div>
                      <div>
                        <p className="text-lg sm:text-2xl font-bold text-white">
                          {stats?.totalReplies || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-500">
                          Total Replies
                        </p>
                      </div>
                    </div>
                  </GlassCard>

                  <GlassCard className="p-3 sm:p-6">
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center shrink-0">
                        <FolderOpen className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400" />
                      </div>
                      <div>
                        <p className="text-lg sm:text-2xl font-bold text-white">
                          {stats?.totalCategories || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-500 truncate">
                          Categories
                        </p>
                      </div>
                    </div>
                  </GlassCard>
                </div>

                {/* Recent Activity */}
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                  {/* Recent Users */}
                  <GlassCard className="p-4 sm:p-6 flex flex-col items-center sm:items-start text-center sm:text-left">
                    <h3 className="font-bold text-white mb-4 flex items-center justify-center sm:justify-start gap-2 w-full">
                      <Users className="w-5 h-5 text-purple-400" />
                      Recent Users
                    </h3>
                    <div className="space-y-3 w-full">
                      {stats?.recentUsers?.map((user) => (
                        <Link
                          key={user._id}
                          to={createPageUrl(`profile?id=${user._id}`)}
                          className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group"
                        >
                          <div className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform shrink-0">
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm sm:text-xs font-bold text-purple-400">
                                {user.username?.[0]?.toUpperCase() || "?"}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col items-center sm:items-start w-full">
                            <p className="text-sm font-medium text-white truncate group-hover:text-purple-400 transition-colors max-w-[200px] sm:max-w-none">
                              {user.username}
                            </p>
                            <p className="text-xs text-gray-500 truncate max-w-[200px] sm:max-w-none">
                              {user.email}
                            </p>
                          </div>
                          <Badge
                            variant="secondary"
                            className="text-xs capitalize mt-1 sm:mt-0"
                          >
                            {user.role}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  </GlassCard>

                  {/* Recent Posts */}
                  <GlassCard className="p-4 sm:p-6 flex flex-col items-center sm:items-start text-center sm:text-left">
                    <h3 className="font-bold text-white mb-4 flex items-center justify-center sm:justify-start gap-2 w-full">
                      <MessageSquare className="w-5 h-5 text-blue-400" />
                      Recent Posts
                    </h3>
                    <div className="space-y-3 w-full">
                      {stats?.recentPosts?.map((post) => (
                        <Link
                          key={post._id}
                          to={createPageUrl(`Post?id=${post._id}`)}
                          className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group"
                        >
                          <div className="flex-1 min-w-0 flex flex-col items-center sm:items-start w-full">
                            <p className="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors max-w-full">
                              {post.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              by {post.author?.username} •{" "}
                              {formatDistanceToNow(new Date(post.createdAt), {
                                addSuffix: true,
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 mt-2 sm:mt-0">
                            {post.isPinned && (
                              <Pin className="w-4 h-4 text-purple-400" />
                            )}
                            {post.isLocked && (
                              <Lock className="w-4 h-4 text-red-400" />
                            )}
                            <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded-md">
                              {post.views} views
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </GlassCard>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* Posts Tab */}
        {activeTab === "posts" && (
          <motion.div
            key="posts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Toolbar */}
            <GlassCard className="p-4" hover={false}>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 relative min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search posts..."
                    className="pl-10 bg-white/5 border-white/10 text-white"
                  />
                </div>

                {selectedPosts.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400">
                      {selectedPosts.length} selected
                    </span>
                    <NeonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => handleBulkAction("pin")}
                    >
                      <Pin className="w-4 h-4" />
                    </NeonButton>
                    <NeonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => handleBulkAction("lock")}
                    >
                      <Lock className="w-4 h-4" />
                    </NeonButton>
                    <NeonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => handleBulkAction("delete")}
                      className="text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </NeonButton>
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Posts List */}
            {loadingPosts ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-2">
                {postsData?.posts?.map((post) => (
                  <GlassCard
                    key={post._id}
                    className="p-4 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <input
                        type="checkbox"
                        checked={selectedPosts.includes(post._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPosts([...selectedPosts, post._id]);
                          } else {
                            setSelectedPosts(
                              selectedPosts.filter((id) => id !== post._id),
                            );
                          }
                        }}
                        className="w-4 h-4 rounded border-gray-600"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {post.isPinned && (
                            <Pin className="w-4 h-4 text-purple-400" />
                          )}
                          {post.isLocked && (
                            <Lock className="w-4 h-4 text-red-400" />
                          )}
                          <h4 className="font-medium text-white truncate">
                            {post.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span>by {post.author?.username}</span>
                          <span>
                            {format(new Date(post.createdAt), "MMM d, yyyy")}
                          </span>
                          <span>{post.views} views</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            bulkPostMutation.mutate({
                              action: post.isPinned ? "unpin" : "pin",
                              postIds: [post._id],
                            })
                          }
                          className={`p-2 rounded-lg transition-colors ${post.isPinned ? "bg-purple-500/20 text-purple-400" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
                        >
                          <Pin className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            bulkPostMutation.mutate({
                              action: post.isLocked ? "unlock" : "lock",
                              postIds: [post._id],
                            })
                          }
                          className={`p-2 rounded-lg transition-colors ${post.isLocked ? "bg-red-500/20 text-red-400" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
                        >
                          {post.isLocked ? (
                            <Unlock className="w-4 h-4" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() =>
                            bulkPostMutation.mutate({
                              action: "delete",
                              postIds: [post._id],
                            })
                          }
                          className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <motion.div
            key="users"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Search */}
            <GlassCard className="p-4" hover={false}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search users..."
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
            </GlassCard>

            {/* Users List */}
            {loadingUsers ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-2">
                {usersData?.users?.map((user) => (
                  <GlassCard
                    key={user._id}
                    className="p-4 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <Link
                        to={createPageUrl(`profile?id=${user._id}`)}
                        className="flex items-center gap-4 flex-1 min-w-0 hover:bg-white/5 -m-2 p-2 rounded-lg transition-colors group"
                      >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-bold text-purple-400">
                              {user.username?.[0]?.toUpperCase() || "?"}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="font-medium text-white truncate max-w-[150px] group-hover:text-purple-400 transition-colors">
                              {user.username}
                            </h4>
                            <RankBadge rank={user.rank || user.role} />
                            {user.isBanned && (
                              <Badge className="bg-red-600/20 text-red-400 border-red-500/30">
                                Banned
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 truncate">
                            {user.email}
                          </p>
                        </div>
                      </Link>

                      <div className="flex items-center gap-2 mt-2 md:mt-0 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                        {isAdmin && (
                          <>
                            <Select
                              value={user.role}
                              onValueChange={(role) =>
                                updateUserRoleMutation.mutate({
                                  userId: user._id,
                                  role,
                                })
                              }
                            >
                              <SelectTrigger className="w-[90px] sm:w-[110px] bg-white/5 border-white/10 text-white h-9 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-900 border-white/10">
                                <SelectItem value="user" className="text-white">
                                  User
                                </SelectItem>
                                <SelectItem
                                  value="moderator"
                                  className="text-white"
                                >
                                  Moderator
                                </SelectItem>
                                <SelectItem
                                  value="admin"
                                  className="text-white"
                                >
                                  Admin
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <Select
                              value=""
                              onValueChange={(rankId) =>
                                assignRankMutation.mutate({
                                  userId: user._id,
                                  rankId,
                                  setPrimary: true,
                                })
                              }
                            >
                              <SelectTrigger className="w-[100px] sm:w-[130px] bg-purple-500/10 border-purple-500/30 text-purple-400 h-9 text-xs">
                                <Award className="w-3 h-3 mr-1" />
                                <span className="truncate">Assign Badge</span>
                              </SelectTrigger>
                              <SelectContent className="bg-gray-900 border-white/10 max-h-60">
                                {ranks.length === 0 ? (
                                  <div className="p-2 text-sm text-gray-500 text-center">
                                    No badges. Seed first!
                                  </div>
                                ) : (
                                  ranks.map((rank) => (
                                    <SelectItem
                                      key={rank._id}
                                      value={rank._id}
                                      className="text-white"
                                    >
                                      <div className="flex items-center gap-2">
                                        <RankBadge
                                          rank={rank}
                                          size="sm"
                                          showName={false}
                                        />
                                        <span>{rank.name}</span>
                                      </div>
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                            <button
                              onClick={() =>
                                banUserMutation.mutate({
                                  userId: user._id,
                                  banned: !user.isBanned,
                                })
                              }
                              className={`p-2 rounded-lg transition-colors shrink-0 ${user.isBanned ? "bg-green-500/20 text-green-400" : "text-gray-400 hover:text-red-400 hover:bg-red-500/10"}`}
                              title={user.isBanned ? "Unban" : "Ban"}
                            >
                              {user.isBanned ? (
                                <CheckCircle className="w-4 h-4" />
                              ) : (
                                <Ban className="w-4 h-4" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Categories Tab */}
        {activeTab === "categories" && (
          <motion.div
            key="categories"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Add Category Button */}
            {isAdmin && (
              <NeonButton
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryForm({
                    name: "",
                    description: "",
                    color: "#8B5CF6",
                    icon: "MessageSquare",
                  });
                  setShowCategoryModal(true);
                }}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Category
              </NeonButton>
            )}

            {/* Categories List */}
            {loadingCategories ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-2">
                {categories.map((category, index) => (
                  <GlassCard
                    key={category._id}
                    className="p-4 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${category.color}20` }}
                      >
                        <FolderOpen
                          className="w-5 h-5"
                          style={{ color: category.color }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h4 className="font-medium text-white truncate max-w-[150px] sm:max-w-none">
                            {category.name}
                          </h4>
                          <span className="text-xs text-gray-500">
                            /{category.slug}
                          </span>
                          {!category.isActive && (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-400 truncate">
                          {category.description}
                        </p>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingCategory(category);
                              setCategoryForm({
                                name: category.name,
                                description: category.description || "",
                                color: category.color || "#8B5CF6",
                                icon: category.icon || "MessageSquare",
                              });
                              setShowCategoryModal(true);
                            }}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              toggleCategoryStatusMutation.mutate({
                                categoryId: category._id,
                                isActive: !category.isActive,
                              })
                            }
                            className={`p-2 rounded-lg transition-colors ${
                              !category.isActive
                                ? "text-green-400 hover:bg-green-500/10"
                                : "text-gray-400 hover:text-red-400 hover:bg-red-500/10"
                            }`}
                            title={
                              !category.isActive ? "Reactivate" : "Deactivate"
                            }
                          >
                            {!category.isActive ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Ranks Tab */}
        {activeTab === "ranks" && (
          <motion.div
            key="ranks"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              {isAdmin && (
                <>
                  <NeonButton
                    onClick={() => {
                      setEditingRank(null);
                      setRankForm({
                        name: "",
                        description: "",
                        color: "#8B5CF6",
                        glowColor: "#8B5CF6",
                        icon: "Star",
                        style: "solid",
                      });
                      setShowRankModal(true);
                    }}
                    className="flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Create Rank
                  </NeonButton>
                  <NeonButton
                    variant="secondary"
                    onClick={() => seedRanksMutation.mutate()}
                    disabled={seedRanksMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    {seedRanksMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Seed Default Ranks
                  </NeonButton>
                </>
              )}
            </div>

            {/* Ranks Grid */}
            {loadingRanks ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ranks.map((rank) => (
                  <GlassCard
                    key={rank._id}
                    className="p-4 hover:border-purple-500/30 transition-all group"
                  >
                    {/* Live Badge Preview */}
                    <div className="flex items-center justify-center p-5 mb-3 rounded-xl bg-black/30 border border-white/5">
                      <RankBadge rank={rank} size="lg" />
                    </div>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white text-sm truncate">
                          {rank.name}
                        </h4>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                          {rank.description || "No description"}
                        </p>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditingRank(rank);
                              setRankForm({
                                name: rank.name,
                                description: rank.description || "",
                                color: rank.color || "#8B5CF6",
                                glowColor:
                                  rank.glowColor || rank.color || "#8B5CF6",
                                icon: rank.icon || "Star",
                                style: rank.style || "solid",
                                gradientFrom: rank.gradientFrom || "",
                                gradientTo: rank.gradientTo || "",
                                effects: rank.effects || [],
                              });
                              setShowRankModal(true);
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteRankMutation.mutate(rank._id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {/* Style + Effects Tags */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-white/5 text-gray-400 font-medium border border-white/5">
                        {rank.style || "solid"}
                      </span>
                      {rank.effects?.map((effect) => (
                        <span
                          key={effect}
                          className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/20"
                        >
                          {effect}
                        </span>
                      ))}
                      {rank.isSpecial && (
                        <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/20">
                          Special
                        </span>
                      )}
                      {rank.isDefault && (
                        <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/20">
                          Default
                        </span>
                      )}
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Modal */}
      <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
        <DialogContent className="bg-gray-900 border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Category" : "New Category"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Name</label>
              <Input
                value={categoryForm.name}
                onChange={(e) =>
                  setCategoryForm({ ...categoryForm, name: e.target.value })
                }
                placeholder="Category name"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Description</label>
              <Textarea
                value={categoryForm.description}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    description: e.target.value,
                  })
                }
                placeholder="Category description"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Color</label>
                <div className="flex items-center gap-2">
                  <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-white/10">
                    <input
                      type="color"
                      value={categoryForm.color}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          color: e.target.value,
                        })
                      }
                      className="absolute inset-0 w-[150%] h-[150%] -top-[25%] -left-[25%] cursor-pointer p-0 border-0"
                    />
                  </div>
                  <Input
                    value={categoryForm.color}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        color: e.target.value,
                      })
                    }
                    placeholder="#000000"
                    className="flex-1 bg-white/5 border-white/10 text-white font-mono uppercase"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400">Icon</label>
                <Select
                  value={categoryForm.icon}
                  onValueChange={(icon) =>
                    setCategoryForm({ ...categoryForm, icon })
                  }
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue placeholder="Select an icon" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-white/10 max-h-[300px]">
                    <div className="grid grid-cols-6 gap-1 p-2">
                      {[
                        "MessageSquare",
                        "Megaphone",
                        "HelpCircle",
                        "Book",
                        "Lightbulb",
                        "Coffee",
                        "Star",
                        "Heart",
                        "Zap",
                        "Shield",
                        "Flame",
                        "Music",
                        "Camera",
                        "Gamepad2",
                        "Code",
                        "Terminal",
                        "Activity",
                        "AlertCircle",
                        "Award",
                        "Bell",
                        "Briefcase",
                        "Calendar",
                        "CheckCircle",
                        "Clock",
                        "Cloud",
                        "Command",
                        "Compass",
                        "CreditCard",
                        "Crown",
                        "Database",
                        "Flag",
                        "Folder",
                        "Gift",
                        "Globe",
                        "Home",
                        "Image",
                        "Layers",
                        "Layout",
                        "LifeBuoy",
                        "Link",
                        "Lock",
                        "Mail",
                        "Map",
                        "Menu",
                        "Mic",
                        "Monitor",
                        "Moon",
                        "MoreHorizontal",
                        "Palette",
                        "PenTool",
                        "Phone",
                        "PieChart",
                        "Play",
                        "Power",
                        "Printer",
                        "Radio",
                        "Search",
                        "Send",
                        "Settings",
                        "Share",
                        "ShoppingBag",
                        "ShoppingCart",
                        "Smartphone",
                        "Smile",
                        "Speaker",
                        "Sun",
                        "Tag",
                        "ThumbsUp",
                        "Tool",
                        "Trash",
                        "Truck",
                        "Tv",
                        "User",
                        "Users",
                        "Video",
                        "Wifi",
                        "Wrench",
                      ].map((iconName) => {
                        const IconComponent =
                          LucideIcons[iconName] || LucideIcons.MessageSquare;
                        return (
                          <SelectItem
                            key={iconName}
                            value={iconName}
                            className="flex items-center justify-center p-2 rounded hover:bg-white/10 cursor-pointer focus:bg-white/10 justify-self-center"
                            hideCheck
                            title={iconName}
                          >
                            <IconComponent
                              className="w-5 h-5"
                              style={{ color: categoryForm.color }}
                            />
                          </SelectItem>
                        );
                      })}
                    </div>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter className="mt-6">
            <NeonButton
              variant="secondary"
              onClick={() => setShowCategoryModal(false)}
            >
              Cancel
            </NeonButton>
            <NeonButton
              onClick={() => createCategoryMutation.mutate(categoryForm)}
              disabled={!categoryForm.name || createCategoryMutation.isPending}
            >
              {createCategoryMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Save"
              )}
            </NeonButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rank Modal */}
      <Dialog open={showRankModal} onOpenChange={setShowRankModal}>
        <DialogContent className="bg-gray-900 border border-white/10 text-white max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRank ? "Edit Rank" : "New Rank"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {/* Preview */}
            <div className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
              <RankBadge rank={rankForm} size="lg" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Name</label>
                <Input
                  value={rankForm.name}
                  onChange={(e) =>
                    setRankForm({ ...rankForm, name: e.target.value })
                  }
                  placeholder="Rank name"
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Base Style</label>
                <Select
                  value={rankForm.style}
                  onValueChange={(style) => setRankForm({ ...rankForm, style })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-white/10 max-h-72">
                    <SelectItem value="solid" className="text-white">
                      ⬜ Solid (Default)
                    </SelectItem>
                    <SelectItem value="outline" className="text-white">
                      ⭕ Outline
                    </SelectItem>
                    <SelectItem value="glass" className="text-white">
                      🪟 Glass
                    </SelectItem>
                    <SelectItem value="gradient" className="text-white">
                      🌈 Gradient
                    </SelectItem>
                    <SelectItem value="soft" className="text-white">
                      ☁️ Soft
                    </SelectItem>
                    <SelectItem value="neon" className="text-white">
                      💡 Neon
                    </SelectItem>
                    <SelectItem value="metallic" className="text-white">
                      ⚙️ Metallic
                    </SelectItem>
                    <SelectItem value="holographic" className="text-white">
                      ✨ Holographic
                    </SelectItem>
                    <SelectItem value="fire" className="text-white">
                      🔥 Fire
                    </SelectItem>
                    <SelectItem value="pixel" className="text-white">
                      👾 Pixel
                    </SelectItem>
                    <SelectItem value="cyberpunk" className="text-white">
                      🤖 Cyberpunk
                    </SelectItem>
                    <SelectItem value="aurora" className="text-white">
                      🌌 Aurora
                    </SelectItem>
                    <SelectItem value="diamond" className="text-white">
                      💎 Diamond
                    </SelectItem>
                    <SelectItem value="lava" className="text-white">
                      🌋 Lava
                    </SelectItem>
                    <SelectItem value="ice" className="text-white">
                      🧊 Ice
                    </SelectItem>
                    <SelectItem value="cosmic" className="text-white">
                      🪐 Cosmic
                    </SelectItem>
                    <SelectItem value="rainbow" className="text-white">
                      🏳️‍🌈 Rainbow
                    </SelectItem>
                    <SelectItem value="glow" className="text-white">
                      💫 Glow
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm text-gray-400">Visual Effects</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: "glow", emoji: "💫" },
                  { name: "pulse", emoji: "💓" },
                  { name: "shine", emoji: "✨" },
                  { name: "glitch", emoji: "⚡" },
                  { name: "border", emoji: "🔲" },
                  { name: "sparkles", emoji: "🌟" },
                  { name: "rotate", emoji: "🔄" },
                  { name: "bounce", emoji: "⬆️" },
                  { name: "float", emoji: "🎈" },
                  { name: "shake", emoji: "📳" },
                  { name: "rainbow", emoji: "🌈" },
                  { name: "wave", emoji: "🌊" },
                  { name: "flip", emoji: "🔁" },
                ].map(({ name: effect, emoji }) => {
                  const isActive = rankForm.effects?.includes(effect);
                  return (
                    <button
                      key={effect}
                      onClick={() => {
                        const currentEffects = rankForm.effects || [];
                        const newEffects = isActive
                          ? currentEffects.filter((e) => e !== effect)
                          : [...currentEffects, effect];
                        setRankForm({ ...rankForm, effects: newEffects });
                      }}
                      className={`
                              px-3 py-2 rounded-lg text-xs font-medium border transition-all
                              ${
                                isActive
                                  ? "bg-purple-500/20 border-purple-500 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.2)]"
                                  : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10"
                              }
                           `}
                    >
                      {emoji} {effect.charAt(0).toUpperCase() + effect.slice(1)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-400">Description</label>
              <Input
                value={rankForm.description}
                onChange={(e) =>
                  setRankForm({ ...rankForm, description: e.target.value })
                }
                placeholder="Rank description"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={rankForm.color}
                    onChange={(e) =>
                      setRankForm({
                        ...rankForm,
                        color: e.target.value,
                        glowColor: e.target.value,
                      })
                    }
                    className="w-10 h-10 rounded-lg cursor-pointer bg-transparent"
                  />
                  <Input
                    value={rankForm.color}
                    onChange={(e) =>
                      setRankForm({ ...rankForm, color: e.target.value })
                    }
                    className="flex-1 bg-white/5 border-white/10 text-white text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Icon</label>
                <Select
                  value={rankForm.icon}
                  onValueChange={(icon) => setRankForm({ ...rankForm, icon })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-white/10">
                    <SelectItem value="Star" className="text-white">
                      ⭐ Star
                    </SelectItem>
                    <SelectItem value="Crown" className="text-white">
                      👑 Crown
                    </SelectItem>
                    <SelectItem value="Shield" className="text-white">
                      🛡️ Shield
                    </SelectItem>
                    <SelectItem value="Heart" className="text-white">
                      ❤️ Heart
                    </SelectItem>
                    <SelectItem value="Zap" className="text-white">
                      ⚡ Zap
                    </SelectItem>
                    <SelectItem value="Code" className="text-white">
                      💻 Code
                    </SelectItem>
                    <SelectItem value="Flame" className="text-white">
                      🔥 Flame
                    </SelectItem>
                    <SelectItem value="Gem" className="text-white">
                      💎 Gem
                    </SelectItem>
                    <SelectItem value="Award" className="text-white">
                      🏆 Award
                    </SelectItem>
                    <SelectItem value="User" className="text-white">
                      👤 User
                    </SelectItem>
                    <SelectItem value="Rocket" className="text-white">
                      🚀 Rocket
                    </SelectItem>
                    <SelectItem value="Skull" className="text-white">
                      💀 Skull
                    </SelectItem>
                    <SelectItem value="Ghost" className="text-white">
                      👻 Ghost
                    </SelectItem>
                    <SelectItem value="Swords" className="text-white">
                      ⚔️ Swords
                    </SelectItem>
                    <SelectItem value="Target" className="text-white">
                      🎯 Target
                    </SelectItem>
                    <SelectItem value="Trophy" className="text-white">
                      🏆 Trophy
                    </SelectItem>
                    <SelectItem value="Medal" className="text-white">
                      🥇 Medal
                    </SelectItem>
                    <SelectItem value="Gamepad2" className="text-white">
                      🎮 Gamepad
                    </SelectItem>
                    <SelectItem value="Headphones" className="text-white">
                      🎧 Headphones
                    </SelectItem>
                    <SelectItem value="Music" className="text-white">
                      🎵 Music
                    </SelectItem>
                    <SelectItem value="Camera" className="text-white">
                      📷 Camera
                    </SelectItem>
                    <SelectItem value="Video" className="text-white">
                      📹 Video
                    </SelectItem>
                    <SelectItem value="Terminal" className="text-white">
                      💻 Terminal
                    </SelectItem>
                    <SelectItem value="Cpu" className="text-white">
                      💾 CPU
                    </SelectItem>
                    <SelectItem value="Globe" className="text-white">
                      🌍 Globe
                    </SelectItem>
                    <SelectItem value="Anchor" className="text-white">
                      ⚓ Anchor
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {rankForm.style === "gradient" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Gradient From</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={rankForm.gradientFrom || rankForm.color}
                      onChange={(e) =>
                        setRankForm({
                          ...rankForm,
                          gradientFrom: e.target.value,
                        })
                      }
                      className="w-10 h-10 rounded-lg cursor-pointer bg-transparent"
                    />
                    <Input
                      value={rankForm.gradientFrom || ""}
                      onChange={(e) =>
                        setRankForm({
                          ...rankForm,
                          gradientFrom: e.target.value,
                        })
                      }
                      placeholder="#..."
                      className="flex-1 bg-white/5 border-white/10 text-white text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Gradient To</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={rankForm.gradientTo || rankForm.color}
                      onChange={(e) =>
                        setRankForm({ ...rankForm, gradientTo: e.target.value })
                      }
                      className="w-10 h-10 rounded-lg cursor-pointer bg-transparent"
                    />
                    <Input
                      value={rankForm.gradientTo || ""}
                      onChange={(e) =>
                        setRankForm({ ...rankForm, gradientTo: e.target.value })
                      }
                      placeholder="#..."
                      className="flex-1 bg-white/5 border-white/10 text-white text-sm"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="mt-6">
            <NeonButton
              variant="secondary"
              onClick={() => setShowRankModal(false)}
            >
              Cancel
            </NeonButton>
            <NeonButton
              onClick={() => createRankMutation.mutate(rankForm)}
              disabled={!rankForm.name || createRankMutation.isPending}
            >
              {createRankMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Save"
              )}
            </NeonButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
