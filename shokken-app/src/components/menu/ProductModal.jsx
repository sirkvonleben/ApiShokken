import { useState } from 'react';
import { useCart } from '../../store/CartContext'; // Asegúrate de que esta ruta sea correcta según tu proyecto

export default function ProductModal({ product, onClose, onAdd }) {
  const { getQuantityInCart } = useCart();
  const quantityInCart = getQuantityInCart(product.id);
  const stockAvailable = (product.stock || 0) - quantityInCart;
  const isOutOfStock = stockAvailable <= 0;

  // 🌟 ESTADO 1: Ingredientes que el cliente decide QUITAR
  const [removedIngredients, setRemovedIngredients] = useState([]);
  
  // 🌟 ESTADO 2: Adicionales que el cliente decide AGREGAR
  const [selectedExtras, setSelectedExtras] = useState([]);

  // Lógica para quitar/poner ingredientes base
  const toggleIngredient = (ingredient) => {
    if (removedIngredients.includes(ingredient)) {
      // Si ya lo había quitado, lo vuelve a poner (lo borra de la lista de removidos)
      setRemovedIngredients(removedIngredients.filter(item => item !== ingredient));
    } else {
      // Si lo desmarca, lo agrega a la lista de "Cosas sin..."
      setRemovedIngredients([...removedIngredients, ingredient]);
    }
  };

  // Lógica para agregar/quitar extras o salsas
  const toggleExtra = (sauce) => {
    const exists = selectedExtras.find(e => e.name === sauce.name);
    if (exists) {
      setSelectedExtras(selectedExtras.filter(e => e.name !== sauce.name));
    } else {
      setSelectedExtras([...selectedExtras, sauce]);
    }
  };

  // El precio base + lo que cuesten los extras seleccionados
  const currentTotal = product.price + selectedExtras.reduce((sum, extra) => sum + (extra.price || 0), 0);

  // Función final para agregar al carrito
  const handleAddToCart = () => {
    if (isOutOfStock) return;

    // 🌟 UNIFICAMOS TODO PARA EL CARRITO Y LA COCINA
    // Formateamos los ingredientes quitados como "Sin cebolla" (Precio 0)
    const sinIngredients = removedIngredients.map(ing => ({ 
      name: `Sin ${ing.toLowerCase()}`, 
      price: 0 
    }));

    // Formateamos los extras agregados
    const conExtras = selectedExtras.map(extra => ({ 
      name: extra.name, 
      price: extra.price || 0 
    }));

    // Juntamos ambos arreglos
    const finalModifiers = [...sinIngredients, ...conExtras];

    onAdd(product, finalModifiers); 
    onClose(); 
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      
      {/* 🌟 SCROLL APLICADO: Si hay muchos ingredientes, no se saldrá de la pantalla */}
      <div style={{ backgroundColor: '#fff', width: '550px', borderRadius: '15px', overflow: 'hidden', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
        
        <div style={{ height: '180px', backgroundColor: '#e63946', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', position: 'relative', flexShrink: 0 }}>
          <h2>[Foto Ampliada de {product.name}]</h2>
          <button onClick={onClose} style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
        </div>

        <div style={{ padding: '30px', overflowY: 'auto', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
            <div>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.8rem', color: '#1d3557' }}>{product.name}</h3>
              <p style={{ color: '#888', margin: 0 }}>Personaliza tu pedido a tu gusto.</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ backgroundColor: isOutOfStock ? '#ffebee' : '#e8f5e9', color: isOutOfStock ? '#e63946' : '#2e7d32', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '0.9rem' }}>
                Stock disp: {stockAvailable}
              </span>
            </div>
          </div>

          {/* ========================================= */}
          {/* SECCIÓN 1: INGREDIENTES (Para quitar)       */}
          {/* ========================================= */}
          {product.ingredients && product.ingredients.length > 0 && (
            <div style={{ marginBottom: '25px' }}>
              <h4 style={{ color: '#1d3557', borderBottom: '2px solid #f0f2f5', paddingBottom: '10px', marginBottom: '15px' }}>Ingredientes (Desmarca para quitar)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {product.ingredients.map((ing, index) => {
                  const isRemoved = removedIngredients.includes(ing);
                  return (
                    <label key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 15px', border: '1px solid #eee', borderRadius: '8px', cursor: isOutOfStock ? 'not-allowed' : 'pointer', backgroundColor: isRemoved ? '#fff' : '#f8f9fa', opacity: isOutOfStock ? 0.6 : 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', fontSize: '1.1rem', color: isRemoved ? '#888' : '#333', textDecoration: isRemoved ? 'line-through' : 'none' }}>
                        <input 
                          type="checkbox" 
                          checked={!isRemoved} // 🌟 Marcado si NO lo han quitado
                          onChange={() => toggleIngredient(ing)}
                          disabled={isOutOfStock}
                          style={{ width: '22px', height: '22px', marginRight: '15px', cursor: isOutOfStock ? 'not-allowed' : 'pointer' }}
                        />
                        {ing}
                      </div>
                      <span style={{ fontSize: '0.9rem', color: isRemoved ? '#e63946' : '#888', fontWeight: 'bold' }}>
                        {isRemoved ? 'Sin esto' : 'Incluido'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================= */}
          {/* SECCIÓN 2: ADICIONALES (Para agregar)       */}
          {/* ========================================= */}
          {product.hasSauces && product.sauces && product.sauces.length > 0 && (
            <div>
              <h4 style={{ color: '#1d3557', borderBottom: '2px solid #f0f2f5', paddingBottom: '10px', marginBottom: '15px' }}>Adicionales (Agrega a tu gusto)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {product.sauces.map((sauce, index) => {
                  const isSelected = selectedExtras.find(e => e.name === sauce.name);
                  return (
                    <label key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 15px', border: '1px solid #eee', borderRadius: '8px', cursor: isOutOfStock ? 'not-allowed' : 'pointer', backgroundColor: isSelected ? '#f8f9fa' : '#fff', opacity: isOutOfStock ? 0.6 : 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', fontSize: '1.1rem', color: '#333' }}>
                        <input 
                          type="checkbox" 
                          checked={!!isSelected}
                          onChange={() => toggleExtra(sauce)}
                          disabled={isOutOfStock}
                          style={{ width: '22px', height: '22px', marginRight: '15px', cursor: isOutOfStock ? 'not-allowed' : 'pointer' }}
                        />
                        {sauce.name}
                      </div>
                      <span style={{ fontWeight: 'bold', color: sauce.price > 0 ? '#e63946' : '#4caf50' }}>
                        {sauce.price > 0 ? `+ S/ ${sauce.price.toFixed(2)}` : 'Gratis'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Mensaje por si es un producto simple (como una Coca Cola) */}
          {(!product.ingredients || product.ingredients.length === 0) && (!product.hasSauces || !product.sauces || product.sauces.length === 0) && (
            <p style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', padding: '20px 0' }}>Este producto no tiene opciones de personalización.</p>
          )}
        </div>

        {/* Pie del Modal: Botón de Acción */}
        <div style={{ padding: '20px 30px', backgroundColor: '#f8f9fa', borderTop: '1px solid #eee', flexShrink: 0 }}>
          {isOutOfStock ? (
            <button 
              disabled
              style={{ width: '100%', backgroundColor: '#e0e0e0', color: '#888', padding: '15px', fontSize: '1.2rem', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'not-allowed' }}>
              ⚠️ Agotaste el stock de este producto
            </button>
          ) : (
            <button 
              onClick={handleAddToCart}
              style={{ width: '100%', backgroundColor: '#1d3557', color: '#fff', padding: '15px', fontSize: '1.3rem', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }}>
              Agregar al Pedido - S/ {currentTotal.toFixed(2)}
            </button>
          )}
        </div>
        
      </div>
    </div>
  );
}