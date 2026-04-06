import { useState, useEffect } from 'react';
import { 
  loginClient, registerClient, getClientProfile, 
  claimReceiptCode, generateRedeemPin 
} from '../../services/clientService'; 

export default function ClientPortal() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  const [profile, setProfile] = useState(null);
  const [receiptCode, setReceiptCode] = useState(''); 
  const [pointsToUse, setPointsToUse] = useState(10); 

  const [activePin, setActivePin] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  // 🌟 SOLUCIÓN ESLINT 1: Movemos loadProfile ARRIBA del useEffect
  const loadProfile = async (user) => {
    try {
      const data = await getClientProfile(user);
      setProfile(data);
      if (!data.hasActiveCode) setActivePin(null);
    } catch (error) {
      console.error("Error al cargar perfil:", error);
    }
  };

  // 🌟 TEMPORIZADOR DE 5 MINUTOS
  useEffect(() => {
    let interval;
    if (profile?.hasActiveCode && profile?.codeExpiresAt) {
      interval = setInterval(() => {
        const now = new Date().getTime();
        const exp = new Date(profile.codeExpiresAt).getTime();
        const diff = exp - now;

        if (diff <= 0) {
          clearInterval(interval);
          setTimeLeft('EXPIRADO');
          setActivePin(null);
          loadProfile(username); 
        } else {
          const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const s = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeLeft(`${m}:${s < 10 ? '0' : ''}${s}`);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [profile, username]); // 🌟 SOLUCIÓN ESLINT 2: Agregamos 'username' a las dependencias

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await loginClient(username, password);
      setIsLoggedIn(true);
      loadProfile(username);
    } catch (error) {
      console.error(error); // 🌟 SOLUCIÓN ESLINT 3: Usamos el error
      alert("Credenciales incorrectas");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await registerClient(username, password);
      alert("Cuenta creada. Ahora puedes iniciar sesión.");
      setIsRegistering(false);
    } catch (error) {
      console.error(error); 
      alert("El usuario ya existe o hubo un error.");
    }
  };

  const handleClaimCode = async () => {
    if (!receiptCode) return;
    try {
      const response = await claimReceiptCode(username, receiptCode.trim().toUpperCase());
      alert(response.message);
      setReceiptCode('');
      loadProfile(username); 
    } catch (error) {
      console.error(error); 
      alert(error.response?.data?.message || "Error al reclamar el código.");
    }
  };

  const handleGeneratePin = async () => {
    if (pointsToUse > profile.points) {
      alert("No tienes suficientes puntos.");
      return;
    }
    try {
      const response = await generateRedeemPin(username, pointsToUse);
      setActivePin(response.pin);
      loadProfile(username); 
    } catch (error) {
      console.error(error); 
      alert("Error al generar el PIN.");
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setProfile(null);
    setUsername('');
    setPassword('');
  };

  if (!isLoggedIn) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5', fontFamily: 'sans-serif' }}>
        <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '15px', width: '350px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', textAlign: 'center' }}>
          <h1 style={{ color: '#1d3557', margin: '0 0 10px 0' }}>Shokken <span style={{ color: '#ffca28' }}>VIP</span></h1>
          <p style={{ color: '#888', marginBottom: '30px' }}>{isRegistering ? 'Crea tu cuenta' : 'Inicia sesión para ver tus puntos'}</p>
          
          <form onSubmit={isRegistering ? handleRegister : handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input type="text" placeholder="Usuario" value={username} onChange={e => setUsername(e.target.value)} required style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }} />
            <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} required style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }} />
            <button type="submit" style={{ padding: '15px', backgroundColor: '#1d3557', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.1rem' }}>
              {isRegistering ? 'Registrarme' : 'Ingresar'}
            </button>
          </form>

          <p style={{ marginTop: '20px', color: '#555', fontSize: '0.9rem' }}>
            {isRegistering ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}
            <span onClick={() => setIsRegistering(!isRegistering)} style={{ color: '#e63946', fontWeight: 'bold', cursor: 'pointer', marginLeft: '5px' }}>
              {isRegistering ? 'Inicia Sesión' : 'Regístrate'}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f4f7f6', fontFamily: 'sans-serif', padding: '20px' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto' }}>
        
        {/* HEADER CLIENTE */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h2 style={{ margin: 0, color: '#1d3557' }}>Hola, {username} 👋</h2>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#e63946', fontWeight: 'bold', cursor: 'pointer' }}>Salir</button>
        </div>

        {/* BILLETERA DE PUNTOS */}
        <div style={{ backgroundColor: '#1d3557', color: '#fff', padding: '30px', borderRadius: '20px', textAlign: 'center', marginBottom: '30px', boxShadow: '0 10px 20px rgba(29, 53, 87, 0.3)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', opacity: 0.1 }}>⭐</div>
          <p style={{ margin: '0 0 10px 0', fontSize: '1.1rem', color: '#a8b8d0' }}>Saldo Disponible</p>
          <h1 style={{ margin: 0, fontSize: '3.5rem', color: '#ffca28' }}>{profile?.points || 0} <span style={{ fontSize: '1.5rem', color: '#fff' }}>Pts</span></h1>
        </div>

        {/* SECCIÓN 1: RECLAMAR BOLETA */}
        <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', marginBottom: '20px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
          <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>➕ Reclamar Puntos</h3>
          <p style={{ color: '#888', fontSize: '0.9rem', marginBottom: '15px' }}>Ingresa el código que aparece en tu ticket de compra.</p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input 
              type="text" 
              placeholder="Ej: SHK-A9X2" 
              value={receiptCode} 
              onChange={e => setReceiptCode(e.target.value.toUpperCase())} 
              style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '2px solid #eee', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }} 
            />
            <button onClick={handleClaimCode} style={{ backgroundColor: '#4caf50', color: '#fff', border: 'none', padding: '0 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
              Reclamar
            </button>
          </div>
        </div>

        {/* SECCIÓN 2: PAGAR CON PUNTOS (GENERAR PIN) */}
        <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
          <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>💳 Pagar con Puntos</h3>
          
          {profile?.hasActiveCode || activePin ? (
            <div style={{ backgroundColor: '#fff8e1', padding: '20px', borderRadius: '12px', border: '2px dashed #ffca28', textAlign: 'center' }}>
              <p style={{ margin: '0 0 10px 0', color: '#f57f17', fontWeight: 'bold' }}>Ingresa este PIN en el Kiosko:</p>
              <div style={{ fontSize: '3rem', fontWeight: '900', letterSpacing: '8px', color: '#1d3557', margin: '10px 0' }}>
                {activePin || "Cargando..."}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: '#e63946', fontWeight: 'bold', fontSize: '1.2rem' }}>
                ⏱️ Expira en: {timeLeft}
              </div>
              <p style={{ margin: '15px 0 0 0', fontSize: '0.8rem', color: '#888' }}>{profile?.pointsLocked} puntos están bloqueados temporalmente.</p>
            </div>
          ) : (
            <>
              <p style={{ color: '#888', fontSize: '0.9rem', marginBottom: '15px' }}>Selecciona cuántos puntos deseas canjear en tu próxima compra en el Kiosko.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                <input 
                  type="range" 
                  min="5" 
                  max={profile?.points > 0 ? profile.points : 5} 
                  step="5" 
                  value={pointsToUse} 
                  onChange={e => setPointsToUse(Number(e.target.value))} 
                  disabled={profile?.points < 5}
                  style={{ flex: 1 }} 
                />
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1d3557', minWidth: '60px', textAlign: 'right' }}>
                  {pointsToUse} pts
                </span>
              </div>
              <button 
                onClick={handleGeneratePin} 
                disabled={profile?.points < 5}
                style={{ width: '100%', backgroundColor: profile?.points < 5 ? '#ccc' : '#f57f17', color: '#fff', border: 'none', padding: '15px', borderRadius: '8px', fontWeight: 'bold', fontSize: '1.1rem', cursor: profile?.points < 5 ? 'not-allowed' : 'pointer' }}>
                Generar PIN de Descuento
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}