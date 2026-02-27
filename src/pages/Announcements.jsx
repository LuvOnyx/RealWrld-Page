import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import axios from "axios";
import { motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import { Megaphone, Calendar, ChevronRight, Star, Loader2, Pin } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Announcements() {
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['announcements-page'],
    queryFn: async () => {
      const res = await axios.get(`${API_URL}/posts?category=announcements&limit=10`);
      return res.data;
    }
  });

  const validPosts = Array.isArray(posts) ? posts : (posts.posts || []);

  const featured = validPosts.find(p => p.isPinned) || validPosts[0];
  const others = validPosts.filter(p => p._id !== featured?._id);

  if (isLoading) {
    return (
        <div className="flex items-center justify-center min-h-[50vh]">
            <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <Megaphone className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">Announcements</h1>
          <p className="text-gray-400">Latest news and updates from the team</p>
        </div>
      </motion.div>

      {/* Featured Update */}
      {featured && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Link to={createPageUrl(`Post?id=${featured._id}`)}>
              <GlassCard className="p-0 overflow-hidden relative group cursor-pointer" glow>
                <div className="absolute inset-0">
                   {featured.image ? (
                        <img 
                            src={featured.image} 
                            alt="Featured" 
                            className="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-700" 
                        />
                   ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-900/40 to-blue-900/40" />
                   )}
                   <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/80 to-transparent" />
                   <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />
                </div>
                
                <div className="relative p-8 md:p-12 max-w-3xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 text-xs font-bold uppercase tracking-wider mb-4 animate-pulse shadow-lg shadow-yellow-500/20">
                    <Star className="w-3 h-3" /> Featured Update
                  </div>
                  <h2 className="text-3xl md:text-5xl font-black text-white mb-6 leading-tight group-hover:text-purple-300 transition-colors">
                    {featured.title}
                  </h2>
                  <p className="text-lg text-gray-300 mb-8 leading-relaxed line-clamp-3 max-w-2xl">
                    {featured.content?.replace(/<[^>]*>/g, '')}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                    <span className="flex items-center gap-2 min-w-0">
                        {featured.author?.avatar ? (
                            <img src={featured.author.avatar} alt={featured.author.username} className="w-6 h-6 rounded-full object-cover shrink-0" />
                        ) : (
                            <div className="w-6 h-6 rounded-full bg-gray-700 shrink-0" />
                        )}
                      <span className="truncate">{featured.author?.username || 'Admin'}</span>
                    </span>
                    <span className="hidden sm:inline">•</span>
                    <span className="truncate">{formatDistanceToNow(new Date(featured.createdAt), { addSuffix: true })}</span>
                  </div>
                </div>
              </GlassCard>
          </Link>
        </motion.div>
      )}

      {/* Recent Updates Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {others.map((item, i) => (
          <motion.div
            key={item._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + (i * 0.1) }}
          >
            <Link to={createPageUrl(`Post?id=${item._id}`)} className="block h-full">
                <GlassCard className="h-full p-6 hover:bg-white/5 transition-colors group cursor-pointer flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-2 rounded-lg bg-white/5 group-hover:bg-purple-500/20 transition-colors">
                      <Calendar className="w-5 h-5 text-gray-400 group-hover:text-purple-400" />
                    </div>
                    <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-400 mb-4 line-clamp-3">
                    {item.content?.replace(/<[^>]*>/g, '')}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mt-auto pt-4 border-t border-white/5">
                    <span className="flex items-center gap-2">
                        {item.author?.avatar ? (
                            <img src={item.author.avatar} className="w-4 h-4 rounded-full object-cover" />
                        ) : (
                            <div className="w-4 h-4 rounded-full bg-gray-700" />
                        )}
                        {item.author?.username || 'Admin'}
                    </span>
                    <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform text-purple-400">
                      Read more <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </GlassCard>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
