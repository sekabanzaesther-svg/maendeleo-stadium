import React, { useState } from 'react';
import { motion } from 'motion/react';
import { auth } from '../lib/firebase';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { Shield, ArrowLeft, Mail, Lock, User as UserIcon } from 'lucide-react';

interface LoginProps {
  onBack: () => void;
}

export default function Login({ onBack }: LoginProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Visual Side */}
      <div className="hidden lg:block relative overflow-hidden bg-neutral-900 text-white p-12">
        <div className="absolute inset-0 bg-petrol-900/20 z-0"></div>
        <img 
          src="https://images.unsplash.com/photo-1524015324113-da8673774d0e?q=80&w=1000&auto=format&fit=crop" 
          alt="Stadium Lock" 
          className="absolute inset-0 w-full h-full object-cover opacity-40 grayscale"
          referrerPolicy="no-referrer"
        />
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={onBack}>
            <Shield className="text-petrol-500 w-8 h-8" />
            <span className="font-bold text-2xl tracking-tighter">MAENDELEO</span>
          </div>
          <div>
            <h2 className="text-6xl font-black mb-6 leading-tight">Secure Access <br/>to the Pitch.</h2>
            <p className="text-neutral-400 text-lg max-w-md font-light">
              Join thousands of teams who trust Maendeleo Stadium for their daily training and professional matches.
            </p>
          </div>
          <div className="flex gap-4 items-center text-sm text-neutral-500">
            <span>Privacy Policy</span>
            <span className="w-1 h-1 rounded-full bg-neutral-700"></span>
            <span>Terms of Service</span>
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex flex-col justify-center items-center p-6 bg-white">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-neutral-500 hover:text-petrol-700 mb-8 transition-colors text-sm font-medium"
          >
            <ArrowLeft size={16} /> Back to Home
          </button>

          <div className="mb-10 text-center lg:text-left">
            <h1 className="text-4xl font-black text-neutral-900 mb-2">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </h1>
            <p className="text-neutral-500">
              {isRegister ? 'Start your journey with Maendeleo.' : 'Sign in to manage your bookings.'}
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-100 border-l-4 border-red-500 text-red-700 text-sm mb-6 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <button 
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-3 border border-neutral-200 rounded-xl hover:bg-neutral-50 transition-colors font-semibold text-neutral-700"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
              Continue with Google
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-neutral-100"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest text-neutral-400 bg-white px-2">
                <span>or use email</span>
              </div>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-300" size={18} />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-neutral-50 border border-transparent focus:border-petrol-500 focus:bg-white rounded-xl outline-none transition-all"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-300" size={18} />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-neutral-50 border border-transparent focus:border-petrol-500 focus:bg-white rounded-xl outline-none transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-petrol-700 text-white rounded-xl font-bold hover:bg-petrol-800 transition-all shadow-lg shadow-petrol-700/20 disabled:opacity-50"
              >
                {loading ? 'Processing...' : isRegister ? 'Register Now' : 'Sign In'}
              </button>
            </form>
          </div>

          <div className="mt-8 text-center text-sm text-neutral-500">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button 
              onClick={() => setIsRegister(!isRegister)}
              className="text-petrol-700 font-bold hover:underline"
            >
              {isRegister ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
