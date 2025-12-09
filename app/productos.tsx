
import { ReactNativeFile } from '../src/types';

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { productAPI } from '../src/api/axiosConfig';
import { IMAGE_CONFIG } from '../src/utils/constants';

export default function ProductosScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [formData, setFormData] = useState({
    idproducto: '',
    nombreproducto: '',
    descripcion: '',
    marca: '',
    modelo: '',
    preciounitario: '',
    stock: '',
  });
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageType, setSelectedImageType] = useState<string | null>(null);
  const [mode, setMode] = useState<'add' | 'edit'>('add');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    checkAdminAccess();
    fetchProducts();
    requestPermissions();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = products.filter(product =>
        product.nombreproducto.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.marca.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.modelo.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [searchQuery, products]);

  const requestPermissions = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Necesitas permitir acceso a la galería para seleccionar imágenes');
      }
    } catch (error) {
      console.error('Error solicitando permisos:', error);
    }
  };

  const checkAdminAccess = async () => {
    try {
      const data = await AsyncStorage.getItem('userData');
      if (data) {
        const user = JSON.parse(data);
        setUserData(user);
        if (user.rol.id_rol !== 1) {
          Alert.alert('Acceso restringido', 'Solo administradores pueden acceder a esta sección');
          router.back();
        }
      } else {
        router.push('./(tabs)/');
      }
    } catch (error) {
      console.error('Error checking access:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productAPI.getProducts();
      setProducts(response.data);
      setFilteredProducts(response.data);
      console.log('✅ Productos cargados:', response.data.length);
    } catch (error) {
      console.error('Error fetching products:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos');
    } finally {
      setLoading(false);
    }
  };

 const testImageUpload = async () => {
  if (!selectedImage) {
    Alert.alert('Error', 'Selecciona una imagen primero');
    return;
  }

  try {
    console.log('🧪 Iniciando prueba de upload...');
    console.log('   Tipo URI:', selectedImage.substring(0, 50));
    
    const formData = new FormData();
    
    // Probar diferentes métodos según el tipo de URI
    if (selectedImage.startsWith('blob:')) {
      console.log('🔧 Usando método BLOB...');
      
      // Método 1: Convertir BLOB a File
      const response = await fetch(selectedImage);
      const blob = await response.blob();
      const file = new File([blob], 'test_image.jpg', { type: blob.type });
      formData.append('file', file);
      
    } else if (selectedImage.startsWith('file://')) {
      console.log('🔧 Usando método FILE URI...');
      
      // Método 2: Para URIs de archivo
      const fileName = selectedImage.split('/').pop() || 'test_image.jpg';
      formData.append('file', {
        uri: selectedImage,
        type: selectedImageType || 'image/jpeg',
        name: fileName,
      } as any);
      
    } else {
      console.log('❌ Tipo de URI no soportado:', selectedImage.substring(0, 30));
      Alert.alert('Error', 'Tipo de imagen no soportado');
      return;
    }
    
    console.log('📤 Enviando test...');
    const response = await productAPI.testUpload(formData);
    console.log('✅ Test exitoso:', response.data);
    
    Alert.alert('Test Exitoso', 
      `Servidor recibió:\n` +
      `Nombre: ${response.data.filename}\n` +
      `Tamaño: ${response.data.size} bytes\n` +
      `Tipo: ${response.data.contentType}`
    );
    
  } catch (error: any) {
    console.error('❌ Test falló:', error);
    console.error('❌ Error detallado:', error.response?.data || error.message);
    Alert.alert('Test Falló', error.response?.data?.error || error.message || 'Error desconocido');
  }
};

  const pickImage = async () => {
    try {
      console.log('📸 Abriendo selector de imágenes...');
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], // ✅ CORRECTO para expo-image-picker
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      console.log('📸 Resultado de ImagePicker:', result);

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        console.log('✅ Imagen seleccionada:', {
          uri: asset.uri.substring(0, 50) + '...',
          width: asset.width,
          height: asset.height,
          type: asset.type
        });
        
        setSelectedImage(asset.uri);
        
        // Determinar el tipo MIME
        let mimeType = asset.mimeType || 'image/jpeg';
        if (!asset.mimeType) {
          const extension = asset.uri.split('.').pop()?.toLowerCase();
          if (extension === 'png') mimeType = 'image/png';
          else if (extension === 'jpg' || extension === 'jpeg') mimeType = 'image/jpeg';
          else if (extension === 'gif') mimeType = 'image/gif';
        }
        
        setSelectedImageType(mimeType);
        console.log('📄 Tipo de imagen:', mimeType);
      } else {
        console.log('❌ Selección cancelada');
      }
    } catch (error) {
      console.error('❌ Error picking image:', error);
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  };

  const handleOpenAddModal = () => {
    setMode('add');
    setFormData({
      idproducto: '',
      nombreproducto: '',
      descripcion: '',
      marca: '',
      modelo: '',
      preciounitario: '',
      stock: '',
    });
    setSelectedImage(null);
    setSelectedImageType(null);
    setModalVisible(true);
  };

  const handleOpenEditModal = (product: any) => {
    setMode('edit');
    setSelectedProduct(product);
    setFormData({
      idproducto: product.idproducto.toString(),
      nombreproducto: product.nombreproducto,
      descripcion: product.descripcion || '',
      marca: product.marca || '',
      modelo: product.modelo || '',
      preciounitario: product.preciounitario.toString(),
      stock: product.stock.toString(),
    });
    
    // ✅ CARGAR IMAGEN BASE64 DESDE EL PRODUCTO
    if (product.imagenBase64) {
      setSelectedImage(product.imagenBase64);
      setSelectedImageType(product.imagenTipo);
      console.log('🖼️ Cargada imagen base64 existente');
    } else if (product.imagen && product.imagenTipo) {
      const base64Image = IMAGE_CONFIG.processBase64Image(product.imagen, product.imagenTipo);
      setSelectedImage(base64Image);
      setSelectedImageType(product.imagenTipo);
      console.log('🖼️ Procesada imagen desde BLOB');
    } else {
      setSelectedImage(null);
      setSelectedImageType(null);
      console.log('📭 Producto sin imagen');
    }
    
    setModalVisible(true);
  };

  const handleOpenDeleteModal = (product: any) => {
    setSelectedProduct(product);
    setDeleteModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setFormData({
      idproducto: '',
      nombreproducto: '',
      descripcion: '',
      marca: '',
      modelo: '',
      preciounitario: '',
      stock: '',
    });
    setSelectedImage(null);
    setSelectedImageType(null);
    setSelectedProduct(null);
  };

  const handleCloseDeleteModal = () => {
    setDeleteModalVisible(false);
    setSelectedProduct(null);
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.nombreproducto.trim()) {
      Alert.alert('Error', 'El nombre del producto es requerido');
      return false;
    }
    if (!formData.preciounitario || parseFloat(formData.preciounitario) <= 0) {
      Alert.alert('Error', 'El precio debe ser mayor a 0');
      return false;
    }
    if (!formData.stock || parseInt(formData.stock) < 0) {
      Alert.alert('Error', 'El stock debe ser un número válido');
      return false;
    }
    return true;
  };



