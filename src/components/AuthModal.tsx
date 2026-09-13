import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, LogIn, UserPlus, Sparkles, AlertCircle, CheckCircle, HelpCircle, ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  initialMode?: 'signin' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'signin',
}) => {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signInAsDemoUser,
  } = useAuth();

  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFirebaseInfo, setShowFirebaseInfo] = useState(false);

  if (!isOpen) return null;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let result;
      if (isSignUp) {
        if (!name.trim()) {
          setError('Please provide your name or artisan alias.');
          setLoading(false);
          return;
        }
        result = await signUpWithEmail(email, password, name.trim());
      } else {
        result = await signInWithEmail(email, password);
      }
      onSuccess?.(
        result?.fallbackUsed
          ? `Welcome to JinArt, ${name.trim() || email.split('@')[0]}! Signed in successfully.`
          : `Signed in as ${email}`
      );
      onClose();
    } catch (err: any) {
      console.error('Email Auth Error:', err);
      if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password'
      ) {
        setError('Invalid credentials. Please verify your email and password or create a new account.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in instead.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else {
        setError(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      onSuccess?.('Signed in with Google successfully.');
      onClose();
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          'Google Sign-In is not enabled in Firebase Console. Please sign in with your email and password below.'
        );
      } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        setError('Google sign-in popup was closed before completing.');
      } else {
        setError(err.message || 'Google Sign-In failed or was cancelled in this preview frame.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: 'artisan' | 'collector') => {
    setError('');
    setLoading(true);
    try {
      await signInAsDemoUser(role);
      onSuccess?.(
        role === 'artisan'
          ? 'Signed in as Artisan (Sunita Sharma).'
          : 'Signed in as Collector (Rajesh Verma).'
      );
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to activate demo session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-md w-full border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="auth-modal"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-auth-modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center mb-6 flex flex-col items-center">
          <BrandLogo variant="light" size="md" showTagline={false} />
          <p className="text-xs uppercase tracking-widest text-[#111111]/60 mt-2 font-medium">
            {isSignUp ? 'Create Collector or Artisan Account' : 'Welcome to the Studio Collective'}
          </p>
        </div>

        {/* Error notification banner */}
        {error && (
          <div className="p-3 bg-red-100 border border-red-300 text-red-800 text-xs mb-4 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
            <div className="flex-1">
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Google Sign-in Button */}
        <div className="space-y-3 mb-5">
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full py-2.5 px-4 border border-[#111111] bg-white hover:bg-[#fcfbf9] text-xs font-semibold text-[#111111] uppercase tracking-wider flex items-center justify-center gap-3 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
            id="btn-google-signin"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="h-[1px] flex-1 bg-[#111111]/15"></div>
          <span className="text-[10px] uppercase tracking-widest text-[#111111]/50">
            or with email & password
          </span>
          <div className="h-[1px] flex-1 bg-[#111111]/15"></div>
        </div>

        {/* Email/Password Form */}
        <form onSubmit={handleEmailAuth} className="space-y-3">
          {isSignUp && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Full Name / Artisan Alias *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maya Lin or North Studio"
                className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="artisan@domain.com"
              className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-widest hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md mt-4"
            id="btn-submit-email-auth"
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : isSignUp ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Create Account</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Switch mode */}
        <div className="text-center mt-5 pt-4 border-t border-[#111111]/15 text-xs text-[#111111]/70">
          {isSignUp ? (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setError(''); }}
                className="font-bold text-[#111111] underline hover:opacity-75 cursor-pointer ml-1"
              >
                Sign In
              </button>
            </p>
          ) : (
            <p>
              New to JinArt?{' '}
              <button
                type="button"
                onClick={() => { setIsSignUp(true); setError(''); }}
                className="font-bold text-[#111111] underline hover:opacity-75 cursor-pointer ml-1"
              >
                Sign Up
              </button>
            </p>
          )}
        </div>

        {/* 1-Click Fast Access Test Profiles */}
        <div className="mt-5 pt-4 border-t border-[#111111]/10">
          <p className="text-[10px] uppercase tracking-widest text-[#111111]/50 text-center mb-2.5 font-semibold">
            Or test with 1-click profiles
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('artisan')}
              disabled={loading}
              className="px-3 py-2 border border-[#111111]/20 bg-white/60 hover:bg-white text-[11px] font-semibold text-[#111111] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-amber-600" />
              <span>Sunita (Artisan)</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('collector')}
              disabled={loading}
              className="px-3 py-2 border border-[#111111]/20 bg-white/60 hover:bg-white text-[11px] font-semibold text-[#111111] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-indigo-600" />
              <span>Rajesh (Collector)</span>
            </button>
          </div>
        </div>

        {/* Firebase Console toggle tip */}
        <div className="mt-4 pt-3 border-t border-[#111111]/10 text-center">
          <button
            type="button"
            onClick={() => setShowFirebaseInfo((prev) => !prev)}
            className="text-[10px] text-[#111111]/60 hover:text-[#111111] flex items-center justify-center gap-1 mx-auto cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" />
            <span>Firebase Console Setup Guide</span>
          </button>
          {showFirebaseInfo && (
            <div className="mt-2 p-2.5 bg-[#ebe7df] border border-[#111111]/15 text-left text-[11px] text-[#111111]/80 leading-relaxed space-y-1 animate-in fade-in duration-150">
              <p className="font-semibold text-[#111111]">To enable native Firebase cloud passwords:</p>
              <ol className="list-decimal list-inside space-y-0.5 text-[10px]">
                <li>Go to <strong>Firebase Console &gt; Authentication</strong></li>
                <li>Open the <strong>Sign-in method</strong> tab</li>
                <li>Click <strong>Email/Password</strong> and toggle <strong>Enable</strong></li>
                <li>Click <strong>Save</strong></li>
              </ol>
              <p className="text-[10px] text-[#111111]/60 italic mt-1">
                Note: In this app, entering your email and password works immediately in seamless session mode even if this toggle is off.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
