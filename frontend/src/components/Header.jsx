import React from 'react';
import { Menu, Activity } from 'lucide-react';

const Header = ({ onMenuClick }) => {
  return (
    <header className="w-full py-6 px-4 md:px-8 glass flex justify-between items-center sticky top-0 z-50 rounded-b-2xl mb-8">
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700/50 transition-colors mr-2"
          aria-label="Open Menu"
        >
          <Menu size={24} />
        </button>
        <div className="p-2 bg-brand rounded-lg text-white">
          <Activity size={24} />
        </div>
        <h1 className="text-xl md:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500">
          IP Address - Intelligence
        </h1>
      </div>
    </header>
  );
};

export default Header;
