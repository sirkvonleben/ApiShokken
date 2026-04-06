import { useState, useEffect } from 'react';
import { getProducts } from '../../services/productService';
import { useCart } from '../../store/CartContext';
import ProductModal from '../../components/menu/ProductModal';
import CheckoutModal from '../../components/cart/CheckoutModal';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null); 
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  
  // 1. CATEGORÍAS DEFINITIVAS
  const categories = ['Pizza', 'Hamburguesas', 'Chaufa', 'Pollo', 'Ramen', 'Bebidas'];
  
  // 2. INICIO AUTOMÁTICO EN PIZZA
  const [activeCategory, setActiveCategory] = useState(categories[0]);

  // 🌟 EXTRAEMOS totalPoints DEL CONTEXTO
  const { cart, addToCart, removeFromCart, cartTotal, totalPoints } = useCart(); 

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const data = await getProducts();
        console.log("📦 Shokken API - Menú sincronizado:", data);
        setProducts(data || []);
      } catch (error) {
        console.error("❌ Error al cargar el menú:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  // 3. FILTRADO ULTRA-PRECISO + REGLAS DE NEGOCIO
  const categoryProducts = products.filter(p => 
    p.category?.trim().toLowerCase() === activeCategory.toLowerCase() &&
    p.isAvailable === true && // Solo si está habilitado en el Backoffice
    p.stock > 0               // Solo si hay unidades disponibles
  );

  const promotions = categoryProducts.filter(p => p.isPromotion);
  const normalProducts = categoryProducts.filter(p => !p.isPromotion);

  const tabStyle = (cat) => {
    const isActive = activeCategory === cat;
    return {
      padding: '12px 30px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '1rem',
      fontWeight: 'bold',
      marginRight: '2px',
      backgroundColor: isActive ? '#ffffff' : '#8fa3d4', 
      color: isActive ? '#5b6ea1' : '#ffffff',
      borderRadius: '5px 5px 0 0',
      transition: 'all 0.2s',
      boxShadow: isActive ? '0 -2px 10px rgba(0,0,0,0.1)' : 'none'
    };
  };

  if (loading) return <h2 style={{ textAlign: 'center', marginTop: '100px', color: '#1d3557' }}>Cargando Shokken...</h2>;

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif', overflow: 'hidden', backgroundColor: '#f4f7f6' }}>
      
      {/* SECCIÓN IZQUIERDA (Menú) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* PESTAÑAS ESTILO FOLDER */}
        <div style={{ 
          display: 'flex', 
          backgroundColor: '#6a7fb4', 
          paddingTop: '10px',
          paddingLeft: '10px'
        }}>
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)} style={tabStyle(cat)}>
              {cat}
            </button>
          ))}
        </div>

        {/* CONTENIDO SCROLLABLE */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '30px', backgroundColor: '#fff' }}>
          
          {/* SECCIÓN PROMOCIONES */}
          {promotions.length > 0 && (
            <div style={{ marginBottom: '40px' }}>
              <h2 style={{ color: '#e63946', borderBottom: '2px solid #e63946', paddingBottom: '10px', marginBottom: '20px' }}>
                🔥 Promociones de {activeCategory}
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                {promotions.map(product => (
                  <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} isPromo />
                ))}
              </div>
            </div>
          )}

          {/* SECCIÓN PRODUCTOS NORMALES */}
          <div>
            <h2 style={{ color: '#1d3557', borderBottom: '2px solid #ddd', paddingBottom: '10px', marginBottom: '20px' }}>
              {activeCategory}
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
              {normalProducts.length > 0 ? (
                normalProducts.map(product => (
                  <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
                ))
              ) : (
                <div style={{ textAlign: 'center', width: '100%', padding: '60px', color: '#888' }}>
                  <p style={{ fontSize: '1.2rem' }}>No hay {activeCategory} disponibles por el momento.</p>
                  <p style={{ fontSize: '0.9rem' }}>Vuelve más tarde o consulta con el personal.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CARRITO (Lado derecho) */}
      <div style={{ width: '350px', backgroundColor: '#fff', borderLeft: '1px solid #ddd', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px', backgroundColor: '#1d3557', color: '#fff', textAlign: 'center' }}>
          <h2 style={{ margin: 0 }}>Tu Pedido</h2>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', marginTop: '50px', color: '#ccc' }}>
               <span style={{ fontSize: '3.5rem' }}>🛒</span>
               <p style={{ fontWeight: 'bold' }}>Tu bandeja está vacía</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.cartItemId} style={{ marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid #eee' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <h4 style={{ margin: 0 }}>{item.name}</h4>
                  <button onClick={() => removeFromCart(item.cartItemId)} style={{ background: 'none', border: 'none', color: '#e63946', cursor: 'pointer', fontSize: '1.1rem' }}>✕</button>
                </div>
                <p style={{ margin: '5px 0', color: '#e63946', fontWeight: 'bold' }}>S/ {item.itemTotal.toFixed(2)}</p>
              </div>
            ))
          )}
        </div>

        <div style={{ padding: '20px', backgroundColor: '#f8f9fa', borderTop: '1px solid #ddd' }}>
          
          {/* 🌟 RESUMEN DE PUNTOS GANADOS */}
          {cart.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#f57f17', fontWeight: 'bold', fontSize: '1.1rem' }}>
              <span>Puntos ganados:</span>
              <span>+{totalPoints} ⭐</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.3rem', fontWeight: 'bold', marginBottom: '15px' }}>
            <span>Total:</span>
            <span style={{ color: '#e63946' }}>S/ {cartTotal.toFixed(2)}</span>
          </div>
          <button 
            disabled={cart.length === 0}
            onClick={() => setIsCheckoutOpen(true)}
            style={{ 
              backgroundColor: cart.length === 0 ? '#ccc' : '#e63946', 
              color: '#fff', border: 'none', padding: '16px', borderRadius: '10px', 
              width: '100%', fontSize: '1.2rem', fontWeight: 'bold', cursor: cart.length === 0 ? 'default' : 'pointer',
              boxShadow: cart.length > 0 ? '0 4px 10px rgba(230, 57, 70, 0.3)' : 'none'
            }}>
            Pagar Pedido
          </button>
        </div>
      </div>

      {/* MODALES */}
      {selectedProduct && (
        <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={addToCart} />
      )}
      {isCheckoutOpen && (
        <CheckoutModal cart={cart} cartTotal={cartTotal} onClose={() => setIsCheckoutOpen(false)} onClearCart={() => window.location.reload()} />
      )}
    </div>
  );
}

