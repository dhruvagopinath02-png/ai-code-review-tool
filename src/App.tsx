import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './config/firebase';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import { LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  if (authLoading) {
    return (
      <div className="auth-page">
        <div className="loading-overlay">
          <div className="loading-brain">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m13 2 1.5 3.5L18 7l-3.5 1.5L13 12l-1.5-3.5L8 7l3.5-1.5Z"/>
              <path d="m7 13-1 2-2 1 2 1 1 2 1-2 2-1-2-1Z"/>
              <path d="m17 17-.5 1-1 .5 1 .5.5 1 .5-1 1-.5-1-.5Z"/>
            </svg>
          </div>
          <div className="loading-text">Loading CodeLens AI...</div>
          <div className="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Animated Background */}
      <div className="animated-bg">
        <div className="orb"></div>
        <div className="orb"></div>
        <div className="orb"></div>
      </div>
      <div className="grid-overlay"></div>

      <div className="app-container">
        <AnimatePresence mode="wait">
          {!user ? (
            <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AuthPage onLogin={() => {}} />
            </motion.div>
          ) : (
            <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {/* Navbar */}
              <nav className="navbar">
                <div className="navbar-brand">
                  <div className="navbar-logo">C</div>
                  <span className="navbar-title">CodeLens AI</span>
                </div>
                <div className="navbar-user">
                  {user.photoURL && <img src={user.photoURL} alt="avatar" />}
                  <span className="navbar-user-name">{user.displayName || user.email}</span>
                  <button className="btn-signout" onClick={handleSignOut} id="signout-button">
                    <LogOut size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Sign Out
                  </button>
                </div>
              </nav>

              <Dashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
