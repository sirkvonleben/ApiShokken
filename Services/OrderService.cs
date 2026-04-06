using MongoDB.Driver;
using ShokkenApi.Models;

namespace ShokkenApi.Services
{
    public class OrderService : IOrderService
    {
        private readonly IMongoCollection<Order> _orders;
        private readonly IMongoCollection<User> _users; // 🌟 Necesitamos conectarnos a los usuarios para descontar puntos

        public OrderService(IMongoClient mongoClient)
        {
            var database = mongoClient.GetDatabase("ShokkenDb");
            _orders = database.GetCollection<Order>("ordenes");
            _users = database.GetCollection<User>("users"); // 🌟 Iniciamos la colección de usuarios
        }

        // 🌟 MÉTODO ACTUALIZADO: Ahora recibe el PIN de canje y el usuario (opcionales)
public async Task<Order> CreateOrderAsync(Order order, string? redeemPin = null)
        {
            order.OperationalStatus = "PENDING";
            order.TimeAudit.CreatedAt = DateTime.UtcNow;
            order.RewardCode = $"SHK-{Guid.NewGuid().ToString().Substring(0, 4).ToUpper()}";
            order.IsRewardClaimed = false;

            if (order.EarnedPoints == 0) order.EarnedPoints = order.Items.Sum(i => i.Quantity * 5);

            if (!string.IsNullOrEmpty(redeemPin))
            {
                var user = await _users.Find(u => u.TempRedeemCode == redeemPin && u.CodeExpiresAt > DateTime.UtcNow).FirstOrDefaultAsync();

                if (user != null)
                {
                    order.RedeemedPoints = user.PointsToDeduct;
                    order.ClientName = user.Username; // 🌟 IDENTIFICACIÓN INMEDIATA: Sabemos quién pagó con descuento
                    
                    user.LoyaltyPoints -= user.PointsToDeduct;
                    user.TempRedeemCode = null;
                    user.PointsToDeduct = 0;
                    user.CodeExpiresAt = null;
                    await _users.ReplaceOneAsync(u => u.Id == user.Id, user);
                }
            }

            await _orders.InsertOneAsync(order);
            return order;
        }

        public async Task<IEnumerable<Order>> GetAllOrdersAsync()
        {
            return await _orders.Find(_ => true).ToListAsync();
        }

        public async Task<bool> UpdateOrderStatusAsync(int orderNumber, string newStatus, string? cookName)
        {
            var filter = Builders<Order>.Filter.Eq(o => o.OrderNumber, orderNumber);
            var update = Builders<Order>.Update.Set(o => o.OperationalStatus, newStatus);

            if (!string.IsNullOrEmpty(cookName))
            {
                update = update.Set("CookName", cookName); 
            }

            if (newStatus == "PREPARANDO")
            {
                update = update.Set(o => o.TimeAudit.PreparingAt, DateTime.UtcNow);
            }
            else if (newStatus == "LISTO")
            {
                update = update.Set(o => o.TimeAudit.ReadyAt, DateTime.UtcNow);
            }

            var result = await _orders.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;
        }

        public async Task<List<CookPerformance>> GetCookPerformanceAsync()
        {
            var finishedOrders = await _orders.Find(o => 
                (o.OperationalStatus == "LISTO" || o.OperationalStatus == "ENTREGADO") && 
                o.CookName != null && 
                o.TimeAudit.PreparingAt != null && 
                o.TimeAudit.ReadyAt != null
            ).ToListAsync();

            var performance = finishedOrders
                .GroupBy(o => o.CookName)
                .Select(g => new CookPerformance
                {
                    CookName = g.Key!,
                    TotalOrders = g.Count(),
                    AverageMinutes = Math.Round(g.Average(o => 
                        (o.TimeAudit.ReadyAt!.Value - o.TimeAudit.PreparingAt!.Value).TotalMinutes), 2)
                })
                .OrderBy(p => p.AverageMinutes) 
                .ToList();

            return performance;
        }

        public async Task<SalesDashboard> GetSalesStatsAsync()
        {
            var allOrders = await _orders.Find(_ => true).ToListAsync();

            var dashboard = new SalesDashboard
            {
                TotalRevenue = allOrders.Sum(o => o.TotalPrice),
                TotalDishes = allOrders.Sum(o => o.Items.Sum(i => i.Quantity)),
                BestSellers = allOrders
                    .SelectMany(o => o.Items) 
                    .GroupBy(i => i.NameSnapshot)
                    .Select(g => new TopProduct 
                    { 
                        ProductName = g.Key, 
                        Quantity = g.Sum(i => i.Quantity) 
                    })
                    .OrderByDescending(tp => tp.Quantity)
                    .Take(5)
                    .ToList()
            };

            return dashboard;
        }


// 🌟 NUEVO: Función para que el cliente reclame el código de su boleta
public async Task<int> ClaimRewardCodeAsync(string username, string rewardCode)
        {
            var order = await _orders.Find(o => o.RewardCode == rewardCode).FirstOrDefaultAsync();
            
            if (order == null) throw new Exception("Código inválido o no existe.");
            if (order.IsRewardClaimed) throw new Exception("Este código ya fue canjeado anteriormente.");

            var user = await _users.Find(u => u.Username == username).FirstOrDefaultAsync();
            if (user == null) throw new Exception("Usuario no encontrado.");

            // Sumamos los puntos
            user.LoyaltyPoints += order.EarnedPoints;
            await _users.ReplaceOneAsync(u => u.Id == user.Id, user);

            // 🌟 IDENTIFICACIÓN RETROACTIVA: Ahora sabemos de quién fue esta orden
            order.IsRewardClaimed = true;
            order.ClientName = user.Username; 
            await _orders.ReplaceOneAsync(o => o.Id == order.Id, order);

            return user.LoyaltyPoints;
        }


    }
}