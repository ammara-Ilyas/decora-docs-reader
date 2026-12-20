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
      className="app-navigation fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-blue-900/10 pb-safe shadow-float transition-all"
      aria-label="Main navigation"
    >
      <div className="app-navigation-items grid grid-cols-5 items-center h-[62px] max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `app-navigation-link flex flex-col items-center justify-center min-w-0 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'text-blue-700 font-bold'
                    : 'text-slate-400 hover:text-slate-600 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`app-navigation-pill flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                      isActive ? 'text-white' : 'bg-transparent'
                    }`}
                  >
                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.4 : 2}
                      className={isActive && item.label === 'Favorites' ? 'fill-current' : ''}
                    />
                  </div>
                  <span className="app-navigation-label text-[10.5px] leading-tight mt-0.5 tracking-tight truncate max-w-full">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
