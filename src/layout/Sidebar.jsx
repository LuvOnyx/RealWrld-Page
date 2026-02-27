import { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  MessageSquare,
  FileText,
  Users,
  Shield,
  HelpCircle,
  Newspaper,
  Gamepad2,
  Star,
  Bell,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Home", icon: Home, page: "Home" },
  { name: "Community", icon: MessageSquare, page: "Discussions" },
  { name: "Announcements", icon: Newspaper, page: "Announcements" },
  { name: "Server Rules", icon: Shield, page: "Rules" },
  { name: "Apply Now", icon: Star, page: "Apply", highlight: true },
  { name: "Support", icon: HelpCircle, page: "Support" },
];

const adminNavItems = [
  { name: "Admin Panel", icon: Shield, page: "admin", highlight: true },
  { name: "Mod Log", icon: Shield, page: "ModLog" },
];

export default function Sidebar({ currentPage, user, onItemClick }) {
  const [isServerStatusExpanded, setIsServerStatusExpanded] = useState(false);

  return (
    <aside className="fixed left-0 top-0 h-full w-64 z-40">
      <div className="flex flex-col h-full bg-gradient-to-b from-black/80 via-purple-950/20 to-black/80 backdrop-blur-2xl border-r border-white/5">
        {/* Logo */}
        <div className="p-6 border-b border-white/5 shrink-0">
          <Link
            to={createPageUrl("Home")}
            className="flex items-center gap-3 group"
            onClick={onItemClick}
          >
            <div className="relative">
              <div className="w-12 h-12 rounded-xl overflow-hidden shadow-lg shadow-purple-500/30 group-hover:shadow-purple-500/50 transition-all duration-300">
                <img
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/695c1ea9da9f2a10d9c7f88e/366d4dd2f_RW-BlueSplash.png"
                  alt="Real-Wrld Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-300" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Real-Wrld
              </h1>
              <p className="text-xs text-gray-500 font-medium tracking-wider">
                FIVEM COMMUNITY
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = currentPage === item.page;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={createPageUrl(item.page)}
                onClick={onItemClick}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-300",
                  "group relative overflow-hidden",
                  isActive
                    ? "bg-gradient-to-r from-purple-600/20 to-blue-500/20 text-white border border-purple-500/30"
                    : "text-gray-400 hover:text-white hover:bg-white/5",
                  item.highlight &&
                    !isActive &&
                    "text-purple-400 hover:text-purple-300",
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-purple-500 to-blue-500 rounded-r-full" />
                )}
                <Icon
                  className={cn(
                    "w-5 h-5 transition-all duration-300",
                    isActive
                      ? "text-purple-400"
                      : "group-hover:text-purple-400",
                    item.highlight && "text-purple-400",
                  )}
                />
                <span>{item.name}</span>
                {item.highlight && (
                  <span className="ml-auto px-2 py-0.5 text-xs bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-white">
                    NEW
                  </span>
                )}
              </Link>
            );
          })}

          {/* Admin Section */}
          {user?.role === "admin" && (
            <>
              <div className="px-4 py-2 mt-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Moderation
                </p>
              </div>
              {adminNavItems.map((item) => {
                const isActive = currentPage === item.page;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.name}
                    to={createPageUrl(item.page)}
                    onClick={onItemClick}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-300",
                      "group relative overflow-hidden",
                      isActive
                        ? "bg-gradient-to-r from-red-600/20 to-orange-500/20 text-white border border-red-500/30"
                        : "text-gray-400 hover:text-white hover:bg-white/5",
                    )}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-red-500 to-orange-500 rounded-r-full" />
                    )}
                    <Icon
                      className={cn(
                        "w-5 h-5 transition-all duration-300",
                        isActive ? "text-red-400" : "group-hover:text-red-400",
                      )}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* Server Status - Collapsible */}
        <div className="p-4 border-t border-white/5 shrink-0 mt-auto">
          <button
            onClick={() => setIsServerStatusExpanded(!isServerStatusExpanded)}
            className="w-full bg-gradient-to-br from-green-500/10 to-emerald-500/5 border border-green-500/20 rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-green-500/10 group overflow-hidden"
          >
            <div className="flex items-center justify-between p-3">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-green-500 shadow-lg shadow-green-500/50" />
                  <div className="absolute inset-0 w-2 h-2 rounded-full bg-green-500 animate-ping opacity-75" />
                </div>
                <span className="text-xs font-bold text-green-400 tracking-wider">
                  ONLINE
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-green-500/50 transition-transform duration-300 ${isServerStatusExpanded ? "rotate-180" : ""}`}
              />
            </div>

            <AnimatePresence>
              {isServerStatusExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                >
                  <div className="px-4 pb-4 pt-0 text-left">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold text-white">10</span>
                      <span className="text-sm font-medium text-gray-500">
                        / 256
                      </span>
                    </div>
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 font-medium mt-1">
                      Players Connected
                    </p>

                    {/* Mini visual bar */}
                    <div className="w-full h-1 bg-gray-800 rounded-full mt-3 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: "4%" }}
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </aside>
  );
}