function ProductCard({ product, onSelect, isPromo }) {
  return (
    <div style={{ 
      border: isPromo ? '2px solid #e63946' : '1px solid #eee', 
      padding: '25px 15px 15px 15px', // Ajustado el padding superior para los listones
      borderRadius: '12px', 
      width: '200px', 
      textAlign: 'center', 
      backgroundColor: '#fff',
      boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
      position: 'relative',
      overflow: 'hidden', // 🌟 CRÍTICO PARA QUE LAS ETIQUETAS NO SE SALGAN DE LOS BORDES
      transition: 'all 0.2s'
    }}>
      
      {/* 🌟 ETIQUETA DORADA DE PUNTOS */}
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: '#ffca28', // Amarillo dorado
        color: '#fff',
        padding: '5px 12px',
        borderBottomLeftRadius: '10px',
        fontWeight: 'bold',
        fontSize: '0.9rem',
        textShadow: '1px 1px 2px rgba(0,0,0,0.1)',
        zIndex: 2
      }}>
        {product.points || 5}pts
      </div>

      {/* 🌟 ETIQUETA PROMO AJUSTADA A LA IZQUIERDA */}
      {isPromo && (
        <div style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          backgroundColor: '#e63946', 
          color: '#fff', 
          padding: '5px 12px', 
          borderBottomRightRadius: '10px', 
          fontSize: '0.8rem', 
          fontWeight: 'bold', 
          zIndex: 2 
        }}>
          PROMO
        </div>
      )}

      <div style={{ height: '100px', backgroundColor: '#f9f9f9', borderRadius: '8px', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', marginTop: '10px' }}>
        {product.category?.toLowerCase() === 'bebidas' ? '🥤' : '🍔'}
      </div>
      <h3 style={{ fontSize: '1rem', margin: '10px 0', height: '40px', overflow: 'hidden', color: '#1d3557' }}>{product.name}</h3>
      <p style={{ color: '#e63946', fontWeight: 'bold', fontSize: '1.2rem' }}>S/ {product.price?.toFixed(2)}</p>
      <button 
        onClick={() => onSelect(product)}
        style={{ backgroundColor: '#1d3557', color: '#fff', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', width: '100%', fontWeight: 'bold' }}>
        Agregar
      </button>
    </div>
  );
}