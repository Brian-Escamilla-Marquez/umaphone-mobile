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
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userAPI, productAPI, ticketAPI, rolAPI } from '../src/api/axiosConfig';

export default function AdminScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('usuarios');
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (userData) {
      loadData();
    }
  }, [activeTab, userData]);

  const checkAdminAccess = async () => {
    try {
      const data = await AsyncStorage.getItem('userData');
      if (data) {
        const user = JSON.parse(data);
        setUserData(user);
        
        // Verificar si es administrador
        if (user.rol?.id_rol !== 1 && user.rol?.id_rol !== 1) {
          Alert.alert('Acceso denegado', 'Solo administradores pueden acceder a esta sección');
          router.back();
          return;
        }
        
        // Cargar roles para el formulario
        await loadRoles();
      } else {
        router.push('./(tabs)/');
      }
    } catch (error) {
      console.error('Error checking admin access:', error);
      Alert.alert('Error', 'No se pudo verificar el acceso');
    }
  };

  const loadRoles = async () => {
    try {
      const response = await rolAPI.getRoles();
      setRoles(response.data);
    } catch (error) {
      console.error('Error loading roles:', error);
    }
  };

  const loadData = async () => {
    if (!userData) return;
    
    try {
      setLoading(true);
      
      switch (activeTab) {
        case 'usuarios':
          await loadUsuarios();
          break;
        case 'productos':
          // No cargamos productos aquí, se redirige a otra pantalla
          break;
        case 'tickets':
          await loadTickets();
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'No se pudieron cargar los datos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadUsuarios = async () => {
    try {
      console.log('🔍 Cargando usuarios...');
      const response = await userAPI.getUsers();
      console.log('✅ Usuarios cargados:', response.data.length);
      setUsuarios(response.data);
    } catch (error: any) {
      console.error('❌ Error cargando usuarios:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudieron cargar los usuarios');
      setUsuarios([]);
    }
  };

  const loadTickets = async () => {
    try {
      console.log('🔍 Cargando tickets...');
      const response = await ticketAPI.getTickets();
      console.log('✅ Tickets cargados:', response.data.length);
      setTickets(response.data);
    } catch (error: any) {
      console.error('❌ Error cargando tickets:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudieron cargar los tickets');
      setTickets([]);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleOpenModal = (type: string, data?: any) => {
    setModalType(type);
    
    if (type === 'usuario' && data) {
      // Preparar datos del usuario para edición
      setFormData({
        idUsuario: data.idUsuario,
        nombreUsuario: data.nombreUsuario || '',
        apellidoUsuario: data.apellidoUsuario || '',
        correoUsuario: data.correoUsuario || '',
        telefono: data.telefono || '',
        direccion: data.direccion || '',
        contrasena: '', // No mostrar contraseña existente
        rol: data.rol ? {
          id_rol: data.rol.id_rol,
          nombre_rol: data.rol.nombre_rol
        } : { id_rol: 2 }
      });
    } else if (type === 'producto') {
      // Redirigir a la pantalla de productos
      router.push('/productos');
      return;
    }
    
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setFormData({});
    setModalType('');
  };

const handleSaveUsuario = async () => {
  if (!formData.nombreUsuario || !formData.correoUsuario) {
    Alert.alert('Error', 'Nombre y correo son obligatorios');
    return;
  }

  try {
    // Crear objeto base de usuario
    const usuarioData: any = {
      nombreUsuario: formData.nombreUsuario,
      apellidoUsuario: formData.apellidoUsuario || '',
      correoUsuario: formData.correoUsuario,
      telefono: formData.telefono || '',
      direccion: formData.direccion || '',
      rol: formData.rol || { id_rol: 2 }
    };

    // ✅ CORRECCIÓN: Añadir contraseña solo si existe
    const hasPassword = formData.contrasena && formData.contrasena.trim() !== '';
    
    if (hasPassword) {
      usuarioData.contrasena = formData.contrasena;
    }

    let response;
    if (formData.idUsuario) {
      console.log('🔄 Actualizando usuario ID:', formData.idUsuario);
      
      // Para actualización, solo incluir contraseña si se proporcionó una nueva
      response = await userAPI.updateUser(formData.idUsuario, usuarioData);
      Alert.alert('Éxito', 'Usuario actualizado correctamente');
      
    } else {
      // Para nuevo usuario, verificar que tenga contraseña
      if (!hasPassword) {
        Alert.alert('Error', 'La contraseña es requerida para nuevo usuario');
        return;
      }
      
      console.log('🆕 Creando nuevo usuario');
      response = await userAPI.register(usuarioData);
      Alert.alert('Éxito', 'Usuario creado correctamente');
    }

    console.log('✅ Usuario guardado:', response.data);
    handleCloseModal();
    loadUsuarios();

  } catch (error: any) {
    console.error('❌ Error guardando usuario:', error);
    Alert.alert('Error', error.response?.data?.error || 'No se pudo guardar el usuario');
  }
};
  const handleDelete = async (type: string, id: number) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Estás seguro de que quieres eliminar este ${type}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              if (type === 'usuario') {
                // No permitir eliminar al propio administrador
                if (id === userData?.idUsuario) {
                  Alert.alert('Error', 'No puedes eliminar tu propia cuenta');
                  return;
                }
                await userAPI.deleteUser(id);
              } else if (type === 'ticket') {
                await ticketAPI.deleteTicket(id);
              }
              
              Alert.alert('Éxito', `${type} eliminado correctamente`);
              loadData(); // Recargar datos
              
            } catch (error: any) {
              console.error('Error deleting:', error);
              Alert.alert('Error', error.response?.data?.error || `No se pudo eliminar el ${type}`);
            }
          },
        },
      ]
    );
  };

  const renderUsuarios = () => (
    <FlatList
      data={usuarios}
      keyExtractor={(item) => item.idUsuario?.toString() || Math.random().toString()}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                {item.nombreUsuario?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.cardTitle}>
                {item.nombreUsuario || 'Sin nombre'} {item.apellidoUsuario || ''}
              </Text>
              <Text style={styles.cardSubtitle}>
                {item.rol?.nombre_rol || 'Sin rol'} • {item.correoUsuario || 'Sin correo'}
              </Text>
            </View>
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardText}>📧 {item.correoUsuario || 'No especificado'}</Text>
            <Text style={styles.cardText}>📞 {item.telefono || 'No especificado'}</Text>
            {item.direccion ? (
              <Text style={styles.cardText} numberOfLines={2}>📍 {item.direccion}</Text>
            ) : null}
          </View>
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleOpenModal('usuario', item)}
            >
              <Text style={styles.actionButtonText}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDelete('usuario', item.idUsuario)}
              disabled={item.idUsuario === userData?.idUsuario}
            >
              <Text style={styles.actionButtonText}>
                {item.idUsuario === userData?.idUsuario ? 'Tú' : 'Eliminar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>👤</Text>
          <Text style={styles.emptyTitle}>No hay usuarios</Text>
          <Text style={styles.emptyText}>
            {loading ? 'Cargando...' : 'No se encontraron usuarios registrados'}
          </Text>
          <TouchableOpacity
            style={styles.addButtonEmpty}
            onPress={() => handleOpenModal('usuario')}
          >
            <Text style={styles.addButtonText}>➕ Agregar Usuario</Text>
          </TouchableOpacity>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#FF6347']}
        />
      }
    />
  );

  const renderTickets = () => (
    <FlatList
      data={tickets}
      keyExtractor={(item) => item.idTicket?.toString() || Math.random().toString()}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Ticket #{item.idTicket}</Text>
            <Text style={styles.cardDate}>
              {item.fechaCompra ? formatDate(item.fechaCompra) : 'Fecha no disponible'}
            </Text>
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardText}>
              👤 Cliente: {item.usuario?.nombreUsuario || 'Desconocido'} {item.usuario?.apellidoUsuario || ''}
            </Text>
            <Text style={styles.cardText}>
              📱 Producto: {item.producto?.nombreproducto || 'Producto eliminado'}
            </Text>
            <Text style={styles.cardText}>📦 Cantidad: {item.cantidad || 0}</Text>
            <Text style={styles.cardText}>💰 Total: ${parseFloat(item.total || 0).toFixed(2)}</Text>
            <Text style={styles.cardText}>
              💳 Método: {item.metodoPago?.tipoPago || 'No especificado'}
            </Text>
          </View>
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDelete('ticket', item.idTicket)}
            >
              <Text style={styles.actionButtonText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🎫</Text>
          <Text style={styles.emptyTitle}>No hay ventas</Text>
          <Text style={styles.emptyText}>
            {loading ? 'Cargando...' : 'No se encontraron tickets de venta'}
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#FF6347']}
        />
      }
    />
  );

  const renderModalContent = () => {
    if (modalType === 'usuario') {
      const isEdit = !!formData.idUsuario;
      
      return (
        <ScrollView style={styles.modalScrollView}>
          <Text style={styles.modalTitle}>
            {isEdit ? 'Editar Usuario' : 'Nuevo Usuario'}
          </Text>
          
          <Text style={styles.inputLabel}>Nombre *</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Nombre"
            value={formData.nombreUsuario || ''}
            onChangeText={(text) => setFormData({...formData, nombreUsuario: text})}
          />
          
          <Text style={styles.inputLabel}>Apellido</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Apellido"
            value={formData.apellidoUsuario || ''}
            onChangeText={(text) => setFormData({...formData, apellidoUsuario: text})}
          />
          
          <Text style={styles.inputLabel}>Correo Electrónico *</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="correo@ejemplo.com"
            value={formData.correoUsuario || ''}
            onChangeText={(text) => setFormData({...formData, correoUsuario: text})}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <Text style={styles.inputLabel}>Teléfono</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="555-1234"
            value={formData.telefono || ''}
            onChangeText={(text) => setFormData({...formData, telefono: text})}
            keyboardType="phone-pad"
          />
          
          <Text style={styles.inputLabel}>Dirección</Text>
          <TextInput
            style={[styles.modalInput, styles.textArea]}
            placeholder="Dirección completa"
            value={formData.direccion || ''}
            onChangeText={(text) => setFormData({...formData, direccion: text})}
            multiline
            numberOfLines={3}
          />
          
          <Text style={styles.inputLabel}>Contraseña {!isEdit ? '*' : '(dejar en blanco para no cambiar)'}</Text>
          <TextInput
            style={styles.modalInput}
            placeholder={isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}
            value={formData.contrasena || ''}
            onChangeText={(text) => setFormData({...formData, contrasena: text})}
            secureTextEntry
          />
          
          <Text style={styles.inputLabel}>Rol *</Text>
          <View style={styles.roleSelector}>
            {roles.map(role => (
              <TouchableOpacity
                key={role.id_rol}
                style={[
                  styles.roleButton,
                  formData.rol?.id_rol === role.id_rol && styles.selectedRoleButton
                ]}
                onPress={() => setFormData({...formData, rol: { id_rol: role.id_rol, nombre_rol: role.nombre_rol }})}
              >
                <Text style={[
                  styles.roleButtonText,
                  formData.rol?.id_rol === role.id_rol && styles.selectedRoleButtonText
                ]}>
                  {role.nombre_rol}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={handleCloseModal}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, styles.saveButton]}
              onPress={handleSaveUsuario}
            >
              <Text style={styles.saveButtonText}>
                {isEdit ? 'Guardar Cambios' : 'Crear Usuario'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }
    
    return null;
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Fecha inválida';
    }
  };

  if (!userData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6347" />
        <Text style={styles.loadingText}>Verificando acceso...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Panel de Administración</Text>
          <Text style={styles.headerSubtitle}>
            Hola, {userData.nombreUsuario} 👋
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={async () => {
            await AsyncStorage.clear();
            router.replace('./(tabs)/');
          }}
        >
          <Text style={styles.logoutButtonText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'usuarios' && styles.activeTab]}
          onPress={() => setActiveTab('usuarios')}
        >
          <Text style={[styles.tabText, activeTab === 'usuarios' && styles.activeTabText]}>
            👥 Usuarios
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'productos' && styles.activeTab]}
          onPress={() => router.push('/productos')}
        >
          <Text style={[styles.tabText, activeTab === 'productos' && styles.activeTabText]}>
            📱 Productos
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tickets' && styles.activeTab]}
          onPress={() => setActiveTab('tickets')}
        >
          <Text style={[styles.tabText, activeTab === 'tickets' && styles.activeTabText]}>
            🧾 Ventas
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contenido principal */}
      <View style={styles.content}>
        {activeTab === 'usuarios' && renderUsuarios()}
        {activeTab === 'tickets' && renderTickets()}
        {activeTab === 'productos' && (
          <View style={styles.redirectContainer}>
            <Text style={styles.redirectText}>
              Redirigiendo a gestión de productos...
            </Text>
            <ActivityIndicator size="large" color="#FF6347" style={styles.redirectSpinner} />
            <TouchableOpacity
              style={styles.redirectButton}
              onPress={() => router.push('/productos')}
            >
              <Text style={styles.redirectButtonText}>Ir a Productos</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Botón flotante para agregar usuario */}
      {activeTab === 'usuarios' && (
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => handleOpenModal('usuario')}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Modal para agregar/editar usuario */}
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
    backgroundColor: '#F0F8FF',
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
    padding: 20,
    backgroundColor: 'white',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  logoutButton: {
    backgroundColor: '#FF6347',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginLeft: 10,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 15,
    padding: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  activeTab: {
    backgroundColor: '#6a1b9a',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  redirectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  redirectText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  redirectSpinner: {
    marginVertical: 20,
  },
  redirectButton: {
    backgroundColor: '#6a1b9a',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: 20,
  },
  redirectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6a1b9a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  cardDate: {
    fontSize: 12,
    color: '#666',
  },
  cardBody: {
    marginBottom: 16,
  },
  cardText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#6a1b9a',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: '#FF6347',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 60,
    marginTop: 20,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 20,
    color: '#666',
  },
  emptyTitle: {
    fontSize: 20,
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
  addButtonEmpty: {
    backgroundColor: '#6a1b9a',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#FF6347',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  floatingButtonText: {
    color: 'white',
    fontSize: 30,
    fontWeight: 'bold',
    lineHeight: 30,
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
    maxHeight: '85%',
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
  roleSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
  },
  roleButton: {
    backgroundColor: '#f1f1f1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedRoleButton: {
    backgroundColor: '#6a1b9a',
  },
  roleButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  selectedRoleButtonText: {
    color: 'white',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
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
});