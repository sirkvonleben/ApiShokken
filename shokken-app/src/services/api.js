import axios from 'axios';

// Configuramos la URL base apuntando a tu backend en .NET
const api = axios.create({
  baseURL: 'http://localhost:5174/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

export default api;