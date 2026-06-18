import React, { useState, useEffect } from 'react';
import api from '../utils/axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Users, 
  Check, 
  X
} from 'lucide-react';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  
  const [form, setForm] = useState({
    nombre: '',
    nit: '',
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

  const fetchClients = async () => {
    try {
      setLoading(true);
      const res = await api.get('/clientes');
      if (res.data.success) {
        setClients(res.data.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification('Error al cargar clientes.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = clients.filter(c => 
    c.nombre.toLowerCase().includes(search.toLowerCase()) ||
    c.nit.toLowerCase().includes(search.toLowerCase()) ||
    (c.correo && c.correo.toLowerCase().includes(search.toLowerCase()))
  );

  const openModal = (client = null) => {
    if (client) {
      setSelectedClient(client);
      setForm({
        nombre: client.nombre,
        nit: client.nit,
        telefono: client.telefono || '',
        correo: client.correo || '',
        estado: client.estado
      });
    } else {
      setSelectedClient(null);
      setForm({
        nombre: '',
        nit: '',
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
      triggerNotification('Nombre y NIT son obligatorios.', 'error');
      return;
    }

    try {
      if (selectedClient) {
        const res = await api.put(`/clientes/${selectedClient.id_cliente}`, form);
        if (res.data.success) {
          triggerNotification('Cliente actualizado exitosamente.');
          fetchClients();
          setShowModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al actualizar cliente.', 'error');
        }
      } else {
        const res = await api.post('/clientes', form);
        if (res.data.success) {
          triggerNotification('Cliente creado exitosamente.');
          fetchClients();
          setShowModal(false);
        } else {
          triggerNotification(res.data.message || 'Error al crear cliente.', 'error');
        }
      }
    } catch (err) {
      console.error(err);
      triggerNotification(err.response?.data?.message || 'Error de comunicación.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de desactivar este cliente?')) {
      try {
        const res = await api.delete(`/clientes/${id}`);
        if (res.data.success) {
          triggerNotification('Cliente desactivado exitosamente.');
          fetchClients();
        } else {
          triggerNotification(res.data.message || 'Error al desactivar cliente.', 'error');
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
            <Users className="text-erp-accent" size={24} /> Gestión de Clientes
          </h1>
          <p className="text-sm text-erp-text-muted mt-1">Directorio de clientes y cuentas de la ferretería</p>
        </div>

        <button
          onClick={() => openModal()}
          className="px-5 py-2.5 bg-erp-accent hover:bg-erp-accent-dark text-white rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-erp-accent/15"
        >
          <Plus size={18} />
          <span>Nuevo Cliente</span>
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
            placeholder="Buscar por nombre, NIT o correo..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary placeholder-slate-500 focus:outline-none focus:border-erp-accent transition-all duration-200 text-sm"
          />
        </div>
      </div>

      <div className="bg-erp-bg-secondary border border-slate-700/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-xs text-erp-text-muted font-semibold uppercase tracking-wider bg-slate-900/20">
                <th className="py-3 px-6">Cliente</th>
                <th className="py-3 px-6">NIT / Documento</th>
                <th className="py-3 px-6">Teléfono</th>
                <th className="py-3 px-6">Correo</th>
                <th className="py-3 px-6 text-center">Estado</th>
                <th className="py-3 px-6 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-sm text-erp-text-primary">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-erp-text-muted">
                    Cargando clientes...
                  </td>
                </tr>
              ) : filteredClients.length > 0 ? (
                filteredClients.map((c) => (
                  <tr key={c.id_cliente} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-6 font-semibold">{c.nombre}</td>
                    <td className="py-4 px-6 text-erp-accent font-mono font-medium">{c.nit}</td>
                    <td className="py-4 px-6 text-erp-text-muted">{c.telefono || 'Sin teléfono'}</td>
                    <td className="py-4 px-6 text-erp-text-muted">{c.correo || 'Sin correo'}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.estado 
                          ? 'bg-green-500/10 text-green-400' 
                          : 'bg-red-500/10 text-red-400'
                      }`}>
                        {c.estado ? 'Activo' : 'Desactivado'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => openModal(c)}
                          className="p-1.5 hover:bg-slate-700 rounded-lg text-erp-text-muted hover:text-erp-text-primary transition-all duration-150"
                          title="Editar cliente"
                        >
                          <Edit size={16} />
                        </button>
                        {c.estado && (
                          <button
                            onClick={() => handleDelete(c.id_cliente)}
                            className="p-1.5 hover:bg-red-500/20 rounded-lg text-erp-text-muted hover:text-red-400 transition-all duration-150"
                            title="Desactivar cliente"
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
                  <td colSpan="6" className="py-8 text-center text-erp-text-muted">
                    No se encontraron clientes registrados.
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
                {selectedClient ? 'Editar Cliente' : 'Registrar Cliente'}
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
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Juan Pérez Ramos"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  NIT / Documento Identidad *
                </label>
                <input
                  type="text"
                  value={form.nit}
                  onChange={(e) => setForm({ ...form, nit: e.target.value })}
                  placeholder="Ej. 10203040"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                  placeholder="Ej. 78945612"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-erp-text-primary focus:outline-none focus:border-erp-accent text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-erp-text-muted mb-2">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  value={form.correo}
                  onChange={(e) => setForm({ ...form, correo: e.target.value })}
                  placeholder="Ej. juan@correo.com"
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
                    id="client-estado"
                    checked={form.estado}
                    onChange={(e) => setForm({ ...form, estado: e.target.checked })}
                    className="w-4 h-4 rounded text-erp-accent bg-slate-900 border-slate-700 focus:ring-0"
                  />
                  <label htmlFor="client-estado" className="text-sm text-erp-text-primary ml-2 font-medium">
                    Cliente Activo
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

export default Clients;
