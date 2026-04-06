import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Importa tus páginas
import Catalog from './pages/Kiosk/Catalog';
import Kitchen from './pages/Kitchen/Kitchen';
import Monitor from './pages/Monitor/Monitor';
import AdminDashboard from './pages/Admin/AdminDashboard';
import ClientPortal from './pages/Client/ClientPortal';

// 🌟 1. IMPORTAMOS EL LOGIN Y EL SERVICIO DE AUTENTICACIÓN
import Login from './pages/Admin/Login'; // Asegúrate de que la ruta coincida con donde guardaste Login.jsx
import { isAuthenticated } from './services/authService';

import { CartProvider } from './store/CartContext';

// 🌟 2. CREAMOS EL GUARDIÁN (Route Guard)
// Este componente envuelve cualquier ruta que queramos proteger
const ProtectedRoute = ({ children }) => {
  if (!isAuthenticated()) {
    // Si NO está logueado, lo redirigimos a la pantalla de login
    return <Navigate to="/login" replace />;
  }
  // Si SÍ está logueado, renderiza el componente hijo (ej. AdminDashboard)
  return children;
};

function App() {
  return (
    <CartProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/kiosko" replace />} />

          {/* Rutas Públicas (Cualquiera puede verlas) */}
          <Route path="/kiosko" element={<Catalog />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/monitor" element={<Monitor />} />
          <Route path="/vip" element={<ClientPortal />} />
      
          {/* 🌟 3. RUTA DEL LOGIN */}
          <Route path="/login" element={<Login />} />

          {/* 🌟 4. RUTA PROTEGIDA DEL ADMIN */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />

          <Route path="*" element={<div style={{color: 'white', textAlign: 'center', marginTop: '50px'}}><h1>404</h1><p>Página no encontrada en Shokken</p></div>} />
        </Routes>
      </Router>
    </CartProvider>
  );
}

export default App;