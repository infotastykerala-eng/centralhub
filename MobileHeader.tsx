'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store/useStore';
import { StoreService } from '@/lib/services/storeService';
import { AuthService } from '@/lib/services/authService';

interface MobileHeaderProps {
  onAIClick: () => void;
}

export default function MobileHeader({ onAIClick }: MobileHeaderProps) {
  const router = useRouter();
  const { selectedStore, setSelectedStore } = useStore();
  const [stores, setStores] = useState<any[]>([]);
  const [showStoreSelector, setShowStoreSelector] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadStores();
    checkAuth();

    const { data: authListener } = AuthService.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
      } else {
        setUser(null);
      }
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
    const data = await StoreService.getAllStores();
    setStores(data);
  };

  const handleLogout = async () => {
    try {
      await AuthService.signOut();
      setShowUserMenu(false);
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <>
      <header className="md:hidden sticky top-0 bg-white border-b border-gray-200 z-30">
        <div className="flex items-center justify-between px-4 h-14">
          <button
            onClick={() => setShowStoreSelector(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <span className="text-lg font-semibold text-gray-900">
              {selectedStore?.name || 'All Stores'}
            </span>
            <span className="text-gray-500">▼</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onAIClick}
              className="p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Open Kuttanzz"
            >
              <img src="/image.png" alt="Kuttanzz" className="w-9 h-9 rounded-full object-cover" />
            </button>

            <button
              onClick={() => setShowUserMenu(true)}
              className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center"
            >
              <span className="text-white text-sm font-semibold">
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {showStoreSelector && (
        <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowStoreSelector(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Select Store</h3>
                <button
                  onClick={() => setShowStoreSelector(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 space-y-2">
              <button
                onClick={() => {
                  setSelectedStore(null);
                  setShowStoreSelector(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  !selectedStore
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'hover:bg-gray-50'
                }`}
              >
                All Stores
              </button>

              {stores.map((store) => (
                <button
                  key={store.id}
                  onClick={() => {
                    setSelectedStore(store);
                    setShowStoreSelector(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    selectedStore?.id === store.id
                      ? 'bg-blue-50 text-blue-600 font-medium'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  {store.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showUserMenu && (
        <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowUserMenu(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Account</h3>
                <button
                  onClick={() => setShowUserMenu(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-lg font-semibold">
                    {user?.email?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                  <p className="text-xs text-gray-500">Admin User</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
