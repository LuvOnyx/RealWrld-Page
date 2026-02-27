import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import FloatingHeaderBar from "@/components/ui/FloatingHeaderBar";
import { useAuthBar } from "@/context/AuthBarContext";

// Import assets correctly for production
import heroBanner from "@/assets/hero-banner.png";
import logoIcon from "@/assets/logo-icon.png";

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
  Eye,
  Flame,
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

const features = [
  {
    icon: Zap,
    title: "High Performance",
    description:
      "Optimized server running at 144 tick rate for smooth gameplay",
  },
  {
    icon: Shield,
    title: "Active Staff",
    description: "24/7 moderation team ensuring fair and enjoyable RP",
  },
  {
    icon: Globe,
    title: "Custom Scripts",
    description: "Unique features and systems built from the ground up",
  },
  {
    icon: Users,
    title: "Growing Community",
    description: "Join thousands of players in immersive roleplay",
  },
];

export default function Home() {
  const { isAuthBarOpen, setIsAuthBarOpen, isNavBarOpen, setIsNavBarOpen } =
    useAuthBar();
  const { data: recentPosts = [] } = useQuery({
    queryKey: ["recentPosts"],
    queryFn: () => base44.entities.ForumPost.list("-created_date", 5),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["userStats"],
    queryFn: () => base44.entities.User.list(),
  });

  const { data: totalPosts = [] } = useQuery({
    queryKey: ["totalPosts"],
    queryFn: () => base44.entities.ForumPost.list(),
  });

  const { data: trendingPosts = [] } = useQuery({
    queryKey: ["trendingPosts"],
    queryFn: () => base44.entities.ForumPost.list("-views", "all", 1, 3),
  });

  const stats = [
    { value: users.length || "2,458", label: "Members", icon: Users },
    { value: "128", label: "Online Now", icon: Gamepad2 },
    {
      value: totalPosts.length || "12.4K",
      label: "Forum Posts",
      icon: MessageSquare,
    },
    { value: "4.9", label: "Rating", icon: Star },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <GlassCard className="p-0 overflow-hidden relative" hover={false} glow>
          {/* ... keeping hero content same ... */}
          {/* Hero Image Background */}
          <div className="absolute inset-0 bg-black">
            <img
              src="https://files.catbox.moe/qm61vm.PNG"
              alt=""
              className="w-full h-full object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/60 to-gray-950" />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-gray-950/30" />
          </div>

          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-purple-600/20 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-blue-600/20 to-transparent rounded-full blur-3xl" />

          <div className="relative z-10 p-4 sm:p-6 md:p-12 transition-all duration-500 ease-in-out">
            <div className="flex items-center gap-2 mb-2 md:mb-4 transition-all duration-500 ease-in-out">
              <span className="px-2 py-0.5 md:px-3 md:py-1 text-[10px] md:text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-white shadow-lg shadow-purple-500/25 transition-all duration-500">
                🎮 NOW LIVE
              </span>
              <span className="px-2 py-0.5 md:px-3 md:py-1 text-[10px] md:text-xs font-medium bg-white/5 border border-white/10 rounded-full text-gray-400 transition-all duration-500">
                Season 1
              </span>
            </div>

            {/* Logo - CENTERED as requested */}
            <div className="flex items-center justify-center gap-3 md:gap-4 mb-3 md:mb-6 transition-all duration-500 ease-in-out">
              <h1 className="text-2xl sm:text-3xl md:text-6xl font-black leading-tight transition-all duration-500 ease-in-out text-center">
                <span className="bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent">
                  Welcome to
                </span>
                <br className="hidden md:block" />
                <span className="md:ml-0 ml-2 bg-gradient-to-r from-purple-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                  Real-Wrld
                </span>
              </h1>
            </div>

            {/* Description - Centered */}
            <p className="text-gray-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto mb-4 md:mb-8 leading-relaxed line-clamp-3 md:line-clamp-none transition-all duration-500 ease-in-out text-center">
              Experience the most immersive FiveM roleplay server with a
              passionate community, custom scripts, and endless possibilities.
              Your story starts here.
            </p>

            {/* Buttons - Centered to match text */}
            <div className="flex flex-row gap-2 md:gap-4 justify-center transition-all duration-500 ease-in-out w-full md:w-auto">
              <NeonButton
                size="default"
                className="group w-full md:w-auto justify-center px-4 py-2 text-xs sm:text-sm md:text-base md:px-8 md:py-4 transition-all duration-500 ease-in-out"
                asChild
              >
                <Link to={createPageUrl("Apply")}>
                  Apply Now
                  <ArrowRight className="inline ml-1.5 w-4 h-4 md:ml-2 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </NeonButton>
              <NeonButton
                variant="secondary"
                size="default"
                className="w-full md:w-auto justify-center px-4 py-2 text-xs sm:text-sm md:text-base md:px-8 md:py-4 transition-all duration-500 ease-in-out"
                asChild
              >
                <Link to={createPageUrl("Rules")}>Server Rules</Link>
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Floating Header Bar - Only on Home (below Hero) */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <FloatingHeaderBar
          onToggleAuthBar={() => setIsAuthBarOpen(!isAuthBarOpen)}
          isAuthBarOpen={isAuthBarOpen}
          onToggleNavBar={() => setIsNavBarOpen(!isNavBarOpen)}
          isNavBarOpen={isNavBarOpen}
          showMobileHint={true}
        />
      </motion.div>

      {/* Trending / Featured Section */}
      {trendingPosts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {trendingPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.1 }}
              >
                <Link
                  to={createPageUrl(`Post?id=${post.id}`)}
                  className="block h-full"
                >
                  <GlassCard className="p-5 h-full relative overflow-hidden group hover:-translate-y-1 transition-transform border-orange-500/10 hover:border-orange-500/30">
                    <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
                      <Flame className="w-16 h-16 text-orange-500" />
                    </div>

                    <div className="relative z-10 flex flex-col h-full">
                      <div className="flex items-center gap-1.5 mb-3 text-[10px] font-bold uppercase tracking-wider text-orange-400">
                        <Flame className="w-3 h-3" />
                        Trending Now
                      </div>

                      <h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-orange-200 transition-colors">
                        {post.title}
                      </h3>

                      <div className="mt-auto pt-4 flex items-center justify-between text-xs text-gray-500 border-t border-white/5">
                        <span className="flex items-center gap-1.5">
                          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center text-[8px] font-bold text-orange-400">
                            {post.author_name?.[0]}
                          </div>
                          {post.author_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {post.views || 0}
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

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

            {/* Video Player - Only Autoplays once per 24h */}
            <video
              className="w-full aspect-video object-cover"
              autoPlay={(() => {
                // Check if played in last 24h
                const lastPlayed = localStorage.getItem("lastVideoPlay");
                const now = Date.now();
                if (
                  lastPlayed &&
                  now - parseInt(lastPlayed) < 24 * 60 * 60 * 1000
                ) {
                  return false;
                }
                localStorage.setItem("lastVideoPlay", now.toString());
                return true;
              })()}
              playsInline
              controls
              ref={(video) => {
                if (video) {
                  video.volume = 0.1;
                }
              }}
            >
              <source
                src="https://files.catbox.moe/y4wkzz.mp4"
                type="video/mp4"
              />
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
          <h2 className="text-xl md:text-2xl font-bold text-white">
            Why Choose Us?
          </h2>
          <TrendingUp className="w-6 h-6 text-purple-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <GlassCard key={i} className="p-6 group">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-blue-500/20 flex items-center justify-center shrink-0 border border-purple-500/20 group-hover:border-purple-500/40 transition-colors">
                    <Icon className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      {feature.description}
                    </p>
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
            <h2 className="text-2xl font-bold text-white">
              Recent Discussions
            </h2>
            <NeonButton variant="secondary" size="sm" asChild>
              <Link to={createPageUrl("Discussions")}>
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </NeonButton>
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
                        <h3 className="font-semibold text-white truncate mb-1">
                          {post.title}
                        </h3>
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
            <NeonButton size="lg" asChild>
              <Link to={createPageUrl("Apply")}>
                <Star className="inline mr-2 w-5 h-5" />
                Submit Your Application
              </Link>
            </NeonButton>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
