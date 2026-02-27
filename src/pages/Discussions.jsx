import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import RankBadge from "@/components/ui/RankBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MessageSquare,
  Plus,
  Eye,
  Clock,
  User,
  Pin,
  Lock,
  Search,
  Loader2,
  ChevronRight,
  Heart,
  ThumbsUp,
  Repeat2,
  Flame,
  Image as ImageIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import InlinePostComposer from "@/components/forum/InlinePostComposer";
import HottestThisWeek from "@/components/forum/HottestThisWeek";
import WhatsNew from "@/components/forum/WhatsNew";
import TrendingTopics from "@/components/forum/TrendingTopics";
import { PostCardSkeleton, ListSkeleton } from "@/components/ui/Skeletons";
import EmptyState from "@/components/ui/EmptyState";
import CategoryGrid from "@/components/forum/CategoryGrid";
import { ArrowLeft } from "lucide-react";

const DEFAULT_CATEGORIES = [
  { slug: "general", name: "General", count: 12 },
  { slug: "announcements", name: "Announcements", count: 5 },
  { slug: "support", name: "Support", count: 8 },
  { slug: "guides", name: "Guides", count: 15 },
  { slug: "suggestions", name: "Suggestions", count: 24 },
  { slug: "off-topic", name: "Off Topic", count: 42 },
];

