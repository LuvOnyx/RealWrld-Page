import React, { useState, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Separator from "@radix-ui/react-separator";
import {
  Search,
  Menu,
  X,
  Filter,
  TrendingUp,
  Users,
  MessageSquare,
  MousePointer2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";

import NotificationBell from "@/components/notifications/NotificationBell";

const MobileMenuHint = ({ targetRef, containerRef, onComplete }) => {
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    if (targetRef?.current && containerRef?.current) {
      const timer = setTimeout(() => {
        const btnRect = targetRef.current.getBoundingClientRect();
        const containerRect = containerRef.current.getBoundingClientRect();

        // Calculate relative coordinates
        const targetX = btnRect.left - containerRect.left + btnRect.width / 2;
        const targetY = btnRect.top - containerRect.top + btnRect.height / 2;

        // Start from bottom right of VIEWPORT, but mapped to container space
        // This ensures it looks like it enters from the bottom of the screen initially
        const startXViewport = window.innerWidth - 30; // Closer to edge
        const startYViewport = window.innerHeight - 50;

        const startX = startXViewport - containerRect.left;
        const startY = startYViewport - containerRect.top;

        setCoords({ targetX, targetY, startX, startY });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [targetRef, containerRef]);

  if (!coords) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-50 lg:hidden text-left">
      <AnimatePresence>
        <motion.div
          initial={{
            opacity: 0,
            x: coords.startX,
            y: coords.startY,
            scale: 0.5,
          }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: [coords.startX, coords.targetX, coords.targetX, coords.targetX],
            y: [coords.startY, coords.targetY, coords.targetY, coords.targetY],
            scale: [0.5, 1, 0.9, 1],
            rotate: [0, 0, 0, 0],
          }}
          transition={{
            duration: 4,
            times: [0, 0.7, 0.9, 1], // Arrive at 0.7
            ease: "easeInOut",
          }}
          onAnimationComplete={onComplete}
          className="absolute top-0 left-0"
        >
          {/* Cursor */}
          <div className="relative -ml-1 -mt-1">
            <MousePointer2
              className="w-10 h-10 text-white fill-purple-600 drop-shadow-xl filter"
              style={{ transform: "rotate(0deg)" }} // Rotated -25 natural + 25 = 0. Pointing Top-Left naturally.
            />
            <div className="absolute -inset-4 bg-purple-500/20 rounded-full blur-xl animate-pulse" />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const FloatingHeaderBar = ({
  onToggleAuthBar,
  isAuthBarOpen,
  onToggleNavBar,
  isNavBarOpen,
  user,
  showMobileHint = false,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [showHint, setShowHint] = useState(showMobileHint);
  const [recentSearches, setRecentSearches] = useState([]);
  const [trendingPosts, setTrendingPosts] = useState([]);

  const menuBtnRef = React.useRef(null);
  const containerRef = React.useRef(null);

  // Load initial data
  useEffect(() => {
    // Load recent searches
    const stored = localStorage.getItem("recentSearches");
    if (stored) setRecentSearches(JSON.parse(stored));

    // Fetch trending posts
    const fetchTrending = async () => {
      try {
        const posts = await base44.entities.ForumPost.list(
          "-views",
          "all",
          1,
          3,
        );
        setTrendingPosts(posts);
      } catch (err) {
        console.error("Failed to fetch trending:", err);
      }
    };
    fetchTrending();
  }, []);

  // Auto-hide hint after it plays once + duration
  useEffect(() => {
    if (showMobileHint) {
      const timer = setTimeout(() => setShowHint(false), 5500); // Duration + buffer
      return () => clearTimeout(timer);
    }
  }, [showMobileHint]);

  // Debounced Search Effect (Faster: 300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length > 1) {
        // Start searching earlier too
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
        // Don't hide results if focused - show suggestions instead
        if (!isFocused) setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const addToRecentSearches = (query) => {
    const newRecent = [
      query,
      ...recentSearches.filter((s) => s !== query),
    ].slice(0, 5);
    setRecentSearches(newRecent);
    localStorage.setItem("recentSearches", JSON.stringify(newRecent));
  };

  const performSearch = async (query) => {
    setIsSearching(true);
    setShowResults(true); // Show immediately for loading state
    try {
      // Search across all categories
      const posts = await base44.entities.ForumPost.list(
        "-createdAt",
        "all",
        1,
        5,
        query,
      );
      setSearchResults(posts);

      // Only save non-empty valid searches
      if (posts.length > 0) {
        // We debounce this slightly effectively by only saving on successful fetch
        // But usually we save on "submission" or "click".
        // For auto-search, purely successful query is a decent proxy,
        // but ideally we save when they CLICK a result.
      }
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to discussions with search param if desired,
      // but for now we rely on the smart dropdown.
      performSearch(searchQuery);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative top-0 z-40 w-full px-2 sm:px-4 md:px-8 py-4 transition-all duration-300"
    >
      {showHint && (
        <MobileMenuHint
          targetRef={menuBtnRef}
          containerRef={containerRef}
          onComplete={() => setShowHint(false)}
        />
      )}

      <div className="max-w-7xl mx-auto">
        <div
          className={`
            relative backdrop-blur-xl bg-gradient-to-r from-slate-900/90 via-purple-900/20 to-slate-900/90
            border border-purple-500/20 rounded-2xl shadow-2xl
            transition-all duration-300 hover:shadow-purple-500/20
            ${isFocused ? "ring-2 ring-purple-500/50" : ""}
          `}
        >
          {/* Top glow effect */}
          <div className="absolute -top-px left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-purple-500 to-transparent" />

          <div className="flex items-center justify-between gap-2 md:gap-4 px-2 sm:px-4 md:px-6 py-4">
            {/* Left Nav Toggle - Visible on Mobile/Tablet/Small Laptop */}
            <div className="relative">
              <button
                ref={menuBtnRef}
                onClick={onToggleNavBar}
                className={`
                  flex items-center justify-center
                  w-10 h-10 shrink-0
                  bg-slate-800/50 hover:bg-purple-600/20
                  border border-white/10 hover:border-purple-500/30
                  rounded-xl transition-all duration-300
                  relative z-10
                  ${isNavBarOpen ? "text-purple-400 bg-purple-600/10" : "text-slate-400"}
                `}
                aria-label="Toggle navigation"
              >
                <Menu size={20} className={isNavBarOpen ? "rotate-90" : ""} />
              </button>
              {/* Explosion effect on button hit */}
              {showHint && (
                <>
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 2.5, opacity: 0 }}
                    transition={{ delay: 2.8, duration: 0.8, ease: "easeOut" }}
                    className="absolute inset-0 bg-purple-500/50 rounded-xl z-0"
                  />
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 3.5, opacity: 0 }}
                    transition={{ delay: 2.85, duration: 1, ease: "easeOut" }}
                    className="absolute inset-0 border-2 border-purple-400 rounded-xl z-0"
                  />
                </>
              )}
            </div>

            {/* Search Bar with Dropdown Menu */}
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl min-w-0">
              <div className="relative group">
                {/* ... (keep existing search bar styles) ... */}
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-xl blur-lg group-hover:blur-xl transition-all duration-300 opacity-0 group-hover:opacity-100" />

                <div className="relative flex items-center">
                  <Search
                    className="absolute left-4 text-purple-400 transition-colors duration-300 group-hover:text-purple-300 pointer-events-none z-10"
                    size={20}
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => {
                      setIsFocused(true);
                      if (searchResults.length > 0) setShowResults(true);
                    }}
                    onBlur={() =>
                      setTimeout(() => {
                        setIsFocused(false);
                        setShowResults(false);
                      }, 200)
                    }
                    placeholder="Search"
                    className="
                      w-full pl-10 md:pl-12 pr-8 md:pr-24 py-3 
                      bg-slate-800/50 border border-purple-500/30
                      rounded-xl text-white placeholder-slate-400
                      focus:outline-none focus:border-purple-400 focus:bg-slate-800/70
                      transition-all duration-300
                      hover:border-purple-400/50
                      text-xs sm:text-sm
                    "
                  />

                  <div className="absolute right-2 flex items-center gap-2">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                      >
                        <X size={18} />
                      </button>
                    )}

                    {/* Filter Dropdown */}
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button
                          type="button"
                          className="hidden md:flex text-slate-400 hover:text-purple-400 transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                          aria-label="Search filters"
                        >
                          <Filter size={18} />
                        </button>
                      </DropdownMenu.Trigger>

                      <DropdownMenu.Portal>
                        <DropdownMenu.Content
                          className="
                            min-w-[200px] bg-slate-800 border border-purple-500/30 rounded-xl 
                            shadow-2xl p-2 animate-in fade-in-0 zoom-in-95
                            data-[side=bottom]:slide-in-from-top-2
                            z-50
                          "
                          sideOffset={8}
                        >
                          <DropdownMenu.Label className="px-3 py-2 text-xs text-slate-400 uppercase tracking-wider">
                            Search in
                          </DropdownMenu.Label>
                          <DropdownMenu.Item className="flex items-center gap-3 px-3 py-2 text-sm text-white rounded-lg outline-none cursor-pointer hover:bg-purple-600/20 transition-colors">
                            <MessageSquare
                              size={16}
                              className="text-purple-400"
                            />
                            <span>All Posts</span>
                          </DropdownMenu.Item>
                          <DropdownMenu.Item className="flex items-center gap-3 px-3 py-2 text-sm text-white rounded-lg outline-none cursor-pointer hover:bg-purple-600/20 transition-colors">
                            <Users size={16} className="text-purple-400" />
                            <span>Users</span>
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>
                </div>
              </div>
            </form>

            {/* Smart Search Results Dropdown - Inserted Outside Form */}
            <div className="absolute top-full left-0 right-0 px-4 md:px-8 pointer-events-none">
              <div className="max-w-7xl mx-auto">
                <div className="relative max-w-2xl mx-auto pointer-events-auto">
                  <AnimatePresence>
                    {(showResults || isFocused) && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="mt-2 bg-[#0F1115]/95 backdrop-blur-xl border border-purple-500/20 rounded-xl shadow-2xl overflow-hidden z-50 ring-1 ring-white/5"
                        onMouseDown={(e) => e.preventDefault()} // Prevent blur on click
                      >
                        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                          {/* LOADING STATE */}
                          {isSearching && (
                            <div className="p-4 flex items-center justify-center gap-2 text-gray-400">
                              <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
                              <span className="text-xs">Searching...</span>
                            </div>
                          )}

                          {/* SUGGESTIONS STATE (Focused + Empty Query) */}
                          {!isSearching && !searchQuery.trim() && (
                            <div className="p-2">
                              {/* Recent Searches */}
                              {recentSearches.length > 0 && (
                                <div className="mb-2">
                                  <div className="px-3 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    Recent
                                  </div>
                                  {recentSearches.map((term) => (
                                    <button
                                      key={term}
                                      onClick={() => setSearchQuery(term)}
                                      className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white rounded-lg transition-colors flex items-center gap-2"
                                    >
                                      <div className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                                      {term}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Trending */}
                              <div className="px-3 py-2 text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                                <TrendingUp size={12} /> Trending Now
                              </div>
                              {trendingPosts.map((post) => (
                                <Link
                                  key={post._id}
                                  to={createPageUrl(`Post?id=${post._id}`)}
                                  className="flex items-center gap-3 px-3 py-2 hover:bg-white/5 rounded-lg transition-colors group"
                                >
                                  <div className="text-2xl text-gray-600 group-hover:text-purple-500 transition-colors font-bold opacity-30">
                                    #
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm text-gray-200 group-hover:text-white truncate">
                                      {post.title}
                                    </div>
                                    <div className="text-[10px] text-gray-500">
                                      {post.views} views
                                    </div>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          )}

                          {/* RESULTS STATE */}
                          {!isSearching &&
                            searchQuery.trim() &&
                            searchResults.length > 0 && (
                              <div className="px-3 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider sticky top-0 bg-[#0F1115]/95 backdrop-blur-xl z-10 border-b border-white/5">
                                Top Results
                              </div>
                            )}

                          {/* NO RESULTS */}
                          {!isSearching &&
                            searchQuery.trim() &&
                            searchResults.length === 0 && (
                              <div className="p-8 text-center text-gray-500">
                                <Search className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                <p className="text-sm">
                                  No results found for "{searchQuery}"
                                </p>
                              </div>
                            )}

                          {/* Render Results Children (The map below handles the actual list items) */}
                          {!isSearching &&
                            searchQuery.trim() &&
                            searchResults.length > 0 && (
                              <>
                                {/* Items are rendered by the mapped children in React, we just need the Map logic to run only when we have results. 
                                     The ReplaceFileContent above handles the map content, but we need to wrap it carefully or ensure we don't duplicate logic. 
                                     Wait - the code below is 'searchResults.map'. This logic needs to be cleaner.
                                 */}
                              </>
                            )}
                          {/* RESULTS LIST */}
                          {!isSearching &&
                            searchQuery.trim() &&
                            searchResults.length > 0 && (
                              <div>
                                {searchResults.map((post) => (
                                  <Link
                                    key={post._id || post.id}
                                    to={createPageUrl(
                                      `Post?id=${post._id || post.id}`,
                                    )}
                                    onClick={() =>
                                      addToRecentSearches(searchQuery)
                                    }
                                    className="flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 group"
                                  >
                                    {post.image && (
                                      <div className="shrink-0 w-12 h-12 rounded-lg overflow-hidden bg-gray-800 border border-white/10 mt-0.5">
                                        <img
                                          src={post.image}
                                          alt=""
                                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <h4 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors line-clamp-1 mb-1">
                                        {post.title}
                                      </h4>
                                      <p className="text-xs text-gray-400 line-clamp-1 mb-2">
                                        {post.content?.replace(
                                          /<[^>]*>/g,
                                          "",
                                        ) || "No preview available"}
                                      </p>
                                      <div className="flex items-center gap-2 text-[10px] text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-[8px] text-white">
                                            {post.author?.username?.[0] || "?"}
                                          </div>
                                          {post.author?.username || "Anon"}
                                        </span>
                                        <span>•</span>
                                        <span className="flex items-center gap-1">
                                          <TrendingUp className="w-3 h-3" />{" "}
                                          {post.views || 0}
                                        </span>
                                      </div>
                                    </div>
                                  </Link>
                                ))}
                                <Link
                                  to={createPageUrl("Discussions")}
                                  className="block p-3 text-center text-xs font-bold text-purple-400 hover:text-purple-300 hover:bg-white/5 transition-colors uppercase tracking-wider bg-purple-500/5"
                                >
                                  More Results
                                </Link>
                              </div>
                            )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Notifications */}
            {user && (
              <div className="shrink-0">
                <NotificationBell user={user} />
              </div>
            )}

            {/* Right Auth Toggle */}
            <button
              onClick={onToggleAuthBar}
              className="
                relative group flex items-center justify-center
                w-10 h-10 md:w-auto md:h-12 md:px-4 md:min-w-[48px]
                bg-gradient-to-r from-purple-600 to-blue-600
                hover:from-purple-500 hover:to-blue-500
                rounded-xl shadow-lg hover:shadow-purple-500/50
                transition-all duration-300
                hover:scale-105 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-purple-500/50
                shrink-0
              "
              aria-label={
                isAuthBarOpen ? "Close auth panel" : "Open auth panel"
              }
            >
              <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-400 rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300" />

              <div className="relative flex items-center gap-2">
                {isAuthBarOpen ? (
                  <X
                    className="text-white transition-transform duration-300 group-hover:rotate-90"
                    size={20}
                  />
                ) : (
                  <Users
                    className="text-white transition-transform duration-300 group-hover:scale-110"
                    size={20}
                  />
                )}

                <span className="hidden md:inline text-white font-medium text-sm">
                  {isAuthBarOpen ? "Close" : "Profile"}
                </span>
              </div>
            </button>
          </div>

          {/* Bottom glow effect */}
          <div className="absolute -bottom-px left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
        </div>
      </div>
    </div>
  );
};

export default FloatingHeaderBar;
