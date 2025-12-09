import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RootLayout() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    const loggedIn = await AsyncStorage.getItem('isLoggedIn');
    setIsLoggedIn(loggedIn === 'true');
  };

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: 'Registro', headerShown: true }} />
      <Stack.Screen name="cart" options={{ title: 'Carrito', headerShown: true }} />
      <Stack.Screen name="profile" options={{ title: 'Perfil', headerShown: true }} />
      <Stack.Screen name="admin" options={{ title: 'Administración', headerShown: true }} />
      <Stack.Screen name="productos" options={{ title: 'Productos', headerShown: true }} />
    </Stack>
  );
}