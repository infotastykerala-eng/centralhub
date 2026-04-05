'use client';

import { useStore } from '@/lib/store/useStore';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { StoreService } from '@/lib/services/storeService';
import { AuthService } from '@/lib/services/authService';
import { designTokens, getInputClasses, Button } from '@/lib/design-system';

export default function Topbar() {
  const { selectedStore, stores, setSelectedStore, setStores } = useStore();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    loadStores();
    checkAuth();

    const { data: authListener } = AuthService.onAuthStateChange((event, session) => {
      (async () => {
        if (session?.user) {
          setUser(session.user);
        } else {
          setUser(null);
        }
      })();
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    const currentUser = await AuthService.getUser();
    setUser(currentUser);
  };

  const loadStores = async () => {
    setIsLoading(true);
    const storesData = await StoreService.getAllStores();
    setStores(storesData);
    if (storesData.length > 0 && !selectedStore) {
      setSelectedStore(storesData[0]);
    }
    setIsLoading(false);
  };

  const handleLogout = async () => {
    try {
      await AuthService.signOut();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleLogin = () => {
    router.push('/login');
  };

  const showSearch = pathname === '/inventory' || pathname === '/';

  return (
    <header className={`${designTokens.layout.topbarHeight} ${designTokens.colors.background.overlay} backdrop-blur-xl border-b ${designTokens.colors.border.default} flex items-center justify-between px-6 sticky top-0 z-40`}>
      {showSearch ? (
        <div className="flex-1">
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search products..."
              className={`w-full pl-10 ${getInputClasses()}`}
            />
            <svg
              className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      ) : (
        <div className="flex-1">
          <h2 className={`text-lg font-semibold ${designTokens.colors.text.primary} flex items-center gap-2`}>
            {pathname.includes('/packing') && (
              <>
                <span className="text-xl">📦</span>
                Packing Management
              </>
            )}
            {pathname.includes('/orders') && (
              <>
                <span className="text-xl">🛒</span>
                Order Management
              </>
            )}
            {pathname.includes('/shipping') && (
              <>
                <span className="text-xl">🚚</span>
                Shipping Management
              </>
            )}
            {pathname.includes('/pricing') && (
              <>
                <span className="text-xl">💰</span>
                Pricing Management
              </>
            )}
            {pathname.includes('/stores') && (
              <>
                <span className="text-xl">🏪</span>
                Store Management
              </>
            )}
            {pathname.includes('/dashboard') && (
              <>
                <span className="text-xl">🤖</span>
                Dashboard
              </>
            )}
            {pathname.includes('/communication') && (
              <>
                <span className="text-xl">📡</span>
                Communication
              </>
            )}
          </h2>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className={`text-sm ${designTokens.colors.text.secondary}`}>Store:</span>
          {isLoading ? (
            <div className="px-4 py-2 bg-slate-800/50 rounded-lg text-sm text-slate-400">Loading...</div>
          ) : (
            <select
              value={selectedStore?.id || ''}
              onChange={(e) => {
                const store = stores.find((s) => s.id === e.target.value);
                setSelectedStore(store || null);
              }}
              className={`text-sm font-medium ${getInputClasses()}`}
            >
              {stores.length === 0 && (
                <option value="">No stores available</option>
              )}
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-3 ml-4 pl-4 border-l border-slate-700/50">
          {user ? (
            <>
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 ${designTokens.colors.gradient.primary} ${designTokens.borderRadius.full} flex items-center justify-center shadow-lg`}>
                  <span className="text-white text-sm font-semibold">
                    {user.email?.[0]?.toUpperCase()}
                  </span>
                </div>
                <span className={`text-sm ${designTokens.colors.text.secondary}`}>{user.email}</span>
              </div>
              <Button variant="secondary" onClick={handleLogout} className="text-sm">
                Logout
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={handleLogin} className="text-sm">
              Login
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
