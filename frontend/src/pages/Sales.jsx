import React, { useState, useEffect, useContext } from 'react';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { 
  History, 
  Search, 
  Eye, 
  XOctagon,
  Check, 
  X,
  ChevronDown
} from 'lucide-react';

const Sales = () => {
  const { user } = useContext(AuthContext);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [saleDetail, setSaleDetail] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3500);
  };

  const fetchSales = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ventas');
      if (res.data.success) setSales(res.data.data);
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar historial de ventas.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSales(); }, []);

  const filteredSales = sales.filter(s => {
    const clientName = s.nombre_cliente || '';
    const matchSearch = clientName.toLowerCase().includes(search.toLowerCase()) ||
                        String(s.id_venta).includes(search);
    const matchStatus = statusFilter === '' || s.estado === statusFilter;
    return matchSearch && matchStatus;
  });

  const openDetailModal = async (sale) => {
    setSelectedSale(sale);
    try {
      const res = await api.get(`/ventas/${sale.id_venta}`);
      if (res.data.success) setSaleDetail(res.data.data);
    } catch (err) {
      console.error(err);
    }
    setShowDetailModal(true);
  };

  const openCancelModal = (sale) => {
    setCancellingId(sale.id_venta);
    setMotivo('');
    setShowCancelModal(true);
  };

  const handleAnular = async (e) => {
    e.preventDefault();
    if (!motivo.trim()) {
      triggerNotification('El motivo de anulación es obligatorio.', 'error');
      return;
    }
    try {
      const res = await api.patch(`/ventas/${cancellingId}/anular`, { motivo_anulacion: motivo });
      if (res.data.success) {
        triggerNotification('Venta anulada. El inventario fue restablecido.');
        setShowCancelModal(false);
        fetchSales();
      } else {
        triggerNotification(res.data.message || 'Error al anular venta.', 'error');
      }
    } catch (err) {
      triggerNotification(err.response?.data?.message || 'Error de comunicación.', 'error');
    }
  };

  const estadoBadge = (estado) => {
    const styles = {
      'Cerrada': 'bg-green-500/10 text-green-400 border-green-500/20',
      'Abierta': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      'Anulada': 'bg-red-500/10 text-red-400 border-red-500/20',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[estado] || 'bg-slate-700 text-slate-400'}`}>
        {estado}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 animate-bounce ${
          notification.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-200' : 'bg-red-500/10 border-red-500/20 text-red-200'
        }`}>
          {notification.type === 'success' ? <Check size={18} /> : <X size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-erp-text-primary flex items-center gap-2">
            <History className="text-erp-accent" size={24} /> Historial de Ventas
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Registro de todas las transacciones del punto de venta</p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
        <div className="relative sm:col-span-2">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500"><Search size={18} /></span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por ID de venta o cliente..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all text-sm"
          />
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
          >
            <option value="">Todos los estados</option>
            <option value="Cerrada">Cerrada</option>
            <option value="Abierta">Abierta</option>
            <option value="Anulada">Anulada</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-xs text-erp-text-muted font-semibold uppercase tracking-wider bg-slate-900/20">
                <th className="py-3 px-6">ID</th>
                <th className="py-3 px-6">Fecha y Hora</th>
                <th className="py-3 px-6">Cliente</th>
                <th className="py-3 px-6">Vendedor</th>
                <th className="py-3 px-6 text-right">Total</th>
                <th className="py-3 px-6">Pago</th>
                <th className="py-3 px-6 text-center">Estado</th>
                <th className="py-3 px-6 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm text-erp-text-primary">
              {loading ? (
                <tr><td colSpan="8" className="py-8 text-center text-erp-text-muted">Cargando ventas...</td></tr>
              ) : filteredSales.length > 0 ? (
                filteredSales.map((s) => (
                  <tr key={s.id_venta} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-6 font-bold text-erp-accent">#{s.id_venta}</td>
                    <td className="py-4 px-6 text-erp-text-muted text-xs">
                      {new Date(s.fecha_hora).toLocaleString('es-ES', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                    </td>
                    <td className="py-4 px-6 font-medium">{s.nombre_cliente}</td>
                    <td className="py-4 px-6 text-erp-text-muted">{s.nombre_vendedor}</td>
                    <td className="py-4 px-6 text-right font-bold">${parseFloat(s.total).toFixed(2)}</td>
                    <td className="py-4 px-6 text-erp-text-muted">{s.metodo_pago}</td>
                    <td className="py-4 px-6 text-center">{estadoBadge(s.estado)}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openDetailModal(s)}
                          className="p-1.5 hover:bg-slate-700 rounded-lg text-erp-text-muted hover:text-erp-text-primary transition-all"
                          title="Ver detalle"
                        >
                          <Eye size={16} />
                        </button>
                        {s.estado !== 'Anulada' && user?.nombre_rol === 'Administrador' && (
                          <button
                            onClick={() => openCancelModal(s)}
                            className="p-1.5 hover:bg-red-500/20 rounded-lg text-erp-text-muted hover:text-red-400 transition-all"
                            title="Anular venta"
                          >
                            <XOctagon size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="8" className="py-8 text-center text-erp-text-muted">No se encontraron ventas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {showDetailModal && saleDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-erp-bg-secondary border border-slate-700/50 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/40 flex-shrink-0">
              <h3 className="font-bold text-erp-text-primary">Detalle de Venta #{saleDetail.id_venta}</h3>
              <button onClick={() => setShowDetailModal(false)} className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg hover:bg-slate-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-erp-text-muted text-xs uppercase font-semibold tracking-wider block mb-1">Cliente</span><p className="font-semibold">{saleDetail.nombre_cliente}</p></div>
                <div><span className="text-erp-text-muted text-xs uppercase font-semibold tracking-wider block mb-1">Vendedor</span><p className="font-semibold">{saleDetail.nombre_usuario}</p></div>
                <div><span className="text-erp-text-muted text-xs uppercase font-semibold tracking-wider block mb-1">Método de Pago</span><p className="font-semibold">{saleDetail.metodo_pago}</p></div>
                <div><span className="text-erp-text-muted text-xs uppercase font-semibold tracking-wider block mb-1">Estado</span>{estadoBadge(saleDetail.estado)}</div>
                {saleDetail.motivo_anulacion && (
                  <div className="col-span-2"><span className="text-red-400 text-xs uppercase font-semibold tracking-wider block mb-1">Motivo Anulación</span><p className="text-red-300 font-medium">{saleDetail.motivo_anulacion}</p></div>
                )}
              </div>

              <div className="border border-slate-700 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-900/40 text-xs text-erp-text-muted uppercase tracking-wider">
                    <tr>
                      <th className="py-2 px-4 text-left">Producto</th>
                      <th className="py-2 px-4 text-center">Cant.</th>
                      <th className="py-2 px-4 text-right">Precio Unit.</th>
                      <th className="py-2 px-4 text-right">Desc. Línea</th>
                      <th className="py-2 px-4 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-erp-text-primary">
                    {(saleDetail.detalles || []).map((d) => (
                      <tr key={d.id_detalle_venta} className="hover:bg-slate-800/30">
                        <td className="py-2.5 px-4">{d.nombre_producto}</td>
                        <td className="py-2.5 px-4 text-center">{d.cantidad}</td>
                        <td className="py-2.5 px-4 text-right">${parseFloat(d.precio_unitario).toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-right text-red-400">-${parseFloat(d.descuento_linea).toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-right font-semibold">${parseFloat(d.subtotal).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-900/40 rounded-xl p-4 text-sm space-y-1.5">
                <div className="flex justify-between text-erp-text-muted"><span>Subtotal:</span><span>${parseFloat(saleDetail.subtotal).toFixed(2)}</span></div>
                <div className="flex justify-between text-erp-text-muted"><span>Impuesto:</span><span>${parseFloat(saleDetail.impuesto).toFixed(2)}</span></div>
                <div className="flex justify-between text-erp-text-muted"><span>Descuento general:</span><span>-${parseFloat(saleDetail.descuento).toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-base text-erp-text-primary border-t border-slate-700 pt-2 mt-1"><span>TOTAL:</span><span className="text-erp-accent">${parseFloat(saleDetail.total).toFixed(2)}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-erp-bg-secondary border border-red-500/20 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-red-500/5">
              <h3 className="font-bold text-red-300">Anular Venta #{cancellingId}</h3>
              <button onClick={() => setShowCancelModal(false)} className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg transition-colors"><X size={18} /></button>
            </div>
            <form onSubmit={handleAnular} className="p-6 space-y-4">
              <p className="text-sm text-erp-text-muted">Al anular esta venta, el stock de los productos será restablecido automáticamente por el sistema.</p>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">Motivo de Anulación *</label>
                <textarea
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Describa el motivo de la anulación..."
                  rows="4"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-red-500 text-sm resize-none"
                  required
                ></textarea>
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                <button type="button" onClick={() => setShowCancelModal(false)} className="px-5 py-2.5 border border-slate-700 rounded-xl text-erp-text-muted text-sm font-semibold hover:bg-slate-800 transition-all">Cancelar</button>
                <button type="submit" className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-red-500/15">Confirmar Anulación</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;
