import api from './api';

// 🌟 YA NO ENVÍA EL USUARIO, SOLO EL PIN
export const createOrder = async (orderData, redeemPin = null) => {
  try {
    const payload = {
      OrderData: orderData,
      RedeemPin: redeemPin
    };
    const response = await api.post('/Orders', payload);
    return response.data;
  } catch (error) {
    console.error("Error al crear la orden en Shokken:", error);
    throw error;
  }
};

// 🌟 NUEVO: VERIFICA EL DESCUENTO SOLO CON EL PIN DE 4 DÍGITOS
export const verifyRedeemPin = async (pin) => {
  try {
    const response = await api.get(`/Auth/verify-pin/${pin}`);
    return response.data; // Devuelve los puntos bloqueados
  } catch (error) {
    console.error("Error validando el PIN:", error);
    throw new Error("PIN inválido");
  }
};

export const getOrders = async () => {
  try {
    const response = await api.get('/Orders');
    return response.data;
  } catch (error) {
    console.error("Error obteniendo el historial de órdenes:", error);
    throw error;
  }
};

export const updateOrderStatus = async (orderNumber, status, cookName = null) => {
  try {
    const response = await api.put(`/Orders/${orderNumber}/status`, {
      newStatus: status,
      cookName: cookName
    });
    return response.data;
  } catch (error) {
    console.error(`Error actualizando el pedido ${orderNumber}:`, error);
    throw error;
  }
};