import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Package, 
  FolderPlus, 
  AlertTriangle,
  Check,
  X,
  XOctagon
} from 'lucide-react';

const Products = () => {
  const [activeTab, setActiveTab] = useState('products');
  
  // Products State
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // Product Form State
  const [prodForm, setProdForm] = useState({
    id_categoria: '',
    nombre: '',
    descripcion: '',
    precio_compra: '',
    precio_venta: '',
    stock: '0',
    estado: true
  });
  
  // Categories State
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categorySearch, setCategorySearch] = useState('');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  
  // Category Form State
  const [catForm, setCatForm] = useState({
    nombre: '',
    descripcion: '',
    estado: true
  });

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  // Fetch Products & Categories
  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      const res = await api.get('/productos');
      if (res.data.success) {
        setProducts(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      triggerNotification('Error al cargar productos.', 'error');
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const res = await api.get('/categorias');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
      triggerNotification('Error al cargar categorías.', 'error');
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // Filtered Products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.nombre.toLowerCase().includes(productSearch.toLowerCase()) ||
                          (p.descripcion && p.descripcion.toLowerCase().includes(productSearch.toLowerCase()));
    const matchesCategory = productCategoryFilter === '' || p.id_categoria === parseInt(productCategoryFilter);
    return matchesSearch && matchesCategory;
  });

  // Filtered Categories
  const filteredCategories = categories.filter(c => 
    c.nombre.toLowerCase().includes(categorySearch.toLowerCase()) ||
    (c.descripcion && c.descripcion.toLowerCase().includes(categorySearch.toLowerCase()))
  );

  // Open Product Modal for Create or Edit
  const openProductModal = (product = null) => {
    if (product) {
      setSelectedProduct(product);
      setProdForm({
        id_categoria: product.id_categoria,
        nombre: product.nombre,
        descripcion: product.descripcion || '',
        precio_compra: product.precio_compra,
        precio_venta: product.precio_venta,
        stock: product.stock,
        estado: product.estado
      });
    } else {
      setSelectedProduct(null);
      setProdForm({
        id_categoria: categories.length > 0 ? categories[0].id_categoria : '',
        nombre: '',
        descripcion: '',
        precio_compra: '',
        precio_venta: '',
        stock: '0',
        estado: true
      });
    }
    setShowProductModal(true);
  };

  // Submit Product Form
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (!prodForm.nombre || !prodForm.id_categoria || !prodForm.precio_compra || !prodForm.precio_venta) {
      triggerNotification('Complete todos los campos obligatorios.', 'error');
      return;
    }

    const payload = {
      id_categoria: parseInt(prodForm.id_categoria),
      nombre: prodForm.nombre,
      descripcion: prodForm.descripcion,
      precio_compra: parseFloat(prodForm.precio_compra),
      precio_venta: parseFloat(prodForm.precio_venta),
      stock: parseInt(prodForm.stock || 0),
      estado: prodForm.estado
    };

    try {
      if (selectedProduct) {
        // Edit
        const res = await api.put(`/productos/${selectedProduct.id_producto}`, payload);
        if (res.data.success) {
          triggerNotification('Producto actualizado exitosamente.');
          fetchProducts();
          setShowProductModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al actualizar producto.', 'error');
        }
      } else {
        // Create
        const res = await api.post('/productos', payload);
        if (res.data.success) {
          triggerNotification('Producto creado exitosamente.');
          fetchProducts();
          setShowProductModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al crear producto.', 'error');
        }
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error de comunicación.', 'error');
    }
  };

  // Logical Delete Product
  const handleProductDelete = async (id) => {
    if (window.confirm('¿Está seguro de desactivar este producto?')) {
      try {
        const res = await api.delete(`/productos/${id}`);
        if (res.data.success) {
          triggerNotification('Producto desactivado exitosamente.');
          fetchProducts();
        } else {
          triggerNotification(res.data.message || 'Error al desactivar producto.', 'error');
        }
      } catch (err) {
        console.error(err);
        triggerNotification('Error de comunicación.', 'error');
      }
    }
  };

  // Open Category Modal
  const openCategoryModal = (category = null) => {
    if (category) {
      setSelectedCategory(category);
      setCatForm({
        nombre: category.nombre,
        descripcion: category.descripcion || '',
        estado: category.estado
      });
    } else {
      setSelectedCategory(null);
      setCatForm({
        nombre: '',
        descripcion: '',
        estado: true
      });
    }
    setShowCategoryModal(true);
  };

  // Submit Category Form
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!catForm.nombre) {
      triggerNotification('El nombre de la categoría es obligatorio.', 'error');
      return;
    }

    try {
      if (selectedCategory) {
        // Edit
        const res = await api.put(`/categorias/${selectedCategory.id_categoria}`, catForm);
        if (res.data.success) {
          triggerNotification('Categoría actualizada exitosamente.');
          fetchCategories();
          setShowCategoryModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al actualizar categoría.', 'error');
        }
      } else {
        // Create
        const res = await api.post('/categorias', catForm);
        if (res.data.success) {
          triggerNotification('Categoría creada exitosamente.');
          fetchCategories();
          setShowCategoryModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al crear categoría.', 'error');
        }
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error de comunicación.', 'error');
    }
  };

  // Logical Delete Category
  const handleCategoryDelete = async (id) => {
    if (window.confirm('¿Está seguro de desactivar esta categoría?')) {
      try {
        const res = await api.delete(`/categorias/${id}`);
        if (res.data.success) {
          triggerNotification('Categoría desactivada exitosamente.');
          fetchCategories();
        } else {
          triggerNotification(res.data.message || 'Error al desactivar categoría.', 'error');
        }
      } catch (err) {
        console.error(err);
        triggerNotification('Error de comunicación.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6 relative">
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

      {/* Tabs / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-700/50 pb-5">
        <div className="flex gap-4">
          <button 
            onClick={() => setActiveTab('products')}
            className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
              activeTab === 'products'
                ? 'bg-erp-accent text-white shadow-lg shadow-erp-accent/25'
                : 'text-erp-text-muted hover:bg-slate-800 hover:text-erp-text-primary'
            }`}
          >
            <Package size={18} />
            <span>Catálogo Productos</span>
          </button>
          <button 
            onClick={() => setActiveTab('categories')}
            className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
              activeTab === 'categories'
                ? 'bg-erp-accent text-white shadow-lg shadow-erp-accent/25'
                : 'text-erp-text-muted hover:bg-slate-800 hover:text-erp-text-primary'
            }`}
          >
            <FolderPlus size={18} />
            <span>Categorías</span>
          </button>
        </div>

        <button
          onClick={() => activeTab === 'products' ? openProductModal() : openCategoryModal()}
          className="px-5 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-erp-accent/15 self-start"
        >
          <Plus size={18} />
          <span>{activeTab === 'products' ? 'Nuevo Producto' : 'Nueva Categoría'}</span>
        </button>
      </div>

      {/* PRODUCT TAB */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Search size={18} />
              </span>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Buscar por nombre o descripción..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
              />
            </div>
            
            <div>
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
              >
                <option value="">Todas las Categorías</option>
                {categories.map(c => (
                  <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-700 text-xs text-erp-text-muted font-semibold uppercase tracking-wider bg-slate-900/20">
                    <th className="py-3 px-6">Producto</th>
                    <th className="py-3 px-6">Categoría</th>
                    <th className="py-3 px-6 text-right">Precio Compra</th>
                    <th className="py-3 px-6 text-right">Precio Venta</th>
                    <th className="py-3 px-6 text-center">Stock</th>
                    <th className="py-3 px-6 text-center">Estado</th>
                    <th className="py-3 px-6 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm text-erp-text-primary">
                  {productsLoading ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-erp-text-muted">
                        Cargando productos...
                      </td>
                    </tr>
                  ) : filteredProducts.length > 0 ? (
                    filteredProducts.map((p) => (
                      <tr key={p.id_producto} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-4 px-6">
                          <div>
                            <p className="font-semibold text-erp-text-primary">{p.nombre}</p>
                            <p className="text-xs text-erp-text-muted mt-0.5 truncate max-w-[280px]">{p.descripcion || 'Sin descripción'}</p>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-erp-text-muted">{p.nombre_categoria}</td>
                        <td className="py-4 px-6 text-right font-medium">${parseFloat(p.precio_compra).toFixed(2)}</td>
                        <td className="py-4 px-6 text-right font-semibold text-erp-accent">${parseFloat(p.precio_venta).toFixed(2)}</td>
                        <td className="py-4 px-6 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            p.stock < 10 
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                              : 'bg-green-500/10 text-green-400 border border-green-500/20'
                          }`}>
                            {p.stock < 10 && <AlertTriangle size={12} />}
                            {p.stock} uds
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            p.estado 
                              ? 'bg-green-500/10 text-green-400' 
                              : 'bg-red-500/10 text-red-400'
                          }`}>
                            {p.estado ? 'Activo' : 'Desactivado'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => openProductModal(p)}
                              className="p-1.5 hover:bg-slate-700 rounded-lg text-erp-text-muted hover:text-erp-text-primary transition-all duration-150"
                              title="Editar producto"
                            >
                              <Edit size={16} />
                            </button>
                            {p.estado && (
                              <button
                                onClick={() => handleProductDelete(p.id_producto)}
                                className="p-1.5 hover:bg-red-500/20 rounded-lg text-erp-text-muted hover:text-red-400 transition-all duration-150"
                                title="Desactivar producto"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-erp-text-muted">
                        No se encontraron productos coincidentes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
            <div className="relative md:col-span-2">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Search size={18} />
              </span>
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Buscar por nombre o descripción de categoría..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
              />
            </div>
          </div>

          {/* Grid list of categories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categoriesLoading ? (
              <div className="col-span-full py-8 text-center text-erp-text-muted">
                Cargando categorías...
              </div>
            ) : filteredCategories.length > 0 ? (
              filteredCategories.map((c) => (
                <div key={c.id_categoria} className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-600 transition-all duration-250">
                  <div>
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-erp-text-primary text-base">{c.nombre}</h4>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.estado 
                          ? 'bg-green-500/10 text-green-400' 
                          : 'bg-red-500/10 text-red-400'
                      }`}>
                        {c.estado ? 'Activo' : 'Desactivado'}
                      </span>
                    </div>
                    <p className="text-xs text-erp-text-muted mt-2 leading-relaxed min-h-[40px]">
                      {c.descripcion || 'Sin descripción descriptiva.'}
                    </p>
                  </div>
                  <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-4">
                    <button
                      onClick={() => openCategoryModal(c)}
                      className="px-3 py-1.5 hover:bg-slate-700 rounded-xl text-erp-text-muted hover:text-erp-text-primary text-xs font-semibold transition-all duration-150 flex items-center gap-1.5"
                    >
                      <Edit size={14} /> Editar
                    </button>
                    {c.estado && (
                      <button
                        onClick={() => handleCategoryDelete(c.id_categoria)}
                        className="px-3 py-1.5 hover:bg-red-500/10 rounded-xl text-red-400 hover:text-red-300 text-xs font-semibold transition-all duration-150 flex items-center gap-1.5"
                      >
                        <Trash2 size={14} /> Desactivar
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-8 text-center text-erp-text-muted">
                No se encontraron categorías.
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT FORM MODAL */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-erp-bg-secondary border border-slate-700/50 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/40">
              <h3 className="font-bold text-erp-text-primary">
                {selectedProduct ? 'Editar Producto' : 'Crear Producto Nuevo'}
              </h3>
              <button 
                onClick={() => setShowProductModal(false)}
                className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  value={prodForm.nombre}
                  onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })}
                  placeholder="Ej. Martillo Stanley 16 oz"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Categoría *
                </label>
                <select
                  value={prodForm.id_categoria}
                  onChange={(e) => setProdForm({ ...prodForm, id_categoria: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                >
                  <option value="" disabled>Seleccione categoría...</option>
                  {categories.map(c => (
                    <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Precio Compra *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={prodForm.precio_compra}
                    onChange={(e) => setProdForm({ ...prodForm, precio_compra: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Precio Venta *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={prodForm.precio_venta}
                    onChange={(e) => setProdForm({ ...prodForm, precio_venta: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Stock Inicial
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={prodForm.stock}
                    onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                    disabled={selectedProduct !== null} // En edición el stock se maneja con compras/ventas
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Estado
                  </label>
                  <div className="flex items-center mt-2.5">
                    <input
                      type="checkbox"
                      id="prod-estado"
                      checked={prodForm.estado}
                      onChange={(e) => setProdForm({ ...prodForm, estado: e.target.checked })}
                      className="w-4 h-4 rounded text-erp-accent bg-slate-900 border-slate-700 focus:ring-0 focus:ring-offset-0"
                    />
                    <label htmlFor="prod-estado" className="text-sm text-erp-text-primary ml-2 font-medium">
                      Activo para ventas
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Descripción
                </label>
                <textarea
                  value={prodForm.descripcion}
                  onChange={(e) => setProdForm({ ...prodForm, descripcion: e.target.value })}
                  placeholder="Detalles del producto, medidas o especificaciones técnicas..."
                  rows="3"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm resize-none"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-5 py-2.5 hover:bg-slate-850 border border-slate-700 rounded-xl text-erp-text-muted text-sm font-semibold transition-all duration-150"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl text-sm font-semibold transition-all duration-150 shadow-lg shadow-erp-accent/15"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY FORM MODAL */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-erp-bg-secondary border border-slate-700/50 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/40">
              <h3 className="font-bold text-erp-text-primary">
                {selectedCategory ? 'Editar Categoría' : 'Crear Categoría Nueva'}
              </h3>
              <button 
                onClick={() => setShowCategoryModal(false)}
                className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Nombre de la Categoría *
                </label>
                <input
                  type="text"
                  value={catForm.nombre}
                  onChange={(e) => setCatForm({ ...catForm, nombre: e.target.value })}
                  placeholder="Ej. Herramientas Manuales"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Estado
                </label>
                <div className="flex items-center mt-2.5">
                  <input
                    type="checkbox"
                    id="cat-estado"
                    checked={catForm.estado}
                    onChange={(e) => setCatForm({ ...catForm, estado: e.target.checked })}
                    className="w-4 h-4 rounded text-erp-accent bg-slate-900 border-slate-700 focus:ring-0 focus:ring-offset-0"
                  />
                  <label htmlFor="cat-estado" className="text-sm text-erp-text-primary ml-2 font-medium">
                    Activa para agrupar productos
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Descripción
                </label>
                <textarea
                  value={catForm.descripcion}
                  onChange={(e) => setCatForm({ ...catForm, descripcion: e.target.value })}
                  placeholder="Detalles sobre los tipos de productos que abarca..."
                  rows="3"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm resize-none"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-5 py-2.5 hover:bg-slate-850 border border-slate-700 rounded-xl text-erp-text-muted text-sm font-semibold transition-all duration-150"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl text-sm font-semibold transition-all duration-150 shadow-lg shadow-erp-accent/15"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
