import { Toaster } from "sonner";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientInstance } from "@/lib/query-client";
import NavigationTracker from "@/lib/NavigationTracker";
import { pagesConfig } from "@/pages.config";
import Layout from "@/Layout";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
  useLocation,
} from "react-router-dom";
import PageNotFound from "@/lib/PageNotFound";
import AuthCallback from "@/pages/AuthCallback";
import { useEffect } from "react";
import { AuthBarProvider, useAuthBar } from "@/context/AuthBarContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AnimatePresence, motion } from "framer-motion";

const { Pages, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
// FAILSAFE: Ensure MainPage is a valid component
const MainPage =
  mainPageKey && Pages[mainPageKey]
    ? Pages[mainPageKey]
    : () => (
        <div className="min-h-screen flex items-center justify-center text-red-500 font-bold bg-black">
          CRITICAL: Main Page Component Not Found
        </div>
      );

// Protected Route Component - FIXED AUTH CHECK
const ProtectedRoute = ({ children, requireAuth = false }) => {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-black via-purple-950/20 to-black">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (requireAuth && !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

// Main App Routes
// Page Transition Component
const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="w-full h-full"
  >
    {children}
  </motion.div>
);

// Layout Wrapper Component
const LayoutWrapper = ({ children, currentPageName }) => {
  return (
    <Layout currentPageName={currentPageName}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPageName}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="w-full h-full"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
};

// Main App Routes
const AppRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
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

        {/* User Profile Route (Explicit) */}
        <Route
          path="/Profile/user/:id"
          element={
            <ProtectedRoute requireAuth={true}>
              <LayoutWrapper currentPageName="Profile">
                <Pages.profile />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* Dynamic Pages from config */}
        {(() => {
          return Object.entries(Pages)
            .filter(([path, Page]) => {
              if (!Page) {
                console.error(
                  `[App.jsx] CRITICAL: Skipping route "/${path}" because the component is undefined. Check pages.config.js exports.`,
                );
                return false;
              }
              return true;
            })
            .map(([path, Page]) => {
              if (!Layout)
                console.error(
                  "CRITICAL: Layout component is undefined in App.jsx",
                );
              // Case-insensitive check for protected routes
              const protectedRoutes = [
                "profile",
                "editprofile",
                "settings",
                "messages",
                "post",
                "discussions",
              ];
              const normalizedPath = path.toLowerCase().replace("-", "");
              const requireAuth = protectedRoutes.includes(normalizedPath);

              return (
                // Ensure return is here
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
            });
        })()}

        {/* 404 Not Found */}
        <Route
          path="*"
          element={
            <PageTransition>
              <PageNotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};

// Main App Component
export default function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <AuthProvider>
        <Router
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <AuthBarProvider>
            <NavigationTracker />
            <AppRoutes />
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: "rgba(17, 24, 39, 0.9)",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(139, 92, 246, 0.3)",
                  color: "#fff",
                },
                className: "font-sans",
              }}
            />
          </AuthBarProvider>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}
