import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing'); // processing, success, error

  useEffect(() => {
    const processOAuthCallback = async () => {
      try {
        const token = searchParams.get('token');
        const userStr = searchParams.get('user');
        const error = searchParams.get('error');

        // Handle error from OAuth provider
        if (error) {
          console.error('OAuth error:', error);
          setStatus('error');
          
          setTimeout(() => {
            navigate('/login', { 
              state: { error: `Login failed: ${error.replace(/_/g, ' ')}` } 
            });
          }, 2000);
          return;
        }

        // Validate we have required data
        if (!token || !userStr) {
          console.error('Missing token or user data');
          setStatus('error');
          
          setTimeout(() => {
            navigate('/login', { 
              state: { error: 'Authentication data missing. Please try again.' } 
            });
          }, 2000);
          return;
        }

        // Parse and store user data
        try {
          const user = JSON.parse(decodeURIComponent(userStr));
          
          // Store authentication data
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));

          console.log('✅ OAuth login successful:', {
            username: user.username,
            email: user.email,
            provider: user.provider
          });

          setStatus('success');

          // Dispatch custom event to notify AuthSidebar
          window.dispatchEvent(new CustomEvent('auth-change', { detail: { user, token } }));

          // Redirect to home page
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 1500);

        } catch (parseError) {
          console.error('Failed to parse user data:', parseError);
          setStatus('error');
          
          setTimeout(() => {
            navigate('/login', { 
              state: { error: 'Failed to process login data. Please try again.' } 
            });
          }, 2000);
        }
      } catch (err) {
        console.error('OAuth callback error:', err);
        setStatus('error');
        
        setTimeout(() => {
          navigate('/login', { 
            state: { error: 'An unexpected error occurred. Please try again.' } 
          });
        }, 2000);
      }
    };

    processOAuthCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-purple-950/20 to-black">
      <div className="text-center space-y-6 p-8">
        {/* Status Icon */}
        <div className="flex justify-center">
          {status === 'processing' && (
            <Loader2 className="w-16 h-16 text-purple-400 animate-spin" />
          )}
          {status === 'success' && (
            <div className="relative">
              <CheckCircle className="w-16 h-16 text-green-400 animate-bounce" />
              <div className="absolute inset-0 bg-green-400/30 blur-xl rounded-full" />
            </div>
          )}
          {status === 'error' && (
            <div className="relative">
              <XCircle className="w-16 h-16 text-red-400 animate-pulse" />
              <div className="absolute inset-0 bg-red-400/30 blur-xl rounded-full" />
            </div>
          )}
        </div>

        {/* Status Message */}
        <div className="space-y-2">
          {status === 'processing' && (
            <>
              <h2 className="text-2xl font-bold text-white">
                Completing Login...
              </h2>
              <p className="text-gray-400">
                Please wait while we authenticate your account
              </p>
            </>
          )}
          {status === 'success' && (
            <>
              <h2 className="text-2xl font-bold text-green-400">
                Login Successful!
              </h2>
              <p className="text-gray-400">
                Redirecting you to the homepage...
              </p>
            </>
          )}
          {status === 'error' && (
            <>
              <h2 className="text-2xl font-bold text-red-400">
                Login Failed
              </h2>
              <p className="text-gray-400">
                Redirecting you back to login...
              </p>
            </>
          )}
        </div>

        {/* Loading Dots */}
        {status === 'processing' && (
          <div className="flex justify-center gap-2">
            <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        )}
      </div>
    </div>
  );
}
