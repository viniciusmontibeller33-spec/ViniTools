import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  Users, 
  Truck, 
  ShoppingCart, 
  FileText, 
  Warehouse,
  History
} from 'lucide-react';

const Sidebar = ({ isOpen }) => {
  const { user } = useContext(AuthContext);

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/',
      icon: LayoutDashboard,
      roles: ['Administrador', 'Cajero', 'Almacenista']
    },
    {
      name: 'Productos',
      path: '/productos',
      icon: Package,
      roles: ['Administrador', 'Almacenista']
    },
    {
      name: 'Clientes',
      path: '/clientes',
      icon: Users,
      roles: ['Administrador', 'Cajero']
    },
    {
      name: 'Proveedores',
      path: '/proveedores',
      icon: Truck,
      roles: ['Administrador', 'Almacenista']
    },
    {
      name: 'Punto de Venta (POS)',
      path: '/pos',
      icon: ShoppingCart,
      roles: ['Administrador', 'Cajero']
    },
    {
      name: 'Historial Ventas',
      path: '/ventas',
      icon: History,
      roles: ['Administrador', 'Cajero']
    },
    {
      name: 'Compras / Abasto',
      path: '/compras',
      icon: ShoppingBag,
      roles: ['Administrador', 'Almacenista']
    },
    {
      name: 'Kardex / Inventario',
      path: '/inventario',
      icon: Warehouse,
      roles: ['Administrador', 'Almacenista']
    },
    {
      name: 'Reportes',
      path: '/reportes',
      icon: FileText,
      roles: ['Administrador']
    }
  ];

  const filteredItems = menuItems.filter(item => 
    user && item.roles.includes(user.nombre_rol)
  );

  return (
    <aside 
      className={`bg-erp-bg-secondary border-r border-slate-700/50 flex flex-col transition-all duration-300 ${
        isOpen ? 'w-64' : 'w-0 md:w-20'
      } overflow-hidden`}
    >
      <div className="h-16 flex items-center px-6 border-b border-slate-700/50 flex-shrink-0 bg-slate-900/40">
        <span className="text-xl font-bold tracking-wider text-erp-accent flex items-center gap-2">
          🛠️ <span className={`${!isOpen && 'hidden md:hidden'} transition-opacity`}>ViniTools ERP</span>
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-erp-accent text-white shadow-lg shadow-erp-accent/20'
                    : 'text-erp-text-muted hover:bg-slate-800 hover:text-erp-text-primary'
                }`
              }
            >
              <Icon size={20} className="flex-shrink-0" />
              <span className={`${!isOpen && 'md:hidden'} transition-all duration-200 truncate`}>
                {item.name}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {user && isOpen && (
        <div className="p-4 border-t border-slate-700/50 bg-slate-900/20 text-xs text-center text-erp-text-muted">
          Rol: <span className="font-semibold text-erp-accent">{user.nombre_rol}</span>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