export default function Discussions() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadUser = () => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user");
      }
    }
  };

  // Fetch categories
  const { data: apiCategories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => base44.entities.ForumCategory.list(),
  });

  // Merge default categories with API categories (prioritizing API if slug matches, but currently API only has custom ones)
  // We want to KEEP the defaults even if API has data, so we merge.
  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...apiCategories.filter(
      (apiCat) =>
        !DEFAULT_CATEGORIES.some((defCat) => defCat.slug === apiCat.slug),
    ),
  ];

  // Fetch posts with search param
  const { data: posts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ["posts", selectedCategory, debouncedSearch],
    queryFn: () =>
      base44.entities.ForumPost.list(
        "-createdAt",
        selectedCategory,
        1,
        20,
        debouncedSearch,
      ),
  });

  // Use posts directly (server-side filtered)
  const filteredPosts = posts;

  // Get category display name
  const getCategoryName = (slug) => {
    const cat = allCategories.find((c) => c.slug === slug);
    return cat?.name || slug || "General";
  };

  // Get category color
  const getCategoryColor = (slug) => {
    const colors = {
      general: "bg-purple-500/20 text-purple-400 border-purple-500/20",
      announcements: "bg-yellow-500/20 text-yellow-400 border-yellow-500/20",
      support: "bg-green-500/20 text-green-400 border-green-500/20",
      guides: "bg-blue-500/20 text-blue-400 border-blue-500/20",
      "off-topic": "bg-gray-500/20 text-gray-400 border-gray-500/20",
      feedback: "bg-pink-500/20 text-pink-400 border-pink-500/20",
    };
    return colors[slug] || colors["general"];
  };

  return (
    <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-8">
      {/* Main Content */}
      <div className="lg:col-span-2 2xl:col-span-3 space-y-8">
        {/* Header & Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-4 mb-2">
              {selectedCategory !== "all" && (
                <button
                  onClick={() => setSelectedCategory("all")}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  title="Back to Categories"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                {selectedCategory === "all"
                  ? "Community"
                  : getCategoryName(selectedCategory)}
              </h1>
            </div>
            <p className="text-gray-400 ml-14">
              {selectedCategory === "all"
                ? "Select a category to start browsing or chatting"
                : `Viewing threads in ${getCategoryName(selectedCategory)}`}
            </p>
          </div>
        </motion.div>

        {/* Category Grid (Only when ALL is selected) */}
        {selectedCategory === "all" && (
          <div className="space-y-8">
            <InlinePostComposer
              categories={allCategories}
              user={user}
              defaultCategory="general"
            />

            <CategoryGrid
              categories={allCategories}
              selectedCategory={selectedCategory}
              onSelect={setSelectedCategory}
            />
          </div>
        )}

        {/* Active Category View (Composer + Posts) */}
        {selectedCategory !== "all" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Inline Post Composer */}
            <InlinePostComposer
              categories={allCategories}
              user={user}
              defaultCategory={selectedCategory}
            />

            {/* Search & Filters */}
            <GlassCard className="p-4" hover={false}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search in ${getCategoryName(selectedCategory)}...`}
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
            </GlassCard>

            {/* Posts Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loadingPosts ? (
                <ListSkeleton count={4}>
                  <PostCardSkeleton />
                </ListSkeleton>
              ) : filteredPosts.length === 0 ? (
                <div className="col-span-full">
                  <GlassCard className="p-0 overflow-hidden">
                    <EmptyState
                      icon="posts"
                      title={
                        searchQuery
                          ? "No matching discussions"
                          : "No discussions yet"
                      }
                      description={
                        searchQuery
                          ? `No posts found matching "${searchQuery}". Try adjusting your search.`
                          : "Be the first to start a conversation with the community!"
                      }
                    />
                  </GlassCard>
                </div>
              ) : (
                filteredPosts.map((post, i) => (
                  <motion.div
                    key={post._id || post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + i * 0.03 }}
                  >
                    <Link
                      to={createPageUrl(`Post?id=${post._id || post.id}`)}
                      className="h-full block"
                    >
                      <GlassCard
                        className="h-full overflow-hidden group cursor-pointer hover:border-purple-500/30 transition-all flex flex-col"
                        hover={true}
                      >
                        {/* High-Impact Image Area */}
                        <div className="h-48 relative overflow-hidden bg-gray-900/50">
                          {post.image ? (
                            <img
                              src={post.image}
                              alt=""
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-white/5 to-white/0">
                              <MessageSquare className="w-12 h-12 text-white/10" />
                            </div>
                          )}

                          {/* Overlay Gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/20 to-transparent" />

                          {/* Category Badge on Image */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              variant="secondary"
                              className={`${getCategoryColor(post.category)} backdrop-blur-md`}
                            >
                              {getCategoryName(post.category)}
                            </Badge>
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="p-5 flex-1 flex flex-col">
                          {/* Title */}
                          <div className="flex items-start gap-2 mb-3">
                            {post.isPinned && (
                              <Pin className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                            )}
                            <h3 className="font-bold text-lg text-white group-hover:text-purple-400 transition-colors line-clamp-2">
                              {post.title}
                            </h3>
                          </div>

                          {/* Preview Text */}
                          <p className="text-sm text-gray-400 line-clamp-3 mb-4 flex-1">
                            {post.content?.replace(/<[^>]*>/g, "")}
                          </p>

                          {/* Footer Meta */}
                          <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-gray-500">
                            <div className="flex items-center gap-2">
                              {post.author?.avatar ? (
                                <img
                                  src={post.author.avatar}
                                  alt=""
                                  className="w-6 h-6 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-gray-400">
                                  {post.author?.username?.[0] || "?"}
                                </div>
                              )}
                              <span className="font-medium">
                                {post.author?.username || "Anon"}
                              </span>
                              {(post.author?.primaryRank ||
                                post.author?.rank ||
                                post.author?.role) && (
                                <div className="shrink-0 scale-75 origin-left">
                                  <RankBadge
                                    rank={
                                      post.author.primaryRank ||
                                      post.author.rank ||
                                      post.author.role
                                    }
                                    size="sm"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="flex items-center gap-1 hover:text-blue-400 transition-colors">
                                <ThumbsUp className="w-3 h-3" />{" "}
                                {post.likes?.length || 0}
                              </span>
                              <span className="flex items-center gap-1 hover:text-purple-400 transition-colors">
                                <MessageSquare className="w-3 h-3" />{" "}
                                {post.comments_count || 0}
                              </span>
                            </div>
                          </div>
                        </div>
                      </GlassCard>
                    </Link>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Sidebar */}
      <div className="lg:col-span-1 space-y-6">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <HottestThisWeek />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <TrendingTopics />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          <WhatsNew />
        </motion.div>
      </div>
      {/* Mobile FAB to Scroll to Composer */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`
          fixed bottom-6 right-6 z-50 lg:hidden
          w-14 h-14 rounded-full
          bg-gradient-to-r from-purple-600 to-blue-600
          text-white shadow-lg shadow-purple-500/30
          flex items-center justify-center
          border border-white/20
        `}
      >
        <Plus size={28} />
      </motion.button>
    </div>
  );
}
