
import { ReactNativeFile } from '../../src/types';

import axios from 'axios';


// ✅ CONFIGURACIÓN PARA PRODUCCIÓN
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://umaphone-backend-production.up.railway.app/api';

// Axios para JSON
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  timeout: 30000,
});

// ✅ Axios para FormData (imágenes) - SIN Content-Type
const apiMultipart = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  // ❌ NO establecer Content-Type, axios lo hará automáticamente para FormData
});


// Luego, modifica el interceptor para usar el tipo correcto:
// En el interceptor, añade esta verificación:
apiMultipart.interceptors.request.use(
  (config) => {
    console.log('══════════════════════════════════════════════════════');
    console.log('📤 INTERCEPTOR: Enviando request multipart:');
    console.log('   🌐 URL:', config.url);
    console.log('   📝 Método:', config.method?.toUpperCase());
    console.log('   📊 ¿Es FormData?:', config.data instanceof FormData);
    
    if (config.data instanceof FormData) {
      console.log('   🔍 Contenido del FormData:');
      
      const formData = config.data as any;
      
      if (formData._parts && Array.isArray(formData._parts)) {
        console.log(`   📊 Campos encontrados: ${formData._parts.length}`);
        
        formData._parts.forEach((part: any[], index: number) => {
          const [key, value] = part;
          
          // ✅ Verificar si es un objeto File nativo
          if (value instanceof File) {
            console.log(`     📷 [${index}] "${key}":`, {
              tipo: 'File (nativo)',
              name: value.name,
              type: value.type,
              size: value.size + ' bytes',
              lastModified: new Date(value.lastModified).toLocaleTimeString()
            });
          }
          // ✅ Verificar si es un objeto React Native
          else if (value && typeof value === 'object' && 'uri' in value) {
            const file = value as any;
            console.log(`     📷 [${index}] "${key}":`, {
              tipo: 'React Native File',
              name: file.name || 'Sin nombre',
              type: file.type || 'Desconocido',
              uri: file.uri ? file.uri.substring(0, 30) + '...' : 'Sin URI'
            });
          }
          // ✅ Verificar si es un Blob
          else if (value instanceof Blob) {
            console.log(`     📷 [${index}] "${key}":`, {
              tipo: 'Blob',
              type: value.type,
              size: value.size + ' bytes'
            });
          }
          else {
            console.log(`     📄 [${index}] "${key}":`, 
              typeof value === 'string' && value.length > 50 
                ? value.substring(0, 50) + '...' 
                : value);
          }
        });
      } else {
        console.log('     ℹ️ No se puede inspeccionar estructura del FormData');
      }
      
      console.log('   📋 Headers:', config.headers);
    }
    console.log('══════════════════════════════════════════════════════');
    
    return config;
  },
  (error) => {
    console.error('❌ Error en request multipart:', error);
    return Promise.reject(error);
  }
);
// Interceptor para errores
api.interceptors.response.use(
  (response) => {
    console.log(`✅ Response ${response.status}: ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', error.message);
    console.error('   URL:', error.config?.url);
    console.error('   Method:', error.config?.method);
    
    if (error.code === 'ECONNABORTED') {
      error.message = 'El servidor está tardando demasiado en responder.';
    } else if (error.response) {
      const { status, data } = error.response;
      console.error('   Status:', status);
      console.error('   Data:', data);
      
      if (status === 404) {
        error.message = 'Recurso no encontrado';
      } else if (status === 500) {
        error.message = 'Error interno del servidor';
      } else if (data?.error) {
        error.message = data.error;
      }
    } else if (error.request) {
      console.error('   No response received');
      error.message = 'No se pudo conectar al servidor. Verifica que Spring Boot esté corriendo.';
    }
    
    return Promise.reject(error);
  }
);

// ✅ SERVICIOS API COMPLETOS
export const userAPI = {
  login: (correo: string, contrasena: string) => 
    api.get(`/Usuario/login?correo=${encodeURIComponent(correo)}&contrasena=${encodeURIComponent(contrasena)}`),
  
  register: (userData: any) => 
    api.post('/Usuario/guardar', userData),
  
  getUsers: () => 
    api.get('/Usuario/mostrar'),
  
  getUserById: (id: number) => 
    api.get(`/Usuario/buscar/${id}`),
  
  updateUser: (id: number, userData: any) => 
    api.put(`/Usuario/actualizar/${id}`, userData),
  
  deleteUser: (id: number) => 
    api.delete(`/Usuario/eliminar/${id}`),
  
  getUsersByRole: (roleId: number) => 
    api.get(`/Usuario/por-rol/${roleId}`),
};

export const productAPI = {
  // Productos con imágenes base64
  getProducts: () => 
    api.get('/Producto/mostrar'),
  
  getProductById: (id: number) => 
    api.get(`/Producto/buscar/${id}`),
  
  searchProducts: (query: string) => 
    api.get(`/Producto/buscar?nombre=${encodeURIComponent(query)}`),
  
  createProduct: (productData: any) => 
    api.post('/Producto/guardar', productData),
  
  updateProduct: (id: number, productData: any) => 
    api.put(`/Producto/actualizar/${id}`, productData),
  
  deleteProduct: (id: number) => 
    api.delete(`/Producto/eliminar/${id}`),
  
  // ✅ Productos con imágenes (FormData para BLOB)
  createProductWithImage: (formData: FormData) => 
    apiMultipart.post('/Producto/guardar-con-imagen', formData),
  
  updateProductWithImage: (id: number, formData: FormData) => 
    apiMultipart.put(`/Producto/actualizar-con-imagen/${id}`, formData),
  
  // ✅ Endpoint de prueba
  testUpload: (formData: FormData) => 
    apiMultipart.post('/Producto/test-upload', formData),
  
  // ✅ Obtener imagen específica
  getProductImage: (id: number) => 
    api.get(`/Producto/imagen/${id}`),
  
  // ✅ Listado rápido (sin imágenes grandes)
  getQuickList: () => 
    api.get('/Producto/listado-rapido'),
};

export const ticketAPI = {
  getTickets: () => 
    api.get('/Ticket/mostrar'),
  
  getTicketById: (id: number) => 
    api.get(`/Ticket/buscar/${id}`),
  
  getTicketsByUser: (userId: number) => 
    api.get(`/Ticket/usuario/${userId}`),
  
  createTicket: (ticketData: any) => 
    api.post('/Ticket/guardar', ticketData),
  
  deleteTicket: (id: number) => 
    api.delete(`/Ticket/eliminar/${id}`),
};

export const rolAPI = {
  getRoles: () => 
    api.get('/Rol/mostrar'),
  
  createRole: (roleData: any) => 
    api.post('/Rol/guardar', roleData),
};

export const paymentAPI = {
  getPaymentMethods: () => 
    api.get('/MetodoPago/mostrar'),
  
  createPaymentMethod: (data: any) => 
    api.post('/MetodoPago/guardar', data),
};

// Función para probar conexión
export const testConnection = async () => {
  try {
    console.log('🔍 Probando conexión a:', API_BASE_URL);
    const response = await api.get('/Producto/mostrar');
    console.log('✅ Conexión exitosa. Productos:', response.data.length);
    return true;
  } catch (error: any) {
    console.error('❌ Error de conexión:', error.message);
    return false;
  }
};

export default api;