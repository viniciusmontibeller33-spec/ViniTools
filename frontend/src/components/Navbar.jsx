import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Menu, LogOut, User as UserIcon } from 'lucide-react';

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);

  return (
    <header className="h-16 bg-erp-bg-secondary border-b border-slate-700/50 flex items-center justify-between px-6 flex-shrink-0">
      <button 
        onClick={toggleSidebar}
        className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg hover:bg-slate-800 transition-colors"
      >
        <Menu size={24} />
      </button>

      <div className="flex items-center gap-6">
        {user && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-erp-accent font-bold">
              <UserIcon size={16} />
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-erp-text-primary">{user.nombre}</p>
              <p className="text-xs text-erp-text-muted">@{user.username} • {user.nombre_rol}</p>
            </div>
          </div>
        )}

        <button
          onClick={logout}
          title="Cerrar sesión"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 font-medium text-sm transition-all duration-200"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
