import api from './api';

export const getProducts = async () => {
  try {
    // Hace un GET a http://localhost:5174/api/Products
    const response = await api.get('/Products');
    return response.data;
  } catch (error) {
    console.error("Error obteniendo el catálogo de Shokken:", error);
    throw error;
  }
};