import { useState, useEffect, useRef } from 'react';
import { getOrders } from '../../services/orderService';

export default function Monitor() {
  const [pending, setPending] = useState([]);
  const [preparing, setPreparing] = useState([]);
  const [ready, setReady] = useState([]);
  const prevReadyIds = useRef(new Set());

  const playNotification = () => {
    console.log("🔔 ¡DING! Pedido listo.");
  };

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const allOrders = await getOrders();
        
        const isPending = allOrders.filter(o => o.operationalStatus === 'PENDING');
        const isPreparing = allOrders.filter(o => o.operationalStatus === 'PREPARANDO');
        const isReady = allOrders.filter(o => o.operationalStatus === 'LISTO');

        isReady.forEach(order => {
          if (!prevReadyIds.current.has(order.orderNumber)) {
            playNotification();
            prevReadyIds.current.add(order.orderNumber);
          }
        });

        setPending(isPending);
        setPreparing(isPreparing);
        setReady(isReady);
      } catch (error) {
        console.error("Error en el monitor de sala:", error);
      }
    };

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 3000); 
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh', 
      width: '100vw',
      backgroundColor: '#000', 
      color: '#fff', 
      fontFamily: 'Arial, sans-serif', 
      overflow: 'hidden',
      boxSizing: 'border-box'
    }}>
      
      {/* SECCIÓN IZQUIERDA: PROCESO */}
      <div style={{ width: '50%', borderRight: '4px solid #1a1a1a', display: 'flex', flexDirection: 'column' }}>
        
        {/* EN COLA (40% de altura) */}
        <div style={{ height: '40%', display: 'flex', flexDirection: 'column', borderBottom: '2px solid #222' }}>
          <div style={{ backgroundColor: '#1a1a1a', padding: '1vh', textAlign: 'center' }}>
            <h2 style={{ fontSize: 'clamp(1rem, 3vh, 2rem)', margin: 0, color: '#888', letterSpacing: '2px' }}>EN COLA</h2>
          </div>
          <div style={{ flex: 1, padding: '15px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignContent: 'flex-start', justifyContent: 'center', overflow: 'hidden' }}>
            {pending.map(order => (
              <div key={order.id} style={{ border: '1px solid #333', borderRadius: '8px', padding: '1vh 2vw', opacity: 0.5 }}>
                <span style={{ fontSize: 'clamp(1.5rem, 5vh, 3rem)', fontWeight: 'bold', color: '#666' }}>{order.orderNumber}</span>
              </div>
            ))}
          </div>
        </div>

        {/* COCINANDO (60% de altura) */}
        <div style={{ height: '60%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ backgroundColor: '#0d1a2b', padding: '1vh', textAlign: 'center' }}>
            <h2 style={{ fontSize: 'clamp(1rem, 3vh, 2rem)', margin: 0, color: '#1976d2', letterSpacing: '2px' }}>COCINANDO...</h2>
          </div>
          <div style={{ flex: 1, padding: '20px', display: 'flex', flexWrap: 'wrap', gap: '15px', alignContent: 'flex-start', justifyContent: 'center', overflow: 'hidden' }}>
            {preparing.map(order => (
              <div key={order.id} style={{ 
                backgroundColor: '#0a111a', 
                border: '2px solid #1976d2', 
                borderRadius: '10px', 
                padding: '2vh 3vw', 
                boxShadow: '0 0 10px rgba(25, 118, 210, 0.3)' 
              }}>
                <span style={{ fontSize: 'clamp(2rem, 8vh, 4.5rem)', fontWeight: 'bold', color: '#fff' }}>{order.orderNumber}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECCIÓN DERECHA: LISTOS PARA RECOGER */}
      <div style={{ width: '50%', display: 'flex', flexDirection: 'column', backgroundColor: '#021a02' }}>
        <div style={{ backgroundColor: '#0d3d0e', padding: '2vh', textAlign: 'center' }}>
          <h1 style={{ fontSize: 'clamp(1.5rem, 5vh, 3.5rem)', margin: 0, color: '#4caf50', letterSpacing: '4px' }}>LISTOS</h1>
        </div>
        
        <div style={{ 
          flex: 1, 
          padding: '20px', 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '20px', 
          alignContent: 'start',
          justifyItems: 'center',
          overflowY: 'auto' 
        }}>
          {ready.map(order => (
            <div key={order.id} className="pulse-card" style={{ 
              backgroundColor: '#0a2e0a', 
              border: '3px solid #4caf50', 
              borderRadius: '15px', 
              width: '90%',
              aspectRatio: '16/9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(76, 175, 80, 0.2)'
            }}>
              <span style={{ fontSize: 'clamp(3rem, 12vh, 8rem)', fontWeight: '900', color: '#4caf50' }}>
                {order.orderNumber}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse-card {
          0% { transform: scale(1); }
          50% { transform: scale(1.03); }
          100% { transform: scale(1); }
        }
        .pulse-card { animation: pulse-card 1.5s infinite ease-in-out; }
        
        /* Ocultar scrollbar para estética de monitor */
        div::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}