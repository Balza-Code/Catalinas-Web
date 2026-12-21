// const API_URL = "http://localhost:4000/api/orders";
// src/services/orderService.js

// Vite inyectará automáticamente la URL correcta dependiendo de dónde esté corriendo
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const API_URL = `${BASE_URL}/orders`;

// ... resto del código

// Función auxiliar para obtener los encabezados con el token

export const getAuthHeaders = (isFormData = false) => {
  const token = localStorage.getItem("token");
  const headers = {};

  if (!isFormData) {
    // Para peticiones JSON
    headers['Content-type'] = 'application/json';
  }

  if (token) {
    // Añadimos el token de autorización
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers
};

const emitOrdersChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("orders:changed"));
  }
};

export const getOrders = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error("Error al obtener los pedidos");
  return await response.json();
};

export const getOrdersByUser = async (userId) => {
  const response = await fetch(`${API_URL}?user=${encodeURIComponent(userId)}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error("Error al obtener los pedidos del cliente");
  return await response.json();
};

export const createOrder = async (orderData) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(orderData),
  });
  if (!response.ok) {
    throw new Error(`Error al crear el pedido (status ${response.status})`);
  }
  const createdOrder = await response.json();
  emitOrdersChanged();
  return createdOrder;
};

export const updateOrder = async (id, updateData) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(updateData),
  });
  if (!response.ok) {
    let errMsg = `Error al actualizar el pedido (status ${response.status})`;
    try {
      const data = await response.json();
      if (data && data.mensaje) errMsg = data.mensaje;
    } catch (e) {
      // ignore JSON parse errors
    }
    throw new Error(errMsg);
  }
  const updatedOrder = await response.json();
  emitOrdersChanged();
  return updatedOrder;
};

export const registerPayment = async (orderId, formData) => {
  const response = await fetch(`${API_URL}/${orderId}/payments`, {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: formData
  });
  if (!response.ok) {
    let errMsg = `Error al registrar el pago (status ${response.status})`;
    try {
      const data = await response.json();
      if (data?.mensaje) errMsg = data.mensaje;
    } catch (error) {
      console.error('Error leyendo respuesta de registro de pago:', error);
    }
    throw new Error(errMsg);
  }
  const updatedOrder = await response.json();
  emitOrdersChanged();
  return updatedOrder;
};

export const uploadReceipt = registerPayment;

export const deleteOrder = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    let errMsg = `Error al eliminar el pedido (status ${response.status})`;
    try {
      const data = await response.json();
      if (data && data.mensaje) errMsg = data.mensaje;
    } catch (e) {
      // ignore JSON parse errors
    }
    throw new Error(errMsg);
  }
  const result = await response.json();
  emitOrdersChanged();
  return result;
};
