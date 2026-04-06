import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  getSalesStats, 
  getCookPerformance, 
  getProducts, 
  getActors, 
  createActor, 
  updateActor, // 🌟 Importamos updateActor para el Soft Delete
  updateProduct,
  createProduct,
  getOrderHistory 
} from '../../services/adminService';
import { logout } from '../../services/authService';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('Metricas');
  const [salesData, setSalesData] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [products, setProducts] = useState([]);
  const [actors, setActors] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]); 
  const [newActorName, setNewActorName] = useState('');
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();

  const [showProductModal, setShowProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', category: 'Pizza', price: '', stock: '', points: 5, isPromotion: false, hasSauces: false
  });

  const [editingProduct, setEditingProduct] = useState(null);
  const [newSauce, setNewSauce] = useState({ name: '', price: '' });
  const [newIngredient, setNewIngredient] = useState(''); 

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [sales, perf, prods, acts, orders] = await Promise.all([
        getSalesStats(), getCookPerformance(), getProducts(), getActors(), getOrderHistory() 
      ]);
      setSalesData(sales.data);
      setPerformance(perf.data);
      setProducts(prods.data);
      setActors(acts.data);
      setOrderHistory(orders.data || []);
    } catch (error) {
      console.error("Error cargando datos administrativos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRecurringCustomers = () => {
    const counts = {};
    orderHistory.forEach(order => {
      const name = order.customerName || order.clientName || '';
      if (name && name.trim().toLowerCase() !== 'anónimo' && name.trim() !== '') {
        counts[name] = (counts[name] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .filter(([, count]) => count > 1) 
      .sort((a, b) => b[1] - a[1]);
  };

  const recurringCustomers = getRecurringCustomers();

  const calculateOrderTotal = (order) => {
    let t = Number(order.total) || Number(order.totalAmount) || (order.financialSummary && Number(order.financialSummary.totalAmount)) || (order.FinancialSummary && Number(order.FinancialSummary.TotalAmount)) || 0;
    if (t > 0) return t;

    if (order.items && Array.isArray(order.items)) {
      return order.items.reduce((sum, item) => {
        let lineTotal = Number(item.itemSubtotal) || Number(item.ItemSubtotal) || Number(item.itemTotal) || 0;
        if (lineTotal === 0) {
          const p = Number(item.price) || Number(item.unitPrice) || 0;
          const q = Number(item.quantity) || 1;
          const modsCost = (item.appliedModifiers || []).reduce((mSum, m) => mSum + (Number(m.cost) || 0), 0);
          lineTotal = (p + modsCost) * q;
        }
        return sum + lineTotal;
      }, 0);
    }
    return 0;
  };

  // --- LÓGICA DE INVENTARIO ---
  const handleUpdateStock = async (id, currentProduct, delta) => {
    const newStock = (currentProduct.stock || 0) + delta;
    if (newStock < 0) return; 
    try {
      await updateProduct(id, { ...currentProduct, stock: newStock });
      setProducts(prev => prev.map(p => p.id === id ? { ...p, stock: newStock } : p));
    } catch (error) {
      console.error(error); // 🌟 Corrección ESLint
      alert("No se pudo actualizar el stock en el servidor.");
    }
  };

  const toggleProduct = async (product) => {
    const newStatus = !product.isAvailable;
    try {
      await updateProduct(product.id, { ...product, isAvailable: newStatus });
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, isAvailable: newStatus } : p));
    } catch (error) {
      console.error(error); // 🌟 Corrección ESLint
      alert("Error al comunicar con el servidor.");
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const productToSave = { ...newProduct, price: parseFloat(newProduct.price) || 0, stock: parseInt(newProduct.stock) || 0, points: parseInt(newProduct.points) || 5, isAvailable: true, ingredients: [], sauces: [] };
      await createProduct(productToSave);
      const res = await getProducts();
      setProducts(res.data);
      setShowProductModal(false);
      setNewProduct({ name: '', category: 'Pizza', price: '', stock: '', points: 5, isPromotion: false, hasSauces: false });
    } catch (error) {
      console.error(error); // 🌟 Corrección ESLint
      alert("Hubo un problema al guardar el plato.");
    }
  };

  // --- LÓGICA DE PERSONALIZACIÓN ---
  const openEditModal = (product) => {
    setEditingProduct({ ...product, ingredients: product.ingredients || [], sauces: product.sauces || [] });
  };
  const handleAddIngredient = () => {
    if (!newIngredient.trim()) return;
    setEditingProduct(prev => ({ ...prev, ingredients: [...prev.ingredients, newIngredient.trim()] }));
    setNewIngredient('');
  };
  const handleRemoveIngredient = (index) => {
    setEditingProduct(prev => { const updated = [...prev.ingredients]; updated.splice(index, 1); return { ...prev, ingredients: updated }; });
  };
  const handleAddSauce = () => {
    if (!newSauce.name.trim()) return;
    const sauceToAdd = { name: newSauce.name.trim(), price: parseFloat(newSauce.price) || 0, isActive: true };
    setEditingProduct(prev => ({ ...prev, sauces: [...prev.sauces, sauceToAdd] }));
    setNewSauce({ name: '', price: '' });
  };
  const handleRemoveSauce = (index) => {
    setEditingProduct(prev => { const updatedSauces = [...prev.sauces]; updatedSauces.splice(index, 1); return { ...prev, sauces: updatedSauces }; });
  };
  const handleSaveExtras = async () => {
    try {
      await updateProduct(editingProduct.id, editingProduct);
      setProducts(prev => prev.map(p => p.id === editingProduct.id ? editingProduct : p));
      setEditingProduct(null);
    } catch (error) { 
      console.error(error); // 🌟 Corrección ESLint
      alert("Error al actualizar la base de datos."); 
    }
  };

  // --- LÓGICA DE STAFF (ACTUALIZADA A SOFT DELETE) ---
  const handleAddActor = async () => {
    if (!newActorName.trim()) return;
    try {
      await createActor(newActorName);
      setNewActorName('');
      const res = await getActors();
      setActors(res.data);
    } catch (error) { console.error("Error al crear actor:", error); }
  };

  // 🌟 En lugar de borrar, actualizamos su estado IsActive
  const handleToggleActorStatus = async (actor) => {
    // Si IsActive no existe, asumimos que es true. Lo invertimos.
    const newStatus = actor.isActive === false ? true : false;
    try {
      await updateActor(actor.id, { ...actor, isActive: newStatus });
      setActors(prev => prev.map(a => a.id === actor.id ? { ...a, isActive: newStatus } : a));
    } catch (error) {
      console.error("Error al actualizar estado del actor:", error);
      alert("No se pudo actualizar el estado del personal.");
    }
  };

  // --- ESTILOS DE TABLA GLOBALES ---
  const tableHeaderStyle = { padding: '15px', textAlign: 'left', borderBottom: '2px solid #f0f2f5', color: '#555', fontWeight: 'bold' };
  const tableCellStyle = { padding: '15px', borderBottom: '1px solid #f9f9f9', verticalAlign: 'middle', color: '#333' };

  const tabStyle = (id) => ({
    padding: '12px 30px', cursor: 'pointer', border: 'none', borderRadius: '8px 8px 0 0',
    backgroundColor: activeTab === id ? '#ffffff' : '#8fa3d4', color: activeTab === id ? '#1d3557' : '#fff',
    fontWeight: 'bold', fontSize: '1rem', marginRight: '5px', transition: '0.3s'
  });

  if (loading) return <div style={{color: '#fff', textAlign: 'center', marginTop: '100px'}}>Cargando inteligencia de negocio...</div>;

  return (
    <div style={{ backgroundColor: '#f0f2f5', height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'Segoe UI, sans-serif' }}>
      
      {/* HEADER SHOKKEN */}
      <div style={{ backgroundColor: '#1d3557', color: '#fff', padding: '25px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontSize: '1.8rem' }}>SHOKKEN <span style={{color: '#e63946'}}>BACKOFFICE</span></h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{opacity: 0.8}}>Administrador de Sistema</span>
            <div style={{fontSize: '0.8rem', color: '#4caf50'}}>● Conectado al Servidor</div>
          </div>
          <button onClick={handleLogout} style={{ backgroundColor: '#e63946', color: '#fff', border: 'none', padding: '10px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cerrar Sesión</button>
        </div>
      </div>

      {/* NAVEGACIÓN */}
      <div style={{ backgroundColor: '#6a7fb4', padding: '15px 40px 0 40px', display: 'flex', flexShrink: 0 }}>
        <button onClick={() => setActiveTab('Metricas')} style={tabStyle('Metricas')}>📊 Métricas y Ventas</button>
        <button onClick={() => setActiveTab('Staff')} style={tabStyle('Staff')}>👨‍🍳 Gestión de Usuarios</button>
        <button onClick={() => setActiveTab('Inventario')} style={tabStyle('Inventario')}>📦 Catálogo y Stock</button>
      </div>

      {/* CONTENEDOR DESPLIZABLE */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '40px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', paddingBottom: '40px' }}>
          
          {/* SECCIÓN 1: MÉTRICAS Y VENTAS (Se mantiene igual) */}
          {activeTab === 'Metricas' && salesData && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                <StatCard title="Ventas Totales" value={`S/ ${salesData.totalRevenue.toFixed(2)}`} color="#1d3557" icon="💰" />
                <StatCard title="Platos Vendidos" value={salesData.totalDishes} color="#e63946" icon="🍔" />
                <StatCard title="Ticket Promedio" value={`S/ ${(salesData.totalRevenue / (salesData.totalDishes || 1)).toFixed(2)}`} color="#4caf50" icon="📈" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                  <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                    <h2 style={{ margin: '0 0 20px 0', color: '#1d3557' }}>Top 5 Platos Más Vendidos</h2>
                    {salesData.bestSellers.map((item, idx) => (
                      <div key={idx} style={{ marginBottom: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <span style={{ fontWeight: 'bold', color: '#555' }}>{item.productName}</span>
                          <span style={{ color: '#e63946', fontWeight: 'bold' }}>{item.quantity} un.</span>
                        </div>
                        <div style={{ height: '8px', backgroundColor: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', backgroundColor: '#e63946', width: `${(item.quantity / (salesData.bestSellers[0]?.quantity || 1)) * 100}%`, transition: 'width 1s' }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                    <h2 style={{ margin: '0 0 20px 0', color: '#1d3557' }}>👑 Clientes Frecuentes</h2>
                    {recurringCustomers.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {recurringCustomers.map(([name, count]) => (
                          <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '8px', borderLeft: '4px solid #f57f17' }}>
                            <span style={{ fontWeight: 'bold' }}>{name}</span>
                            <span style={{ color: '#f57f17', fontWeight: 'bold' }}>{count} pedidos</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#888', fontStyle: 'italic', margin: 0 }}>Aún no hay clientes con múltiples pedidos registrados.</p>
                    )}
                  </div>
                </div>

                <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <h2 style={{ margin: '0 0 20px 0', color: '#1d3557' }}>📜 Historial de Órdenes</h2>
                  <div style={{ overflowX: 'auto', maxHeight: '500px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                      <thead style={{ position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 1 }}>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid #eee', color: '#888' }}>
                          <th style={{ padding: '15px 10px' }}>N° Pedido</th>
                          <th>Cliente</th>
                          <th>Fecha / Hora</th>
                          <th>Monto</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderHistory.slice().reverse().map(order => {
                          const date = new Date(order.timeAudit?.createdAt || Date.now());
                          const total = calculateOrderTotal(order);
                          return (
                            <tr key={order.id} style={{ borderBottom: '1px solid #f9f9f9' }}>
                              <td style={{ padding: '15px 10px', fontWeight: 'bold', color: '#1d3557' }}>#{order.orderNumber}</td>
                              <td style={{ fontWeight: 'bold', color: '#555' }}>{order.customerName || order.clientName || 'Anónimo'}</td>
                              <td style={{ color: '#888' }}>{date.toLocaleDateString()} {date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                              <td style={{ color: '#4caf50', fontWeight: 'bold' }}>S/ {total.toFixed(2)}</td>
                              <td>
                                <span style={{ padding: '5px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', backgroundColor: order.operationalStatus === 'ENTREGADO' ? '#e8f5e9' : '#fff3e0', color: order.operationalStatus === 'ENTREGADO' ? '#2e7d32' : '#ef6c00' }}>
                                  {order.operationalStatus}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {orderHistory.length === 0 && <p style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>No hay órdenes registradas.</p>}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 🌟 SECCIÓN 2: STAFF (Rediseñada a Tabla) */}
          {/* ========================================================= */}
          {activeTab === 'Staff' && (
            <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                <h2 style={{ margin: 0, color: '#1d3557' }}>Gestión de Usuarios</h2>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input 
                    type="text" 
                    placeholder="Ingresar nombre del cocinero..." 
                    value={newActorName} 
                    onChange={(e) => setNewActorName(e.target.value)} 
                    style={{ padding: '10px 15px', borderRadius: '8px', border: '1px solid #ccc', minWidth: '250px' }} 
                  />
                  <button onClick={handleAddActor} style={{ backgroundColor: '#4caf50', color: '#fff', border: 'none', padding: '0 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                    Crear Usuario
                  </button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead style={{ backgroundColor: '#f8f9fa' }}>
                    <tr>
                      <th style={tableHeaderStyle}>Nombre U</th>
                      <th style={tableHeaderStyle}>Estado U</th>
                      <th style={tableHeaderStyle}>Pedidos Atendidos</th>
                      <th style={tableHeaderStyle}>T. Promedio</th>
                      <th style={tableHeaderStyle}>Desempeño</th>
                      <th style={tableHeaderStyle}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {actors.map((actor) => {
                      const stats = performance.find(p => p.cookName.toLowerCase().includes(actor.nombre.toLowerCase()));
                      const isActive = actor.isActive !== false; // Si no existe la propiedad, asumimos que está activo
                      
                      return (
                        <tr key={actor.id} style={{ opacity: isActive ? 1 : 0.6 }}>
                          <td style={{ ...tableCellStyle, fontWeight: 'bold' }}>{actor.nombre}</td>
                          <td style={tableCellStyle}>
                            <span style={{ 
                              padding: '5px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', 
                              backgroundColor: isActive ? '#e8f5e9' : '#ffebee', 
                              color: isActive ? '#2e7d32' : '#c62828' 
                            }}>
                              {isActive ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          <td style={tableCellStyle}>{stats ? stats.totalOrders : '0'}</td>
                          <td style={{ ...tableCellStyle, fontWeight: 'bold' }}>{stats ? `${stats.averageMinutes} min` : '--'}</td>
                          <td style={tableCellStyle}>
                            {stats ? (
                              <span style={{ color: stats.averageMinutes < 7 ? '#2e7d32' : '#f57f17', fontWeight: 'bold' }}>
                                {stats.averageMinutes < 7 ? '⭐ Excelente' : 'Normal'}
                              </span>
                            ) : '--'}
                          </td>
                          <td style={tableCellStyle}>
                            <button 
                              onClick={() => handleToggleActorStatus(actor)} 
                              style={{ 
                                padding: '6px 12px', borderRadius: '6px', border: '1px solid #ddd', cursor: 'pointer', 
                                backgroundColor: '#fff', color: isActive ? '#c62828' : '#2e7d32', fontWeight: 'bold' 
                              }}>
                              {isActive ? 'Desactivar' : 'Activar'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Resumen inferior similar a la imagen */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #eee', fontSize: '0.9rem', color: '#555' }}>
                <div>
                  <strong>Activos Registros:</strong> {actors.filter(a => a.isActive !== false).length} <br/>
                  <strong>Inactivos Registros:</strong> {actors.filter(a => a.isActive === false).length}
                </div>
                <div style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '1rem', color: '#1d3557' }}>
                  Total de Registros: {actors.length}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 🌟 SECCIÓN 3: INVENTARIO (Rediseñada a Tabla) */}
          {/* ========================================================= */}
          {activeTab === 'Inventario' && (
            <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                <h2 style={{ margin: 0, color: '#1d3557' }}>Catálogo y Stock</h2>
                <button 
                  onClick={() => setShowProductModal(true)} 
                  style={{ backgroundColor: '#1d3557', color: '#fff', border: 'none', padding: '10px 25px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  + Nuevo Producto
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead style={{ backgroundColor: '#f8f9fa' }}>
                    <tr>
                      <th style={tableHeaderStyle}>Producto</th>
                      <th style={tableHeaderStyle}>Categoría</th>
                      <th style={tableHeaderStyle}>Precio</th>
                      <th style={tableHeaderStyle}>Stock Disponible</th>
                      <th style={tableHeaderStyle}>Estado Público</th>
                      <th style={tableHeaderStyle}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(product => (
                      <tr key={product.id} style={{ opacity: product.isAvailable ? 1 : 0.6 }}>
                        <td style={{ ...tableCellStyle, fontWeight: 'bold', color: '#1d3557' }}>
                          {product.name}
                          {product.isPromotion && <span style={{ marginLeft: '10px', fontSize: '0.7rem', backgroundColor: '#e63946', color: '#fff', padding: '2px 6px', borderRadius: '10px' }}>PROMO</span>}
                        </td>
                        <td style={tableCellStyle}>
                          <span style={{ backgroundColor: '#f0f2f5', padding: '5px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold' }}>{product.category}</span>
                        </td>
                        <td style={{ ...tableCellStyle, fontWeight: 'bold' }}>S/ {product.price.toFixed(2)}</td>
                        <td style={tableCellStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <button onClick={() => handleUpdateStock(product.id, product, -1)} style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #ddd', cursor: 'pointer', backgroundColor: '#fff', fontWeight: 'bold' }}>-</button>
                            <span style={{ fontSize: '1.1rem', fontWeight: 'bold', minWidth: '30px', textAlign: 'center', color: product.stock <= 5 ? '#e63946' : '#333' }}>{product.stock || 0}</span>
                            <button onClick={() => handleUpdateStock(product.id, product, 1)} style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #ddd', cursor: 'pointer', backgroundColor: '#fff', fontWeight: 'bold' }}>+</button>
                          </div>
                        </td>
                        <td style={tableCellStyle}>
                          <span 
                            onClick={() => toggleProduct(product)}
                            style={{ 
                              padding: '5px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer',
                              backgroundColor: product.isAvailable ? '#e8f5e9' : '#ffebee', color: product.isAvailable ? '#2e7d32' : '#c62828' 
                            }}>
                            {product.isAvailable ? '✔ Visible' : 'Oculto'}
                          </span>
                        </td>
                        <td style={tableCellStyle}>
                          <button 
                            onClick={() => openEditModal(product)} 
                            style={{ background: 'none', border: '1px solid #1d3557', color: '#1d3557', padding: '6px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                            ⚙️ Receta
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ========================================================= */}
      {/* 🌟 MODAL 1: CREAR NUEVO PRODUCTO */}
      {/* ========================================================= */}
      {showProductModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '20px', width: '100%', maxWidth: '550px', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
              <h2 style={{ margin: 0, color: '#1d3557' }}>Crear Nuevo Producto</h2>
              <button onClick={() => setShowProductModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#888' }}>✕</button>
            </div>
            
            <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#555', fontSize: '0.9rem' }}>Nombre del Plato</label>
                <input type="text" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required placeholder="Ej: Hamburguesa A Lo Misio" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #eee', boxSizing: 'border-box' }} />
              </div>
              
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#555', fontSize: '0.9rem' }}>Categoría</label>
                  <select value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #eee', boxSizing: 'border-box' }}>
                    <option value="Pizza">Pizza</option><option value="Hamburguesas">Hamburguesas</option><option value="Chaufa">Chaufa</option><option value="Pollo">Pollo</option><option value="Ramen">Ramen</option><option value="Bebidas">Bebidas</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#555', fontSize: '0.9rem' }}>Precio (S/)</label>
                  <input type="number" step="0.10" min="0" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} required placeholder="15.50" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #eee', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px', alignItems: 'center', backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '8px', border: '1px solid #eee' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', color: '#1d3557' }}>
                  <input type="checkbox" checked={newProduct.hasSauces} onChange={e => setNewProduct({...newProduct, hasSauces: e.target.checked})} style={{ width: '20px', height: '20px' }} />
                  Habilitar Adicionales ➕
                </label>
              </div>

              <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end', marginTop: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#555', fontSize: '0.9rem' }}>Stock Inicial</label>
                  <input type="number" min="0" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} required placeholder="7" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #eee', boxSizing: 'border-box' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#555', fontSize: '0.9rem' }}>Puntos ⭐</label>
                  <select value={newProduct.points} onChange={e => setNewProduct({...newProduct, points: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #eee', boxSizing: 'border-box' }}>
                    <option value="5">5 Pts</option><option value="10">10 Pts</option><option value="20">20 Pts</option><option value="25">25 Pts</option>
                  </select>
                </div>
                <div style={{ flex: 1, paddingBottom: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', color: '#e63946' }}>
                    <input type="checkbox" checked={newProduct.isPromotion} onChange={e => setNewProduct({...newProduct, isPromotion: e.target.checked})} style={{ width: '18px', height: '18px' }} />
                    ¿Promo? 🔥
                  </label>
                </div>
              </div>

              <button type="submit" style={{ backgroundColor: '#1d3557', color: '#fff', border: 'none', padding: '15px', borderRadius: '8px', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer', marginTop: '10px' }}>Guardar Producto</button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 🌟 MODAL 2: EDITAR INGREDIENTES Y SALSAS */}
      {/* ========================================================= */}
      {editingProduct && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
          <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '20px', width: '100%', maxWidth: '600px', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', maxHeight: '90vh', overflowY: 'auto' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #f0f2f5', paddingBottom: '15px' }}>
              <div>
                <h2 style={{ margin: 0, color: '#1d3557' }}>Configurar: {editingProduct.name}</h2>
                <p style={{ margin: 0, color: '#888', fontSize: '0.9rem' }}>Ajusta los ingredientes base y crea la lista de adicionales.</p>
              </div>
              <button onClick={() => setEditingProduct(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#888' }}>✕</button>
            </div>
            
            {/* SECCIÓN INGREDIENTES BÁSICOS */}
            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold', color: '#1d3557' }}>🥩 Ingredientes</label>
              
              <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <input 
                  type="text" 
                  placeholder="Ej: lechuga, carne..." 
                  value={newIngredient} 
                  onChange={e => setNewIngredient(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleAddIngredient()}
                  style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} 
                />
                <button onClick={handleAddIngredient} style={{ backgroundColor: '#4caf50', color: '#fff', border: 'none', padding: '0 20px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Añadir</button>
              </div>

              {editingProduct.ingredients.length > 0 ? (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {editingProduct.ingredients.map((ing, index) => (
                    <li key={index} style={{ backgroundColor: '#f0f2f5', padding: '8px 15px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid #ddd' }}>
                      <span style={{ fontWeight: 'bold', color: '#555' }}>{ing}</span>
                      <button onClick={() => handleRemoveIngredient(index)} style={{ background: 'none', border: 'none', color: '#e63946', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.2rem', padding: 0, lineHeight: 1 }}>×</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: '#888', fontStyle: 'italic', margin: 0, fontSize: '0.9rem' }}>Sin ingredientes base.</p>
              )}
            </div>

            {/* SECCIÓN ADICIONALES */}
            <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '12px', border: '1px solid #eee' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold', color: '#1d3557', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={editingProduct.hasSauces} 
                    onChange={e => setEditingProduct({...editingProduct, hasSauces: e.target.checked})} 
                    style={{ width: '20px', height: '20px' }} 
                  />
                  Habilitar Adicionales ➕
                </label>
              </div>

              {editingProduct.hasSauces && (
                <div>
                  {/* Crear nuevo adicional */}
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <input type="text" placeholder="Nombre (Ej: Ketchup, Papas)" value={newSauce.name} onChange={e => setNewSauce({...newSauce, name: e.target.value})} style={{ flex: 2, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
                    <input type="number" step="0.10" placeholder="S/ Precio (Vacío = Gratis)" value={newSauce.price} onChange={e => setNewSauce({...newSauce, price: e.target.value})} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
                    <button onClick={handleAddSauce} style={{ backgroundColor: '#4caf50', color: '#fff', border: 'none', padding: '0 20px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Añadir</button>
                  </div>

                  {/* Lista de adicionales */}
                  {editingProduct.sauces.length > 0 ? (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {editingProduct.sauces.map((sauce, index) => (
                        <li key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd' }}>
                          <div>
                            <span style={{ fontWeight: 'bold' }}>{sauce.name}</span>
                            <span style={{ marginLeft: '10px', color: '#e63946', fontSize: '0.85rem', fontWeight: 'bold' }}>{sauce.price > 0 ? `+ S/ ${sauce.price.toFixed(2)}` : 'Gratis'}</span>
                          </div>
                          <button onClick={() => handleRemoveSauce(index)} style={{ background: 'none', border: 'none', color: '#e63946', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.5rem', lineHeight: 1 }}>×</button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ textAlign: 'center', color: '#888', fontStyle: 'italic', margin: 0 }}>Aún no has creado adicionales para este producto.</p>
                  )}
                </div>
              )}
            </div>

            <button onClick={handleSaveExtras} style={{ width: '100%', backgroundColor: '#1d3557', color: '#fff', padding: '15px', fontSize: '1.2rem', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer', marginTop: '25px' }}>
              Guardar Configuración
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

function StatCard({ title, value, color, icon }) {
  return (
    <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '20px' }}>
      <div style={{ fontSize: '2.5rem', backgroundColor: `${color}10`, padding: '15px', borderRadius: '12px' }}>{icon}</div>
      <div>
        <div style={{ color: '#888', fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>{title}</div>
        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: color }}>{value}</div>
      </div>
    </div>
  );
}