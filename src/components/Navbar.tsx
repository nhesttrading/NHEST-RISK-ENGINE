import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut, User } from 'firebase/auth';
import { auth } from '../firebase';
import { Activity, User as UserIcon, LogOut } from 'lucide-react';

interface NavbarProps {
  user: User;
}

export default function Navbar({ user }: NavbarProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      navigate('/login');
    }
  };

  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link to="/" className="flex items-center text-emerald-500 font-bold text-xl gap-2">
              <Activity className="h-6 w-6" />
              <span>BrokerAPI</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-400 hidden sm:block">{user.email}</span>
            <Link to="/profile" className="text-zinc-300 hover:text-white p-2 rounded-md transition-colors">
              <UserIcon className="h-5 w-5" />
            </Link>
            <button
              onClick={handleLogout}
              className="text-zinc-300 hover:text-red-400 p-2 rounded-md transition-colors"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
