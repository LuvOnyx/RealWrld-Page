import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Separator from '@radix-ui/react-separator';
import { Search, Menu, X, Filter, TrendingUp, Users, MessageSquare } from 'lucide-react';

const FloatingHeaderBar = ({ onToggleAuthBar, isAuthBarOpen }) => {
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
    <div className="sticky top-0 z-40 w-full px-4 md:px-8 py-4 transition-all duration-300">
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
          
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            {/* Search Bar with Dropdown Menu - Left Side */}
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative group">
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
                    placeholder="Search forums, topics, or users..."
                    className="
                      w-full pl-12 pr-24 py-3 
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
                    
                    {/* Filter Dropdown using Radix UI */}
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button
                          type="button"
                          className="text-slate-400 hover:text-purple-400 transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                          aria-label="Search filters"
                        >
                          <Filter size={18} />
                        </button>
                      </DropdownMenu.Trigger>

                      <DropdownMenu.Portal>
                        <DropdownMenu.Content
                          className="
                            min-w-[200px] bg-slate-800 border border-purple-500/30 rounded-xl 
                            shadow-2xl p-2 animate-in fade-in-0 zoom-in-95
                            data-[side=bottom]:slide-in-from-top-2
                          "
                          sideOffset={8}
                        >
                          <DropdownMenu.Label className="px-3 py-2 text-xs text-slate-400 uppercase tracking-wider">
                            Search in
                          </DropdownMenu.Label>
                          
                          <DropdownMenu.Item className="
                            flex items-center gap-3 px-3 py-2 text-sm text-white 
                            rounded-lg outline-none cursor-pointer
                            hover:bg-purple-600/20 focus:bg-purple-600/20
                            transition-colors
                          ">
                            <MessageSquare size={16} className="text-purple-400" />
                            <span>All Posts</span>
                          </DropdownMenu.Item>
                          
                          <DropdownMenu.Item className="
                            flex items-center gap-3 px-3 py-2 text-sm text-white 
                            rounded-lg outline-none cursor-pointer
                            hover:bg-purple-600/20 focus:bg-purple-600/20
                            transition-colors
                          ">
                            <Users size={16} className="text-purple-400" />
                            <span>Users</span>
                          </DropdownMenu.Item>
                          
                          <DropdownMenu.Item className="
                            flex items-center gap-3 px-3 py-2 text-sm text-white 
                            rounded-lg outline-none cursor-pointer
                            hover:bg-purple-600/20 focus:bg-purple-600/20
                            transition-colors
                          ">
                            <TrendingUp size={16} className="text-purple-400" />
                            <span>Trending</span>
                          </DropdownMenu.Item>
                          
                          <Separator.Root className="my-2 h-px bg-purple-500/20" />
                          
                          <DropdownMenu.Item className="
                            px-3 py-2 text-xs text-slate-400 
                            rounded-lg outline-none cursor-pointer
                            hover:bg-purple-600/20 focus:bg-purple-600/20
                            transition-colors
                          ">
                            Advanced Search
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>
                </div>
                
                {/* Search suggestions */}
                {isFocused && searchQuery && (
                  <div className="absolute top-full mt-2 w-full bg-slate-800 border border-purple-500/30 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in-0 slide-in-from-top-2">
                    <div className="p-2">
                      <div className="px-3 py-2 text-xs text-slate-400 uppercase tracking-wider">
                        Quick Results
                      </div>
                      <div className="space-y-1">
                        <button 
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm text-white hover:bg-purple-600/20 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <MessageSquare size={14} className="text-purple-400" />
                          <span className="text-purple-400">Topic:</span> 
                          <span className="truncate">{searchQuery}</span>
                        </button>
                        <button 
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm text-white hover:bg-purple-600/20 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <Users size={14} className="text-purple-400" />
                          <span className="text-purple-400">User:</span> 
                          <span className="truncate">{searchQuery}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* Toggle Button - Right Side */}
            <button
              onClick={onToggleAuthBar}
              className="
                relative group flex items-center justify-center
                min-w-[48px] h-12 px-4
                bg-gradient-to-r from-purple-600 to-blue-600
                hover:from-purple-500 hover:to-blue-500
                rounded-xl shadow-lg hover:shadow-purple-500/50
                transition-all duration-300
                hover:scale-105 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-purple-500/50
              "
              aria-label={isAuthBarOpen ? 'Close auth panel' : 'Open auth panel'}
              aria-expanded={isAuthBarOpen}
            >
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-400 rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
              
              <div className="relative flex items-center gap-2">
                {isAuthBarOpen ? (
                  <X className="text-white transition-transform duration-300 group-hover:rotate-90" size={20} />
                ) : (
                  <Menu className="text-white transition-transform duration-300 group-hover:rotate-180" size={20} />
                )}
                
                <span className="hidden sm:inline text-white font-medium text-sm">
                  {isAuthBarOpen ? 'Close' : 'Menu'}
                </span>
              </div>
              
              {/* Pulse notification when closed */}
              {!isAuthBarOpen && (
                <span className="absolute top-0 right-0 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
                </span>
              )}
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
