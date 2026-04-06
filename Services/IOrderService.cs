using ShokkenApi.Models;

namespace ShokkenApi.Services
{
    /// <summary>
    /// Define las reglas de negocio exclusivas para las ventas (órdenes).
    /// </summary>
    public interface IOrderService
    {
        // Método para registrar una nueva venta pagada en el historial
        Task<Order> CreateOrderAsync(Order order, string? redeemPin = null);
        
        // Método para el administrador: Ver todas las ventas del día/mes
        Task<IEnumerable<Order>> GetAllOrdersAsync();

        // 🌟 ACTUALIZADO: Ahora acepta el cocinero (CookName) para métricas de rendimiento
        Task<bool> UpdateOrderStatusAsync(int orderNumber, string newStatus, string? cookName);

        // 🌟 NUEVOS MÉTODOS PARA MÉTRICAS 🌟
        Task<List<CookPerformance>> GetCookPerformanceAsync();
        Task<SalesDashboard> GetSalesStatsAsync();

        Task<int> ClaimRewardCodeAsync(string username, string rewardCode);
    }
}