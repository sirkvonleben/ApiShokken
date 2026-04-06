import api from './api'; 

export const login = async (username, password) => {
  const response = await api.post('/Auth/login', { username, password });
  
  // 🌟 BLINDAJE: Solo dejamos pasar si el backend confirma que es 'admin'
  if (response.data && response.data.role === 'admin') {
    localStorage.setItem('shokken_admin_token', JSON.stringify(response.data));
    return response.data;
  } else {
    // Si es un cliente intentando entrar por la puerta trasera, lanzamos error
    throw new Error("No tienes permisos de administrador.");
  }
};

export const initAdmin = () => {
  return api.post('/Auth/init');
};

export const logout = () => {
  localStorage.removeItem('shokken_admin_token');
};

export const getCurrentUser = () => {
  const userStr = localStorage.getItem('shokken_admin_token');
  if (userStr) {
    return JSON.parse(userStr);
  }
  return null;
};

export const isAuthenticated = () => {
  return getCurrentUser() !== null;
};