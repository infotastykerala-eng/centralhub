'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { designTokens } from '@/lib/design-system';

export default function Sidebar() {
  const pathname = usePathname();
  const [expandedSections, setExpandedSections] = useState<string[]>(['products', 'inventory', 'packing', 'marketing', 'suppliers', 'banking', 'payments', 'vat']);

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: '🤖' },
    { href: '/stores', label: 'Stores', icon: '🏪' },
    {
      href: '/products',
      label: 'Products',
      icon: '🛍️',
      subItems: [
        { href: '/products', label: 'All Products' },
        { href: '/products/bulk-upload', label: 'Bulk Upload' },
        { href: '/products/variants-analytics', label: 'Variant Analytics' },
      ],
    },
    {
      href: '/inventory',
      label: 'Inventory',
      icon: '📊',
      subItems: [
        { href: '/inventory', label: 'All Products' },
        { href: '/inventory/visibility', label: 'Store Visibility' },
        { href: '/inventory/assignments', label: 'Store Assignments' },
        { href: '/inventory/expiry', label: 'Expiry Management' },
      ],
    },
    { href: '/pricing', label: 'Pricing Rules', icon: '💰' },
    { href: '/orders', label: 'Orders', icon: '🛒' },
    {
      href: '/suppliers',
      label: 'Suppliers',
      icon: '🏭',
      subItems: [
        { href: '/suppliers', label: 'All Suppliers' },
        { href: '/suppliers/purchase-orders', label: 'Purchase Orders' },
        { href: '/suppliers/purchase-planner', label: 'Purchase Planner' },
        { href: '/suppliers/backorders', label: 'Backorder Queue' },
      ],
    },
    {
      href: '/packing',
      label: 'Packing',
      icon: '📦',
      subItems: [
        { href: '/packing', label: 'Overview' },
        { href: '/packing/materials', label: 'Materials' },
        { href: '/packing/analytics', label: 'Analytics' },
        { href: '/packing/purchase-orders', label: 'Purchase Orders' },
      ],
    },
    { href: '/shipping', label: 'Shipping', icon: '🚚' },
    {
      href: '/banking',
      label: 'Banking',
      icon: '🏦',
      subItems: [
        { href: '/banking', label: 'Accounts' },
        { href: '/banking/reconciliation', label: 'Reconciliation' },
      ],
    },
    {
      href: '/payments',
      label: 'Payments',
      icon: '💳',
      subItems: [
        { href: '/payments', label: 'Cashflow' },
        { href: '/payments/gateways', label: 'Gateways' },
        { href: '/payments/reconciliation', label: 'Reconciliation' },
      ],
    },
    {
      href: '/marketing',
      label: 'Marketing',
      icon: '📊',
      subItems: [
        { href: '/marketing', label: 'Overview' },
        { href: '/marketing/campaigns', label: 'Campaigns' },
        { href: '/marketing/promotions', label: 'Promotions' },
        { href: '/marketing/audiences', label: 'Audiences' },
        { href: '/marketing/integrations', label: 'Integrations' },
        { href: '/marketing/analytics', label: 'Analytics' },
      ],
    },
    {
      href: '/vat',
      label: 'VAT',
      icon: '📋',
      subItems: [
        { href: '/vat', label: 'Dashboard' },
        { href: '/vat/expenses', label: 'Expenses' },
        { href: '/vat/reports', label: 'Reports' },
      ],
    },
    { href: '/profit', label: 'Profit', icon: '💎' },
    { href: '/communication', label: 'Communication', icon: '📡' },
  ];

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  const isParentActive = (item: any) => {
    if (item.subItems) {
      return item.subItems.some((sub: any) => pathname === sub.href);
    }
    return pathname === item.href;
  };

  return (
    <aside className={`${designTokens.layout.sidebarWidth} ${designTokens.colors.background.main} border-r ${designTokens.colors.border.default} h-screen sticky top-0 flex flex-col`}>
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 ${designTokens.borderRadius.button} ${designTokens.colors.gradient.primary} flex items-center justify-center shadow-lg`}>
            <span className="text-2xl">⚡</span>
          </div>
          <div>
            <h1 className={`text-xl font-bold ${designTokens.colors.gradient.text}`}>
              CentralHub
            </h1>
            <p className={`text-xs ${designTokens.colors.text.muted}`}>Multi-Store Admin</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const hasSubItems = item.subItems && item.subItems.length > 0;
            const isExpanded = expandedSections.includes(item.label.toLowerCase());
            const isActive = isParentActive(item);

            return (
              <li key={item.href}>
                {hasSubItems ? (
                  <div>
                    <button
                      onClick={() => toggleSection(item.label.toLowerCase())}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 ${designTokens.borderRadius.button} ${designTokens.transition.default} ${
                        isActive
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : `${designTokens.colors.text.secondary} hover:text-white hover:bg-slate-800`
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{item.icon}</span>
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <svg
                        className={`w-4 h-4 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                    {isExpanded && (
                      <ul className="ml-9 mt-1 space-y-1">
                        {item.subItems.map((subItem: any) => (
                          <li key={subItem.href}>
                            <Link
                              href={subItem.href}
                              prefetch={false}
                              className={`block px-3 py-2 text-xs ${designTokens.borderRadius.button} ${designTokens.transition.default} ${
                                pathname === subItem.href
                                  ? 'bg-blue-500/10 text-blue-400 font-medium border border-blue-500/20'
                                  : `${designTokens.colors.text.muted} hover:text-slate-300 hover:bg-slate-800/30`
                              }`}
                            >
                              {subItem.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <Link
                    href={item.href}
                    prefetch={false}
                    className={`flex items-center gap-3 px-3 py-2.5 ${designTokens.borderRadius.button} ${designTokens.transition.default} ${
                      pathname === item.href
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        : `${designTokens.colors.text.secondary} hover:text-white hover:bg-slate-800`
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className={`flex items-center gap-3 px-3 py-2 ${designTokens.borderRadius.button} ${designTokens.colors.background.secondary}`}>
          <div className={`w-8 h-8 ${designTokens.borderRadius.full} ${designTokens.colors.gradient.primary} flex items-center justify-center`}>
            <span className="text-lg">👤</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium ${designTokens.colors.text.primary} truncate`}>Admin</p>
            <p className={`text-xs ${designTokens.colors.text.muted} truncate`}>@keralagroceries</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
