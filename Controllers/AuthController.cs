using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using ShokkenApi.Models;

namespace ShokkenApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IMongoCollection<User> _users;

        public AuthController(IMongoClient mongoClient)
        {
            var database = mongoClient.GetDatabase("ShokkenDb");
            _users = database.GetCollection<User>("users");
        }

        // ==========================================
        // 🌟 1. ENDPOINTS BÁSICOS (ADMIN Y LOGIN)
        // ==========================================

        [HttpPost("init")]
        public async Task<IActionResult> InitAdmin()
        {
            var adminExists = await _users.Find(u => u.Username == "admin").FirstOrDefaultAsync();
            if (adminExists != null) return BadRequest(new { message = "El administrador ya existe en la base de datos." });

            var newAdmin = new User
            {
                Username = "admin",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin"),
                Role = "admin"
            };

            await _users.InsertOneAsync(newAdmin);
            return Ok(new { message = "Usuario administrador creado exitosamente. ¡La bóveda está lista!" });
        }


// 🌟 LOGIN EXCLUSIVO PARA ADMINISTRADORES
        [HttpPost("login")]
        public async Task<IActionResult> LoginAdmin([FromBody] LoginRequest request)
        {
            var user = await _users.Find(u => u.Username == request.Username).FirstOrDefaultAsync();

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return Unauthorized(new { message = "Usuario o contraseña incorrectos." });
            }

            // 🛡️ BARRERA DE SEGURIDAD MEJORADA (Evita el Error 500)
            if (user.Role != "admin")
            {
                return StatusCode(403, new { message = "Acceso denegado. Esta puerta es solo para administradores." });
            }

            return Ok(new { 
                message = "Login de administrador exitoso", 
                username = user.Username, 
                role = user.Role 
            });
        }

        // ==========================================
        // 🌟 2. ENDPOINTS DEL SISTEMA VIP (CLIENTES)
        // ==========================================

        // 🌟 LOGIN EXCLUSIVO PARA CLIENTES
        [HttpPost("login-client")]
        public async Task<IActionResult> LoginClient([FromBody] LoginRequest request)
        {
            var user = await _users.Find(u => u.Username == request.Username).FirstOrDefaultAsync();

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return Unauthorized(new { message = "Usuario o contraseña incorrectos." });
            }

            // 🛡️ BARRERA DE SEGURIDAD MEJORADA (Evita el Error 500)
            if (user.Role != "client")
            {
                return StatusCode(403, new { message = "Acceso denegado. Los administradores no pueden usar el portal de clientes." });
            }

            return Ok(new { 
                message = "Login de cliente exitoso", 
                username = user.Username, 
                role = user.Role,
                points = user.LoyaltyPoints
            });
        }

        // ==========================================
        // 🌟 2. ENDPOINTS DEL SISTEMA VIP (CLIENTES)
        // ==========================================

        // Permite a un cliente nuevo registrarse
        [HttpPost("register")]
        public async Task<IActionResult> RegisterClient([FromBody] LoginRequest request)
        {
            var userExists = await _users.Find(u => u.Username == request.Username).FirstOrDefaultAsync();
            if (userExists != null) return BadRequest(new { message = "Este usuario ya está registrado." });

            var newClient = new User
            {
                Username = request.Username,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = "client",
                LoyaltyPoints = 0 // Empieza con 0 puntos
            };

            await _users.InsertOneAsync(newClient);
            return Ok(new { message = "¡Bienvenido a Shokken VIP! Tu cuenta ha sido creada." });
        }

        // Obtiene el perfil del cliente (Puntos y estado de su código)
        [HttpGet("profile/{username}")]
        public async Task<IActionResult> GetProfile(string username)
        {
            var user = await _users.Find(u => u.Username == username).FirstOrDefaultAsync();
            if (user == null) return NotFound(new { message = "Usuario no encontrado." });

            // Verificamos si tiene un código activo y si aún no expira
            bool hasActiveCode = user.TempRedeemCode != null && user.CodeExpiresAt > DateTime.UtcNow;

            return Ok(new {
                username = user.Username,
                points = user.LoyaltyPoints,
                hasActiveCode = hasActiveCode,
                codeExpiresAt = hasActiveCode ? user.CodeExpiresAt : null,
                pointsLocked = hasActiveCode ? user.PointsToDeduct : 0
            });
        }

// 🌟 NUEVO: VERIFICAR PIN DIRECTAMENTE
[HttpGet("verify-pin/{pin}")]
public async Task<IActionResult> VerifyPin(string pin)
{
    var user = await _users.Find(u => u.TempRedeemCode == pin && u.CodeExpiresAt > DateTime.UtcNow).FirstOrDefaultAsync();
    
    if (user == null) return NotFound(new { message = "PIN inválido o expirado." });
    
    // Le devolvemos al kiosko cuántos puntos tiene de descuento ese PIN
    return Ok(new { pointsLocked = user.PointsToDeduct, username = user.Username });
}



        // Genera el código temporal de 4 dígitos para canjear en el Kiosko
        [HttpPost("generate-code")]
        public async Task<IActionResult> GenerateRedeemCode([FromBody] GenerateCodeRequest request)
        {
            var user = await _users.Find(u => u.Username == request.Username).FirstOrDefaultAsync();
            if (user == null) return NotFound(new { message = "Usuario no encontrado." });

            // 1. Validar que tenga suficientes puntos
            if (user.LoyaltyPoints < request.PointsToUse)
            {
                return BadRequest(new { message = "No tienes suficientes puntos para este canje." });
            }

            // 2. Generar un PIN aleatorio de 4 dígitos (Ej: 4829)
            Random random = new Random();
            string newPin = random.Next(1000, 9999).ToString();

            // 3. Configurar el PIN y su tiempo de muerte (5 minutos a partir de AHORA)
            user.TempRedeemCode = newPin;
            user.PointsToDeduct = request.PointsToUse;
            user.CodeExpiresAt = DateTime.UtcNow.AddMinutes(5);

            // 4. Guardar en la base de datos
            await _users.ReplaceOneAsync(u => u.Id == user.Id, user);

            return Ok(new { 
                message = "Código generado exitosamente. Tienes 5 minutos para usarlo en el Kiosko.",
                pin = newPin,
                expiresAt = user.CodeExpiresAt
            });
        }
    }

    // ==========================================
    // 🌟 CLASES DE APOYO (DTOs)
    // ==========================================
    
    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class GenerateCodeRequest
    {
        public string Username { get; set; } = string.Empty;
        public int PointsToUse { get; set; } // Cuántos puntos quiere gastar el cliente
    }
}