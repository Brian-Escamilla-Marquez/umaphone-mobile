// ✅ constants.ts - CONFIGURACIÓN PARA IMÁGENES BASE64

export const API_BASE_URL = 'http://localhost:8080';
export const API_URL = `${API_BASE_URL}/api`;

export const USER_ROLES = {
  ADMIN: 1,
  CLIENTE: 2
};

export const ROLE_NAMES: Record<number, string> = {
  1: 'Administrador',
  2: 'Cliente'
};

export const PAYMENT_METHODS = [
  { id: 1, name: 'Tarjeta de Crédito' },
  { id: 2, name: 'Tarjeta de Débito' },
  { id: 3, name: 'PayPal' },
  { id: 4, name: 'Efectivo' }
];

// ✅ CONFIGURACIÓN DE IMÁGENES BASE64
export const IMAGE_CONFIG = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  
  DEFAULT_PLACEHOLDER: 'https://via.placeholder.com/150/ADD8E6/FFFFFF?text=UMA',
  
  // Función para procesar imagen base64
  processBase64Image: (base64Data: string | null, imageType: string | null): string | null => {
    if (!base64Data || !imageType) {
      return null;
    }
    
    // Si ya es una URL base64 completa
    if (base64Data.startsWith('data:')) {
      return base64Data;
    }
    
    // Si es solo el string base64, construir la URL
    return `data:${imageType};base64,${base64Data}`;
  },
  
  isValidImageType: (mimeType: string): boolean => {
    if (!mimeType) return false;
    return IMAGE_CONFIG.ALLOWED_TYPES.includes(mimeType.toLowerCase());
  },
  
  isValidImageSize: (size: number): boolean => {
    return size <= IMAGE_CONFIG.MAX_SIZE;
  }
};

export const APP_ROUTES = {
  LOGIN: './(tabs)/',
  HOME: '/(tabs)/home',
  REGISTER: '/register',
  CART: '/cart',
  PROFILE: '/profile',
  ADMIN: '/admin',
  PRODUCTS_MANAGEMENT: '/productos'
};

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Error de conexión. Verifica tu internet.',
  SERVER_ERROR: 'Error del servidor. Intenta más tarde.',
  LOGIN_FAILED: 'Correo o contraseña incorrectos.',
  REGISTER_FAILED: 'No se pudo crear la cuenta.',
  IMAGE_UPLOAD_ERROR: 'Error al subir la imagen.',
  IMAGE_SIZE_ERROR: 'La imagen es demasiado grande (máximo 10MB).',
  IMAGE_TYPE_ERROR: 'Tipo de imagen no válido. Usa JPG, PNG o GIF.'
};

export const APP_COLORS = {
  PRIMARY: '#6a1b9a',
  SECONDARY: '#FF6347',
  BACKGROUND: '#F0F8FF',
  SURFACE: '#FFFFFF',
  TEXT_PRIMARY: '#102A43',
  TEXT_SECONDARY: '#666666',
  SUCCESS: '#4CAF50',
  ERROR: '#F44336',
  WARNING: '#FF9800',
  INFO: '#2196F3',
  BORDER: '#E0E0E0'
};

export const UTILS = {
  formatPrice: (price: number | string | null | undefined): string => {
    if (price === null || price === undefined) return '$0.00';
    
    const num = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(num)) return '$0.00';
    
    return `$${num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  },
  
  formatDate: (dateString: string | Date): string => {
    if (!dateString) return 'Fecha no disponible';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Fecha inválida';
    
    return date.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },
  
  isValidEmail: (email: string): boolean => {
    if (!email || typeof email !== 'string') return false;
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  },
  
  isValidPassword: (password: string): boolean => {
    if (!password || typeof password !== 'string') return false;
    return password.length >= 8;
  },
  
  getInitials: (name?: string, lastName?: string): string => {
    const first = name?.charAt(0)?.toUpperCase() || '';
    const last = lastName?.charAt(0)?.toUpperCase() || '';
    return `${first}${last}` || 'U';
  }
};