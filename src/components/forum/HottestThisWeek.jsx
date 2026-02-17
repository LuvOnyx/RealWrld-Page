import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import { Flame, Heart, MessageSquare, TrendingUp, ThumbsUp } from "lucide-react";

export default function HottestThisWeek() {
  const { data: posts = [] } = useQuery({
    queryKey: ['hottestPosts'],
    queryFn: async () => {
      const allPosts = await base44.entities.ForumPost.list('-createdAt', 'all', 1, 50);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      // Filter posts from last week and sort by engagement
      return allPosts
        .filter(p => new Date(p.createdAt || p.created_date) > weekAgo)
        .sort((a, b) => {
          const scoreA = (a.likes?.length || 0) * 2 + (a.hearts?.length || 0) * 3 + (a.comments_count || 0) + (a.views || 0) * 0.1;
          const scoreB = (b.likes?.length || 0) * 2 + (b.hearts?.length || 0) * 3 + (b.comments_count || 0) + (b.views || 0) * 0.1;
          return scoreB - scoreA;
        })
        .slice(0, 5);
    }
  });

  return (
    <GlassCard className="p-5" hover={false}>
      <div className="flex items-center gap-2 mb-4">
        <Flame className="w-5 h-5 text-orange-400" />
        <h3 className="font-bold text-white">Hottest This Week</h3>
      </div>
      <div className="space-y-3">
        {posts.length === 0 ? (
          <p className="text-sm text-gray-500">No hot topics yet</p>
        ) : (
          posts.map((post) => (
            <Link
              key={post._id || post.id}
              to={createPageUrl(`Post?id=${post._id || post.id}`)}
              className="block group"
            >
              <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/5 hover:border-orange-500/30 transition-all">
                <h4 className="text-sm font-medium text-white group-hover:text-orange-400 transition-colors line-clamp-2 mb-2">
                  {post.title}
                </h4>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1 text-blue-400">
                    <ThumbsUp className="w-3 h-3" />
                    {post.likes?.length || 0}
                  </span>
                  <span className="flex items-center gap-1 text-red-400">
                    <Heart className="w-3 h-3" />
                    {post.hearts?.length || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {post.comments_count || 0}
                  </span>
                  <TrendingUp className="w-3 h-3 text-orange-400 ml-auto" />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </GlassCard>
  );
}
