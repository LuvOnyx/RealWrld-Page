import { Toaster } from "sonner";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientInstance } from "@/lib/query-client";
import NavigationTracker from "@/lib/NavigationTracker";
import { pagesConfig } from "@/pages.config";
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from "react-router-dom";
import PageNotFound from "@/lib/PageNotFound";
import AuthCallback from "@/pages/AuthCallback";
import { useEffect, useState, createContext, useContext } from "react";

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

// Create AuthBar Context for global state
const AuthBarContext = createContext();

export const useAuthBar = () => {
  const context = useContext(AuthBarContext);
  if (!context) {
    throw new Error('useAuthBar must be used within AuthBarProvider');
  }
  return context;
};

// Custom hook to detect mobile screen size
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
};

// AuthBar Provider Component
const AuthBarProvider = ({ children }) => {
  const isMobile = useIsMobile();

  const [isAuthBarOpen, setIsAuthBarOpen] = useState(!isMobile);
  const [isNavBarOpen, setIsNavBarOpen] = useState(!isMobile);

  useEffect(() => {
    if (isMobile) {
      setIsAuthBarOpen(false);
      setIsNavBarOpen(false);
    } else {
      setIsAuthBarOpen(true);
      setIsNavBarOpen(true);
    }
  }, [isMobile]);

  return (
    <AuthBarContext.Provider value={{
      isAuthBarOpen,
      setIsAuthBarOpen,
      isNavBarOpen,
      setIsNavBarOpen,
      isMobile
    }}>
      {children}
    </AuthBarContext.Provider>
  );
};

// Protected Route Component - FIXED AUTH CHECK
const ProtectedRoute = ({ children, requireAuth = false }) => {
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check multiple auth sources
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    const accessToken = localStorage.getItem('accessToken');

    // Parse user object if it exists and check if it has valid data
    let hasValidUser = false;
    if (user) {
      try {
        const userData = JSON.parse(user);
        hasValidUser = !!(userData && (userData.id || userData._id || userData.email));
      } catch (e) {
        // If parsing fails, user might be a simple string
        hasValidUser = !!user;
      }
    }

    // User is authenticated if ANY of these exist
    const hasAuth = !!(token || hasValidUser || accessToken);

    setIsAuthenticated(hasAuth);
    setIsChecking(false);
  }, [location]);

  if (isChecking) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-black via-purple-950/20 to-black">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

// Enhanced Layout Wrapper with AuthBar state injection
const LayoutWrapper = ({ children, currentPageName }) => {
  const { isAuthBarOpen, setIsAuthBarOpen, isNavBarOpen, setIsNavBarOpen } = useAuthBar();

  const childrenWithProps = typeof children?.type === 'function'
    ? { ...children, props: { ...children.props, isAuthBarOpen, setIsAuthBarOpen, isNavBarOpen, setIsNavBarOpen } }
    : children;

  return Layout ? (
    <Layout currentPageName={currentPageName}>
      {childrenWithProps}
    </Layout>
  ) : (
    <>{childrenWithProps}</>
  );
};

// Main App Routes
const AppRoutes = () => {
  return (
    <Routes>
      {/* OAuth Callback Route */}
      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* Main Page */}
      <Route
        path="/"
        element={
          <LayoutWrapper currentPageName={mainPageKey}>
            <MainPage />
          </LayoutWrapper>
        }
      />

      {/* Dynamic Pages from config */}
      {Object.entries(Pages).map(([path, Page]) => {
        const protectedRoutes = ['Profile', 'EditProfile', 'Settings', 'Messages'];
        const requireAuth = protectedRoutes.includes(path);

        return (
          <Route
            key={path}
            path={`/${path}`}
            element={
              <ProtectedRoute requireAuth={requireAuth}>
                <LayoutWrapper currentPageName={path}>
                  <Page />
                </LayoutWrapper>
              </ProtectedRoute>
            }
          />
        );
      })}

      {/* 404 Not Found */}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

// Main App Component
export default function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <AuthBarProvider>
          <NavigationTracker />
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'rgba(17, 24, 39, 0.9)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(139, 92, 246, 0.3)',
                color: '#fff',
              },
              className: 'font-sans',
            }}
          />
        </AuthBarProvider>
      </Router>
    </QueryClientProvider>
  );
}
