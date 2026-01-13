import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import FloatingHeaderBar from "@/components/ui/FloatingHeaderBar";
import {
  Gamepad2,
  Users,
  MessageSquare,
  Star,
  ArrowRight,
  Zap,
  Shield,
  Globe,
  TrendingUp,
  Clock,
  Eye
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

const features = [
  {
    icon: Zap,
    title: "High Performance",
    description: "Optimized server running at 144 tick rate for smooth gameplay"
  },
  {
    icon: Shield,
    title: "Active Staff",
    description: "24/7 moderation team ensuring fair and enjoyable RP"
  },
  {
    icon: Globe,
    title: "Custom Scripts",
    description: "Unique features and systems built from the ground up"
  },
  {
    icon: Users,
    title: "Growing Community",
    description: "Join thousands of players in immersive roleplay"
  }
];

export default function Home({ isAuthBarOpen, setIsAuthBarOpen }) {
  // Removed local useState - now receiving from App.jsx via props
  // const [isAuthBarOpen, setIsAuthBarOpen] = useState(true); // DELETED

  const { data: recentPosts = [] } = useQuery({
    queryKey: ['recentPosts'],
    queryFn: () => base44.entities.ForumPost.list('-created_date', 5)
  });

  const { data: users = [] } = useQuery({
    queryKey: ['userStats'],
    queryFn: () => base44.entities.User.list()
  });

  const { data: totalPosts = [] } = useQuery({
    queryKey: ['totalPosts'],
    queryFn: () => base44.entities.ForumPost.list()
  });

  const stats = [
    { value: users.length || "2,458", label: "Members", icon: Users },
    { value: "128", label: "Online Now", icon: Gamepad2 },
    { value: totalPosts.length || "12.4K", label: "Forum Posts", icon: MessageSquare },
    { value: "4.9", label: "Rating", icon: Star }
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <GlassCard className="p-0 overflow-hidden relative" hover={false} glow>
          {/* Hero Image Background */}
          <div className="absolute inset-0">
            <img
              src="/src/assets/hero-banner.png"
              alt=""
              className="w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-gray-900/90 via-gray-900/70 to-gray-900/90" />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-gray-900/50" />
          </div>

          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-purple-600/20 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-blue-600/20 to-transparent rounded-full blur-3xl" />

          <div className="relative z-10 p-8 md:p-12">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-white shadow-lg shadow-purple-500/25">
                🎮 NOW LIVE
              </span>
              <span className="px-3 py-1 text-xs font-medium bg-white/5 border border-white/10 rounded-full text-gray-400">
                Season 1
              </span>
            </div>

            {/* Logo */}
            <div className="flex items-center gap-4 mb-4">
              <img
                src="/src/assets/logo-icon.png"
                alt="Real-Wrld"
                className="w-16 h-16 md:w-20 md:h-20 object-contain"
              />
              <h1 className="text-4xl md:text-6xl font-black">
                <span className="bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent">
                  Welcome to
                </span>
                <br />
                <span className="bg-gradient-to-r from-purple-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                  Real-Wrld
                </span>
              </h1>
            </div>

            <p className="text-gray-400 text-lg max-w-2xl mb-8 leading-relaxed">
              Experience the most immersive FiveM roleplay server with a passionate community,
              custom scripts, and endless possibilities. Your story starts here.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link to={createPageUrl("Apply")}>
                <NeonButton size="lg" className="group">
                  Apply Now
                  <ArrowRight className="inline ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </NeonButton>
              </Link>
              <Link to={createPageUrl("Rules")}>
                <NeonButton variant="secondary" size="lg">
                  View Server Rules
                </NeonButton>
              </Link>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Floating Header Bar */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <FloatingHeaderBar
          onToggleAuthBar={() => setIsAuthBarOpen && setIsAuthBarOpen(!isAuthBarOpen)}
          isAuthBarOpen={isAuthBarOpen ?? true}
        />
      </motion.div>

      {/* Video Showcase Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <GlassCard className="p-0 overflow-hidden" glow>
          <div className="relative">
            {/* Video Label */}
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="px-3 py-1 text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-white shadow-lg shadow-purple-500/25">
                🎬 SHOWCASE
              </span>
            </div>

            {/* Video Player */}
            <video
              className="w-full aspect-video object-cover"
              autoPlay
              playsInline
              controls
              ref={(video) => {
                if (video) {
                  video.volume = 0.1; // 10% volume
                }
              }}
            >
              <source src="https://files.catbox.moe/y4wkzz.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>

            {/* Gradient overlay for aesthetics */}
            <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-gray-900/80 to-transparent pointer-events-none" />
          </div>
        </GlassCard>
      </motion.div>

      {/* Features Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Why Choose Us?</h2>
          <TrendingUp className="w-6 h-6 text-purple-400" />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <GlassCard key={i} className="p-6 group">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-blue-500/20 flex items-center justify-center shrink-0 border border-purple-500/20 group-hover:border-purple-500/40 transition-colors">
                    <Icon className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </motion.div>

      {/* Recent Discussions */}
      {recentPosts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Recent Discussions</h2>
            <Link to={createPageUrl("Discussions")}>
              <NeonButton variant="secondary" size="sm">
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </NeonButton>
            </Link>
          </div>

          <div className="space-y-3">
            {recentPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.05 }}
              >
                <Link to={createPageUrl(`Post?id=${post.id}`)}>
                  <GlassCard className="p-4 hover:scale-[1.01] transition-transform">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center shrink-0">
                        <span className="text-sm font-bold text-purple-400">
                          {post.author_name?.[0]?.toUpperCase() || "?"}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white truncate mb-1">{post.title}</h3>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {format(new Date(post.created_date), "MMM d")}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {post.replies || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {post.views || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* CTA Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
      >
        <GlassCard className="p-8 text-center relative overflow-hidden" glow>
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 via-blue-500/10 to-purple-600/10" />
          <div className="relative z-10">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Ready to Start Your Journey?
            </h2>
            <p className="text-gray-400 mb-6 max-w-xl mx-auto">
              Join our community today and become part of something special.
              Applications are now open for Season 4!
            </p>
            <Link to={createPageUrl("Apply")}>
              <NeonButton size="lg">
                <Star className="inline mr-2 w-5 h-5" />
                Submit Your Application
              </NeonButton>
            </Link>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
