import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userAPI, ticketAPI } from '../src/api/axiosConfig';

export default function ProfileScreen() {
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({
    nombreUsuario: '',
    apellidoUsuario: '',
    correoUsuario: '',
    telefono: '',
    direccion: '',
  });

  useEffect(() => {
    loadUserData();
    loadTickets();
  }, []);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('userData');
      if (data) {
        const user = JSON.parse(data);
        setUserData(user);
        setEditForm({
          nombreUsuario: user.nombreUsuario || '',
          apellidoUsuario: user.apellidoUsuario || '',
          correoUsuario: user.correoUsuario || '',
          telefono: user.telefono || '',
          direccion: user.direccion || '',
        });
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadTickets = async () => {
    try {
      setLoading(true);
      if (userData) {
        const response = await ticketAPI.getTicketsByUser(userData.idUsuario);
        setTickets(response.data);
      }
    } catch (error) {
      console.error('Error loading tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userData) {
      loadTickets();
    }
  }, [userData]);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await AsyncStorage.clear();
      router.replace('/');
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'No se pudo cerrar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!userData) return;

    try {
      const updatedUser = {
        ...userData,
        ...editForm,
      };

      const response = await userAPI.updateUser(userData.idUsuario, updatedUser);
      
      if (response.data) {
        await AsyncStorage.setItem('userData', JSON.stringify(response.data));
        setUserData(response.data);
        Alert.alert('Éxito', 'Perfil actualizado correctamente');
        setEditModalVisible(false);
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudo actualizar el perfil');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderTicket = (ticket: any) => (
    <View key={ticket.idTicket} style={styles.ticketCard}>
      <View style={styles.ticketHeader}>
        <Text style={styles.ticketId}>Orden #{ticket.idTicket}</Text>
        <Text style={styles.ticketDate}>{formatDate(ticket.fechaCompra)}</Text>
      </View>
      <View style={styles.ticketBody}>
        <Text style={styles.ticketProduct}>
          {ticket.producto?.nombreproducto || 'Producto no disponible'}
        </Text>
        <Text style={styles.ticketDetails}>
          Cantidad: {ticket.cantidad} | Total: ${parseFloat(ticket.total).toFixed(2)}
        </Text>
        <Text style={styles.ticketPayment}>
          Método: {ticket.metodoPago?.tipoPago || 'No especificado'}
        </Text>
      </View>
      <View style={styles.ticketStatus}>
        <Text style={[styles.statusBadge, styles.statusCompleted]}>Completado</Text>
      </View>
    </View>
  );

  if (!userData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6347" />
        <Text style={styles.loadingText}>Cargando perfil...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      
      {/* Header */}
      <View style={styles.header}>
<View style={styles.avatarContainer}>
  <Image 
    source={require('../assets/images/logo.jpg')}  // ⬅️ TU LOGO
    style={styles.avatar}
    resizeMode="cover"
  />
  <TouchableOpacity 
    style={styles.editAvatarButton}
    onPress={() => setEditModalVisible(true)}
  >
    <Text style={styles.editAvatarText}>✏️</Text>
  </TouchableOpacity>
</View>
        <Text style={styles.welcome}>
          ¡Hola, {userData.nombreUsuario} {userData.apellidoUsuario}!
        </Text>
        <Text style={styles.email}>{userData.correoUsuario}</Text>
        <Text style={styles.role}>
          {userData.rol?.nombre_rol === 'administrador' ? '👑 Administrador' : '👤 Cliente'}
        </Text>
      </View>

      {/* Información Personal */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Información Personal</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nombre:</Text>
          <Text style={styles.infoValue}>{userData.nombreUsuario} {userData.apellidoUsuario}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Correo:</Text>
          <Text style={styles.infoValue}>{userData.correoUsuario}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Teléfono:</Text>
          <Text style={styles.infoValue}>{userData.telefono || 'No especificado'}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Dirección:</Text>
          <Text style={styles.infoValue}>{userData.direccion || 'No especificada'}</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => setEditModalVisible(true)}
        >
          <Text style={styles.editButtonText}>Editar Perfil</Text>
        </TouchableOpacity>
      </View>

      {/* Historial de Compras */}
      <View style={styles.ticketsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Historial de Compras</Text>
          <Text style={styles.ticketCount}>{tickets.length} pedidos</Text>
        </View>
        
        {loading ? (
          <ActivityIndicator size="small" color="#FF6347" style={styles.loadingIndicator} />
        ) : tickets.length > 0 ? (
          tickets.map(renderTicket)
        ) : (
          <View style={styles.emptyTickets}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={styles.emptyText}>No hay pedidos aún</Text>
            <Text style={styles.emptySubtext}>Realiza tu primera compra</Text>
            <TouchableOpacity 
              style={styles.shopButton}
              onPress={() => router.push('/(tabs)/home')}
            >
              <Text style={styles.shopButtonText}>Ver Productos</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* BOTÓN CERRAR SESIÓN */}
      <TouchableOpacity 
        style={styles.logoutButton}
        onPress={handleLogout}
        disabled={loading}
      >
        <Text style={styles.logoutButtonText}>
          {loading ? 'Cerrando...' : 'Cerrar Sesión'}
        </Text>
      </TouchableOpacity>

      {/* Modal de Edición */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Editar Perfil</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Nombre"
              value={editForm.nombreUsuario}
              onChangeText={(text) => setEditForm({...editForm, nombreUsuario: text})}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Apellido"
              value={editForm.apellidoUsuario}
              onChangeText={(text) => setEditForm({...editForm, apellidoUsuario: text})}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Correo"
              value={editForm.correoUsuario}
              onChangeText={(text) => setEditForm({...editForm, correoUsuario: text})}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Teléfono"
              value={editForm.telefono}
              onChangeText={(text) => setEditForm({...editForm, telefono: text})}
              keyboardType="phone-pad"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Dirección"
              value={editForm.direccion}
              onChangeText={(text) => setEditForm({...editForm, direccion: text})}
              multiline
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleUpdateProfile}
              >
                <Text style={styles.saveButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Navegación inferior */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navButton}
          onPress={() => router.push('/(tabs)/home')}
        >
          <Text style={styles.navButtonText}>🏠 Inicio</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.navButton, styles.activeNavButton]}>
          <Text style={[styles.navButtonText, styles.activeNavButtonText]}>👤 Perfil</Text>
        </TouchableOpacity>
      </View>

    </ScrollView>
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
    color: '#102A43',
  },
  header: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: 'white',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 5,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FF6347',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  editAvatarText: {
    fontSize: 16,
  },
  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 5,
    textAlign: 'center',
  },
  email: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  role: {
    fontSize: 14,
    color: '#6a1b9a',
    fontWeight: '600',
    backgroundColor: '#f0e6ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  infoSection: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 20,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 16,
    color: '#102A43',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  editButton: {
    backgroundColor: '#6a1b9a',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  editButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  ticketsSection: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 20,
    elevation: 3,
    marginBottom: 100,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  ticketCount: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f1f1f1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  loadingIndicator: {
    marginVertical: 30,
  },
  ticketCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6a1b9a',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#102A43',
  },
  ticketDate: {
    fontSize: 12,
    color: '#666',
  },
  ticketBody: {
    marginBottom: 12,
  },
  ticketProduct: {
    fontSize: 14,
    fontWeight: '600',
    color: '#102A43',
    marginBottom: 4,
  },
  ticketDetails: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  ticketPayment: {
    fontSize: 13,
    color: '#666',
  },
  ticketStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusCompleted: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  emptyTickets: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#102A43',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  shopButton: {
    backgroundColor: '#FF6347',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shopButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#FF6347',
    marginHorizontal: 16,
    marginBottom: 100,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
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
    padding: 24,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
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
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#6a1b9a',
  },
  saveButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 10,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  activeNavButton: {
    backgroundColor: '#f0e6ff',
    marginHorizontal: 10,
    borderRadius: 10,
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#102A43',
  },
  activeNavButtonText: {
    color: '#6a1b9a',
  },
});