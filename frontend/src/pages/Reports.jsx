import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import {
  FileBarChart2,
  Calendar,
  Search,
  Download,
  DollarSign,
  TrendingUp,
  ShoppingBag,
  Users,
  Grid,
  TrendingDown,
  RefreshCw,
  Filter
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('ventas'); // 'ventas', 'compras', 'clientes', 'productos', 'inventario'
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [resumen, setResumen] = useState(null);

  // Common Filters
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  // Specific Filters
  const [filterText, setFilterText] = useState(''); // client search, supplier search, category search
  const [metodoPago, setMetodoPago] = useState(''); // payment method (ventas)
  const [tipoMovimiento, setTipoMovimiento] = useState(''); // movement type (inventario)

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3500);
  };

  const fetchReport = async (tab = activeTab) => {
    setLoading(true);
    try {
      let endpoint = `/reportes/${tab}`;
      const params = {};

      if (fechaInicio) params.fecha_inicio = fechaInicio;
      if (fechaFin) params.fecha_fin = fechaFin;

      if (tab === 'ventas') {
        if (filterText) params.cliente = filterText;
        if (metodoPago) params.metodo_pago = metodoPago;
      } else if (tab === 'compras') {
        if (filterText) params.proveedor = filterText;
      } else if (tab === 'clientes') {
        if (filterText) params.cliente = filterText;
      } else if (tab === 'productos') {
        if (filterText) params.categoria = filterText;
      } else if (tab === 'inventario') {
        if (filterText) params.categoria = filterText;
        if (tipoMovimiento) params.tipo_movimiento = tipoMovimiento;
      }

      const res = await api.get(endpoint, { params });
      if (res.data.success) {
        setReportData(res.data.data || []);
        setResumen(res.data.resumen || null);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al generar el reporte.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Reset specific filters on tab change
    setFilterText('');
    setMetodoPago('');
    setTipoMovimiento('');
    fetchReport(activeTab);
  }, [activeTab]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const clearFilters = () => {
    setFechaInicio('');
    setFechaFin('');
    setFilterText('');
    setMetodoPago('');
    setTipoMovimiento('');
    // Trigger fetch with cleared filters
    setLoading(true);
    api.get(`/reportes/${activeTab}`)
      .then(res => {
        if (res.data.success) {
          setReportData(res.data.data || []);
          setResumen(res.data.resumen || null);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  // CSV Export Utility
  const handleExportCSV = () => {
    if (reportData.length === 0) {
      triggerNotification('No hay datos para exportar.', 'error');
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    let headers = [];
    let keys = [];

    if (activeTab === 'ventas') {
      headers = ['ID Venta', 'Fecha/Hora', 'Cliente', 'NIT Cliente', 'Vendedor', 'Subtotal', 'Impuesto', 'Descuento', 'Total', 'Método Pago', 'Unidades'];
      keys = ['id_venta', 'fecha_hora', 'cliente', 'nit_cliente', 'vendedor', 'subtotal', 'impuesto', 'descuento', 'total', 'metodo_pago', 'total_unidades'];
    } else if (activeTab === 'compras') {
      headers = ['ID Compra', 'Fecha Orden', 'Proveedor', 'NIT Proveedor', 'Operador', 'Total', 'Estado', 'Unidades Recibidas'];
      keys = ['id_compra', 'fecha_orden', 'proveedor', 'nit_proveedor', 'operador', 'total_orden', 'estado', 'total_unidades_recibidas'];
    } else if (activeTab === 'clientes') {
      headers = ['ID Cliente', 'Cliente', 'NIT', 'Teléfono', 'Correo', 'Compras Totales', 'Total Gastado', 'Última Compra'];
      keys = ['id_cliente', 'cliente', 'nit', 'telefono', 'correo', 'total_compras', 'total_gastado', 'ultima_compra'];
    } else if (activeTab === 'productos') {
      headers = ['ID Producto', 'Producto', 'Categoría', 'Costo Unitario', 'Precio Venta', 'Stock Actual', 'Unidades Vendidas', 'Ingresos Generados', 'Apariciones en Venta'];
      keys = ['id_producto', 'producto', 'categoria', 'precio_compra', 'precio_venta', 'stock_actual', 'unidades_vendidas', 'ingresos_generados', 'apariciones_en_ventas'];
    } else if (activeTab === 'inventario') {
      headers = ['ID Movimiento', 'Fecha/Hora', 'Tipo Movimiento', 'Cantidad', 'Stock Anterior', 'Stock Nuevo', 'Producto', 'Categoría', 'Operador', 'Observación'];
      keys = ['id_movimiento', 'fecha_hora', 'tipo_movimiento', 'cantidad', 'stock_anterior', 'stock_nuevo', 'producto', 'categoria', 'operador', 'observacion'];
    }

    csvContent += headers.join(';') + '\n';

    reportData.forEach(row => {
      const values = keys.map(key => {
        let val = row[key];
        if (val === null || val === undefined) return '';
        if (key.includes('fecha')) {
          val = new Date(val).toLocaleString('es-ES');
        }
        // Escape semicolons and new lines
        const escaped = ('' + val).replace(/"/g, '""').replace(/;/g, ',');
        return `"${escaped}"`;
      });
      csvContent += values.join(';') + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Reporte_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerNotification('Reporte exportado exitosamente a CSV.');
  };

  // Recharts Data Aggregator (Ventas / Compras)
  const getChartData = () => {
    const groups = {};
    const dateKey = activeTab === 'ventas' ? 'fecha_hora' : 'fecha_orden';
    const sumKey = activeTab === 'ventas' ? 'total' : 'total_orden';

    reportData.forEach(item => {
      if (!item[dateKey]) return;
      const dateStr = new Date(item[dateKey]).toLocaleDateString('es-ES', { month: '2-digit', day: '2-digit' });
      groups[dateStr] = (groups[dateStr] || 0) + parseFloat(item[sumKey] || 0);
    });

    return Object.keys(groups).map(date => ({
      name: date,
      Total: parseFloat(groups[date].toFixed(2))
    })).slice(0, 15).reverse(); // Max 15 points, chronological
  };

  const chartData = (activeTab === 'ventas' || activeTab === 'compras') && reportData.length > 0 ? getChartData() : [];

  return (
    <div className="space-y-6">
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 animate-bounce bg-green-500/10 border-green-500/20 text-green-200`}>
          <span>{notification.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-erp-text-primary flex items-center gap-2">
            <FileBarChart2 className="text-erp-accent" size={24} /> Reportes Gerenciales
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Genera resúmenes operativos, audita tendencias y exporta auditorías en CSV</p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={reportData.length === 0}
          className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold px-4 py-2.5 rounded-xl transition-all text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={18} /> Exportar CSV
        </button>
      </div>

      {/* Tab Selector */}
      <div className="flex flex-wrap gap-2 bg-slate-900 border border-slate-700/50 p-1.5 rounded-2xl">
        {[
          { id: 'ventas', label: 'Ventas', icon: TrendingUp },
          { id: 'compras', label: 'Compras', icon: ShoppingBag },
          { id: 'clientes', label: 'Clientes', icon: Users },
          { id: 'productos', label: 'Productos Top', icon: Grid },
          { id: 'inventario', label: 'Inventario/Kardex', icon: RefreshCw }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-erp-accent text-white shadow-lg shadow-orange-500/10'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Report Filters Form */}
      <form onSubmit={handleFilterSubmit} className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex items-center gap-2 border-b border-slate-700/30 pb-3 text-xs sm:text-sm font-semibold text-slate-300">
          <Filter size={16} className="text-erp-accent" /> Configurar Filtros del Reporte
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 font-medium">Fecha de Inicio</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Calendar size={14} /></span>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5 font-medium">Fecha de Fin</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Calendar size={14} /></span>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
              />
            </div>
          </div>

          {/* Dynamic text filter based on active tab */}
          {activeTab !== 'inventario' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                {activeTab === 'ventas' && 'Nombre Cliente'}
                {activeTab === 'compras' && 'Nombre Proveedor'}
                {activeTab === 'clientes' && 'Nombre Cliente'}
                {activeTab === 'productos' && 'Categoría'}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Search size={14} /></span>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={
                    activeTab === 'productos' ? 'Filtrar por categoría...' : 'Buscar...'
                  }
                  className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                />
              </div>
            </div>
          )}

          {activeTab === 'inventario' && (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium font-semibold">Categoría</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Search size={14} /></span>
                  <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filtrar por categoría..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Tipo Movimiento</label>
                <select
                  value={tipoMovimiento}
                  onChange={(e) => setTipoMovimiento(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                >
                  <option value="">Todos los movimientos</option>
                  <option value="Entrada (Compra)">Entrada (Compra)</option>
                  <option value="Entrada (Anulación)">Entrada (Anulación)</option>
                  <option value="Salida (Venta)">Salida (Venta)</option>
                  <option value="Ajuste Manual">Ajuste Manual</option>
                </select>
              </div>
            </>
          )}

          {activeTab === 'ventas' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">Método de Pago</label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
              >
                <option value="">Todos los métodos</option>
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-end gap-2 sm:col-span-2 md:col-span-4 lg:col-span-1">
            <button
              type="submit"
              className="flex-1 bg-erp-accent hover:bg-orange-600 text-white font-semibold py-2 px-4 rounded-lg text-xs transition-colors cursor-pointer"
            >
              Generar Reporte
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2 px-3 rounded-lg text-xs border border-slate-700 transition-colors cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>
      </form>

      {/* Summary KPIs (dynamic cards based on report type) */}
      {resumen && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {activeTab === 'ventas' && (
            <>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Ventas</span>
                <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{resumen.total_ventas}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Ingresos</span>
                <span className="text-3xl font-extrabold text-erp-accent mt-2">
                  ${parseFloat(resumen.total_ingresos || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Descuentos</span>
                <span className="text-3xl font-extrabold text-red-400 mt-2">
                  ${parseFloat(resumen.total_descuentos || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Impuestos</span>
                <span className="text-3xl font-extrabold text-slate-300 mt-2">
                  ${parseFloat(resumen.total_impuestos || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </>
          )}

          {activeTab === 'compras' && (
            <>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between col-span-2">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Órdenes Compra</span>
                <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{resumen.total_compras}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between col-span-2">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Inversión Total Abastecimiento</span>
                <span className="text-3xl font-extrabold text-erp-accent mt-2">
                  ${parseFloat(resumen.total_invertido || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </>
          )}

          {activeTab === 'clientes' && (
            <>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Clientes</span>
                <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{resumen.total_clientes}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Clientes Activos</span>
                <span className="text-3xl font-extrabold text-green-400 mt-2">{resumen.clientes_con_compras}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between col-span-2">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Recaudación por Clientes</span>
                <span className="text-3xl font-extrabold text-erp-accent mt-2">
                  ${parseFloat(resumen.total_ingresos_clientes || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </>
          )}

          {activeTab === 'productos' && (
            <>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Productos Analizados</span>
                <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{resumen.total_productos}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Unidades Vendidas</span>
                <span className="text-3xl font-extrabold text-green-400 mt-2">{resumen.total_unidades_vendidas}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between col-span-2">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Ingreso Generado Acumulado</span>
                <span className="text-3xl font-extrabold text-erp-accent mt-2">
                  ${parseFloat(resumen.total_ingresos || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </>
          )}

          {activeTab === 'inventario' && (
            <>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between col-span-2">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Movimientos de Inventario</span>
                <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{resumen.total_movimientos}</span>
              </div>
              <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg col-span-2 text-xs space-y-1">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-2">Resumen de Unidades por Tipo</span>
                {Object.keys(resumen.por_tipo || {}).map(type => (
                  <div key={type} className="flex justify-between border-b border-slate-700/30 pb-0.5">
                    <span className="text-slate-300 font-medium">{type}:</span>
                    <span className="font-mono text-slate-100 font-bold">
                      {resumen.por_tipo[type].total_unidades} u. ({resumen.por_tipo[type].count} mov.)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Chart Block (only for Ventas and Compras trend) */}
      {chartData.length > 0 && (
        <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-1.5">
            <TrendingUp size={16} className="text-erp-accent" /> Tendencia de ingresos ({activeTab === 'ventas' ? 'Ventas' : 'Compras'})
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChartComponent data={chartData} />
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Main Results Table */}
      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
            <div className="w-8 h-8 border-4 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium">Generando reporte dinámico...</p>
          </div>
        ) : reportData.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <FileBarChart2 className="mx-auto text-slate-600 mb-3" size={40} />
            <p className="text-sm font-medium">No hay registros con los filtros definidos.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {activeTab === 'ventas' && (
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Fecha/Hora</th>
                    <th className="px-6 py-4">Cliente</th>
                    <th className="px-6 py-4">Vendedor</th>
                    <th className="px-6 py-4 text-right">Subtotal</th>
                    <th className="px-6 py-4 text-right">Impuesto</th>
                    <th className="px-6 py-4 text-right">Descuento</th>
                    <th className="px-6 py-4 text-right">Total</th>
                    <th className="px-6 py-4">Método Pago</th>
                    <th className="px-6 py-4 text-center">Líneas</th>
                    <th className="px-6 py-4 text-center">Unidades</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30 text-slate-200">
                  {reportData.map((row) => (
                    <tr key={row.id_venta} className="hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-erp-text-muted">#{row.id_venta}</td>
                      <td className="px-6 py-4 text-xs">
                        {new Date(row.fecha_hora).toLocaleString('es-ES')}
                      </td>
                      <td className="px-6 py-4 font-medium text-erp-text-primary">
                        {row.cliente}
                        {row.nit_cliente && <span className="block text-[10px] text-slate-500 font-normal">NIT: {row.nit_cliente}</span>}
                      </td>
                      <td className="px-6 py-4 text-slate-300">{row.vendedor}</td>
                      <td className="px-6 py-4 text-right font-mono">${parseFloat(row.subtotal).toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-mono text-slate-400">${parseFloat(row.impuesto).toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-mono text-red-400">${parseFloat(row.descuento).toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-erp-accent">${parseFloat(row.total).toFixed(2)}</td>
                      <td className="px-6 py-4 text-slate-300">{row.metodo_pago}</td>
                      <td className="px-6 py-4 text-center font-mono">{row.total_lineas}</td>
                      <td className="px-6 py-4 text-center font-mono font-semibold">{row.total_unidades}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'compras' && (
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Fecha Orden</th>
                    <th className="px-6 py-4">Fecha Recepción</th>
                    <th className="px-6 py-4">Proveedor</th>
                    <th className="px-6 py-4">Operador</th>
                    <th className="px-6 py-4 text-right">Total</th>
                    <th className="px-6 py-4 text-center">Líneas</th>
                    <th className="px-6 py-4 text-center">Unidades Rec.</th>
                    <th className="px-6 py-4">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30 text-slate-200">
                  {reportData.map((row) => (
                    <tr key={row.id_compra} className="hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-erp-text-muted">#{row.id_compra}</td>
                      <td className="px-6 py-4 text-xs">
                        {new Date(row.fecha_orden).toLocaleString('es-ES')}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {row.fecha_recepcion ? new Date(row.fecha_recepcion).toLocaleString('es-ES') : 'Pendiente'}
                      </td>
                      <td className="px-6 py-4 font-medium text-erp-text-primary">
                        {row.proveedor}
                        <span className="block text-[10px] text-slate-500 font-normal">NIT: {row.nit_proveedor}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-300">{row.operador}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-erp-accent">${parseFloat(row.total_orden).toFixed(2)}</td>
                      <td className="px-6 py-4 text-center font-mono">{row.total_lineas}</td>
                      <td className="px-6 py-4 text-center font-mono">{row.total_unidades_recibidas || 0}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          row.estado === 'Recibido' ? 'bg-green-500/10 text-green-400' : 'bg-orange-500/10 text-orange-400'
                        }`}>
                          {row.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'clientes' && (
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">Cliente</th>
                    <th className="px-6 py-4">NIT</th>
                    <th className="px-6 py-4">Teléfono</th>
                    <th className="px-6 py-4">Correo</th>
                    <th className="px-6 py-4 text-center">Compras Realizadas</th>
                    <th className="px-6 py-4 text-right">Monto Gastado</th>
                    <th className="px-6 py-4">Última Compra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30 text-slate-200">
                  {reportData.map((row) => (
                    <tr key={row.id_cliente} className="hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 font-medium text-erp-text-primary">{row.cliente}</td>
                      <td className="px-6 py-4 font-mono text-xs">{row.nit || 'N/A'}</td>
                      <td className="px-6 py-4 text-slate-300">{row.telefono || 'N/A'}</td>
                      <td className="px-6 py-4 text-slate-300">{row.correo || 'N/A'}</td>
                      <td className="px-6 py-4 text-center font-mono font-semibold">{row.total_compras}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-erp-accent">${parseFloat(row.total_gastado).toFixed(2)}</td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {row.ultima_compra ? new Date(row.ultima_compra).toLocaleString('es-ES') : 'Sin registros'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'productos' && (
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">Producto</th>
                    <th className="px-6 py-4">Categoría</th>
                    <th className="px-6 py-4 text-right">Precio Costo</th>
                    <th className="px-6 py-4 text-right">Precio Venta</th>
                    <th className="px-6 py-4 text-center">Stock Actual</th>
                    <th className="px-6 py-4 text-center">U. Vendidas</th>
                    <th className="px-6 py-4 text-right">Ingresos Generados</th>
                    <th className="px-6 py-4 text-center">Transacciones (Apariciones)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30 text-slate-200">
                  {reportData.map((row) => (
                    <tr key={row.id_producto} className="hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 font-medium text-erp-text-primary">{row.producto}</td>
                      <td className="px-6 py-4 text-slate-300">{row.categoria}</td>
                      <td className="px-6 py-4 text-right font-mono">${parseFloat(row.precio_compra).toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-mono">${parseFloat(row.precio_venta).toFixed(2)}</td>
                      <td className="px-6 py-4 text-center font-mono font-bold text-slate-100">{row.stock_actual}</td>
                      <td className="px-6 py-4 text-center font-mono font-bold text-green-400">{row.unidades_vendidas || 0}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-erp-accent">${parseFloat(row.ingresos_generados || 0).toFixed(2)}</td>
                      <td className="px-6 py-4 text-center font-mono">{row.apariciones_en_ventas || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'inventario' && (
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">Fecha/Hora</th>
                    <th className="px-6 py-4">Producto</th>
                    <th className="px-6 py-4">Categoría</th>
                    <th className="px-6 py-4">Tipo Movimiento</th>
                    <th className="px-6 py-4 text-center">Cant.</th>
                    <th className="px-6 py-4 text-center">Stock Ant.</th>
                    <th className="px-6 py-4 text-center">Stock Nuevo</th>
                    <th className="px-6 py-4">Operador</th>
                    <th className="px-6 py-4">Observación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30 text-slate-200">
                  {reportData.map((row) => (
                    <tr key={row.id_movimiento} className="hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4 text-xs font-mono">
                        {new Date(row.fecha_hora).toLocaleString('es-ES')}
                      </td>
                      <td className="px-6 py-4 font-medium text-erp-text-primary">{row.producto}</td>
                      <td className="px-6 py-4 text-slate-300">{row.categoria}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          row.tipo_movimiento.startsWith('Salida') ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'
                        }`}>
                          {row.tipo_movimiento}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-mono font-bold">{row.cantidad}</td>
                      <td className="px-6 py-4 text-center font-mono text-slate-400">{row.stock_anterior}</td>
                      <td className="px-6 py-4 text-center font-mono text-slate-100 font-semibold">{row.stock_nuevo}</td>
                      <td className="px-6 py-4 text-xs">@{row.operador || 'sistema'}</td>
                      <td className="px-6 py-4 text-xs text-slate-400 max-w-xs truncate" title={row.observacion}>{row.observacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Internal component to render Recharts chart cleanly
const AreaChartComponent = ({ data }) => {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
        <YAxis stroke="#94a3b8" fontSize={11} />
        <Tooltip
          contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', borderRadius: '12px' }}
          labelStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
          itemStyle={{ color: '#f97316' }}
        />
        <Legend />
        <Line type="monotone" dataKey="Total" stroke="#f97316" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ strokeWidth: 2, r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default Reports;
