import { useState } from 'react';
import { createOrder, verifyRedeemPin } from '../../services/orderService'; 
import { updateProduct } from '../../services/adminService'; 
import { useCart } from '../../store/CartContext'; 

export default function CheckoutModal({ cart, cartTotal, onClose, onClearCart }) {
  const { totalPoints } = useCart();
  const [step, setStep] = useState(1); 
  const [receiptType, setReceiptType] = useState(''); 
  const [documentNumber, setDocumentNumber] = useState('');
  
  // ESTADOS LIMPIOS PARA EL CANJE (Sin el Username)
  const [showRedeem, setShowRedeem] = useState(false);
  const [redeemPin, setRedeemPin] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  
  const [savedOrderData, setSavedOrderData] = useState(null); 
  const [isProcessing, setIsProcessing] = useState(false);

  const finalTotal = Math.max(0, cartTotal - discountAmount);

  const handleSelectReceipt = (type) => {
    setReceiptType(type);
    if (type === 'BOLETA') setStep(2); 
  };

  const handleValidateRUC = () => {
    if (documentNumber.length === 11) setStep(2); 
    else alert("El RUC debe tener 11 dígitos");
  };

  // 🌟 FUNCIÓN CORREGIDA: Verifica solo el PIN
  const handleVerifyPin = async () => {
    if (!redeemPin || redeemPin.length !== 4) {
      alert("Por favor, ingresa tu PIN de 4 dígitos.");
      return;
    }
    try {
      const data = await verifyRedeemPin(redeemPin);
      const discount = data.pointsLocked * 1.00; // 1 pto = 1 sol
      setDiscountAmount(discount);
      alert(`¡Hola ${data.username}! Se aplicará un descuento de S/ ${discount.toFixed(2)}`);
      setShowRedeem(false); // Cerramos el cajoncito si fue exitoso
    } catch (error) {
      console.error(error);
      alert("Tu código ha expirado o es incorrecto.");
    }
  };

  const handlePayment = async (method) => {
    setIsProcessing(true);

    const orderPayload = {
      orderNumber: Math.floor(Math.random() * 1000) + 1000,
      earnedPoints: totalPoints, // 🌟 AHORA SÍ ENVIAMOS LOS PUNTOS REALES
      actorId: "000000000000000000000000", 
      total: finalTotal, 
      totalAmount: finalTotal, 
      items: cart.map(item => ({
        skuSnapshot: item.id || "SKU-GENERIC",
        nameSnapshot: item.name,
        quantity: item.quantity || 1, 
        unitPrice: item.price,
        itemSubtotal: item.itemTotal,
        appliedModifiers: item.selectedModifiers ? item.selectedModifiers.map(mod => ({
          name: mod.name,
          cost: mod.price
        })) : []
      })),
      financialSummary: {
        generalSubtotal: finalTotal / 1.18, 
        igvTaxes: finalTotal - (finalTotal / 1.18), 
        totalAmount: finalTotal,
        paymentMethod: method,
        receiptType: receiptType
      }
    };

    try {
      // Enviamos la orden y el PIN (sin el username)
      const savedOrder = await createOrder(orderPayload, discountAmount > 0 ? redeemPin : null);
      
      const productsToUpdate = {};
      for (const item of cart) {
        if (item.id) {
          const qtyBought = item.quantity || 1;
          if (!productsToUpdate[item.id]) {
            productsToUpdate[item.id] = { originalItem: item, totalQtyToDeduct: 0 };
          }
          productsToUpdate[item.id].totalQtyToDeduct += qtyBought;
        }
      }

      for (const productId in productsToUpdate) {
        const { originalItem, totalQtyToDeduct } = productsToUpdate[productId];
        const newStock = Math.max(0, (originalItem.stock || 0) - totalQtyToDeduct);
        try {
          await updateProduct(productId, { ...originalItem, stock: newStock });
        } catch (stockErr) {
          console.error(`Omitiendo resta de stock para ${originalItem.name}:`, stockErr);
        }
      }

      setSavedOrderData(savedOrder); 
      setStep(3); 
    } catch (error) {
      alert("Hubo un problema procesando el pago. Intente de nuevo.");
      console.error(error);
      setIsProcessing(false);
    }
  };

  const handleFinish = () => {
    onClearCart(); 
    onClose();     
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
      <div style={{ backgroundColor: '#fff', width: '600px', minHeight: '400px', borderRadius: '15px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        
        {step < 3 && !isProcessing && (
          <button onClick={onClose} style={{ position: 'absolute', top: '15px', right: '15px', background: '#eee', border: 'none', borderRadius: '50%', width: '35px', height: '35px', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
        )}

        <div style={{ padding: '40px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {step === 1 && (
            <>
              <h2 style={{ color: '#1d3557' }}>¿Qué tipo de comprobante deseas?</h2>
              <div style={{ display: 'flex', gap: '20px', marginTop: '20px', width: '100%' }}>
                <button onClick={() => handleSelectReceipt('BOLETA')} style={{ flex: 1, padding: '30px', fontSize: '1.5rem', fontWeight: 'bold', backgroundColor: '#f4f4f4', border: '2px solid #ddd', borderRadius: '12px', cursor: 'pointer', color: '#1d3557' }}>
                  BOLETA
                </button>
                <button onClick={() => handleSelectReceipt('FACTURA')} style={{ flex: 1, padding: '30px', fontSize: '1.5rem', fontWeight: 'bold', backgroundColor: '#f4f4f4', border: '2px solid #ddd', borderRadius: '12px', cursor: 'pointer', color: '#1d3557' }}>
                  FACTURA
                </button>
              </div>

              {receiptType === 'FACTURA' && (
                <div style={{ marginTop: '30px', width: '100%' }}>
                  <input type="number" placeholder="Ingresa tu RUC (11 dígitos)" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} style={{ width: '100%', padding: '15px', fontSize: '1.2rem', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '15px', boxSizing: 'border-box' }} />
                  <button onClick={handleValidateRUC} style={{ width: '100%', backgroundColor: '#1d3557', color: '#fff', padding: '15px', fontSize: '1.2rem', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                    Validar RUC
                  </button>
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <div style={{ width: '100%' }}>
              {discountAmount > 0 ? (
                <>
                  <h3 style={{ margin: '0 0 5px 0', color: '#888', textDecoration: 'line-through' }}>Subtotal: S/ {cartTotal.toFixed(2)}</h3>
                  <h2 style={{ margin: '0 0 20px 0', fontSize: '2rem' }}>Total a Pagar: <span style={{ color: '#4caf50' }}>S/ {finalTotal.toFixed(2)}</span></h2>
                </>
              ) : (
                <h2 style={{ margin: '0 0 20px 0', fontSize: '2rem' }}>Total a Pagar: <span style={{ color: '#e63946' }}>S/ {finalTotal.toFixed(2)}</span></h2>
              )}
              
              <p style={{ color: '#666', marginBottom: '30px' }}>Selecciona tu método de pago</p>
              
              {isProcessing ? (
                <div style={{ padding: '50px' }}>
                  <h3 style={{ color: '#1d3557' }}>Procesando tu pedido...</h3>
                  <p>Por favor, no retires tu tarjeta ni cierres la aplicación.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', width: '100%' }}>
                  <div style={{ display: 'flex', gap: '15px', width: '100%' }}>
                    <button onClick={() => handlePayment('YAPE')} style={{ flex: 1, padding: '20px', fontSize: '1.2rem', fontWeight: 'bold', backgroundColor: '#742284', color: '#fff', border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Yape</button>
                    <button onClick={() => handlePayment('PLIN')} style={{ flex: 1, padding: '20px', fontSize: '1.2rem', fontWeight: 'bold', backgroundColor: '#00e1cc', color: '#000', border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Plin</button>
                  </div>
                  <button onClick={() => handlePayment('TARJETA')} style={{ width: '100%', padding: '20px', fontSize: '1.2rem', fontWeight: 'bold', backgroundColor: '#1d3557', color: '#fff', border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Tarjeta de Crédito / Débito</button>
                  
                  {/* 🌟 BOTÓN LIMPIO PARA CANJEAR PUNTOS */}
                  <div style={{ marginTop: '10px' }}>
                    {!showRedeem ? (
                      <button onClick={() => setShowRedeem(true)} style={{ width: '100%', padding: '15px', fontSize: '1.1rem', fontWeight: 'bold', backgroundColor: '#ffe082', color: '#555', border: '2px solid #ffca28', borderRadius: '12px', cursor: 'pointer' }}>
                        ⭐ Canjear Puntos
                      </button>
                    ) : (
                      <div style={{ backgroundColor: '#fff8e1', padding: '20px', borderRadius: '12px', border: '2px dashed #ffca28', animation: 'fadeIn 0.3s' }}>
                        <h4 style={{ margin: '0 0 15px 0', color: '#f57f17' }}>Ingresa tu Código de Canje</h4>
                        
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', justifyContent: 'center' }}>
                          <input 
                            type="number" 
                            placeholder="PIN de 4 dígitos" 
                            value={redeemPin} 
                            onChange={(e) => setRedeemPin(e.target.value)} 
                            maxLength="4" 
                            style={{ width: '200px', padding: '15px', borderRadius: '8px', border: '2px solid #ccc', textAlign: 'center', fontWeight: 'bold', fontSize: '1.5rem', letterSpacing: '5px' }} 
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button onClick={handleVerifyPin} style={{ flex: 1, backgroundColor: '#f57f17', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Aplicar Descuento</button>
                          <button onClick={() => setShowRedeem(false)} style={{ backgroundColor: '#eee', color: '#555', border: 'none', padding: '12px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Cancelar</button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          )}

          {/* VISTA 3: ÉXITO */}
          {step === 3 && savedOrderData && (
            <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
              <div style={{ width: '80px', height: '80px', backgroundColor: '#4caf50', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontSize: '3rem', margin: '0 auto 20px auto' }}>✓</div>
              <h1 style={{ color: '#4caf50', margin: '0 0 10px 0' }}>¡Pago Exitoso!</h1>
              <h2>TU PEDIDO ES EL <span style={{ fontSize: '3rem', color: '#e63946', display: 'block', marginTop: '10px' }}>#{savedOrderData.orderNumber}</span></h2>
              <p style={{ color: '#666', margin: '20px 0' }}>Acércate al monitor de sala para ver cuándo esté listo.</p>
              
              <div style={{ backgroundColor: '#fdf3e5', padding: '20px', borderRadius: '15px', border: '2px dashed #f57f17', margin: '20px 0' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#f57f17' }}>⭐ ¡Ganaste {savedOrderData.earnedPoints || 0} Puntos! ⭐</h4>
                <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#555' }}>Ingresa este código en tu portal para reclamarlos:</p>
                <div style={{ fontSize: '2rem', fontWeight: '900', color: '#1d3557', letterSpacing: '3px' }}>
                  {savedOrderData.rewardCode}
                </div>
                <p style={{ margin: '10px 0 0 0', fontSize: '0.8rem', color: '#888' }}>(Tómale una foto a esta pantalla o revisa tu ticket impreso)</p>
              </div>

              <button onClick={handleFinish} style={{ width: '100%', backgroundColor: '#1d3557', color: '#fff', padding: '15px', fontSize: '1.2rem', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer', marginTop: '10px' }}>
                Finalizar y Volver al Inicio
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}