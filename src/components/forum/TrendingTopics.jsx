import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import { TrendingUp, Eye, ArrowUp } from "lucide-react";

export default function TrendingTopics() {
  const { data: posts = [] } = useQuery({
    queryKey: ['trendingPosts'],
    queryFn: async () => {
      const allPosts = await base44.entities.ForumPost.list('-createdAt', 'all', 1, 50);
      const dayAgo = new Date();
      dayAgo.setDate(dayAgo.getDate() - 1);

      // Filter posts from last 24h and sort by views
      return allPosts
        .filter(p => new Date(p.createdAt || p.created_date) > dayAgo)
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5);
    }
  });

  return (
    <GlassCard className="p-5" hover={false}>
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-purple-400" />
        <h3 className="font-bold text-white">Trending Now</h3>
      </div>
      <div className="space-y-3">
        {posts.length === 0 ? (
          <p className="text-sm text-gray-500">No trending topics yet</p>
        ) : (
          posts.map((post, i) => (
            <Link
              key={post._id || post.id}
              to={createPageUrl(`Post?id=${post._id || post.id}`)}
              className="block group"
            >
              <div className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/5 hover:border-purple-500/30 transition-all">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-purple-400">{i + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-white group-hover:text-purple-400 transition-colors line-clamp-2 mb-1">
                    {post.title}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Eye className="w-3 h-3" />
                    <span>{post.views || 0}</span>
                    <ArrowUp className="w-3 h-3 text-purple-400 ml-1" />
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </GlassCard>
  );
}
