import { createContext, useState, useContext } from 'react';

const CartContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);

  const getQuantityInCart = (productId) => {
    return cart.filter(item => item.id === productId).length;
  };

  const addToCart = (product, modifiers = []) => {
    const modifiersCost = modifiers.reduce((sum, mod) => sum + (Number(mod.price) || 0), 0);
    const itemTotal = Number(product.price) + modifiersCost;

    const newItem = {
      ...product,
      cartItemId: Date.now(), 
      selectedModifiers: modifiers,
      itemTotal: itemTotal,
      quantity: 1 
    };

    setCart((prevCart) => [...prevCart, newItem]);
  };

  const removeFromCart = (cartItemId) => {
    setCart((prevCart) => prevCart.filter(item => item.cartItemId !== cartItemId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (Number(item.itemTotal) || 0), 0);

  // 🌟 NUEVA LÓGICA: Calcular el total de puntos
  const totalPoints = cart.reduce((sum, item) => sum + (Number(item.points) || 5), 0);

  return (
    // Exportamos totalPoints para usarlo en el carrito
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, cartTotal, getQuantityInCart, clearCart, totalPoints }}>
      {children}
    </CartContext.Provider>
  );
};