import api from './api';

export const getSalesStats = () => api.get('/Orders/metrics/sales');
export const getCookPerformance = () => api.get('/Orders/metrics/performance');
export const getProducts = () => api.get('/Products');
export const getActors = () => api.get('/Actors');
export const createActor = (nombre) => api.post('/Actors', { nombre });
export const deleteActor = (id) => api.delete(`/Actors/${id}`);
export const updateActor = (id, data) => api.put(`/Actors/${id}`, data);
export const createProduct = (productData) => api.post('/Products', productData);
export const updateProduct = (id, data) => api.put(`/Products/${id}`, data);
export const getOrderHistory = () => api.get('/Orders');
