import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Clients from './pages/Clients';
import Suppliers from './pages/Suppliers';
import POS from './pages/POS';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route 
              path="productos" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Almacenista']}>
                  <Products />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="clientes" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Cajero']}>
                  <Clients />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="proveedores" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Almacenista']}>
                  <Suppliers />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="pos" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Cajero']}>
                  <POS />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="ventas" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Cajero']}>
                  <Sales />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="compras" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Almacenista']}>
                  <Purchases />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="inventario" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Almacenista']}>
                  <Inventory />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="reportes" 
              element={
                <ProtectedRoute allowedRoles={['Administrador']}>
                  <Reports />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
