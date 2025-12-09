import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image, 
} from 'react-native';
import { useRouter } from 'expo-router';
import { userAPI } from '../src/api/axiosConfig';

export default function RegisterScreen() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nombreUsuario: '',
    apellidoUsuario: '',
    correoUsuario: '',
    contrasena: '',
    confirmarContrasena: '',
    telefono: '',
    direccion: ''
  });
  
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'contrasena') {
      if (value.length > 0 && value.length < 8) {
        setPasswordError('La contraseña debe tener al menos 8 caracteres');
      } else {
        setPasswordError('');
      }
    }
  };

  const handleRegister = async () => {
    console.log('Intentando registrar...', formData);
    
    if (!formData.nombreUsuario.trim()) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }
    
    if (!formData.apellidoUsuario.trim()) {
      Alert.alert('Error', 'El apellido es requerido');
      return;
    }
    
    if (!formData.correoUsuario.trim()) {
      Alert.alert('Error', 'El correo electrónico es requerido');
      return;
    }
    
    if (!formData.contrasena.trim()) {
      Alert.alert('Error', 'La contraseña es requerida');
      return;
    }
    
    if (formData.contrasena.length < 8) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres');
      return;
    }
    
    if (formData.contrasena !== formData.confirmarContrasena) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    try {
      const userData = {
        nombreUsuario: formData.nombreUsuario,
        apellidoUsuario: formData.apellidoUsuario,
        correoUsuario: formData.correoUsuario,
        contrasena: formData.contrasena,
        telefono: formData.telefono || '',
        direccion: formData.direccion || '',
        rol: {
          id_rol: 2
        }
      };

      console.log('Enviando datos:', userData);
      
      const response = await userAPI.register(userData);
      console.log('Respuesta del servidor:', response.data);
      
      if (response.data && response.data.nombreUsuario) {
        Alert.alert(
          '¡Registro Exitoso!',
          'Usuario registrado correctamente',
          [
            { 
              text: 'OK', 
              onPress: () => {
                setFormData({
                  nombreUsuario: '',
                  apellidoUsuario: '',
                  correoUsuario: '',
                  contrasena: '',
                  confirmarContrasena: '',
                  telefono: '',
                  direccion: ''
                });
                router.replace('./(tabs)/');
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', response.data?.error || 'No se pudo crear la cuenta');
      }
    } catch (error: any) {
      console.error('Error en registro:', error);
      
      let errorMessage = 'Error en el servidor';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Error de Registro', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        
<View style={styles.logoContainer}>
  <Image 
    source={require('../assets/images/logo.jpg')}
    style={styles.logoImage}
    resizeMode="contain"
  />
</View>
        <Text style={styles.title}>CREAR PERFIL</Text>

        {/* Campos del formulario */}
        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="NOMBRE"
            value={formData.nombreUsuario}
            onChangeText={(text) => handleChange('nombreUsuario', text)}
            placeholderTextColor="#999"
            autoCapitalize="words"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            placeholder="APELLIDO"
            value={formData.apellidoUsuario}
            onChangeText={(text) => handleChange('apellidoUsuario', text)}
            placeholderTextColor="#999"
            autoCapitalize="words"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            placeholder="CORREO ELECTRÓNICO"
            value={formData.correoUsuario}
            onChangeText={(text) => handleChange('correoUsuario', text)}
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            placeholder="CONTRASEÑA"
            value={formData.contrasena}
            onChangeText={(text) => handleChange('contrasena', text)}
            placeholderTextColor="#999"
            secureTextEntry
            editable={!loading}
          />
          
          {passwordError ? (
            <Text style={styles.errorText}>{passwordError}</Text>
          ) : null}
          
          <TextInput
            style={styles.input}
            placeholder="CONFIRMAR CONTRASEÑA"
            value={formData.confirmarContrasena}
            onChangeText={(text) => handleChange('confirmarContrasena', text)}
            placeholderTextColor="#999"
            secureTextEntry
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            placeholder="TELÉFONO (OPCIONAL)"
            value={formData.telefono}
            onChangeText={(text) => handleChange('telefono', text)}
            placeholderTextColor="#999"
            keyboardType="phone-pad"
            editable={!loading}
          />
          
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="DIRECCIÓN (OPCIONAL)"
            value={formData.direccion}
            onChangeText={(text) => handleChange('direccion', text)}
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
            editable={!loading}
          />
        </View>

        {/* Botón de registro */}
        <TouchableOpacity 
          style={[styles.registerButton, loading && styles.disabledButton]} 
          onPress={handleRegister}
          disabled={loading || passwordError !== ''}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.registerButtonText}>REGISTRARSE</Text>
          )}
        </TouchableOpacity>

        {/* Enlace para volver al login */}
        <TouchableOpacity 
          onPress={() => router.replace('./(tabs)/')}
          style={styles.backButton}
          disabled={loading}
        >
          <Text style={styles.backButtonText}>← Volver al Login</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingVertical: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  logoImage: {
  width: 100,
  height: 100,
  borderRadius: 20,
},
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#102A43',
  },
  formContainer: {
    marginBottom: 25,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    marginBottom: 15,
    color: '#102A43',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#FF6347',
    fontSize: 14,
    fontWeight: '600',
    marginTop: -10,
    marginBottom: 10,
    marginLeft: 5,
  },
  registerButton: {
    backgroundColor: '#FF6347',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#FF6347',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: '#FF9C8A',
    opacity: 0.8,
  },
  registerButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  backButton: {
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 10,
  },
  backButtonText: {
    color: '#102A43',
    fontSize: 16,
    fontWeight: '500',
  },
});