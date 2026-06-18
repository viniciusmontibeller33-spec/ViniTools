import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import {
  ShoppingBag,
  Search,
  Eye,
  Plus,
  Trash2,
  Check,
  X,
  PlusCircle,
  FileText
} from 'lucide-react';

const Purchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // State for view detail modal
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [purchaseDetail, setPurchaseDetail] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // State for new purchase modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [cartItems, setCartItems] = useState([]);
  
  // New item inputs
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qtyPedida, setQtyPedida] = useState(1);
  const [qtyRecibida, setQtyRecibida] = useState(1);
  const [costPrice, setCostPrice] = useState(0.00);

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });
  const [submitting, setSubmitting] = useState(false);

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3500);
  };

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const res = await api.get('/compras');
      if (res.data.success) {
        setPurchases(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar historial de compras.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliersAndProducts = async () => {
    try {
      const [suppRes, prodRes] = await Promise.all([
        api.get('/proveedores'),
        api.get('/productos')
      ]);
      if (suppRes.data.success) {
        // Only active suppliers
        setSuppliers(suppRes.data.data.filter(s => s.estado !== false));
      }
      if (prodRes.data.success) {
        // Only active products
        setProducts(prodRes.data.data.filter(p => p.estado !== false));
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar proveedores o productos.', 'error');
    }
  };

  useEffect(() => {
    fetchPurchases();
    fetchSuppliersAndProducts();
  }, []);

  const filteredPurchases = purchases.filter(p => {
    const providerName = p.nombre_proveedor || '';
    const matchSearch = providerName.toLowerCase().includes(search.toLowerCase()) ||
                        String(p.id_compra).includes(search);
    const matchStatus = statusFilter === '' || p.estado === statusFilter;
    return matchSearch && matchStatus;
  });

  const openDetailModal = async (purchase) => {
    setSelectedPurchase(purchase);
    try {
      const res = await api.get(`/compras/${purchase.id_compra}`);
      if (res.data.success) {
        setPurchaseDetail(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar detalle de compra.', 'error');
    }
    setShowDetailModal(true);
  };

  const handleProductChange = (productId) => {
    setSelectedProductId(productId);
    const prod = products.find(p => String(p.id_producto) === String(productId));
    if (prod) {
      // Default cost price to the product's defined purchase price
      setCostPrice(parseFloat(prod.precio_compra) || 0.00);
    } else {
      setCostPrice(0.00);
    }
  };

  const addToCart = () => {
    if (!selectedProductId) {
      triggerNotification('Debe seleccionar un producto.', 'error');
      return;
    }
    if (qtyPedida <= 0 || qtyRecibida < 0) {
      triggerNotification('Las cantidades ingresadas no son válidas.', 'error');
      return;
    }
    if (costPrice < 0) {
      triggerNotification('El precio de costo no puede ser negativo.', 'error');
      return;
    }

    const prod = products.find(p => String(p.id_producto) === String(selectedProductId));
    if (!prod) return;

    // Check if product already in cart
    const existingIndex = cartItems.findIndex(item => String(item.id_producto) === String(selectedProductId));
    if (existingIndex >= 0) {
      const updated = [...cartItems];
      updated[existingIndex].cantidad_pedida += Number(qtyPedida);
      updated[existingIndex].cantidad_recibida += Number(qtyRecibida);
      updated[existingIndex].subtotal = updated[existingIndex].cantidad_recibida * updated[existingIndex].precio_costo;
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          id_producto: prod.id_producto,
          nombre_producto: prod.nombre,
          cantidad_pedida: Number(qtyPedida),
          cantidad_recibida: Number(qtyRecibida),
          precio_costo: Number(costPrice),
          subtotal: Number(qtyRecibida) * Number(costPrice)
        }
      ]);
    }

    // Reset item inputs
    setSelectedProductId('');
    setQtyPedida(1);
    setQtyRecibida(1);
    setCostPrice(0.00);
  };

  const removeFromCart = (index) => {
    const updated = [...cartItems];
    updated.splice(index, 1);
    setCartItems(updated);
  };

  const handleCreatePurchase = async (e) => {
    e.preventDefault();
    if (!selectedSupplierId) {
      triggerNotification('Debe seleccionar un proveedor.', 'error');
      return;
    }
    if (cartItems.length === 0) {
      triggerNotification('Debe agregar al menos un producto al detalle de compra.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/compras', {
        id_proveedor: Number(selectedSupplierId),
        detalles: cartItems.map(item => ({
          id_producto: item.id_producto,
          cantidad_pedida: item.cantidad_pedida,
          cantidad_recibida: item.cantidad_recibida,
          precio_costo: item.precio_costo
        }))
      });

      if (res.data.success) {
        triggerNotification('Compra registrada exitosamente. Inventario actualizado.');
        setShowCreateModal(false);
        // Clean form
        setSelectedSupplierId('');
        setCartItems([]);
        fetchPurchases();
      } else {
        triggerNotification(res.data.message || 'Error al registrar compra.', 'error');
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error al guardar la compra.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const orderTotal = cartItems.reduce((acc, item) => acc + item.subtotal, 0);

  const getStatusStyle = (estado) => {
    const styles = {
      'Recibido': 'bg-green-500/10 text-green-400 border-green-500/20',
      'Pendiente': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
      'Recibido con discrepancias': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    };
    return styles[estado] || 'bg-slate-700 text-slate-400 border-slate-600/50';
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
            <ShoppingBag className="text-erp-accent" size={24} /> Gestión de Compras
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Registra abastecimientos y consulta el historial de compras</p>
        </div>
        <button
          onClick={() => {
            fetchSuppliersAndProducts();
            setShowCreateModal(true);
          }}
          className="flex items-center justify-center gap-2 bg-erp-accent hover:bg-orange-600 text-white font-medium px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-orange-500/10 text-sm w-full sm:w-auto cursor-pointer"
        >
          <Plus size={18} /> Registrar Compra
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
        <div className="relative sm:col-span-2">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500"><Search size={18} /></span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por ID de compra o proveedor..."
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
            <option value="Recibido">Recibido</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Recibido con discrepancias">Recibido con discrepancias</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
            <div className="w-8 h-8 border-4 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm">Cargando historial de compras...</p>
          </div>
        ) : filteredPurchases.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <ShoppingBag className="mx-auto text-slate-600 mb-3" size={40} />
            <p className="text-sm font-medium">No se encontraron compras en el registro.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-700/50 bg-slate-800/40 text-slate-300 text-xs font-semibold uppercase tracking-wider">
                  <th className="px-6 py-4">ID</th>
                  <th className="px-6 py-4">Proveedor</th>
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Registrado Por</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30 text-sm text-slate-200">
                {filteredPurchases.map((p) => (
                  <tr key={p.id_compra} className="hover:bg-slate-800/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-erp-text-muted">#{p.id_compra}</td>
                    <td className="px-6 py-4 font-medium text-erp-text-primary">{p.nombre_proveedor}</td>
                    <td className="px-6 py-4 text-xs text-slate-300">
                      {new Date(p.fecha_orden).toLocaleString('es-ES', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="px-6 py-4 text-slate-300">{p.nombre_usuario}</td>
                    <td className="px-6 py-4 font-semibold text-erp-accent">
                      ${parseFloat(p.total_orden || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusStyle(p.estado)}`}>
                        {p.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => openDetailModal(p)}
                        className="p-1.5 hover:bg-slate-700 text-slate-400 hover:text-erp-text-primary rounded-lg transition-colors cursor-pointer"
                        title="Ver detalle"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-erp-bg-secondary border border-slate-700 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col my-8">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-700/50 bg-slate-800/60">
              <h3 className="font-bold text-erp-text-primary text-lg flex items-center gap-2">
                <FileText className="text-erp-accent" size={20} /> Compra #{selectedPurchase.id_compra}
              </h3>
              <button 
                onClick={() => { setShowDetailModal(false); setPurchaseDetail(null); }}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              {/* Header Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-900/40 p-4 border border-slate-700/30 rounded-xl text-sm">
                <div>
                  <span className="text-slate-400 block text-xs font-medium uppercase tracking-wider">Proveedor</span>
                  <span className="font-semibold text-erp-text-primary mt-1 block">{selectedPurchase.nombre_proveedor}</span>
                  {purchaseDetail && <span className="text-xs text-slate-400 block">NIT: {purchaseDetail.nit_proveedor}</span>}
                </div>
                <div>
                  <span className="text-slate-400 block text-xs font-medium uppercase tracking-wider">Fecha de Orden</span>
                  <span className="text-slate-200 mt-1 block">
                    {new Date(selectedPurchase.fecha_orden).toLocaleString('es-ES', {
                      year: 'numeric', month: '2-digit', day: '2-digit',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs font-medium uppercase tracking-wider">Registrado por</span>
                  <span className="text-slate-200 mt-1 block">{selectedPurchase.nombre_usuario}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs font-medium uppercase tracking-wider">Fecha de Recepción</span>
                  <span className="text-slate-200 mt-1 block">
                    {selectedPurchase.fecha_recepcion ? new Date(selectedPurchase.fecha_recepcion).toLocaleString('es-ES', {
                      year: 'numeric', month: '2-digit', day: '2-digit',
                      hour: '2-digit', minute: '2-digit'
                    }) : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs font-medium uppercase tracking-wider">Estado</span>
                  <span className={`inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusStyle(selectedPurchase.estado)}`}>
                    {selectedPurchase.estado}
                  </span>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <h4 className="text-sm font-semibold text-slate-300 mb-3">Productos en esta Compra</h4>
                <div className="border border-slate-700/50 rounded-xl overflow-hidden bg-slate-900/20">
                  {!purchaseDetail ? (
                    <div className="flex items-center justify-center py-8 text-slate-400 gap-2">
                      <div className="w-5 h-5 border-2 border-erp-accent border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs">Cargando detalles...</p>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-800/40 text-slate-400 font-semibold border-b border-slate-700/40">
                          <th className="px-4 py-3">Producto</th>
                          <th className="px-4 py-3 text-center">Cant. Pedida</th>
                          <th className="px-4 py-3 text-center">Cant. Recibida</th>
                          <th className="px-4 py-3 text-right">Costo Unitario</th>
                          <th className="px-4 py-3 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/20 text-slate-300">
                        {purchaseDetail.detalles?.map((det) => (
                          <tr key={det.id_detalle_compra}>
                            <td className="px-4 py-3 font-medium text-erp-text-primary">
                              {det.nombre_producto}
                              {det.descripcion_producto && <span className="block text-[10px] text-slate-500 font-normal">{det.descripcion_producto}</span>}
                            </td>
                            <td className="px-4 py-3 text-center font-mono">{det.cantidad_pedida}</td>
                            <td className="px-4 py-3 text-center font-mono">
                              <span className={det.cantidad_pedida !== det.cantidad_recibida ? "text-orange-400 font-semibold" : ""}>
                                {det.cantidad_recibida}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono">
                              ${parseFloat(det.precio_costo || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-semibold text-erp-accent">
                              ${parseFloat(det.subtotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Totals Summary */}
              <div className="flex justify-end">
                <div className="w-full sm:w-64 bg-slate-900/30 border border-slate-700/50 p-4 rounded-xl space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Total Compra:</span>
                    <span className="font-bold text-erp-accent text-lg">
                      ${parseFloat(selectedPurchase.total_orden || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-800/40 border-t border-slate-700/50 flex justify-end">
              <button
                onClick={() => { setShowDetailModal(false); setPurchaseDetail(null); }}
                className="bg-slate-700 hover:bg-slate-600 text-erp-text-primary px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-erp-bg-secondary border border-slate-700 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col my-8">
            <form onSubmit={handleCreatePurchase} className="flex flex-col h-full">
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-700/50 bg-slate-800/60">
                <h3 className="font-bold text-erp-text-primary text-lg flex items-center gap-2">
                  <PlusCircle className="text-erp-accent" size={20} /> Registrar Abastecimiento de Mercancía
                </h3>
                <button 
                  type="button"
                  onClick={() => { setShowCreateModal(false); setCartItems([]); }}
                  className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-all cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6 flex-1 overflow-y-auto max-h-[70vh]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Select Supplier */}
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Proveedor *</label>
                    <select
                      required
                      value={selectedSupplierId}
                      onChange={(e) => setSelectedSupplierId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                    >
                      <option value="">-- Seleccionar Proveedor --</option>
                      {suppliers.map(s => (
                        <option key={s.id_proveedor} value={s.id_proveedor}>{s.nombre} (NIT: {s.nit})</option>
                      ))}
                    </select>
                  </div>

                  {/* Add Product form section */}
                  <div className="md:col-span-3 border-t border-slate-700/40 pt-4">
                    <h4 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                      Agregar Producto al Detalle
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 bg-slate-900/30 p-4 border border-slate-700/30 rounded-xl items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-xs text-slate-400 mb-1">Producto</label>
                        <select
                          value={selectedProductId}
                          onChange={(e) => handleProductChange(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                        >
                          <option value="">-- Seleccione --</option>
                          {products.map(p => (
                            <option key={p.id_producto} value={p.id_producto}>{p.nombre} (Stock: {p.stock})</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-400 mb-1">Cant. Pedida</label>
                        <input
                          type="number"
                          min="1"
                          value={qtyPedida}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setQtyPedida(val);
                            setQtyRecibida(val); // default received to same
                          }}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs text-center"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-400 mb-1">Cant. Recibida</label>
                        <input
                          type="number"
                          min="0"
                          value={qtyRecibida}
                          onChange={(e) => setQtyRecibida(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs text-center"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-400 mb-1">Precio Costo</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500 text-xs">$</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={costPrice}
                            onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                            className="w-full pl-6 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary focus:outline-none focus:border-erp-accent text-xs"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-1">
                        <button
                          type="button"
                          onClick={addToCart}
                          className="w-full flex items-center justify-center p-2 bg-erp-accent hover:bg-orange-600 text-white rounded-lg transition-colors cursor-pointer"
                          title="Añadir a la lista"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cart Table */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-300 mb-2">Detalle del Reabastecimiento</h4>
                  <div className="border border-slate-700/50 rounded-xl overflow-hidden bg-slate-900/10">
                    {cartItems.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-xs">
                        No se han agregado productos a esta compra todavía. Use el panel superior para añadir.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-800/40 text-slate-400 font-semibold border-b border-slate-700/40">
                            <th className="px-4 py-3">Producto</th>
                            <th className="px-4 py-3 text-center">Cant. Pedida</th>
                            <th className="px-4 py-3 text-center">Cant. Recibida</th>
                            <th className="px-4 py-3 text-right">Precio Costo</th>
                            <th className="px-4 py-3 text-right">Subtotal</th>
                            <th className="px-4 py-3 text-center">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/20 text-slate-300">
                          {cartItems.map((item, idx) => (
                            <tr key={idx}>
                              <td className="px-4 py-3 font-medium text-erp-text-primary">{item.nombre_producto}</td>
                              <td className="px-4 py-3 text-center font-mono">{item.cantidad_pedida}</td>
                              <td className={`px-4 py-3 text-center font-mono ${item.cantidad_pedida !== item.cantidad_recibida ? 'text-orange-400 font-semibold' : ''}`}>
                                {item.cantidad_recibida}
                              </td>
                              <td className="px-4 py-3 text-right font-mono">${item.precio_costo.toFixed(2)}</td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-erp-accent">
                                ${item.subtotal.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(idx)}
                                  className="p-1 hover:bg-red-500/10 text-red-400 hover:text-red-300 rounded transition-colors cursor-pointer"
                                  title="Quitar"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Summary total */}
                {cartItems.length > 0 && (
                  <div className="flex justify-between items-center bg-slate-900/40 border border-slate-700/40 p-4 rounded-xl">
                    <span className="text-xs text-slate-400">
                      Total de productos agregados: <span className="font-semibold text-slate-200">{cartItems.length}</span>
                    </span>
                    <span className="text-sm font-semibold text-slate-300">
                      Total de Orden: <span className="font-bold text-erp-accent text-base">${orderTotal.toFixed(2)}</span>
                    </span>
                  </div>
                )}
              </div>

              <div className="px-6 py-4 bg-slate-800/40 border-t border-slate-700/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setCartItems([]); }}
                  className="bg-slate-700 hover:bg-slate-600 text-erp-text-primary px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || cartItems.length === 0}
                  className="bg-erp-accent hover:bg-orange-600 text-white font-medium px-5 py-2 rounded-xl text-sm transition-all shadow-lg shadow-orange-500/10 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Guardando...' : 'Confirmar Compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;
