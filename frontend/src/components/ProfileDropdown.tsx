import React, { useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';

const ProfileDropdown: React.FC<{ displayName: string; compact?: boolean }> = ({ displayName, compact }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    setIsSigningOut(true);
    setLogoutError('');

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Tidak dapat logout.');
      setIsSigningOut(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="profile-menu"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        <span className={`flex items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 ${compact ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-sm'}`}>
          {compact ? displayName.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() : displayName.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden sm:block">
          <span className="block max-w-40 truncate text-xs font-semibold text-slate-700">{displayName}</span>
          {!compact && <span className="block text-[10px] text-slate-400">Akun personal</span>}
        </span>
        <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
      </button>
      {isOpen && (
        <div id="profile-menu" className="absolute right-0 top-full z-30 mt-2 w-48 rounded-lg border border-slate-100 bg-white p-2 shadow-lg">
          <button
            type="button"
            disabled={isSigningOut}
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut size={16} />
            {isSigningOut ? 'Logout...' : 'Logout'}
          </button>
          {logoutError && <p role="alert" className="px-3 py-2 text-xs text-red-600">{logoutError}</p>}
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
