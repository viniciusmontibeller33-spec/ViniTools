import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Truck, 
  Check, 
  X
} from 'lucide-react';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  
  const [form, setForm] = useState({
    nombre: '',
    nit: '',
    nombre_comercial: '',
    direccion: '',
    telefono: '',
    correo: '',
    estado: true
  });

  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/proveedores');
      if (res.data.success) {
        setSuppliers(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar proveedores.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const filteredSuppliers = suppliers.filter(s => 
    s.nombre.toLowerCase().includes(search.toLowerCase()) ||
    s.nit.toLowerCase().includes(search.toLowerCase()) ||
    (s.nombre_comercial && s.nombre_comercial.toLowerCase().includes(search.toLowerCase()))
  );

  const openModal = (supplier = null) => {
    if (supplier) {
      setSelectedSupplier(supplier);
      setForm({
        nombre: supplier.nombre,
        nit: supplier.nit,
        nombre_comercial: supplier.nombre_comercial || '',
        direccion: supplier.direccion || '',
        telefono: supplier.telefono || '',
        correo: supplier.correo || '',
        estado: supplier.estado
      });
    } else {
      setSelectedSupplier(null);
      setForm({
        nombre: '',
        nit: '',
        nombre_comercial: '',
        direccion: '',
        telefono: '',
        correo: '',
        estado: true
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre || !form.nit) {
      triggerNotification('Razón Social y NIT son requeridos.', 'error');
      return;
    }

    try {
      if (selectedSupplier) {
        const res = await api.put(`/proveedores/${selectedSupplier.id_proveedor}`, form);
        if (res.data.success) {
          triggerNotification('Proveedor actualizado exitosamente.');
          fetchSuppliers();
          setShowModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al actualizar proveedor.', 'error');
        }
      } else {
        const res = await api.post('/proveedores', form);
        if (res.data.success) {
          triggerNotification('Proveedor creado exitosamente.');
          fetchSuppliers();
          setShowModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al crear proveedor.', 'error');
        }
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error de comunicación.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de desactivar este proveedor?')) {
      try {
        const res = await api.delete(`/proveedores/${id}`);
        if (res.data.success) {
          triggerNotification('Proveedor desactivado exitosamente.');
          fetchSuppliers();
        } else {
          triggerNotification(res.data.message || 'Error al desactivar proveedor.', 'error');
        }
      } catch (err) {
        console.error(err);
        triggerNotification('Error de comunicación.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-erp-text-primary flex items-center gap-2">
            <Truck className="text-erp-accent" size={24} /> Gestión de Proveedores
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Directorio de distribuidores comerciales para abastecimiento</p>
        </div>

        <button
          onClick={() => openModal()}
          className="px-5 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-erp-accent/15"
        >
          <Plus size={18} />
          <span>Nuevo Proveedor</span>
        </button>
      </div>

      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl p-4">
        <div className="relative max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search size={18} />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por razón social, nombre comercial o NIT..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
          />
        </div>
      </div>

      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-xs text-erp-text-muted font-semibold uppercase tracking-wider bg-slate-900/20">
                <th className="py-3 px-6">Razón Social</th>
                <th className="py-3 px-6">Nombre Comercial</th>
                <th className="py-3 px-6">NIT</th>
                <th className="py-3 px-6">Teléfono / Dirección</th>
                <th className="py-3 px-6">Correo</th>
                <th className="py-3 px-6 text-center">Estado</th>
                <th className="py-3 px-6 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm text-erp-text-primary">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-erp-text-muted">
                    Cargando proveedores...
                  </td>
                </tr>
              ) : filteredSuppliers.length > 0 ? (
                filteredSuppliers.map((s) => (
                  <tr key={s.id_proveedor} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-6 font-semibold">{s.nombre}</td>
                    <td className="py-4 px-6 text-erp-text-muted font-medium">{s.nombre_comercial || 'No especificado'}</td>
                    <td className="py-4 px-6 text-erp-accent font-mono font-medium">{s.nit}</td>
                    <td className="py-4 px-6">
                      <div>
                        <p className="text-erp-text-primary">{s.telefono || 'Sin teléfono'}</p>
                        <p className="text-xs text-erp-text-muted mt-0.5 truncate max-w-[200px]">{s.direccion || 'Sin dirección'}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-erp-text-muted">{s.correo || 'Sin correo'}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        s.estado 
                          ? 'bg-green-500/10 text-green-400' 
                          : 'bg-red-500/10 text-red-400'
                      }`}>
                        {s.estado ? 'Activo' : 'Desactivado'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => openModal(s)}
                          className="p-1.5 hover:bg-slate-700 rounded-lg text-erp-text-muted hover:text-erp-text-primary transition-all duration-150"
                          title="Editar proveedor"
                        >
                          <Edit size={16} />
                        </button>
                        {s.estado && (
                          <button
                            onClick={() => handleDelete(s.id_proveedor)}
                            className="p-1.5 hover:bg-red-500/20 rounded-lg text-erp-text-muted hover:text-red-400 transition-all duration-150"
                            title="Desactivar proveedor"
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
                    No se encontraron proveedores registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-erp-bg-secondary border border-slate-700/50 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/40">
              <h3 className="font-bold text-erp-text-primary">
                {selectedSupplier ? 'Editar Proveedor' : 'Registrar Proveedor'}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-erp-text-muted hover:text-erp-text-primary p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Razón Social *
                </label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Distribuidora Ferretera S.A."
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  NIT *
                </label>
                <input
                  type="text"
                  value={form.nit}
                  onChange={(e) => setForm({ ...form, nit: e.target.value })}
                  placeholder="Ej. 9823480021"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Nombre Comercial
                </label>
                <input
                  type="text"
                  value={form.nombre_comercial}
                  onChange={(e) => setForm({ ...form, nombre_comercial: e.target.value })}
                  placeholder="Ej. FerreTodo"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="Ej. 42358900"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                    Correo
                  </label>
                  <input
                    type="email"
                    value={form.correo}
                    onChange={(e) => setForm({ ...form, correo: e.target.value })}
                    placeholder="Ej. ventas@ferretodo.com"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Dirección Física
                </label>
                <input
                  type="text"
                  value={form.direccion}
                  onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                  placeholder="Ej. Av. Blanco Galindo Km 5"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Estado
                </label>
                <div className="flex items-center mt-2.5">
                  <input
                    type="checkbox"
                    id="supplier-estado"
                    checked={form.estado}
                    onChange={(e) => setForm({ ...form, estado: e.target.checked })}
                    className="w-4 h-4 rounded text-erp-accent bg-slate-900 border-slate-700 focus:ring-0"
                  />
                  <label htmlFor="supplier-estado" className="text-sm text-erp-text-primary ml-2 font-medium">
                    Proveedor Activo
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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

export default Suppliers;
