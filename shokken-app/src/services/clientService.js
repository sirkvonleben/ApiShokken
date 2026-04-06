import api from './api';

export const registerClient = async (username, password) => {
  const response = await api.post('/Auth/register', { username, password });
  return response.data;
};

export const loginClient = async (username, password) => {
  const response = await api.post('/Auth/login-client', { username, password });
  
  // 🌟 BLINDAJE: Solo dejamos pasar si es 'client'
  if (response.data && response.data.role === 'client') {
    localStorage.setItem('shokken_client_token', JSON.stringify(response.data));
    return response.data;
  } else {
    throw new Error("Credenciales inválidas para el portal de clientes.");
  }
};

export const getClientProfile = async (username) => {
  const response = await api.get(`/Auth/profile/${username}`);
  return response.data;
};

export const generateRedeemPin = async (username, pointsToUse) => {
  const response = await api.post('/Auth/generate-code', { username, pointsToUse });
  return response.data; 
};

export const claimReceiptCode = async (username, rewardCode) => {
  const response = await api.post('/Orders/claim-reward', { username, rewardCode });
  return response.data; 
};

// 🌟 AGREGAMOS EL LOGOUT DEL CLIENTE PARA EVITAR CONFLICTOS
export const logoutClient = () => {
  localStorage.removeItem('shokken_client_token');
};