// REEMPLAZA completamente la función createFormData:
const createFormData = async (): Promise<FormData> => {
  const formDataToSend = new FormData();
  
  console.log('📝 Creando FormData con datos:');
  console.log('- Nombre:', formData.nombreproducto);
  console.log('- Precio:', formData.preciounitario);
  console.log('- Stock:', formData.stock);
  console.log('- Imagen seleccionada:', selectedImage ? 'Sí' : 'No');
  console.log('- Tipo de URI:', selectedImage ? selectedImage.substring(0, 20) : 'N/A');
  
  // Agregar campos normales
  formDataToSend.append('nombreproducto', formData.nombreproducto);
  formDataToSend.append('descripcion', formData.descripcion || '');
  formDataToSend.append('marca', formData.marca || '');
  formDataToSend.append('modelo', formData.modelo || '');
  formDataToSend.append('preciounitario', formData.preciounitario);
  formDataToSend.append('stock', formData.stock);

  // ✅ CORREGIDO: Manejo de BLOB URIs (para web)
  if (selectedImage) {
    console.log('📤 Procesando imagen...');
    console.log('   URI:', selectedImage.substring(0, 50) + '...');
    console.log('   Tipo URI:', selectedImage.startsWith('blob:') ? 'BLOB (Web)' : 
                selectedImage.startsWith('file:') ? 'FILE (Dispositivo)' : 
                selectedImage.startsWith('data:') ? 'BASE64' : 'Desconocido');
    
    if (selectedImage.startsWith('blob:')) {
      // ✅ PARA WEB: Convertir BLOB a File
      console.log('🔧 Convertiendo BLOB a archivo...');
      
      try {
        // 1. Obtener el BLOB desde la URI
        const response = await fetch(selectedImage);
        const blob = await response.blob();
        
        console.log('   📊 Tamaño del BLOB:', blob.size, 'bytes');
        console.log('   📄 Tipo del BLOB:', blob.type);
        
        // 2. Crear un File desde el Blob
        const fileName = `producto_${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
        const file = new File([blob], fileName, { type: blob.type });
        
        console.log('   📁 Archivo creado:', fileName);
        
        // 3. Agregar al FormData
        formDataToSend.append('imagen', file);
        console.log('✅ Imagen BLOB convertida y añadida al FormData');
        
      } catch (error) {
        console.error('❌ Error convirtiendo BLOB:', error);
        console.warn('⚠️ Se enviará el producto sin imagen');
      }
      
    } else if (selectedImage.startsWith('file://') || selectedImage.startsWith('content://')) {
      // ✅ PARA DISPOSITIVO MÓVIL: URI local
      console.log('📤 Preparando imagen NUEVA para enviar...');
      
      // Extraer nombre de archivo de la URI
      const uriParts = selectedImage.split('/');
      const fileName = uriParts[uriParts.length - 1] || `producto_${Date.now()}.jpg`;
      
      // Determinar extensión y tipo MIME
      let fileExtension = 'jpg';
      let mimeType = selectedImageType || 'image/jpeg';
      
      if (fileName.includes('.')) {
        fileExtension = fileName.split('.').pop()?.toLowerCase() || 'jpg';
      }
      
      // Ajustar nombre de archivo si no tiene extensión
      const finalFileName = fileName.includes('.') 
        ? fileName 
        : `producto_${Date.now()}.${fileExtension}`;
      
      console.log('📁 Detalles de la imagen:');
      console.log('   Nombre:', finalFileName);
      console.log('   Tipo:', mimeType);
      console.log('   Extensión:', fileExtension);
      
      // ✅ Crear objeto archivo para React Native
      const file = {
        uri: selectedImage,
        type: mimeType,
        name: finalFileName,
      } as any;
      
      formDataToSend.append('imagen', file);
      console.log('✅ Imagen local añadida al FormData');
      
    } else if (selectedImage.startsWith('data:')) {
      // Es una imagen EXISTENTE en base64 (no la reenviamos)
      console.log('ℹ️ Imagen existente (base64), no se reenvía al servidor');
    } else {
      console.warn('⚠️ Tipo de URI desconocido:', selectedImage.substring(0, 30));
    }
  } else {
    console.log('📭 No hay imagen seleccionada');
  }
  
  // ✅ DEBUG: Verificar contenido del FormData
  console.log('🔍 Verificando FormData creado:');
  try {
    const formDataObj = formDataToSend as any;
    if (formDataObj._parts && Array.isArray(formDataObj._parts)) {
      console.log('   📊 Número de campos:', formDataObj._parts.length);
      formDataObj._parts.forEach((part: any[], index: number) => {
        const [key, value] = part;
        if (value instanceof File) {
          console.log(`     📷 [${index}] "${key}":`, {
            tipo: 'File object',
            name: value.name,
            type: value.type,
            size: value.size + ' bytes'
          });
        } else if (value && typeof value === 'object' && value.uri) {
          console.log(`     📷 [${index}] "${key}":`, {
            tipo: 'React Native File',
            name: value.name,
            type: value.type,
            uri: value.uri.substring(0, 30) + '...'
          });
        } else {
          console.log(`     📄 [${index}] "${key}":`, value);
        }
      });
    } else {
      console.log('   ℹ️ Estructura del FormData no disponible para inspección');
    }
  } catch (e) {
    console.log('   ℹ️ Error inspeccionando FormData:', e);
  }
  
  return formDataToSend;
};

  const handleSaveProduct = async () => {
    if (!validateForm()) return;

    setUploading(true);
    console.log('🔄 Iniciando guardado de producto...');
    
    try {
      // ✅ 1. Obtener FormData ASINCRÓNICAMENTE
      const formDataToSend = await createFormData();
      
      // ✅ 2. DEBUG: Verificar que tiene imagen
      const hasImage = selectedImage && selectedImage.startsWith('file://');
      console.log('📤 ¿Se enviará imagen?:', hasImage ? 'Sí' : 'No');
      
      let response;
      if (mode === 'add') {
        console.log('🆕 Creando NUEVO producto...');
        response = await productAPI.createProductWithImage(formDataToSend);
        console.log('✅ Producto creado:', response.data);
      } else {
        const id = parseInt(formData.idproducto);
        console.log(`🔄 Actualizando producto existente ID: ${id}`);
        
        response = await productAPI.updateProductWithImage(id, formDataToSend);
        console.log('✅ Producto actualizado:', {
          id: response.data.idproducto,
          nombre: response.data.nombreproducto,
          tieneImagen: response.data.imagen !== null,
          tamañoImagen: response.data.imagen?.length || 0
        });
        
        // ✅ VERIFICAR si la imagen se guardó
        if (response.data.imagen === null && hasImage) {
          console.warn('⚠️ ¡ATENCIÓN! La imagen NO se guardó en la base de datos');
          Alert.alert('Advertencia', 
            'El producto se actualizó pero la imagen puede no haberse guardado. ' +
            'Verifica los logs del servidor.'
          );
        } else if (response.data.imagen !== null && hasImage) {
          console.log('🎉 ¡Imagen guardada correctamente en base de datos!');
        }
      }

      Alert.alert('Éxito', 
        mode === 'add' ? 'Producto creado correctamente' : 'Producto actualizado correctamente');
      
      handleCloseModal();
      fetchProducts();
      
    } catch (error: any) {
      console.error('❌ Error completo al guardar producto:');
      console.error('   Mensaje:', error.message);
      console.error('   Código:', error.code);
      console.error('   URL:', error.config?.url);
      console.error('   Método:', error.config?.method);
      console.error('   Data:', error.response?.data);
      console.error('   Status:', error.response?.status);
      console.error('   Headers:', error.response?.headers);
      
      let errorMessage = 'No se pudo guardar el producto';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
      console.log('🏁 Finalizado proceso de guardado');
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;

    try {
      await productAPI.deleteProduct(selectedProduct.idproducto);
      Alert.alert('Éxito', 'Producto eliminado correctamente');
      handleCloseDeleteModal();
      fetchProducts();
    } catch (error: any) {
      console.error('Error deleting product:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudo eliminar el producto');
    }
  };

  const renderProductItem = ({ item }: any) => {
    // ✅ MOSTRAR IMAGEN BASE64
    const imageUrl = item.imagenBase64 || 
      (item.imagen && item.imagenTipo ? 
        IMAGE_CONFIG.processBase64Image(item.imagen, item.imagenTipo) : 
        null);
    
    return (
      <View style={styles.productCard}>
        <View style={styles.productImageContainer}>
          {imageUrl ? (
            <Image 
              source={{ uri: imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.productImage, { backgroundColor: '#ADD8E6' }]}>
              <Text style={styles.productImageText}>
                {item.marca?.charAt(0) || item.nombreproducto?.charAt(0) || 'P'}
              </Text>
            </View>
          )}
        </View>
        
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.nombreproducto}
          </Text>
          <Text style={styles.productDetails}>
            {item.marca} {item.modelo}
          </Text>
          <Text style={styles.productPrice}>
            ${parseFloat(item.preciounitario).toFixed(2)}
          </Text>
          <Text style={styles.productStock}>
            Stock: <Text style={item.stock > 0 ? styles.stockAvailable : styles.stockUnavailable}>
              {item.stock} unidades
            </Text>
          </Text>
        </View>

        <View style={styles.productActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleOpenEditModal(item)}
          >
            <Text style={styles.actionButtonText}>✏️</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleOpenDeleteModal(item)}
          >
            <Text style={styles.actionButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderModalContent = () => {
    return (
      <ScrollView style={styles.modalScrollView}>
        <Text style={styles.modalTitle}>
          {mode === 'add' ? 'Nuevo Producto' : 'Editar Producto'}
        </Text>
        
        {/* Botón de prueba */}
        {selectedImage && (
          <TouchableOpacity 
            style={styles.testButton}
            onPress={testImageUpload}
            disabled={uploading}
          >
            <Text style={styles.testButtonText}>🧪 Probar Subida de Imagen</Text>
          </TouchableOpacity>
        )}
        
        {/* Selector de imagen */}
        <TouchableOpacity 
          style={styles.imageSelector}
          onPress={pickImage}
          disabled={uploading}
        >
          {selectedImage ? (
            <Image 
              source={{ uri: selectedImage }}
              style={styles.selectedImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imagePlaceholderText}>📷 Seleccionar Imagen</Text>
              <Text style={styles.imagePlaceholderSubtext}>
                (Se guardará en la base de datos como BLOB)
              </Text>
            </View>
          )}
        </TouchableOpacity>
        
        {selectedImage && (
          <Text style={styles.imageInfo}>
            {selectedImage.startsWith('file://') ? '🆕 Imagen nueva' : '🖼️ Imagen existente'}
            {selectedImageType ? ` • ${selectedImageType}` : ''}
          </Text>
        )}

        <Text style={styles.inputLabel}>Nombre del Producto *</Text>
        <TextInput
          style={styles.modalInput}
          placeholder="Ej: iPhone 15 Pro"
          value={formData.nombreproducto}
          onChangeText={(text) => handleFormChange('nombreproducto', text)}
          editable={!uploading}
        />
        
        <Text style={styles.inputLabel}>Descripción</Text>
        <TextInput
          style={[styles.modalInput, styles.textArea]}
          placeholder="Descripción del producto..."
          value={formData.descripcion}
          onChangeText={(text) => handleFormChange('descripcion', text)}
          multiline
          numberOfLines={3}
          editable={!uploading}
        />
        
        <View style={styles.rowInputs}>
          <View style={styles.halfInput}>
            <Text style={styles.inputLabel}>Marca</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ej: Apple"
              value={formData.marca}
              onChangeText={(text) => handleFormChange('marca', text)}
              editable={!uploading}
            />
          </View>
          
          <View style={styles.halfInput}>
            <Text style={styles.inputLabel}>Modelo</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ej: iPhone 15 Pro"
              value={formData.modelo}
              onChangeText={(text) => handleFormChange('modelo', text)}
              editable={!uploading}
            />
          </View>
        </View>
        
        <View style={styles.rowInputs}>
          <View style={styles.halfInput}>
            <Text style={styles.inputLabel}>Precio *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="0.00"
              value={formData.preciounitario}
              onChangeText={(text) => handleFormChange('preciounitario', text)}
              keyboardType="decimal-pad"
              editable={!uploading}
            />
          </View>
          
          <View style={styles.halfInput}>
            <Text style={styles.inputLabel}>Stock *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="0"
              value={formData.stock}
              onChangeText={(text) => handleFormChange('stock', text)}
              keyboardType="number-pad"
              editable={!uploading}
            />
          </View>
        </View>
        
        <View style={styles.modalButtons}>
          <TouchableOpacity
            style={[styles.modalButton, styles.cancelButton]}
            onPress={handleCloseModal}
            disabled={uploading}
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.modalButton, styles.saveButton]}
            onPress={handleSaveProduct}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>
                {mode === 'add' ? 'Crear Producto' : 'Guardar Cambios'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6347" />
        <Text style={styles.loadingText}>Cargando productos...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Gestión de Productos</Text>
        
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleOpenAddModal}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Barra de búsqueda */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar productos..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.productCount}>
          {filteredProducts.length} {filteredProducts.length === 1 ? 'producto' : 'productos'}
        </Text>
      </View>

      {/* Lista de productos */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProductItem}
        keyExtractor={(item) => item.idproducto.toString()}
        contentContainerStyle={styles.productsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={styles.emptyTitle}>No hay productos</Text>
            <Text style={styles.emptyText}>
              {searchQuery 
                ? 'No se encontraron productos con esa búsqueda'
                : 'Agrega tu primer producto haciendo clic en el botón +'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.addFirstButton}
                onPress={handleOpenAddModal}
              >
                <Text style={styles.addFirstButtonText}>Agregar Producto</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Modal para agregar/editar producto */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {renderModalContent()}
          </View>
        </View>
      </Modal>

      {/* Modal de confirmación para eliminar */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={deleteModalVisible}
        onRequestClose={handleCloseDeleteModal}
      >
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContainer}>
            <Text style={styles.deleteModalTitle}>¿Eliminar Producto?</Text>
            
            {selectedProduct && (
              <View style={styles.productToDelete}>
                {selectedProduct.imagenBase64 ? (
                  <Image 
                    source={{ uri: selectedProduct.imagenBase64 }}
                    style={styles.deleteProductImage}
                  />
                ) : (
                  <View style={[styles.deleteProductImage, { backgroundColor: '#ADD8E6' }]}>
                    <Text style={styles.deleteProductImageText}>
                      {selectedProduct.marca?.charAt(0) || selectedProduct.nombreproducto?.charAt(0) || 'P'}
                    </Text>
                  </View>
                )}
                <Text style={styles.deleteProductName}>
                  {selectedProduct.nombreproducto}
                </Text>
                <Text style={styles.deleteProductPrice}>
                  ${parseFloat(selectedProduct.preciounitario).toFixed(2)}
                </Text>
              </View>
            )}
            
            <Text style={styles.deleteModalText}>
              Esta acción no se puede deshacer. ¿Estás seguro de que quieres eliminar este producto?
            </Text>
            
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity
                style={[styles.deleteModalButton, styles.cancelDeleteButton]}
                onPress={handleCloseDeleteModal}
              >
                <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.deleteModalButton, styles.confirmDeleteButton]}
                onPress={handleDeleteProduct}
              >
                <Text style={styles.confirmDeleteButtonText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#102A43',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 30,
    color: '#102A43',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#102A43',
  },
  addButton: {
    backgroundColor: '#FF6347',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  addButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 24,
  },
  searchContainer: {
    padding: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10,
    fontSize: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#102A43',
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    fontSize: 18,
    color: '#666',
  },
  productCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  productsList: {
    padding: 8,
    paddingBottom: 20,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 8,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  productImageContainer: {
    marginRight: 12,
  },
  productImage: {
    width: 70,
    height: 70,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImageText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 4,
  },
  productDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6347',
    marginBottom: 4,
  },
  productStock: {
    fontSize: 14,
    color: '#666',
  },
  stockAvailable: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  stockUnavailable: {
    color: '#F44336',
    fontWeight: '600',
  },
  productActions: {
    justifyContent: 'space-between',
    paddingLeft: 8,
  },
  actionButton: {
    backgroundColor: '#6a1b9a',
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  deleteButton: {
    backgroundColor: '#FF6347',
  },
  actionButtonText: {
    fontSize: 18,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  addFirstButton: {
    backgroundColor: '#FF6347',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addFirstButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '90%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalScrollView: {
    padding: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 20,
    textAlign: 'center',
  },
  // Botón de prueba
  testButton: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  testButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  imageSelector: {
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
    height: 150,
    justifyContent: 'center',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    alignItems: 'center',
    padding: 20,
  },
  imagePlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  imagePlaceholderSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  imageInfo: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
    marginTop: 12,
  },
  modalInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#102A43',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    flex: 1,
    marginRight: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
    marginBottom: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  cancelButton: {
    backgroundColor: '#f1f1f1',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#6a1b9a',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteModalContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    alignItems: 'center',
  },
  deleteModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 20,
    textAlign: 'center',
  },
  productToDelete: {
    alignItems: 'center',
    marginBottom: 20,
  },
  deleteProductImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  deleteProductImageText: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
  },
  deleteProductName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
    textAlign: 'center',
    marginBottom: 4,
  },
  deleteProductPrice: {
    fontSize: 16,
    color: '#FF6347',
    fontWeight: '600',
  },
  deleteModalText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  deleteModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  cancelDeleteButton: {
    backgroundColor: '#f1f1f1',
  },
  cancelDeleteButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmDeleteButton: {
    backgroundColor: '#F44336',
  },
  confirmDeleteButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});