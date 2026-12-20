import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getProfile, getUser, onAuthChange } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still loading
  const [profile, setProfile] = useState(null);

  const refreshProfile = useCallback(async () => {
    try {
      const p = await getProfile();
      setProfile(p);
      return p;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    getUser().then(async (u) => {
      if (!alive) return;
      if (u) await refreshProfile();
      setUser(u);
    });
    const off = onAuthChange(async (u) => {
      if (u) await refreshProfile();
      else setProfile(null);
      setUser(u);
    });
    return () => {
      alive = false;
      off();
    };
  }, [refreshProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, refreshProfile, loading: user === undefined }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
