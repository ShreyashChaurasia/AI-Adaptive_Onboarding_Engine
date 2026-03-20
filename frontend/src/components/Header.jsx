import React from 'react';
import { Bell, Settings, User } from 'lucide-react';

export default function Header({ candidateName, roleTitle }) {
  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 lg:px-8 shrink-0">
      {/* Left — Nav links */}
      <nav className="flex items-center gap-8">
        <a href="#" className="text-sm font-semibold text-gray-900 hover:text-brand-600 transition-colors">
          Projects
        </a>
        <a href="#" className="text-sm font-medium text-gray-500 hover:text-brand-600 transition-colors">
          Analytics
        </a>
        <a href="#" className="text-sm font-medium text-gray-500 hover:text-brand-600 transition-colors">
          Archive
        </a>
      </nav>

      {/* Center — Context info */}
      {(candidateName || roleTitle) && (
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-400">
          {candidateName && (
            <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
              {candidateName}
            </span>
          )}
          {roleTitle && (
            <>
              <span>→</span>
              <span className="bg-brand-50 text-brand-700 px-2.5 py-1 rounded-full font-medium">
                {roleTitle}
              </span>
            </>
          )}
        </div>
      )}

      {/* Right — Actions */}
      <div className="flex items-center gap-3">
        <button className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
          <Bell size={18} />
        </button>
        <button className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
          <Settings size={18} />
        </button>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-accent-purple flex items-center justify-center ml-1">
          <User size={16} className="text-white" />
        </div>
      </div>
    </header>
  );
}
