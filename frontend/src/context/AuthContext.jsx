import React, { createContext, useState, useEffect } from 'react';
import api from '../utils/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('vinitools_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('vinitools_user');
    const storedToken = localStorage.getItem('vinitools_token');
    
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { success, token: userToken, user: userData, message } = response.data;
      
      if (success) {
        localStorage.setItem('vinitools_token', userToken);
        localStorage.setItem('vinitools_user', JSON.stringify(userData));
        
        setToken(userToken);
        setUser(userData);
        return { success: true };
      } else {
        return { success: false, message: message || 'Error al iniciar sesión' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Error de conexión con el servidor' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('vinitools_token');
    localStorage.removeItem('vinitools_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
