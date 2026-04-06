import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../../services/authService';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Usamos el hook de navegación para redirigir al Admin cuando el login sea exitoso
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); // Evitamos que la página se recargue
    setError('');
    setIsLoading(true);

    try {
      // Llamamos a nuestro servicio de autenticación
      await login(username, password);
      
      // Si no hay errores, el servicio ya guardó la sesión. ¡Lo mandamos al dashboard!
      navigate('/admin'); 
    } catch (err) {
      console.error("Error al iniciar sesión:", err);
      // Si el backend devuelve 401, mostramos el error al usuario
      setError('Credenciales incorrectas. Acceso denegado.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh', 
      backgroundColor: '#f0f2f5',
      fontFamily: 'Segoe UI, sans-serif'
    }}>
      <div style={{ 
        backgroundColor: '#fff', 
        padding: '50px 40px', 
        borderRadius: '15px', 
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)', 
        width: '100%', 
        maxWidth: '400px',
        textAlign: 'center'
      }}>
        
        {/* LOGO / TÍTULO */}
        <h1 style={{ margin: '0 0 10px 0', fontSize: '2rem', color: '#1d3557' }}>
          SHOKKEN <span style={{color: '#e63946'}}>AUTH</span>
        </h1>
        <p style={{ color: '#888', marginBottom: '30px', fontSize: '0.9rem' }}>
          Ingresa tus credenciales de administrador
        </p>

        {/* MENSAJE DE ERROR */}
        {error && (
          <div style={{ 
            backgroundColor: '#ffebee', 
            color: '#e63946', 
            padding: '10px', 
            borderRadius: '8px', 
            marginBottom: '20px',
            fontSize: '0.9rem',
            fontWeight: 'bold'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* FORMULARIO */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#1d3557', fontWeight: 'bold', fontSize: '0.9rem' }}>
              Usuario
            </label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: admin"
              required
              style={{ 
                width: '100%', 
                padding: '12px 15px', 
                borderRadius: '8px', 
                border: '2px solid #e0e0e0', 
                outline: 'none',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#1d3557', fontWeight: 'bold', fontSize: '0.9rem' }}>
              Contraseña
            </label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{ 
                width: '100%', 
                padding: '12px 15px', 
                borderRadius: '8px', 
                border: '2px solid #e0e0e0', 
                outline: 'none',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            style={{ 
              backgroundColor: isLoading ? '#8fa3d4' : '#1d3557', 
              color: '#fff', 
              border: 'none', 
              padding: '15px', 
              borderRadius: '8px', 
              fontSize: '1.1rem', 
              fontWeight: 'bold', 
              cursor: isLoading ? 'default' : 'pointer',
              marginTop: '10px',
              transition: 'background-color 0.3s'
            }}>
            {isLoading ? 'Verificando...' : 'Entrar al Backoffice'}
          </button>
        </form>

      </div>
    </div>
  );
}