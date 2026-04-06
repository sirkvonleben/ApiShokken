using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ShokkenApi.Models
{
    public class Order
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("numero_pedido")]
        public int OrderNumber { get; set; }

        [BsonElement("actor_id")]
        [BsonRepresentation(BsonType.ObjectId)]
        public string ActorId { get; set; } = string.Empty;

        // 🌟 NUEVO: Para guardar el nombre del cliente cuando se identifique
        [BsonElement("nombre_cliente")]
        public string? ClientName { get; set; }

        [BsonElement("cocinero_asignado")]
        public string? CookName { get; set; }

        [BsonElement("estado_operativo")]
        public string OperationalStatus { get; set; } = "PENDING";

        [BsonElement("precio_total_orden")]
        public decimal TotalPrice { get; set; }

        [BsonElement("puntos_ganados")]
        public int EarnedPoints { get; set; } = 0;

        [BsonElement("codigo_recompensa_boleta")]
        public string RewardCode { get; set; } = string.Empty; 

        [BsonElement("recompensa_reclamada")]
        public bool IsRewardClaimed { get; set; } = false; 

        [BsonElement("puntos_canjeados_en_compra")]
        public int RedeemedPoints { get; set; } = 0; 

        // --- DOCUMENTOS EMBEBIDOS ---
        [BsonElement("auditoria_tiempos")]
        public TimeAudit TimeAudit { get; set; } = new();

        [BsonElement("detalle_items")]
        public List<OrderItem> Items { get; set; } = new();

        [BsonElement("resumen_financiero")]
        public FinancialSummary FinancialSummary { get; set; } = new();
    }

    public class TimeAudit
    {
        [BsonElement("creado_en")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [BsonElement("preparando_en")]
        public DateTime? PreparingAt { get; set; }

        [BsonElement("listo_en")]
        public DateTime? ReadyAt { get; set; }
    }

    public class OrderItem
    {
        [BsonElement("sku_snapshot")]
        public string SkuSnapshot { get; set; } = string.Empty;

        [BsonElement("nombre_snapshot")]
        public string NameSnapshot { get; set; } = string.Empty;

        [BsonElement("cantidad")]
        public int Quantity { get; set; }

        [BsonElement("precio_unitario")]
        public decimal UnitPrice { get; set; }

        [BsonElement("modificadores_aplicados")]
        public List<AppliedModifier> AppliedModifiers { get; set; } = new();

        [BsonElement("subtotal_item")]
        public decimal ItemSubtotal { get; set; }
    }

    public class AppliedModifier
    {
        [BsonElement("nombre")]
        public string Name { get; set; } = string.Empty;

        [BsonElement("costo")]
        public decimal Cost { get; set; }
    }

    public class FinancialSummary
    {
        [BsonElement("subtotal_general")]
        public decimal GeneralSubtotal { get; set; }

        [BsonElement("impuestos_igv")]
        public decimal IgvTaxes { get; set; }

        [BsonElement("monto_total_cobrado")]
        public decimal TotalAmount { get; set; }

        [BsonElement("metodo_pago")]
        public string PaymentMethod { get; set; } = string.Empty;

        [BsonElement("tipo_comprobante")]
        public string ReceiptType { get; set; } = string.Empty;
    }
}