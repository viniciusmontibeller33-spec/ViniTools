import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  Check, 
  X, 
  UserPlus, 
  Minus, 
  Plus, 
  AlertTriangle,
  UserCheck
} from 'lucide-react';

const POS = () => {
  // POS States
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Sale Settings
  const [selectedClient, setSelectedClient] = useState(null); // default to Consumidor Final
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [descuentoGeneral, setDescuentoGeneral] = useState(0);
  const [impuestoPct, setImpuestoPct] = useState(13); // standard IVA
  
  // Loading & UI
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });
  const [checkoutResult, setCheckoutResult] = useState(null);

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, clientRes] = await Promise.all([
        api.get('/productos'),
        api.get('/clientes')
      ]);

      if (prodRes.data.success) {
        // filter active products
        setProducts(prodRes.data.data.filter(p => p.estado === true));
      }
      if (clientRes.data.success) {
        const clientsList = clientRes.data.data.filter(c => c.estado === true);
        setClients(clientsList);
        
        // Find "Consumidor Final" (usually id_cliente = 1) or fallback to first active
        const cf = clientsList.find(c => c.id_cliente === 1 || c.nombre.toLowerCase().includes('consumidor'));
        if (cf) {
          setSelectedClient(cf);
        } else if (clientsList.length > 0) {
          setSelectedClient(clientsList[0]);
        }
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar datos del punto de venta.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter products by search query
  const filteredProducts = searchQuery ? products.filter(p => 
    p.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.descripcion && p.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
  ) : products.slice(0, 8); // show first 8 items if no query

  // Add to cart
  const addToCart = (product) => {
    const existing = cart.find(item => item.id_producto === product.id_producto);
    if (existing) {
      if (existing.cantidad + 1 > product.stock) {
        triggerNotification(`Stock insuficiente. Disponible: ${product.stock}`, 'error');
        return;
      }
      setCart(cart.map(item => 
        item.id_producto === product.id_producto
          ? { ...item, cantidad: item.cantidad + 1 }
          : item
      ));
    } else {
      if (product.stock < 1) {
        triggerNotification('Producto sin stock disponible.', 'error');
        return;
      }
      setCart([...cart, {
        id_producto: product.id_producto,
        nombre: product.nombre,
        precio_venta: parseFloat(product.precio_venta),
        stock: product.stock,
        cantidad: 1,
        descuento_linea: 0
      }]);
    }
  };

  // Update quantity in cart
  const updateQuantity = (productId, newQty) => {
    const item = cart.find(i => i.id_producto === productId);
    if (!item) return;

    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQty > item.stock) {
      triggerNotification(`Stock insuficiente. Máximo: ${item.stock}`, 'error');
      return;
    }

    setCart(cart.map(i => i.id_producto === productId ? { ...i, cantidad: newQty } : i));
  };

  // Update line discount
  const updateLineDiscount = (productId, discountVal) => {
    const item = cart.find(i => i.id_producto === productId);
    if (!item) return;

    const val = parseFloat(discountVal || 0);
    const maxDiscount = item.cantidad * item.precio_venta;

    if (val < 0) return;
    if (val > maxDiscount) {
      triggerNotification('El descuento de línea no puede superar el total de la línea.', 'error');
      return;
    }

    setCart(cart.map(i => i.id_producto === productId ? { ...i, descuento_linea: val } : i));
  };

  // Remove from cart
  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id_producto !== productId));
  };

  // Calculations
  const calculateCartSubtotal = () => {
    return cart.reduce((sum, item) => {
      const lineTotal = (item.cantidad * item.precio_venta) - item.descuento_linea;
      return sum + lineTotal;
    }, 0);
  };

  const subtotal = calculateCartSubtotal();
  const tax = subtotal * (impuestoPct / 100);
  const total = Math.max(0, (subtotal + tax) - parseFloat(descuentoGeneral || 0));

  // Submit sale
  const handleCheckout = async () => {
    if (cart.length === 0) {
      triggerNotification('El carrito de compras está vacío.', 'error');
      return;
    }
    if (!selectedClient) {
      triggerNotification('Seleccione un cliente.', 'error');
      return;
    }

    setSubmitting(true);
    const payload = {
      id_cliente: selectedClient.id_cliente,
      metodo_pago: metodoPago,
      descuento: parseFloat(descuentoGeneral || 0),
      impuesto_pct: parseFloat(impuestoPct || 0),
      detalles: cart.map(item => ({
        id_producto: item.id_producto,
        cantidad: item.cantidad,
        precio_unitario: item.precio_venta,
        descuento_linea: item.descuento_linea
      }))
    };

    try {
      const res = await api.post('/ventas', payload);
      if (res.data.success) {
        setCheckoutResult({
          id_venta: res.data.id_venta,
          cliente: selectedClient.nombre,
          nit: selectedClient.nit,
          total: total,
          subtotal: subtotal,
          impuesto: tax,
          descuento: descuentoGeneral,
          metodo_pago: metodoPago,
          items: [...cart]
        });
        setCart([]);
        setDescuentoGeneral(0);
        triggerNotification('¡Venta registrada exitosamente!');
        // Refresh products catalog to get updated stock
        fetchData();
      } else {
        triggerNotification(res.data.message || 'Error al completar venta.', 'error');
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error en la transacción.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
      {/* Toast Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 animate-bounce ${
          notification.type === 'success' 
            ? 'bg-green-500/10 border-green-500/20 text-green-200' 
            : 'bg-red-500/10 border-red-500/20 text-red-200'
        }`}>
          {notification.type === 'success' ? <Check size={18} /> : <X size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* LEFT AREA: Catalog (2 cols) */}
      <div className="lg:col-span-2 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 flex flex-col">
        {/* Search Header */}
        <div className="mb-4 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search size={18} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar producto por nombre o descripción..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
          />
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 pr-1">
          {loading ? (
            <div className="h-full flex items-center justify-center text-erp-text-muted text-sm">
              Cargando catálogo...
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const inCart = cart.find(i => i.id_producto === p.id_producto);
                const isLowStock = p.stock < 10;
                return (
                  <div 
                    key={p.id_producto}
                    onClick={() => addToCart(p)}
                    className={`bg-slate-900/60 border rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-erp-accent hover:bg-slate-900 transition-all duration-200 relative group ${
                      inCart ? 'border-erp-accent' : 'border-slate-800'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute top-2 right-2 bg-erp-accent text-white font-bold text-xs px-2 py-0.5 rounded-full">
                        {inCart.cantidad}
                      </span>
                    )}

                    <div>
                      <div className="flex items-start justify-between">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-erp-text-muted">
                          {p.nombre_categoria}
                        </span>
                        {isLowStock && (
                          <span className="text-red-400" title="Bajo Stock">
                            <AlertTriangle size={14} />
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-erp-text-primary mt-2 truncate group-hover:text-erp-accent transition-colors">
                        {p.nombre}
                      </h4>
                      <p className="text-xs text-erp-text-muted mt-1 truncate">
                        {p.descripcion || 'Sin descripción'}
                      </p>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-800 mt-4 pt-3">
                      <div>
                        <span className="text-xs text-erp-text-muted">Precio</span>
                        <p className="font-bold text-erp-accent text-base">${parseFloat(p.precio_venta).toFixed(2)}</p>
                      </div>
                      <span className={`text-xs font-medium ${isLowStock ? 'text-red-400' : 'text-slate-400'}`}>
                        {p.stock} disponibles
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-erp-text-muted text-sm">
              No se encontraron productos coincidentes.
            </div>
          )}
        </div>
      </div>

      {/* RIGHT AREA: Cart & Checkout (1 col) */}
      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-700/50 flex items-center gap-2 bg-slate-900/40">
          <ShoppingCart className="text-erp-accent" size={20} />
          <h3 className="font-bold text-erp-text-primary">Carrito de Ventas</h3>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 px-4 py-3 divide-y divide-slate-800">
          {cart.length > 0 ? (
            cart.map((item) => (
              <div key={item.id_producto} className="py-3.5 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-erp-text-primary truncate">{item.nombre}</p>
                    <p className="text-xs text-erp-text-muted mt-0.5">
                      ${item.precio_venta.toFixed(2)} c/u
                    </p>
                  </div>
                  <button 
                    onClick={() => removeFromCart(item.id_producto)}
                    className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex justify-between items-center gap-4">
                  {/* Quantity controls */}
                  <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5">
                    <button 
                      onClick={() => updateQuantity(item.id_producto, item.cantidad - 1)}
                      className="p-1 hover:bg-slate-800 rounded text-erp-text-muted hover:text-erp-text-primary"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold text-erp-text-primary">
                      {item.cantidad}
                    </span>
                    <button 
                      onClick={() => updateQuantity(item.id_producto, item.cantidad + 1)}
                      className="p-1 hover:bg-slate-800 rounded text-erp-text-muted hover:text-erp-text-primary"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  {/* Line discount */}
                  <div className="flex items-center gap-1.5 max-w-[100px]">
                    <span className="text-[10px] text-erp-text-muted uppercase">Desc:</span>
                    <input 
                      type="number"
                      min="0"
                      value={item.descuento_linea || ''}
                      onChange={(e) => updateLineDiscount(item.id_producto, e.target.value)}
                      placeholder="0.00"
                      className="w-full px-1.5 py-1 text-right bg-slate-900 border border-slate-700 rounded-lg text-erp-text-primary text-xs focus:outline-none focus:border-erp-accent"
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-erp-text-muted py-12 gap-2">
              <ShoppingCart size={36} className="opacity-20" />
              <p className="text-xs">Seleccione productos para vender</p>
            </div>
          )}
        </div>

        {/* Customer & Settings Panel */}
        <div className="p-4 border-t border-slate-700/50 bg-slate-900/10 space-y-3">
          {/* Client Selection */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-erp-text-muted mb-1.5">
              Cliente
            </label>
            <select
              value={selectedClient ? selectedClient.id_cliente : ''}
              onChange={(e) => {
                const c = clients.find(item => item.id_cliente === parseInt(e.target.value));
                setSelectedClient(c);
              }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary text-xs focus:outline-none focus:border-erp-accent"
            >
              {clients.map(c => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre} (NIT: {c.nit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Payment Method */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-erp-text-muted mb-1.5">
                Método Pago
              </label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary text-xs focus:outline-none focus:border-erp-accent"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>
            </div>

            {/* General Discount */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-erp-text-muted mb-1.5">
                Descuento Total ($)
              </label>
              <input
                type="number"
                min="0"
                value={descuentoGeneral || ''}
                onChange={(e) => setDescuentoGeneral(Math.max(0, parseFloat(e.target.value || 0)))}
                placeholder="0.00"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary text-xs focus:outline-none focus:border-erp-accent"
              />
            </div>
          </div>
        </div>

        {/* Receipt Totals Summary */}
        <div className="p-4 border-t border-slate-700 bg-slate-900/40 text-sm space-y-2 flex-shrink-0">
          <div className="flex justify-between text-xs text-erp-text-muted">
            <span>Subtotal:</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs text-erp-text-muted">
            <span>Impuesto (13% IVA):</span>
            <span>${tax.toFixed(2)}</span>
          </div>
          {descuentoGeneral > 0 && (
            <div className="flex justify-between text-xs text-red-400">
              <span>Descuento Gral:</span>
              <span>-${descuentoGeneral.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-erp-text-primary border-t border-slate-800 pt-2 mt-1">
            <span>TOTAL:</span>
            <span className="text-erp-accent">${total.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={submitting || cart.length === 0}
            className="w-full mt-4 py-3 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-50 shadow-lg shadow-erp-accent/15"
          >
            {submitting ? 'Transaccionando...' : 'Completar Venta'}
          </button>
        </div>
      </div>

      {/* CHECKOUT RECEIPT MODAL */}
      {checkoutResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white text-slate-900 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-6 font-mono text-xs space-y-4">
            {/* Ticket Header */}
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold uppercase tracking-wider">FERRETERÍA VINITOOLS</h3>
              <p>NIT: 9812938102</p>
              <p>Av. Principal Nro 100, La Paz</p>
              <div className="border-t border-dashed border-slate-350 my-2"></div>
              <p className="font-bold">RECIBO DE VENTA #{checkoutResult.id_venta}</p>
              <p>{new Date().toLocaleString()}</p>
            </div>

            {/* Customer info */}
            <div>
              <p>CLIENTE: {checkoutResult.cliente}</p>
              <p>NIT/CI : {checkoutResult.nit}</p>
              <p>MÉTODO  : {checkoutResult.metodo_pago}</p>
            </div>

            <div className="border-t border-dashed border-slate-350"></div>

            {/* Cart Items */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold">
                <span>Descripción</span>
                <span>Subtotal</span>
              </div>
              {checkoutResult.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.cantidad}x {item.nombre.substring(0, 18)}
                    {item.descuento_linea > 0 && ` (-$${item.descuento_linea.toFixed(2)})`}
                  </span>
                  <span>${((item.cantidad * item.precio_venta) - item.descuento_linea).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-slate-350"></div>

            {/* Totals */}
            <div className="space-y-1 text-right">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${checkoutResult.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>IVA (13%):</span>
                <span>${checkoutResult.impuesto.toFixed(2)}</span>
              </div>
              {checkoutResult.descuento > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Descuento Gral:</span>
                  <span>-${parseFloat(checkoutResult.descuento).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm border-t border-slate-900 pt-1 mt-1">
                <span>TOTAL:</span>
                <span>${checkoutResult.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Ticket Footer */}
            <div className="text-center pt-4">
              <div className="border-t border-dashed border-slate-350 my-2"></div>
              <p className="font-semibold">¡GRACIAS POR SU COMPRA!</p>
              <p>ViniTools ERP - FASE 9 Demo Académica</p>
            </div>

            <button
              onClick={() => setCheckoutResult(null)}
              className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-xs font-sans transition-all duration-150"
            >
              Cerrar y Continuar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;
