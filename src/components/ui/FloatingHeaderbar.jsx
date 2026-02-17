import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Separator from '@radix-ui/react-separator';
import { Search, Menu, X, Filter, TrendingUp, Users, MessageSquare } from 'lucide-react';

import NotificationBell from "@/components/notifications/NotificationBell";

const FloatingHeaderBar = ({ onToggleAuthBar, isAuthBarOpen, onToggleNavBar, isNavBarOpen, user }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      console.log('Searching for:', searchQuery);
      // Add your search logic here
    }
  };

  return (
    <div className="relative top-0 z-40 w-full px-4 md:px-8 py-4 transition-all duration-300">
      <div className="max-w-7xl mx-auto">
        <div 
          className={`
            relative backdrop-blur-xl bg-gradient-to-r from-slate-900/90 via-purple-900/20 to-slate-900/90
            border border-purple-500/20 rounded-2xl shadow-2xl
            transition-all duration-300 hover:shadow-purple-500/20
            ${isFocused ? 'ring-2 ring-purple-500/50' : ''}
          `}
        >
          {/* Top glow effect */}
          <div className="absolute -top-px left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-purple-500 to-transparent" />
          
          <div className="flex items-center justify-between gap-4 px-4 md:px-6 py-4">
            {/* Left Nav Toggle - Visible on Mobile/Tablet/Small Laptop */}
            <button
              onClick={onToggleNavBar}
              className={`
                lg:hidden flex items-center justify-center
                w-10 h-10 shrink-0
                bg-slate-800/50 hover:bg-purple-600/20
                border border-white/10 hover:border-purple-500/30
                rounded-xl transition-all duration-300
                ${isNavBarOpen ? 'text-purple-400 bg-purple-600/10' : 'text-slate-400'}
              `}
              aria-label="Toggle navigation"
            >
              <Menu size={20} className={isNavBarOpen ? 'rotate-90' : ''} />
            </button>

            {/* Search Bar with Dropdown Menu */}
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative group">
                {/* ... (keep existing search bar code) ... */}
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-xl blur-lg group-hover:blur-xl transition-all duration-300 opacity-0 group-hover:opacity-100" />
                
                <div className="relative flex items-center">
                  <Search 
                    className="absolute left-4 text-purple-400 transition-colors duration-300 group-hover:text-purple-300 pointer-events-none z-10" 
                    size={20} 
                  />
                  
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                    placeholder="Search..."
                    className="
                      w-full pl-12 pr-12 md:pr-24 py-3 
                      bg-slate-800/50 border border-purple-500/30
                      rounded-xl text-white placeholder-slate-400
                      focus:outline-none focus:border-purple-400 focus:bg-slate-800/70
                      transition-all duration-300
                      hover:border-purple-400/50
                    "
                  />
                  
                  <div className="absolute right-2 flex items-center gap-2">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                      >
                        <X size={18} />
                      </button>
                    )}
                    
                    {/* Filter Dropdown */}
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button
                          type="button"
                          className="hidden md:flex text-slate-400 hover:text-purple-400 transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                          aria-label="Search filters"
                        >
                          <Filter size={18} />
                        </button>
                      </DropdownMenu.Trigger>
                      {/* ... (keep existing dropdown content) ... */}
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content
                          className="
                            min-w-[200px] bg-slate-800 border border-purple-500/30 rounded-xl 
                            shadow-2xl p-2 animate-in fade-in-0 zoom-in-95
                            data-[side=bottom]:slide-in-from-top-2
                            z-50
                          "
                          sideOffset={8}
                        >
                          {/* ... dropdown items ... */}
                          <DropdownMenu.Label className="px-3 py-2 text-xs text-slate-400 uppercase tracking-wider">
                            Search in
                          </DropdownMenu.Label>
                          <DropdownMenu.Item className="flex items-center gap-3 px-3 py-2 text-sm text-white rounded-lg outline-none cursor-pointer hover:bg-purple-600/20 transition-colors">
                            <MessageSquare size={16} className="text-purple-400" />
                            <span>All Posts</span>
                          </DropdownMenu.Item>
                          <DropdownMenu.Item className="flex items-center gap-3 px-3 py-2 text-sm text-white rounded-lg outline-none cursor-pointer hover:bg-purple-600/20 transition-colors">
                            <Users size={16} className="text-purple-400" />
                            <span>Users</span>
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>
                </div>
                {/* ... search suggestions ... */}
              </div>
            </form>

            {/* Notifications */}
            {user && (
              <div className="mr-2">
                <NotificationBell user={user} />
              </div>
            )}

            {/* Right Auth Toggle */}
            <button
              onClick={onToggleAuthBar}
              className="
                relative group flex items-center justify-center
                w-10 h-10 md:w-auto md:h-12 md:px-4 md:min-w-[48px]
                bg-gradient-to-r from-purple-600 to-blue-600
                hover:from-purple-500 hover:to-blue-500
                rounded-xl shadow-lg hover:shadow-purple-500/50
                transition-all duration-300
                hover:scale-105 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-purple-500/50
              "
              aria-label={isAuthBarOpen ? 'Close auth panel' : 'Open auth panel'}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-400 rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
              
              <div className="relative flex items-center gap-2">
                {isAuthBarOpen ? (
                  <X className="text-white transition-transform duration-300 group-hover:rotate-90" size={20} />
                ) : (
                  <Users className="text-white transition-transform duration-300 group-hover:scale-110" size={20} />
                )}
                
                <span className="hidden md:inline text-white font-medium text-sm">
                  {isAuthBarOpen ? 'Close' : 'Profile'}
                </span>
              </div>
            </button>
          </div>
          
          {/* Bottom glow effect */}
          <div className="absolute -bottom-px left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
        </div>
      </div>
    </div>
  );
};

export default FloatingHeaderBar;
