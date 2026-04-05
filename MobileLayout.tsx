'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import AICommandChat from './AICommandChat';
import FloatingActionButton from './FloatingActionButton';

interface MobileLayoutProps {
  children: React.ReactNode;
}

export default function MobileLayout({ children }: MobileLayoutProps) {
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const pathname = usePathname();

  const isLoginPage = pathname === '/login';

  const handleAIClick = () => {
    setIsAIChatOpen(true);
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="hidden md:flex h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>

      <div className="md:hidden flex flex-col h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <MobileHeader onAIClick={handleAIClick} />
        <main className="flex-1 overflow-auto pb-16">
          {children}
        </main>
        <MobileBottomNav />
        <FloatingActionButton onAIClick={handleAIClick} />
      </div>

      <AICommandChat
        isMobileFullScreen={isAIChatOpen}
        onMobileClose={() => setIsAIChatOpen(false)}
      />
    </>
  );
}
