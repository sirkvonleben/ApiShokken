using Microsoft.AspNetCore.Mvc;
using StackExchange.Redis;
using ShokkenApi.Models;
using ShokkenApi.Services;

// Alias para evitar conflictos con otras clases llamadas Order
using Order = ShokkenApi.Models.Order; 

namespace ShokkenApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class OrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;
        private readonly IDatabase _redisDb;

        public OrdersController(IOrderService orderService, IConnectionMultiplexer redis)
        {
            _orderService = orderService;
            _redisDb = redis.GetDatabase();
        }

// ============================================================================
        // EL SUPER COMBO: Endpoint POST para crear la venta y mandar a cocina
        // ============================================================================
        [HttpPost]
        public async Task<ActionResult<Order>> CreateOrder([FromBody] CreateOrderRequest request)
        {
            // PASO 1: Guardamos el ticket en MongoDB (Ahora le pasamos el PIN si es que hay)
            var createdOrder = await _orderService.CreateOrderAsync(request.OrderData, request.RedeemPin);

            // PASO 2: Armamos la clave para la memoria rápida de cocina (Redis)
            string redisKey = $"orden:{createdOrder.OrderNumber}";
            string status = "PENDING"; // Iniciamos en cola

            // PASO 3: Guardamos en Redis con una vida de 2 horas 
            await _redisDb.StringSetAsync(redisKey, status, TimeSpan.FromHours(2));

            return CreatedAtAction(nameof(GetOrderStatus), new { orderNumber = createdOrder.OrderNumber }, createdOrder);
        }

        // 🌟 NUEVO ENDPOINT: Reclamar puntos
        [HttpPost("claim-reward")]
        public async Task<IActionResult> ClaimReward([FromBody] ClaimRewardRequest request)
        {
            try {
                int newTotal = await _orderService.ClaimRewardCodeAsync(request.Username, request.RewardCode);
                return Ok(new { message = "¡Puntos reclamados con éxito!", newTotal = newTotal });
            } catch (Exception ex) {
                return BadRequest(new { message = ex.Message });
            }
        }

        public class ClaimRewardRequest {
            public string Username { get; set; } = string.Empty;
            public string RewardCode { get; set; } = string.Empty;
        }

        // --- DTO PARA RECIBIR LA ORDEN Y EL POSIBLE PIN DEL KIOSKO ---
        public class CreateOrderRequest
        {
            public Order OrderData { get; set; } = new();
            public string? RedeemPin { get; set; } // Ej: "4829"
            
        }

        // ============================================================================
        // 🌟 CORRECCIÓN: ENDPOINT PARA EL ADMINISTRADOR (Historial Completo)
        // Le quitamos el "history" para que responda a GET /api/Orders
        // ============================================================================
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Order>>> GetHistory()
        {
            var orders = await _orderService.GetAllOrdersAsync(); 
            return Ok(orders);
        }

        // ============================================================================
        // ENDPOINT PARA EL MONITOR (CFD): Estado en tiempo real
        // ============================================================================
        [HttpGet("{orderNumber}/status")]
        public async Task<IActionResult> GetOrderStatus(int orderNumber)
        {
            string redisKey = $"orden:{orderNumber}";
            var status = await _redisDb.StringGetAsync(redisKey); 

            if (!status.HasValue) 
                return NotFound(new { message = $"El pedido {orderNumber} ya no está activo." });

            return Ok(new { order = orderNumber, currentStatus = status.ToString() });
        }

        // ============================================================================
        // ACTUALIZACIÓN DE ESTADO CON ASIGNACIÓN DE COCINERO
        // ============================================================================
        [HttpPut("{orderNumber}/status")]
        public async Task<IActionResult> UpdateStatus(int orderNumber, [FromBody] UpdateStatusRequest request)
        {
            string redisKey = $"orden:{orderNumber}";

            // Si el pedido no está en Redis (porque se reinició), lo insertamos de nuevo
            // para que el monitor lo reconozca.
            await _redisDb.StringSetAsync(redisKey, request.NewStatus, TimeSpan.FromHours(2));

            // Actualizamos MongoDB
            bool updated = await _orderService.UpdateOrderStatusAsync(orderNumber, request.NewStatus, request.CookName);

            if (!updated) 
            {
                return NotFound(new { message = "El pedido no existe ni siquiera en la base de datos." });
            }

            return Ok(new { message = "Estado actualizado y sincronizado." });
        }

        // GET: api/Orders/metrics/performance
        [HttpGet("metrics/performance")]
        public async Task<ActionResult<List<CookPerformance>>> GetPerformance()
        {
            var stats = await _orderService.GetCookPerformanceAsync();
            return Ok(stats);
        }

        // GET: api/Orders/metrics/sales
        [HttpGet("metrics/sales")]
        public async Task<ActionResult<SalesDashboard>> GetSalesDashboard()
        {
            var dashboard = await _orderService.GetSalesStatsAsync();
            return Ok(dashboard);
        }




        
    }

    // --- CLASE DE APOYO PARA RECIBIR DATOS DEL FRONTEND ---
    public class UpdateStatusRequest
    {
        public string NewStatus { get; set; } = string.Empty;
        public string? CookName { get; set; } // Opcional, se envía cuando se empieza a preparar
    }


    
}