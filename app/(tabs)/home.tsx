import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { productAPI } from '../../src/api/axiosConfig';
import { IMAGE_CONFIG } from '../../src/utils/constants';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 32) / 2 - 8;

export default function HomeScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    loadUserData();
    fetchProducts();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = products.filter(product =>
        product.nombreproducto.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.marca && product.marca.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.modelo && product.modelo.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [searchQuery, products]);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('userData');
      if (data) {
        setUserData(JSON.parse(data));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productAPI.getProducts();
      console.log('Productos cargados:', response.data.length);
      setProducts(response.data);
      setFilteredProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product: any) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.idproducto === product.idproducto);
      if (existingItem) {
        return prevCart.map(item =>
          item.idproducto === product.idproducto
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      } else {
        return [...prevCart, { ...product, cantidad: 1 }];
      }
    });
    Alert.alert('Producto añadido', `${product.nombreproducto} añadido al carrito`);
  };

  const removeFromCart = (productId: number) => {
    setCart(prevCart => prevCart.filter(item => item.idproducto !== productId));
  };

  const updateCartQuantity = (productId: number, cantidad: number) => {
    if (cantidad <= 0) {
      removeFromCart(productId);
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.idproducto === productId ? { ...item, cantidad } : item
        )
      );
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => {
      return total + (parseFloat(item.preciounitario) * item.cantidad);
    }, 0);
  };

  const handleCheckout = async () => {
    if (!userData) {
      Alert.alert('Error', 'Debes iniciar sesión para realizar una compra');
      return;
    }

    if (cart.length === 0) {
      Alert.alert('Carrito vacío', 'Añade productos al carrito primero');
      return;
    }

    try {
      Alert.alert(
        'Funcionalidad en desarrollo',
        'El proceso de compra se completará en la pantalla del carrito',
        [
          { 
            text: 'OK', 
            onPress: () => {
              router.push({
                pathname: '/cart',
                params: { cart: JSON.stringify(cart) }
              });
            }
          }
        ]
      );
    } catch (error) {
      console.error('Checkout error:', error);
      Alert.alert('Error', 'No se pudo completar la compra');
    }
  };

  const renderProductItem = ({ item }: any) => {
    // ✅ OBTENER IMAGEN BASE64 DESDE EL PRODUCTO
    const imageUrl = item.imagenBase64 || 
      (item.imagen && item.imagenTipo ? 
        IMAGE_CONFIG.processBase64Image(item.imagen, item.imagenTipo) : 
        null);
    
    return (
      <View style={styles.productCard}>
        {/* ✅ IMAGEN BASE64 DESDE LA BASE DE DATOS */}
        <View style={styles.imageContainer}>
          {imageUrl ? (
            <Image 
              source={{ uri: imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
              onError={(error) => {
                console.log('Error cargando imagen:', error.nativeEvent.error);
              }}
            />
          ) : (
            <View style={[styles.productImage, styles.defaultImage]}>
              <Text style={styles.productImageText}>
                {item.marca?.charAt(0)?.toUpperCase() || 
                 item.nombreproducto?.charAt(0)?.toUpperCase() || 'P'}
              </Text>
            </View>
          )}
        </View>
        
        {/* Información del producto */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.nombreproducto}
          </Text>
          <Text style={styles.productBrandModel} numberOfLines={1}>
            {item.marca} {item.modelo}
          </Text>
          <Text style={styles.productPrice}>
            ${parseFloat(item.preciounitario).toFixed(2)}
          </Text>
          <Text style={styles.productStock}>
            Stock: {item.stock}
          </Text>
          
          {/* Botón Añadir al Carrito */}
          <TouchableOpacity 
            style={[styles.addButton, item.stock <= 0 && styles.disabledButton]}
            onPress={() => addToCart(item)}
            disabled={item.stock <= 0}
          >
            <Text style={styles.addButtonText}>
              {item.stock > 0 ? 'Añadir al Carrito' : 'Sin Stock'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
      
      {/* HEADER SUPERIOR */}
      <View style={styles.header}>
<View style={styles.logoContainer}>
  <Image 
    source={require('../../assets/images/logo.jpg')}
    style={styles.logoImage}
    resizeMode="contain"
  />
  <Text style={styles.umaphoneLogo}>UmaPhone</Text>
</View>
        
        <View style={styles.searchCartContainer}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar productos..."
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <TouchableOpacity 
            style={styles.cartButton}
            onPress={() => {
              router.push({
                pathname: '/cart',
                params: { cart: JSON.stringify(cart) }
              });
            }}
          >
            <Text style={styles.cartIcon}>🛒</Text>
            {cart.length > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cart.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* LISTA DE PRODUCTOS */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProductItem}
        keyExtractor={(item) => item.idproducto.toString()}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.productsGrid}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📱</Text>
            <Text style={styles.emptyTitle}>No se encontraron productos</Text>
            <Text style={styles.emptyText}>
              {searchQuery 
                ? 'No hay productos que coincidan con tu búsqueda'
                : 'No hay productos disponibles en este momento'}
            </Text>
          </View>
        }
      />

      {/* NAVEGACIÓN INFERIOR */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={[styles.navButton, styles.activeNavButton]}>
          <Text style={[styles.navButtonText, styles.activeNavText]}>🏠 Inicio</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.navButton}
          onPress={() => router.push('/profile')}
        >
          <Text style={styles.navButtonText}>👤 Perfil</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    color: '#102A43',
    fontSize: 16,
  },
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
logoImage: {
  width: 40,
  height: 40,
  borderRadius: 8,
  marginRight: 10,
},
  umaphoneLogo: {
    fontSize: 20,
    fontWeight: '600',
    color: '#102A43',
  },
  searchCartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
  },
  searchIcon: {
    marginRight: 8,
    fontSize: 16,
    color: '#666',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#102A43',
  },
  cartButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cartIcon: {
    fontSize: 20,
    color: '#102A43',
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF6347',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  productsGrid: {
    padding: 8,
    paddingBottom: 80,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  productCard: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    marginBottom: 10,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8f8f8',
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  defaultImage: {
    backgroundColor: '#ADD8E6',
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
  },
  productName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 4,
    lineHeight: 18,
    height: 36,
  },
  productBrandModel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6347',
    marginBottom: 4,
  },
  productStock: {
    fontSize: 11,
    color: '#666',
    marginBottom: 10,
  },
  addButton: {
    backgroundColor: '#6a1b9a',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#CCCCCC',
  },
  addButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 50,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
    color: '#666',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 10,
  },
  activeNavButton: {
    backgroundColor: '#f0e6ff',
  },
  navButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginTop: 4,
  },
  activeNavText: {
    color: '#6a1b9a',
    fontWeight: 'bold',
  },
});