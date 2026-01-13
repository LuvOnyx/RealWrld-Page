import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Image as ImageIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import InlinePostComposer from "@/components/forum/InlinePostComposer";
import HottestThisWeek from "@/components/forum/HottestThisWeek";
import WhatsNew from "@/components/forum/WhatsNew";
import TrendingTopics from "@/components/forum/TrendingTopics";
import { PostCardSkeleton, ListSkeleton } from "@/components/ui/Skeletons";
import EmptyState from "@/components/ui/EmptyState";

export default function Discussions() {
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = () => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user');
      }
    }
  };

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => base44.entities.ForumCategory.list()
  });

  // Fetch posts
  const { data: posts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ['posts', selectedCategory],
    queryFn: () => base44.entities.ForumPost.list('-createdAt', selectedCategory)
  });

  // Filter posts by search
  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Get category display name
  const getCategoryName = (slug) => {
    const cat = categories.find((c) => c.slug === slug);
    return cat?.name || slug || "General";
  };

  // Get category color
  const getCategoryColor = (slug) => {
    const colors = {
      'general': 'bg-purple-500/20 text-purple-400 border-purple-500/20',
      'announcements': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20',
      'support': 'bg-green-500/20 text-green-400 border-green-500/20',
      'guides': 'bg-blue-500/20 text-blue-400 border-blue-500/20',
      'off-topic': 'bg-gray-500/20 text-gray-400 border-gray-500/20',
      'feedback': 'bg-pink-500/20 text-pink-400 border-pink-500/20'
    };
    return colors[slug] || colors['general'];
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            Discussions
          </h1>
          <p className="text-gray-400">Connect with the Real-Wrld community</p>
        </motion.div>

        {/* Inline Post Composer */}
        <InlinePostComposer
          categories={categories}
          user={user}
        />

        {/* Search & Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <GlassCard className="p-4" hover={false}>
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search discussions..."
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>

              {/* Category Filter */}
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full md:w-48 bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-white/10">
                  <SelectItem value="all" className="text-white">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat._id || cat.slug} value={cat.slug} className="text-white">
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </GlassCard>
        </motion.div>

        {/* Posts List */}
        <div className="space-y-4">
          {loadingPosts ? (
            <ListSkeleton count={5}>
              <PostCardSkeleton />
            </ListSkeleton>
          ) : filteredPosts.length === 0 ? (
            <GlassCard className="p-0 overflow-hidden">
              <EmptyState
                icon="posts"
                title={searchQuery ? "No matching discussions" : "No discussions yet"}
                description={searchQuery
                  ? `No posts found matching "${searchQuery}". Try adjusting your search.`
                  : "Be the first to start a conversation with the community!"
                }
              />
            </GlassCard>
          ) : (
            filteredPosts.map((post, i) => (
              <motion.div
                key={post._id || post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.03 }}
              >
                <Link to={createPageUrl(`Post?id=${post._id || post.id}`)}>
                  <GlassCard className="overflow-hidden group cursor-pointer hover:border-purple-500/30 transition-all">
                    {/* Hero Image if exists */}
                    {post.image && (
                      <div className="h-40 relative overflow-hidden">
                        <img
                          src={post.image}
                          alt=""
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/50 to-transparent" />
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex items-start gap-4">
                        {/* Author Avatar */}
                        {!post.image && (
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-blue-500/20 flex items-center justify-center border border-purple-500/20 shrink-0 overflow-hidden">
                            {post.author?.avatar ? (
                              <img src={post.author.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-lg font-bold text-purple-400">
                                {post.author?.username?.[0]?.toUpperCase() || "?"}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          {/* Title with badges */}
                          <div className="flex items-center gap-2 mb-2">
                            {post.isPinned && (
                              <span className="text-purple-400">
                                <Pin className="w-4 h-4" />
                              </span>
                            )}
                            {post.isLocked && (
                              <span className="text-red-400">
                                <Lock className="w-4 h-4" />
                              </span>
                            )}
                            {post.retweetOf && (
                              <span className="text-green-400">
                                <Repeat2 className="w-4 h-4" />
                              </span>
                            )}
                            <h3 className="font-semibold text-white group-hover:text-purple-400 transition-colors line-clamp-1 flex-1">
                              {post.title}
                            </h3>
                          </div>

                          {/* Preview */}
                          <p className="text-sm text-gray-400 line-clamp-2 mb-3">
                            {post.content?.replace(/<[^>]*>/g, '').substring(0, 150)}
                          </p>

                          {/* Meta info */}
                          <div className="flex items-center flex-wrap gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {post.author?.username || 'Anonymous'}
                            </span>
                            <Badge variant="secondary" className={getCategoryColor(post.category)}>
                              {getCategoryName(post.category)}
                            </Badge>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(post.createdAt || post.created_date || Date.now()), "MMM d")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {post.views || 0}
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
                          </div>
                        </div>

                        {/* Arrow */}
                        <ChevronRight className="w-5 h-5 text-gray-600 group-hover:text-purple-400 group-hover:translate-x-1 transition-all shrink-0" />
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))
          )}
        </div>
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
    </div>
  );
}