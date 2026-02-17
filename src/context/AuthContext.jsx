import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Initial load from local storage
    useEffect(() => {
        const loadUserFromStorage = () => {
            const token = localStorage.getItem('token');
            const storedUserStr = localStorage.getItem('user');

            if (token && storedUserStr) {
                try {
                    const storedUser = JSON.parse(storedUserStr);
                    setUser(storedUser);
                } catch (e) {
                    console.warn('Failed to parse stored user data:', e);
                    localStorage.removeItem('user');
                }
            }
            setLoading(false);
        };

        loadUserFromStorage();
    }, []);

    // Check authentication status with API
    const checkAuth = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const token = localStorage.getItem('token');

            if (!token) {
                setUser(null);
                setLoading(false);
                return;
            }

            // Verify token and get fresh user data
            try {
                const userData = await base44.auth.me();
                if (userData) {
                    setUser(userData);
                    // Update storage with fresh data
                    localStorage.setItem('user', JSON.stringify(userData));
                } else {
                    // Token invalid or user not found
                    logout();
                }
            } catch (err) {
                console.error('Failed to verify token:', err);
                // If network error, keep existing user state but maybe show warning?
                // For now, if we have a user in state/storage, we keep it to allow offline/optimistic UI
                if (!user) {
                    setError('Unable to verify login status');
                }
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            setError('Authentication check failed');
        } finally {
            setLoading(false);
        }
    }, [user]);

    // Listen for storage changes (e.g. login in another tab)
    useEffect(() => {
        const handleStorageChange = (e) => {
            if (e.key === 'token' || e.key === 'user') {
                checkAuth();
            }
        };

        // Custom event for same-tab updates
        const handleAuthChange = (e) => {
            if (e.detail?.user) {
                setUser(e.detail.user);
            } else {
                checkAuth();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('auth-change', handleAuthChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('auth-change', handleAuthChange);
        };
    }, [checkAuth]);

    // Login function
    const login = async (token, userData) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        window.dispatchEvent(new CustomEvent('auth-change', { detail: { user: userData, token } }));
    };

    // Logout function
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        window.dispatchEvent(new CustomEvent('auth-change', { detail: { user: null } }));
    };

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            error,
            login,
            logout,
            checkAuth,
            isAuthenticated: !!user
        }}>
            {children}
        </AuthContext.Provider>
    );
};
