namespace ShokkenApi.Models
{
    public class CookPerformance
    {
        public string CookName { get; set; } = "Sin asignar";
        public int TotalOrders { get; set; }
        public double AverageMinutes { get; set; } // Tiempo promedio en minutos
    }

    public class SalesDashboard
    {
        public decimal TotalRevenue { get; set; }
        public int TotalDishes { get; set; }
        public List<TopProduct> BestSellers { get; set; } = new();
    }

    public class TopProduct
    {
        public string ProductName { get; set; } = string.Empty;
        public int Quantity { get; set; }
    }
}