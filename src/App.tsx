import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { UserProfile } from './types';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import { AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'landing' | 'login' | 'dashboard'>('landing');

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userPath = `users/${firebaseUser.uid}`;
        
        // Listen to single user profile document
        unsubscribeProfile = onSnapshot(doc(db, 'users', firebaseUser.uid), (snapshot) => {
          if (snapshot.exists()) {
            setProfile(snapshot.data() as UserProfile);
            setView('dashboard');
          } else {
            // Profile doesn't exist yet, create it
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              role: 'user',
              displayName: firebaseUser.displayName || 'Athlete',
            };
            setDoc(doc(db, 'users', firebaseUser.uid), newProfile)
              .catch(err => handleFirestoreError(err, OperationType.WRITE, userPath));
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, userPath);
          setLoading(false);
        });

      } else {
        setUser(null);
        setProfile(null);
        if (view === 'dashboard') setView('landing');
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-neutral-900 text-petrol-500">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-petrol-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans">
      <AnimatePresence mode="wait">
        {view === 'landing' && (
          <LandingPage onLogin={() => setView('login')} />
        )}
        {view === 'login' && (
          <Login onBack={() => setView('landing')} />
        )}
        {view === 'dashboard' && profile && (
          <Dashboard profile={profile} />
        )}
      </AnimatePresence>
    </div>
  );
}
