// ============================================
// TIPOS PARA REACT NATIVE + SPRING BOOT
// ============================================

// Tipo para archivos en React Native
export interface ReactNativeFile {
  uri: string;
  type: string;
  name: string;
}

// Tipo para valores en FormData
export type FormDataValue = string | Blob | ReactNativeFile | any;

// Tipo para productos
export interface Producto {
  idproducto: number;
  nombreproducto: string;
  descripcion?: string;
  marca?: string;
  modelo?: string;
  preciounitario: number;
  stock: number;
  imagen?: any;
  imagenTipo?: string;
  imagenBase64?: string;
}

// Tipo para usuario
export interface Usuario {
  idUsuario: number;
  nombreUsuario: string;
  apellidoUsuario: string;
  correoUsuario: string;
  contrasena: string;
  telefono?: string;
  direccion?: string;
  rol: {
    id_rol: number;
    nombre_rol: string;
  };
}

// Tipo para ticket
export interface Ticket {
  idTicket: number;
  usuario: Usuario;
  producto: Producto;
  metodoPago: {
    idMetodoPago: number;
    tipoPago: string;
  };
  cantidad: number;
  total: number;
  fechaCompra: string;
}

// Tipo para rol
export interface Rol {
  id_rol: number;
  nombre_rol: string;
}

// Tipo para método de pago
export interface MetodoPago {
  idMetodoPago: number;
  tipoPago: string;
}

// Response de API
export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
}