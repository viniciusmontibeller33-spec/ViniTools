import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import {
  Boxes,
  Search,
  ArrowUpDown,
  AlertTriangle,
  History,
  Calendar,
  Filter,
  CheckCircle,
  Eye,
  X
} from 'lucide-react';

const Inventory = () => {
  const [activeTab, setActiveTab] = useState('stock'); // 'stock' or 'kardex'
  const [stockList, setStockList] = useState([]);
  const [bajoStockList, setBajoStockList] = useState([]);
  const [kardexList, setKardexList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters for stock tab
  const [stockSearch, setStockSearch] = useState('');
  const [stockFilterType, setStockFilterType] = useState('all'); // 'all', 'low', 'critical', 'normal'

  // Filters for kardex tab
  const [selectedKardexProduct, setSelectedKardexProduct] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Individual product Kardex modal
  const [showProductKardexModal, setShowProductKardexModal] = useState(false);
  const [modalProduct, setModalProduct] = useState(null);
  const [modalKardexList, setModalKardexList] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3500);
  };

  const loadStockData = async () => {
    try {
      setLoading(true);
      const [stockRes, bajoRes] = await Promise.all([
        api.get('/inventario/stock'),
        api.get('/inventario/bajo-stock')
      ]);

      if (stockRes.data.success) setStockList(stockRes.data.data);
      if (bajoRes.data.success) setBajoStockList(bajoRes.data.data);
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar datos del inventario.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadKardexData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedKardexProduct) params.id_producto = selectedKardexProduct;
      if (startDate) params.fecha_inicio = startDate;
      if (endDate) params.fecha_fin = endDate;

      const res = await api.get('/inventario/kardex', { params });
      if (res.data.success) {
        setKardexList(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar historial del Kardex.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'stock') {
      loadStockData();
    } else {
      loadKardexData();
    }
  }, [activeTab]);

  const handleKardexFilterSubmit = (e) => {
    e.preventDefault();
    loadKardexData();
  };

  const clearKardexFilters = () => {
    setSelectedKardexProduct('');
    setStartDate('');
    setEndDate('');
    // Trigger load with empty params
    setLoading(true);
    api.get('/inventario/kardex')
      .then(res => {
        if (res.data.success) setKardexList(res.data.data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const openProductKardexModal = async (product) => {
    setModalProduct(product);
    setShowProductKardexModal(true);
    setModalLoading(true);
    try {
      const res = await api.get('/inventario/kardex', {
        params: { id_producto: product.id_producto }
      });
      if (res.data.success) {
        setModalKardexList(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al obtener movimientos del producto.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Stock calculations
  const totalSKUs = stockList.length;
  const criticalStockCount = stockList.filter(p => p.stock < 5).length;
  const lowStockCount = stockList.filter(p => p.stock >= 5 && p.stock < 10).length;
  const totalStockUnits = stockList.reduce((acc, p) => acc + parseInt(p.stock || 0), 0);

  // Stock Filtering
  const filteredStock = stockList.filter(p => {
    const matchSearch = p.nombre.toLowerCase().includes(stockSearch.toLowerCase()) ||
                        p.nombre_categoria.toLowerCase().includes(stockSearch.toLowerCase()) ||
                        String(p.id_producto).includes(stockSearch);
    
    let matchType = true;
    if (stockFilterType === 'critical') {
      matchType = p.stock < 5;
    } else if (stockFilterType === 'low') {
      matchType = p.stock >= 5 && p.stock < 10;
    } else if (stockFilterType === 'normal') {
      matchType = p.stock >= 10;
    }

    return matchSearch && matchType;
  });

  const getStockLevelBadge = (stock) => {
    if (stock < 5) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
          <AlertTriangle size={12} className="mr-1" /> Crítico (&lt;5)
        </span>
      );
    } else if (stock < 10) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <AlertTriangle size={12} className="mr-1" /> Bajo (&lt;10)
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-500/10 text-green-400 border border-green-500/20">
          <CheckCircle size={12} className="mr-1" /> Óptimo
        </span>
      );
    }
  };

  const getMovementTypeBadge = (tipo) => {
    const styles = {
      'Entrada (Compra)': 'bg-green-500/10 text-green-400 border-green-500/20',
      'Entrada (Anulación)': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      'Salida (Venta)': 'bg-red-500/10 text-red-400 border-red-500/20',
      'Ajuste Manual': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[tipo] || 'bg-slate-700 text-slate-400'}`}>
        {tipo}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 animate-bounce ${
          notification.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-200' : 'bg-red-500/10 border-red-500/20 text-red-200'
        }`}>
          {notification.type === 'success' ? <CheckCircle size={18} /> : <X size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-erp-text-primary flex items-center gap-2">
            <Boxes className="text-erp-accent" size={24} /> Control de Inventario
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Monitorea niveles de stock actual y audita los movimientos físicos (Kardex)</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-900 border border-slate-700 rounded-xl p-1 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('stock')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'stock'
                ? 'bg-erp-accent text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Boxes size={16} /> Stock Actual
          </button>
          <button
            onClick={() => setActiveTab('kardex')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'kardex'
                ? 'bg-erp-accent text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History size={16} /> Historial Kardex
          </button>
        </div>
      </div>

      {/* KPI Cards (Only show in Stock tab) */}
      {activeTab === 'stock' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total SKUs</span>
            <span className="text-3xl font-extrabold text-erp-text-primary mt-2">{totalSKUs}</span>
            <span className="text-[10px] text-slate-500 mt-1">Productos activos catalogados</span>
          </div>
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Stock Crítico</span>
            <span className="text-3xl font-extrabold text-red-500 mt-2">{criticalStockCount}</span>
            <span className="text-[10px] text-red-400/70 mt-1">Tienen menos de 5 unidades</span>
          </div>
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Stock Bajo</span>
            <span className="text-3xl font-extrabold text-amber-500 mt-2">{lowStockCount}</span>
            <span className="text-[10px] text-amber-400/70 mt-1">Tienen entre 5 y 9 unidades</span>
          </div>
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Unidades Totales</span>
            <span className="text-3xl font-extrabold text-erp-accent mt-2">{totalStockUnits}</span>
            <span className="text-[10px] text-slate-500 mt-1">Suma total del stock físico</span>
          </div>
        </div>
      )}

      {/* STOCK VIEW */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          {/* Stock Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
            <div className="relative sm:col-span-2">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500"><Search size={18} /></span>
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Buscar por código, nombre o categoría de producto..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all text-sm"
              />
            </div>
            <div>
              <select
                value={stockFilterType}
                onChange={(e) => setStockFilterType(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
              >
                <option value="all">Todos los niveles de Stock</option>
                <option value="critical">Crítico (&lt; 5 unidades)</option>
                <option value="low">Bajo (&lt; 10 unidades)</option>
                <option value="normal">Óptimo (10+ unidades)</option>
              </select>
            </div>
          </div>

          {/* Stock Table */}
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                <div className="w-8 h-8 border-4 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm">Cargando catálogo de inventario...</p>
              </div>
            ) : filteredStock.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Boxes className="mx-auto text-slate-600 mb-3" size={40} />
                <p className="text-sm font-medium">No se encontraron productos que coincidan con la búsqueda.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">Código</th>
                      <th className="px-6 py-4">Producto</th>
                      <th className="px-6 py-4">Categoría</th>
                      <th className="px-6 py-4 text-right">Precio Costo</th>
                      <th className="px-6 py-4 text-right">Precio Venta</th>
                      <th className="px-6 py-4 text-center">Existencias</th>
                      <th className="px-6 py-4">Estado Stock</th>
                      <th className="px-6 py-4 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/30 text-sm text-slate-200">
                    {filteredStock.map((prod) => (
                      <tr key={prod.id_producto} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs text-erp-text-muted">#{prod.id_producto}</td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-erp-text-primary">{prod.nombre}</div>
                          {prod.descripcion && <div className="text-xs text-slate-500 font-normal line-clamp-1">{prod.descripcion}</div>}
                        </td>
                        <td className="px-6 py-4 text-slate-300">{prod.nombre_categoria}</td>
                        <td className="px-6 py-4 text-right font-mono text-slate-300">${parseFloat(prod.precio_compra).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-erp-accent">${parseFloat(prod.precio_venta).toFixed(2)}</td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-slate-100">{prod.stock}</td>
                        <td className="px-6 py-4">{getStockLevelBadge(prod.stock)}</td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => openProductKardexModal(prod)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white text-xs font-semibold rounded-lg border border-slate-700 transition-colors cursor-pointer"
                          >
                            <History size={12} /> Kardex
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* KARDEX HISTORICAL VIEW */}
      {activeTab === 'kardex' && (
        <div className="space-y-4">
          {/* General Kardex Filters */}
          <form onSubmit={handleKardexFilterSubmit} className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-700/30 pb-3 text-sm font-semibold text-slate-300">
              <Filter size={16} className="text-erp-accent" /> Filtrar Movimientos del Kardex
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Producto</label>
                <select
                  value={selectedKardexProduct}
                  onChange={(e) => setSelectedKardexProduct(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                >
                  <option value="">-- Todos los Productos --</option>
                  {stockList.map(p => (
                    <option key={p.id_producto} value={p.id_producto}>{p.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Fecha Inicio</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Calendar size={14} /></span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">Fecha Fin</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500"><Calendar size={14} /></span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-erp-accent hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-lg text-xs transition-colors cursor-pointer"
                >
                  Filtrar
                </button>
                <button
                  type="button"
                  onClick={clearKardexFilters}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2 px-3 rounded-lg text-xs border border-slate-700 transition-colors cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            </div>
          </form>

          {/* Kardex List Table */}
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                <div className="w-8 h-8 border-4 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm">Cargando historial de movimientos...</p>
              </div>
            ) : kardexList.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <History className="mx-auto text-slate-600 mb-3" size={40} />
                <p className="text-sm font-medium">No se registraron movimientos con los filtros seleccionados.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                      <th className="px-6 py-4">Fecha/Hora</th>
                      <th className="px-6 py-4">Producto</th>
                      <th className="px-6 py-4">Tipo Movimiento</th>
                      <th className="px-6 py-4 text-center">Cantidad</th>
                      <th className="px-6 py-4 text-center">Stock Anterior</th>
                      <th className="px-6 py-4 text-center">Stock Nuevo</th>
                      <th className="px-6 py-4">Operador</th>
                      <th className="px-6 py-4">Observación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/30 text-sm text-slate-200">
                    {kardexList.map((mov) => (
                      <tr key={mov.id_movimiento} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4 text-xs text-slate-300">
                          {new Date(mov.fecha_hora).toLocaleString('es-ES', {
                            year: 'numeric', month: '2-digit', day: '2-digit',
                            hour: '2-digit', minute: '2-digit', second: '2-digit'
                          })}
                        </td>
                        <td className="px-6 py-4 font-medium text-erp-text-primary">{mov.nombre_producto}</td>
                        <td className="px-6 py-4">{getMovementTypeBadge(mov.tipo_movimiento)}</td>
                        <td className={`px-6 py-4 text-center font-mono font-bold ${
                          mov.tipo_movimiento.startsWith('Salida') ? 'text-red-400' : 'text-green-400'
                        }`}>
                          {mov.tipo_movimiento.startsWith('Salida') ? '-' : '+'}{mov.cantidad}
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-slate-400">{mov.stock_anterior}</td>
                        <td className="px-6 py-4 text-center font-mono text-slate-100 font-semibold">{mov.stock_nuevo}</td>
                        <td className="px-6 py-4 text-xs text-slate-300">@{mov.operador || 'sistema'}</td>
                        <td className="px-6 py-4 text-xs text-slate-400 max-w-xs truncate" title={mov.observacion}>
                          {mov.observacion}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Individual Product Kardex Modal */}
      {showProductKardexModal && modalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-erp-bg-secondary border border-slate-700 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col my-8">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-700/50 bg-slate-800/60">
              <h3 className="font-bold text-erp-text-primary text-lg flex items-center gap-2">
                <History className="text-erp-accent" size={20} /> Kardex de Artículo: {modalProduct.nombre}
              </h3>
              <button 
                onClick={() => { setShowProductKardexModal(false); setModalKardexList([]); setModalProduct(null); }}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 overflow-y-auto max-h-[70vh]">
              {/* Product Info Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/40 p-4 border border-slate-700/30 rounded-xl text-sm">
                <div>
                  <span className="text-slate-400 block text-xs">Categoría</span>
                  <span className="font-semibold text-erp-text-primary mt-1 block">{modalProduct.nombre_categoria}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">Precio Venta (Actual)</span>
                  <span className="font-semibold text-erp-accent mt-1 block">${parseFloat(modalProduct.precio_venta).toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">Existencias en Físico</span>
                  <span className="font-bold text-slate-100 mt-1 block flex items-center gap-2">
                    {modalProduct.stock} {getStockLevelBadge(modalProduct.stock)}
                  </span>
                </div>
              </div>

              {/* Modal Table */}
              <div>
                <h4 className="text-sm font-semibold text-slate-300 mb-3">Historial de Entradas y Salidas</h4>
                <div className="border border-slate-700/50 rounded-xl overflow-hidden bg-slate-900/20">
                  {modalLoading ? (
                    <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
                      <div className="w-5 h-5 border-2 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs">Cargando movimientos...</p>
                    </div>
                  ) : modalKardexList.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-xs">
                      Este producto no registra ningún movimiento físico en el Kardex.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-800/40 text-slate-400 font-semibold border-b border-slate-700/40">
                          <th className="px-4 py-3">Fecha/Hora</th>
                          <th className="px-4 py-3">Tipo</th>
                          <th className="px-4 py-3 text-center">Cant.</th>
                          <th className="px-4 py-3 text-center">S. Anterior</th>
                          <th className="px-4 py-3 text-center">S. Nuevo</th>
                          <th className="px-4 py-3">Operador</th>
                          <th className="px-4 py-3">Observación</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/20 text-slate-300">
                        {modalKardexList.map((mov) => (
                          <tr key={mov.id_movimiento}>
                            <td className="px-4 py-3 font-mono text-slate-400">
                              {new Date(mov.fecha_hora).toLocaleString('es-ES', {
                                year: 'numeric', month: '2-digit', day: '2-digit',
                                hour: '2-digit', minute: '2-digit'
                              })}
                            </td>
                            <td className="px-4 py-3">{getMovementTypeBadge(mov.tipo_movimiento)}</td>
                            <td className={`px-4 py-3 text-center font-mono font-bold ${
                              mov.tipo_movimiento.startsWith('Salida') ? 'text-red-400' : 'text-green-400'
                            }`}>
                              {mov.tipo_movimiento.startsWith('Salida') ? '-' : '+'}{mov.cantidad}
                            </td>
                            <td className="px-4 py-3 text-center font-mono text-slate-500">{mov.stock_anterior}</td>
                            <td className="px-4 py-3 text-center font-mono text-slate-200 font-semibold">{mov.stock_nuevo}</td>
                            <td className="px-4 py-3 text-slate-300">@{mov.operador || 'sistema'}</td>
                            <td className="px-4 py-3 text-slate-400 truncate max-w-[180px]" title={mov.observacion}>
                              {mov.observacion}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-800/40 border-t border-slate-700/50 flex justify-end">
              <button
                onClick={() => { setShowProductKardexModal(false); setModalKardexList([]); setModalProduct(null); }}
                className="bg-slate-700 hover:bg-slate-600 text-erp-text-primary px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer"
              >
                Cerrar Kardex
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
