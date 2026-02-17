import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import { Sparkles, User, Clock } from "lucide-react";
import { format } from "date-fns";

export default function WhatsNew() {
  const { data: posts = [] } = useQuery({
    queryKey: ['newestPosts'],
    queryFn: () => base44.entities.ForumPost.list('-createdAt', 'all', 1, 5)
  });

  return (
    <GlassCard className="p-5" hover={false}>
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-blue-400" />
        <h3 className="font-bold text-white">What's New?</h3>
      </div>
      <div className="space-y-3">
        {posts.length === 0 ? (
          <p className="text-sm text-gray-500">No new posts yet</p>
        ) : (
          posts.map((post) => (
            <Link
              key={post._id || post.id}
              to={createPageUrl(`Post?id=${post._id || post.id}`)}
              className="block group"
            >
              <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/5 hover:border-blue-500/30 transition-all">
                <h4 className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors line-clamp-2 mb-2">
                  {post.title}
                </h4>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <User className="w-3 h-3" />
                  <span className="truncate">{post.author?.username || 'Anonymous'}</span>
                  <Clock className="w-3 h-3 ml-auto" />
                  <span>{format(new Date(post.createdAt || post.created_date || Date.now()), "MMM d")}</span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </GlassCard>
  );
}
