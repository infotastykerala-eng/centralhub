'use client';

import { useState } from 'react';

interface FloatingActionButtonProps {
  onAIClick?: () => void;
}

export default function FloatingActionButton({ onAIClick }: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const actions = [
    { label: 'Kuttanzz', icon: '/image.png', action: 'ai', isImage: true },
    { label: 'Update Price', icon: '💰', action: 'price', isImage: false },
    { label: 'Update Stock', icon: '📦', action: 'stock', isImage: false },
    { label: 'Add Product', icon: '➕', action: 'add', isImage: false },
  ];

  const handleAction = (actionType: string) => {
    setIsOpen(false);

    if (actionType === 'ai') {
      if (onAIClick) {
        onAIClick();
      }
      return;
    }

    alert(`${actionType} feature coming soon!`);
  };

  return (
    <>
      <div className="md:hidden fixed bottom-20 right-4 z-50">
        {isOpen && (
          <div className="absolute bottom-16 right-0 space-y-3 mb-3">
            {actions.map((action, index) => (
              <button
                key={action.action}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleAction(action.action);
                }}
                className="flex items-center gap-3 bg-white text-gray-900 px-4 py-3 rounded-full shadow-lg active:shadow-xl transition-all active:scale-95 min-w-[180px] touch-manipulation"
                style={{
                  animation: `slideIn 0.2s ease-out ${index * 0.05}s backwards`,
                }}
              >
                {action.isImage ? (
                  <img src={action.icon} alt={action.label} className="w-8 h-8 rounded-full object-cover pointer-events-none" />
                ) : (
                  <span className="text-2xl pointer-events-none">{action.icon}</span>
                )}
                <span className="font-medium pointer-events-none">{action.label}</span>
              </button>
            ))}
          </div>
        )}

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className={`w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg active:shadow-xl flex items-center justify-center transition-all overflow-hidden touch-manipulation ${
            isOpen ? 'rotate-45' : ''
          }`}
        >
          {isOpen ? (
            <span className="text-2xl pointer-events-none">✕</span>
          ) : (
            <img src="/image.png" alt="Kuttanzz" className="w-full h-full object-cover pointer-events-none" />
          )}
        </button>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
