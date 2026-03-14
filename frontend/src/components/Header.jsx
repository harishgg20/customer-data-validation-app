import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, Github, Moon, Sun } from 'lucide-react';

import { useDarkMode } from '../context/DarkModeContext';

const Header = () => {
  const location = useLocation();
  const { isDark, toggleDarkMode } = useDarkMode();
  
  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'History', path: '/history' },
  ];

  return (
    <header className="h-[56px] bg-white dark:bg-slate-900 border-b-0.5 border-borderBeige dark:border-slate-800 flex items-center px-6 sticky top-0 z-50 transition-colors">
      <div className="flex items-center gap-2 mr-10 cursor-pointer" onClick={() => window.location.href = '/'}>
        <Shield className="w-6 h-6 text-primary" />
        <span className="text-primary font-medium text-lg">KYC Risk Analyser</span>
      </div>

      <nav className="flex items-center gap-6 flex-1">
        {navLinks.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className={`text-sm transition-colors ${
              location.pathname === link.path
                ? 'text-primary font-medium'
                : 'text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary'
            }`}
          >
            {link.name}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400">
          <Github className="w-5 h-5" />
        </button>
        <button 
          onClick={toggleDarkMode}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>
    </header>
  );
};

export default Header;
