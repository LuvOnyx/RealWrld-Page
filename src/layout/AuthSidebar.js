import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import NeonButton from "@/components/ui/NeonButton";
import GlassCard from "@/components/ui/GlassCard";
import NotificationBell from "@/components/notifications/NotificationBell";
import { User, LogOut, Crown, MessageSquare, Clock, Settings, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AuthSidebar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check authentication status
  const checkAuth = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      const storedUserStr = localStorage.getItem('user');

      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      if (storedUserStr) {
        try {
          const storedUser = JSON.parse(storedUserStr);
          setUser(storedUser);
        } catch (e) {
          console.warn('Failed to parse stored user data:', e);
          localStorage.removeItem('user');
        }
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          localStorage.setItem('user', JSON.stringify(userData));
        } else if (response.status === 401 || response.status === 403) {
          console.warn('Token validation failed, logging out');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        } else {
          throw new Error(`Server returned ${response.status}`);
        }
      } catch (fetchError) {
        console.error('Failed to validate token:', fetchError);
        if (!storedUserStr) {
          setError('Unable to verify login status');
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setError('Authentication check failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleStorageChange = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        checkAuth();
      }
    };

    const handleAuthChange = () => {
      checkAuth();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('auth-change', handleAuthChange);

    const refreshInterval = setInterval(() => {
      const token = localStorage.getItem('token');
      if (token) {
        checkAuth();
      }
    }, 5 * 60 * 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('auth-change', handleAuthChange);
      clearInterval(refreshInterval);
    };
  }, [checkAuth]);

  const handleLogin = () => {
    navigate('/login');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.dispatchEvent(new CustomEvent('auth-change', { detail: { user: null } }));
    navigate('/home');
  };

  if (isLoading) {
    return (
      <aside className="fixed right-0 top-0 h-full w-72 z-40">
        <div className="h-full bg-gradient-to-b from-gray-900/85 via-purple-950/30 to-gray-900/85 backdrop-blur-2xl border-l border-white/[0.15] p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-32 rounded-xl bg-white/10" />
            <div className="h-10 rounded-lg bg-white/10" />
            <div className="h-24 rounded-lg bg-white/10" />
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="fixed right-0 top-0 h-full w-72 z-40 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-500/30 scrollbar-track-transparent">
      {/* Enhanced Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 right-10 w-80 h-80 bg-purple-600/25 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl" />
      </div>

      <div className="relative min-h-full bg-gradient-to-b from-gray-900/85 via-purple-950/30 to-gray-900/85 backdrop-blur-2xl border-l border-white/[0.15] p-6">
        {/* Error Banner */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/30 flex items-start gap-2 shadow-lg shadow-red-500/20">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-red-300 font-medium">{error}</p>
              <button 
                onClick={checkAuth}
                className="text-xs text-red-400 hover:text-red-300 underline mt-1 font-semibold"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Notification Bell */}
        {user && (
          <div className="mb-6 flex justify-end">
            <NotificationBell user={user} />
          </div>
        )}
        
        {user ? (
          <div className="space-y-6">
            {/* User Profile Card */}
            <GlassCard className="p-5 bg-white/[0.08] border-white/[0.2] shadow-xl shadow-purple-500/20" hover={false} glow>
              <div className="flex items-center gap-4 mb-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-xl shadow-xl shadow-purple-500/50 overflow-hidden border-2 border-purple-400/30">
                    {user.avatar ? (
                      <img 
                        src={user.avatar} 
                        alt={user.username || "Avatar"} 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = `<span class="text-2xl">${(user.full_name || user.username || user.email)?.[0]?.toUpperCase() || 'U'}</span>`;
                        }}
                      />
                    ) : (
                      <span className="text-2xl">{(user.full_name || user.username || user.email)?.[0]?.toUpperCase() || 'U'}</span>
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-green-500 border-3 border-gray-900 shadow-xl shadow-green-500/60 animate-pulse" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-white text-lg truncate">
                    {user.full_name || user.username || "User"}
                  </h3>
                  <p className="text-xs text-gray-400 truncate">{user.email || "No email"}</p>
                  <div className="flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 w-fit">
                    <Crown className="w-3 h-3 text-purple-300" />
                    <span className="text-xs text-purple-300 font-semibold capitalize">
                      {user.role || 'user'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/[0.15]">
                <div className="text-center p-2 rounded-lg bg-white/[0.05] border border-white/10 hover:bg-white/[0.08] hover:border-purple-400/30 transition-all duration-300">
                  <p className="text-2xl font-bold text-white">{user.posts_count || 0}</p>
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Posts</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-white/[0.05] border border-white/10 hover:bg-white/[0.08] hover:border-blue-400/30 transition-all duration-300">
                  <p className="text-2xl font-bold text-white">{user.replies_count || 0}</p>
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Replies</p>
                </div>
              </div>
            </GlassCard>

            {/* Quick Actions */}
            <div className="space-y-3">
              <Link to={createPageUrl("Profile")}>
                <NeonButton variant="secondary" className="w-full flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300">
                  <User className="w-4 h-4" />
                  My Profile
                </NeonButton>
              </Link>
              <Link to={createPageUrl("edit-profile")}>
                <NeonButton variant="secondary" className="w-full flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-blue-500/30 transition-all duration-300">
                  <Settings className="w-4 h-4" />
                  Settings
                </NeonButton>
              </Link>
              <NeonButton 
                variant="ghost" 
                className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 hover:border-red-500/30 hover:shadow-lg hover:shadow-red-500/20 transition-all duration-300"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </NeonButton>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Login Section */}
            <GlassCard className="p-6 bg-white/[0.08] border-white/[0.2] shadow-xl shadow-purple-500/20" hover={false} glow>
              <div className="text-center mb-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-purple-500/50 border-2 border-purple-400/30">
                  <User className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Welcome Back</h3>
                <p className="text-sm text-gray-300">Sign in to join the community</p>
              </div>
              
              <NeonButton 
                onClick={handleLogin}
                className="w-full shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50 transition-all duration-300"
              >
                Sign In / Register
              </NeonButton>
            </GlassCard>

            {/* Community Stats */}
            <GlassCard className="p-5 bg-white/[0.06] border-white/[0.15]" hover={false}>
              <h4 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">
                Community Stats
              </h4>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.04] border border-white/10 hover:bg-white/[0.07] hover:border-purple-400/30 transition-all duration-300">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/15 border border-purple-400/30 flex items-center justify-center">
                      <User className="w-5 h-5 text-purple-300" />
                    </div>
                    <span className="text-gray-200 font-medium">Members</span>
                  </div>
                  <span className="text-2xl font-bold text-white">2,458</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.04] border border-white/10 hover:bg-white/[0.07] hover:border-blue-400/30 transition-all duration-300">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/15 border border-blue-400/30 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-blue-300" />
                    </div>
                    <span className="text-gray-200 font-medium">Posts</span>
                  </div>
                  <span className="text-2xl font-bold text-white">12.4K</span>
                </div>
              </div>
            </GlassCard>
          </div>
        )}

        {/* Recent Activity */}
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">
            Recent Activity
          </h4>
          <div className="space-y-3">
            {[
              { user: "Marcus_RP", action: "created a new topic", time: "2m ago", color: "purple" },
              { user: "SkyWalker", action: "replied to a post", time: "5m ago", color: "blue" },
              { user: "NightRider", action: "joined the server", time: "12m ago", color: "green" },
            ].map((activity, i) => (
              <div 
                key={i} 
                className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.05] border border-white/10 hover:bg-white/[0.08] hover:border-white/20 transition-all duration-300 cursor-pointer group"
              >
                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${
                  activity.color === 'purple' ? 'from-purple-600/60 to-purple-500/40 border-purple-400/30' :
                  activity.color === 'blue' ? 'from-blue-600/60 to-blue-500/40 border-blue-400/30' :
                  'from-green-600/60 to-green-500/40 border-green-400/30'
                } border flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-lg`}>
                  {activity.user[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white truncate">
                    <span className={`font-semibold ${
                      activity.color === 'purple' ? 'text-purple-300' :
                      activity.color === 'blue' ? 'text-blue-300' :
                      'text-green-300'
                    }`}>{activity.user}</span>
                    <span className="text-gray-300"> {activity.action}</span>
                  </p>
                  <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                    <Clock className="w-3 h-3" />
                    {activity.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
