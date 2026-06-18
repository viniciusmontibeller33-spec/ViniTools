import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import { 
  Package, 
  Users, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip
} from 'recharts';

const monthNames = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/dashboard/stats');
      if (response.data.success) {
        setStats(response.data.data);
      } else {
        setError(response.data.message || 'Error al cargar estadísticas.');
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError('Error al conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-erp-accent"></div>
        <p className="text-sm text-erp-text-muted">Cargando panel de control...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-center max-w-xl mx-auto my-12">
        <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
        <h3 className="text-lg font-bold text-erp-text-primary">Error de Conexión</h3>
        <p className="text-sm text-erp-text-muted mt-2 mb-6">{error}</p>
        <button 
          onClick={fetchStats}
          className="px-6 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl font-semibold text-sm transition-all duration-200 inline-flex items-center gap-2"
        >
          <RefreshCw size={16} /> Reintentar
        </button>
      </div>
    );
  }

  const kpis = stats?.kpis || {};
  const chartData = (stats?.ventas_mensuales || []).map(item => ({
    name: monthNames[item.mes - 1] || `Mes ${item.mes}`,
    total: parseFloat(item.total || 0)
  }));

  const topProducts = stats?.productos_mas_vendidos || [];
  const recentPurchases = stats?.compras_recientes || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-erp-text-primary">Panel de Control</h1>
          <p className="text-sm text-erp-text-muted mt-1">Resumen general de operaciones de ViniTools ERP</p>
        </div>
        <button 
          onClick={fetchStats}
          className="p-2.5 bg-erp-bg-secondary hover:bg-slate-800 border border-slate-700/50 rounded-xl text-erp-text-muted hover:text-erp-text-primary transition-all duration-200"
          title="Actualizar datos"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-erp-accent">
            <DollarSign size={64} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-erp-text-muted">Ventas de Hoy</p>
          <h3 className="text-2xl font-bold text-erp-text-primary mt-2">
            ${parseFloat(kpis.ventas_hoy || 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
          </h3>
          <span className="text-xs text-green-400 font-medium flex items-center gap-1 mt-2">
            Hoy
          </span>
        </div>

        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-erp-accent">
            <TrendingUp size={64} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-erp-text-muted">Ventas del Mes</p>
          <h3 className="text-2xl font-bold text-erp-text-primary mt-2">
            ${parseFloat(kpis.ventas_mes || 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
          </h3>
          <span className="text-xs text-erp-text-muted mt-2 block">Acumulado mensual</span>
        </div>

        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-erp-accent">
            <Package size={64} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-erp-text-muted">Productos Activos</p>
          <h3 className="text-2xl font-bold text-erp-text-primary mt-2">{kpis.total_productos || 0}</h3>
          <span className="text-xs text-erp-text-muted mt-2 block">En catálogo</span>
        </div>

        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-erp-accent">
            <Users size={64} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-erp-text-muted">Clientes Activos</p>
          <h3 className="text-2xl font-bold text-erp-text-primary mt-2">{kpis.total_clientes || 0}</h3>
          <span className="text-xs text-erp-text-muted mt-2 block">Registrados</span>
        </div>

        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-red-500">
            <AlertTriangle size={64} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-erp-text-muted">Bajo Stock Crítico</p>
          <h3 className="text-2xl font-bold mt-2 text-red-400">
            {kpis.bajo_stock_count || 0}
          </h3>
          <span className="text-xs text-red-400 font-medium flex items-center gap-1 mt-2">
            Stock &lt; 10 unidades
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-6 flex flex-col">
          <div className="mb-6">
            <h3 className="font-bold text-erp-text-primary">Tendencia de Ventas Mensuales</h3>
            <p className="text-xs text-erp-text-muted mt-1">Ingresos acumulados mensuales del año en curso</p>
          </div>
          <div className="h-[320px] w-full flex-1">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e293b', 
                      borderColor: '#475569', 
                      borderRadius: '12px',
                      color: '#f8fafc'
                    }} 
                    formatter={(value) => [`$${value.toFixed(2)}`, 'Vendido']}
                  />
                  <Area type="monotone" dataKey="total" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-erp-text-muted text-sm">
                No hay ventas registradas este año.
              </div>
            )}
          </div>
        </div>

        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-6 flex flex-col">
          <div className="mb-6">
            <h3 className="font-bold text-erp-text-primary">Top 5 Más Vendidos</h3>
            <p className="text-xs text-erp-text-muted mt-1">Productos más demandados por volumen</p>
          </div>
          <div className="flex-1 flex flex-col justify-center">
            {topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.map((p, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-erp-text-primary truncate max-w-[180px]">{p.nombre}</span>
                      <span className="text-erp-accent font-semibold">{p.total_vendido} uds</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2">
                      <div 
                        className="bg-erp-accent h-2 rounded-full" 
                        style={{ 
                          width: `${Math.min(100, (p.total_vendido / (topProducts[0].total_vendido || 1)) * 100)}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-erp-text-muted text-sm">
                No hay transacciones registradas.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-6">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-erp-text-primary">Compras Recientes / Abastecimiento</h3>
            <p className="text-xs text-erp-text-muted mt-1">Últimas órdenes de mercancía para reabastecimiento de almacén</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-xs text-erp-text-muted font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Proveedor</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm text-erp-text-primary">
              {recentPurchases.length > 0 ? (
                recentPurchases.map((compra) => (
                  <tr key={compra.id_compra} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-erp-accent">#{compra.id_compra}</td>
                    <td className="py-3.5 px-4 text-erp-text-muted">
                      {new Date(compra.fecha_orden).toLocaleDateString('es-ES', {
                        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-medium">{compra.nombre_proveedor}</td>
                    <td className="py-3.5 px-4 font-semibold">${parseFloat(compra.total_orden).toFixed(2)}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        compra.estado === 'Recibido' 
                          ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                          : compra.estado === 'Pendiente'
                          ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                          : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                      }`}>
                        {compra.estado}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-erp-text-muted text-sm">
                    No se han registrado órdenes de compra.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
