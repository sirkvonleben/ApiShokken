import { useState, useEffect } from 'react';
import { getOrders, updateOrderStatus } from '../../services/orderService';
import { getActors } from '../../services/adminService'; 

export default function Kitchen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveStatuses, setLiveStatuses] = useState({});
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [prepStartTimes, setPrepStartTimes] = useState({});
  const [readyAtTimes, setReadyAtTimes] = useState({});
  const [assignedCooks, setAssignedCooks] = useState({});

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [orderToAssign, setOrderToAssign] = useState(null);

  const [staff, setStaff] = useState([]);

  const fetchOrders = async () => {
    try {
      const data = await getOrders();
      setOrders(data || []);
    } catch (error) {
      console.error("Error al cargar pedidos:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStaff = async () => {
    try {
      const res = await getActors();
      setStaff(res.data || []);
    } catch (error) {
      console.error("Error al cargar staff:", error);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchStaff(); 
    
    const orderInterval = setInterval(fetchOrders, 5000);
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    
    return () => { 
      clearInterval(orderInterval); 
      clearInterval(clockInterval); 
    };
  }, []);

  // 🌟 ARMADURA: Ahora soporta modificadores tipo String o Objeto, y no explota si es nulo
  const getModifierStyle = (mod) => {
    if (!mod) return {};
    const modName = typeof mod === 'string' ? mod : (mod.name || '');
    const name = modName.toUpperCase();
    if (name.includes("SIN")) return { color: '#ff5252', fontWeight: 'bold' };
    return { color: '#4caf50', fontWeight: 'bold' };
  };

  const getTimer = (startTime) => {
    if (!startTime) return "00:00";
    const start = new Date(startTime);
    const diff = Math.floor((currentTime - start) / 1000);
    const mins = Math.floor(diff / 60).toString().padStart(2, '0');
    const secs = (diff % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const format12h = (dateInput) => {
    if (!dateInput) return "--:--";
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const openAssignment = (order) => {
    setOrderToAssign(order);
    setShowAssignModal(true);
  };

  const confirmAssignment = async (cookName) => {
    const orderNumber = orderToAssign.orderNumber;
    try {
      await updateOrderStatus(orderNumber, 'PREPARANDO', cookName); 
      setPrepStartTimes(prev => ({ ...prev, [orderNumber]: new Date() }));
      setAssignedCooks(prev => ({ ...prev, [orderNumber]: cookName }));
      setLiveStatuses(prev => ({ ...prev, [orderNumber]: 'PREPARANDO' }));
      setShowAssignModal(false);
    } catch (error) {
      console.error(error);
      alert("Error al asignar.");
    }
  };

  const handleNextStatus = async (orderNumber, currentStatus) => {
    let newStatus = currentStatus === 'PREPARANDO' ? 'LISTO' : 'ENTREGADO';
    try {
      await updateOrderStatus(orderNumber, newStatus, null); 
      if (newStatus === 'LISTO') {
        setReadyAtTimes(prev => ({ ...prev, [orderNumber]: new Date() }));
      }
      setLiveStatuses(prev => ({ ...prev, [orderNumber]: newStatus }));
    } catch (error) {
      console.error(error);
      alert("Error al actualizar.");
    }
  };

  const pendingOrders = orders.filter(o => (liveStatuses[o.orderNumber] || o.operationalStatus) === 'PENDING');
  const preparingOrders = orders.filter(o => (liveStatuses[o.orderNumber] || o.operationalStatus) === 'PREPARANDO');
  const readyOrders = orders.filter(o => (liveStatuses[o.orderNumber] || o.operationalStatus) === 'LISTO');

  if (loading) return <h2 style={{ color: 'white', textAlign: 'center', marginTop: '50px' }}>Cargando KDS...</h2>;

  return (
    <div style={{ backgroundColor: '#0a0a0a', height: '100vh', overflowY: 'auto', padding: '20px', color: '#fff', fontFamily: 'sans-serif' }}>
      
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #333', paddingBottom: '15px' }}>
        <h1 style={{ margin: 0 }}>Shokken KDS - <span style={{ color: '#e63946' }}>Panel de Producción</span></h1>
        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', backgroundColor: '#e63946', padding: '5px 20px', borderRadius: '8px' }}>
          {format12h(currentTime)}
        </div>
      </div>

      {/* SECCIÓN: PENDIENTES */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ color: '#f57f17', borderBottom: '1px solid #333', paddingBottom: '10px' }}>● PENDIENTES</h2>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '10px 0' }}>
          {pendingOrders.map(order => (
            <div key={order.id} style={{ backgroundColor: '#1e1e1e', borderTop: '8px solid #f57f17', borderRadius: '12px', width: '320px', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>#{order.orderNumber}</span>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#f57f17', fontWeight: 'bold' }}>⏱ {getTimer(order.timeAudit?.createdAt)}</div>
                  <span style={{ fontSize: '0.7rem', color: '#666' }}>ESPERANDO</span>
                </div>
              </div>

              <div style={{ marginBottom: '20px', borderTop: '1px solid #333', paddingTop: '10px' }}>
                {order.items?.map((item, i) => (
                  <div key={i} style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '1.2rem' }}><strong>{item.quantity}x</strong> {item.nameSnapshot || item.name || 'Producto'}</div>
                    {/* 🌟 ARMADURA PARA MODIFICADORES */}
                    {item.appliedModifiers?.map((mod, mIdx) => {
                      const modName = typeof mod === 'string' ? mod : (mod?.name || 'Extra');
                      return (
                        <div key={mIdx} style={{ fontSize: '1rem', marginLeft: '15px', ...getModifierStyle(mod) }}>
                          » {modName.toUpperCase()}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <button onClick={() => openAssignment(order)} style={{ width: '100%', padding: '15px', backgroundColor: '#1d3557', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                Empezar a PREPARAR
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SECCIÓN: EN PREPARACIÓN */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ color: '#1976d2', borderBottom: '1px solid #333', paddingBottom: '10px' }}>● EN PREPARACIÓN</h2>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '10px 0' }}>
          {preparingOrders.map(order => (
            <div key={order.id} style={{ backgroundColor: '#1e1e1e', borderTop: '8px solid #1976d2', borderRadius: '12px', width: '320px', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>#{order.orderNumber}</span>
                <div style={{ color: '#4caf50', fontWeight: 'bold', fontSize: '1.4rem' }}>
                  ⏱ {getTimer(prepStartTimes[order.orderNumber] || order.timeAudit?.preparingAt)}
                </div>
              </div>
              <div style={{ color: '#1976d2', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '10px' }}>
                👨‍🍳 {assignedCooks[order.orderNumber] || 'Asignado'}
              </div>
              
              <div style={{ marginBottom: '20px', borderTop: '1px solid #333', paddingTop: '10px' }}>
                {order.items?.map((item, i) => (
                  <div key={i} style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '1.1rem' }}><strong>{item.quantity}x</strong> {item.nameSnapshot || item.name || 'Producto'}</div>
                    {item.appliedModifiers?.map((mod, mIdx) => {
                      const modName = typeof mod === 'string' ? mod : (mod?.name || 'Extra');
                      return (
                        <div key={mIdx} style={{ fontSize: '0.9rem', marginLeft: '15px', ...getModifierStyle(mod) }}>
                          » {modName.toUpperCase()}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <button onClick={() => handleNextStatus(order.orderNumber, 'PREPARANDO')} style={{ width: '100%', padding: '15px', backgroundColor: '#4caf50', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                Marcar como LISTO
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SECCIÓN: LISTOS PARA ENTREGA */}
      <section style={{ paddingBottom: '100px' }}>
        <h2 style={{ color: '#4caf50', borderBottom: '1px solid #333', paddingBottom: '10px' }}>● LISTOS PARA ENTREGA</h2>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '10px 0' }}>
          {readyOrders.map(order => {
            const timeReady = readyAtTimes[order.orderNumber] || order.timeAudit?.readyAt;
            const elapsedTime = getTimer(timeReady);
            const isTooLong = parseInt(elapsedTime.split(':')[0]) >= 3;

            return (
              <div key={order.id} style={{ backgroundColor: '#1e1e1e', borderTop: '8px solid #4caf50', borderRadius: '12px', width: '320px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>#{order.orderNumber}</span>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: isTooLong ? '#ff5252' : '#4caf50', fontWeight: 'bold', fontSize: '1.4rem' }}>
                      ⏱ {elapsedTime}
                    </div>
                    <span style={{ fontSize: '0.7rem', color: '#666' }}>HACE CUÁNTO</span>
                  </div>
                </div>
                
                <div style={{ color: '#888', fontSize: '0.9rem', marginBottom: '20px', textAlign: 'center' }}>
                  Finalizado a las: {format12h(timeReady)}
                </div>

                <button onClick={() => handleNextStatus(order.orderNumber, 'LISTO')} style={{ width: '100%', padding: '15px', backgroundColor: '#e63946', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Entregar al Cliente
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* MODAL ASIGNACIÓN */}
      {showAssignModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#1e1e1e', padding: '30px', borderRadius: '15px', width: '400px', textAlign: 'center' }}>
            <h3 style={{ color: '#fff' }}>Asignar Pedido #{orderToAssign?.orderNumber}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px' }}>
              {staff.length > 0 ? (
                staff.map(actor => (
                  <button 
                    key={actor.id} 
                    onClick={() => confirmAssignment(actor.nombre)} 
                    style={{ padding: '15px', backgroundColor: '#333', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    {actor.nombre}
                  </button>
                ))
              ) : (
                <div style={{ color: '#888', padding: '10px' }}>No hay staff registrado en el Backoffice.</div>
              )}
              <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', color: '#e63946', border: 'none', marginTop: '10px', cursor: 'pointer', fontWeight: 'bold' }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}