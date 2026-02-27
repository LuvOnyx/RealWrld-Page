import { createContext, useContext, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

// Create AuthBar Context for global state
const AuthBarContext = createContext();

export const useAuthBar = () => {
  const context = useContext(AuthBarContext);
  if (!context) {
    throw new Error("useAuthBar must be used within AuthBarProvider");
  }
  return context;
};

// Custom hook to detect mobile screen size (< 1024px)
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobile;
};

// Custom hook to detect large screens (> 1536px)
const useIsLargeScreen = () => {
  const [isLarge, setIsLarge] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkScreen = () => {
      // Increased from 1280 to 1536 to prevent squishing on mid-size laptops
      setIsLarge(window.innerWidth >= 1536);
    };

    checkScreen();
    window.addEventListener("resize", checkScreen);

    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  return isLarge;
};

// AuthBar Provider Component
export const AuthBarProvider = ({ children }) => {
  const isMobile = useIsMobile();
  const isLargeScreen = useIsLargeScreen();
  const location = useLocation();

  // NavBar (Left) is open if NOT mobile
  const [isNavBarOpen, setIsNavBarOpen] = useState(!isMobile);

  // AuthBar (Right) is open ONLY if Large Screen
  const [isAuthBarOpen, setIsAuthBarOpen] = useState(isLargeScreen);

  // Update states when screen size changes
  useEffect(() => {
    if (isMobile) {
      // Mobile: Close both
      setIsAuthBarOpen(false);
      setIsNavBarOpen(false);
    } else {
      // Laptop/Desktop: Open Nav
      setIsNavBarOpen(true);

      // Only open AuthBar on large screens (prevents squishing on laptops)
      setIsAuthBarOpen(isLargeScreen);
    }
  }, [isMobile, isLargeScreen]);

  // Close logs on route change (for mobile mostly)
  useEffect(() => {
    if (isMobile) {
      setIsAuthBarOpen(false);
      setIsNavBarOpen(false);
    }
  }, [location, isMobile]);

  return (
    <AuthBarContext.Provider
      value={{
        isAuthBarOpen,
        setIsAuthBarOpen,
        isNavBarOpen,
        setIsNavBarOpen,
        isMobile,
        isLargeScreen,
      }}
    >
      {children}
    </AuthBarContext.Provider>
  );
};
