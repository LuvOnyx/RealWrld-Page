import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/layout/Sidebar";
import AuthSidebar from "@/components/layout/AuthSidebar";
import { useAuthBar } from "@/context/AuthBarContext";
import FloatingHeaderBar from "@/components/ui/FloatingHeaderBar";
import LevelUpOverlay from "@/components/ui/LevelUpOverlay";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const isHomePage =
    currentPageName === "home" ||
    currentPageName === "Home" ||
    location.pathname === "/" ||
    location.pathname === "";
  const [user, setUser] = useState(null);
  const {
    isAuthBarOpen,
    setIsAuthBarOpen,
    isNavBarOpen,
    setIsNavBarOpen,
    isMobile,
  } = useAuthBar();

  // Level Up Logic
  const prevLevelRef = useRef(null);
  const [showLevelUp, setShowLevelUp] = useState(false);

  useEffect(() => {
    if (user?.level) {
      // Check if level increased (and it's not the first load)
      if (prevLevelRef.current !== null && user.level > prevLevelRef.current) {
        setShowLevelUp(true);
      }
      prevLevelRef.current = user.level;
    }
  }, [user?.level]);

  // Swipe gesture state for left sidebar
  const leftSidebarRef = useRef(null);
  const [leftSwipeStart, setLeftSwipeStart] = useState(null);

  // Swipe gesture state for right sidebar
  const rightSidebarRef = useRef(null);
  const [rightSwipeStart, setRightSwipeStart] = useState(null);

  useEffect(() => {
    // Load user from localStorage
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error("Failed to parse stored user:", err);
      }
    }

    // Listen for auth changes
    const handleAuthChange = (e) => {
      if (e.detail?.user) {
        setUser(e.detail.user);
      }
    };

    // Listen for storage changes
    const handleStorageChange = (e) => {
      if (e.key === "user") {
        if (e.newValue) {
          try {
            setUser(JSON.parse(e.newValue));
          } catch (err) {
            console.error("Failed to parse user from storage event:", err);
          }
        } else {
          setUser(null);
        }
      }
    };

    window.addEventListener("auth-change", handleAuthChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("auth-change", handleAuthChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Left Sidebar Swipe Handlers (Swipe Left to Close)
  const handleLeftTouchStart = (e) => {
    if (!isMobile || !isNavBarOpen) return;
    setLeftSwipeStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleLeftTouchMove = (e) => {
    if (!isMobile || !leftSwipeStart) return;

    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - leftSwipeStart.x;
    const diffY = Math.abs(currentY - leftSwipeStart.y);

    // Only trigger if horizontal swipe is dominant
    if (diffY > 50) {
      setLeftSwipeStart(null);
      return;
    }

    // Swipe left to close (negative diffX)
    if (diffX < -50) {
      setIsNavBarOpen(false);
      setLeftSwipeStart(null);
    }
  };

  const handleLeftTouchEnd = () => {
    setLeftSwipeStart(null);
  };

  // Right Sidebar Swipe Handlers (Swipe Right to Close)
  const handleRightTouchStart = (e) => {
    if (!isMobile || !isAuthBarOpen) return;
    setRightSwipeStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleRightTouchMove = (e) => {
    if (!isMobile || !rightSwipeStart) return;

    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - rightSwipeStart.x;
    const diffY = Math.abs(currentY - rightSwipeStart.y);

    // Only trigger if horizontal swipe is dominant
    if (diffY > 50) {
      setRightSwipeStart(null);
      return;
    }

    // Swipe right to close (positive diffX)
    if (diffX > 50) {
      setIsAuthBarOpen(false);
      setRightSwipeStart(null);
    }
  };

  const handleRightTouchEnd = () => {
    setRightSwipeStart(null);
  };

  // Edge Swipe Logic (Swipe from edge to OPEN sidebars)
  const [edgeSwipeStart, setEdgeSwipeStart] = useState(null);

  const handleMainTouchStart = (e) => {
    // Only track if NO sidebar is currently open (to avoid conflicts)
    if (!isMobile || isNavBarOpen || isAuthBarOpen) return;

    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    const width = window.innerWidth;

    // Left Edge Swipe (Open Nav)
    if (x < 40) {
      setEdgeSwipeStart({ x, y, type: "left" });
    }
    // Right Edge Swipe (Open Auth)
    else if (x > width - 40) {
      setEdgeSwipeStart({ x, y, type: "right" });
    }
  };

  const handleMainTouchMove = (e) => {
    if (!edgeSwipeStart) return;

    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - edgeSwipeStart.x;
    const diffY = Math.abs(currentY - edgeSwipeStart.y);

    // Cancel if vertical scroll is dominant
    if (diffY > 50) {
      setEdgeSwipeStart(null);
      return;
    }

    // Check thresholds
    if (edgeSwipeStart.type === "left" && diffX > 75) {
      setIsNavBarOpen(true);
      setEdgeSwipeStart(null);
    } else if (edgeSwipeStart.type === "right" && diffX < -75) {
      setIsAuthBarOpen(true);
      setEdgeSwipeStart(null);
    }
  };

  const handleMainTouchEnd = () => {
    setEdgeSwipeStart(null);
  };

  return (
    <div
      className="min-h-screen bg-gray-950 text-white touch-pan-y overflow-x-hidden"
      onTouchStart={handleMainTouchStart}
      onTouchEnd={handleMainTouchEnd}
    >
      <style>{`
        :root {
          --purple-glow: rgba(139, 92, 246, 0.15);
          --blue-glow: rgba(59, 130, 246, 0.15);
        }
        
        body {
          background: 
            radial-gradient(ellipse 80% 50% at 20% 40%, var(--purple-glow) 0%, transparent 50%),
            radial-gradient(ellipse 60% 40% at 80% 60%, var(--blue-glow) 0%, transparent 50%),
            radial-gradient(ellipse 40% 30% at 50% 90%, var(--purple-glow) 0%, transparent 50%),
            #030712;
          background-attachment: fixed;
        }
        
        /* Custom scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
        }
        
        ::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #8b5cf6 0%, #3b82f6 100%);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #a78bfa 0%, #60a5fa 100%);
        }

        /* Selection styling */
        ::selection {
          background: rgba(139, 92, 246, 0.4);
          color: white;
        }

        /* Font import */
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        
        * {
          font-family: 'Inter', sans-serif;
        }

        /* Disable text selection during swipe */
        .swipe-area {
          -webkit-user-select: none;
          user-select: none;
          touch-action: pan-y;
        }
      `}</style>

      {/* Background Grid Pattern */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Animated Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: "8s" }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: "6s", animationDelay: "2s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: "10s", animationDelay: "4s" }}
        />
      </div>

      {/* Left Navigation Sidebar - Toggleable with Swipe */}
      <div
        ref={leftSidebarRef}
        className={`
          fixed top-0 left-0 h-full w-64 z-40 swipe-area
          transform transition-transform duration-300 ease-in-out
          ${isNavBarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
        onTouchStart={handleLeftTouchStart}
        onTouchMove={handleLeftTouchMove}
        onTouchEnd={handleLeftTouchEnd}
      >
        <Sidebar
          currentPage={currentPageName}
          user={user}
          onItemClick={() => isMobile && setIsNavBarOpen(false)}
        />
      </div>

      {/* Right Auth Sidebar - Toggleable with Swipe */}
      <div
        ref={rightSidebarRef}
        className={`
          fixed top-0 right-0 h-full w-72 z-40 swipe-area
          transform transition-transform duration-300 ease-in-out
          ${isAuthBarOpen ? "translate-x-0" : "translate-x-full"}
        `}
        onTouchStart={handleRightTouchStart}
        onTouchMove={handleRightTouchMove}
        onTouchEnd={handleRightTouchEnd}
      >
        <AuthSidebar onItemClick={() => isMobile && setIsAuthBarOpen(false)} />
      </div>

      {/* Overlay for mobile when sidebars are open */}
      {isMobile && (isNavBarOpen || isAuthBarOpen) && (
        <div
          className="fixed inset-0 bg-black/50 z-30 backdrop-blur-sm"
          onClick={() => {
            if (isNavBarOpen) setIsNavBarOpen(false);
            if (isAuthBarOpen) setIsAuthBarOpen(false);
          }}
        />
      )}

      {/* Main Content - Dynamically adjusts to sidebar states */}
      <main
        className={`
          min-h-screen relative z-10 transition-all duration-300 overflow-x-hidden
          ${isNavBarOpen ? "ml-64" : "ml-0"}
          ${isAuthBarOpen ? "mr-72" : "mr-0"}
        `}
      >
        {/* Global Floating Header - Only on non-home pages */}
        {!isHomePage && (
          <FloatingHeaderBar
            onToggleAuthBar={() => setIsAuthBarOpen(!isAuthBarOpen)}
            isAuthBarOpen={isAuthBarOpen}
            onToggleNavBar={() => setIsNavBarOpen(!isNavBarOpen)}
            isNavBarOpen={isNavBarOpen}
            user={user}
          />
        )}

        <div className="p-4 md:p-8 max-w-7xl mx-auto overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
          {/* Level Up Overlay */}
          {showLevelUp && user && (
            <LevelUpOverlay
              newLevel={user.level}
              onClose={() => setShowLevelUp(false)}
            />
          )}
        </div>
      </main>
    </div>
  );
}
