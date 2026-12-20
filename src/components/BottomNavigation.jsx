import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, Clock, Star, Settings } from 'lucide-react';

export function BottomNavigation() {
  const navItems = [
    { to: '/home', label: 'Home', icon: Home, end: true },
    { to: '/categories/all', label: 'Categories', icon: LayoutGrid, end: false },
    { to: '/recents', label: 'Recent', icon: Clock, end: false },
    { to: '/favorites', label: 'Favorites', icon: Star, end: false },
    { to: '/settings', label: 'Settings', icon: Settings, end: false },
  ];

  return (
    <nav
      className="app-navigation fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-teal-900/10 pb-safe shadow-float transition-all"
      aria-label="Main navigation"
    >
      <div className="app-navigation-items flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `app-navigation-link flex flex-col items-center justify-center flex-1 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'text-primary font-bold'
                    : 'text-slate-400 hover:text-slate-600 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`px-3.5 py-1 rounded-full transition-all duration-200 ${
                      isActive ? 'bg-primary-surface text-primary' : 'bg-transparent'
                    }`}
                  >
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.5 : 2}
                      className={isActive && item.label === 'Favorites' ? 'fill-primary' : ''}
                    />
                  </div>
                  <span className="text-[11px] mt-0.5 tracking-tight">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
