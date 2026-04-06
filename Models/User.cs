using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ShokkenApi.Models
{
    public class User
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("username")]
        public string Username { get; set; } = string.Empty;

        [BsonElement("passwordHash")]
        public string PasswordHash { get; set; } = string.Empty;

        [BsonElement("role")]
        public string Role { get; set; } = "admin"; // Puede ser "admin" o "client"

        // ==========================================
        // 🌟 NUEVOS CAMPOS PARA EL SISTEMA VIP 🌟
        // ==========================================
        
        [BsonElement("puntos_acumulados")]
        public int LoyaltyPoints { get; set; } = 0; // El saldo actual de puntos del cliente

        [BsonElement("codigo_canje_temporal")]
        public string? TempRedeemCode { get; set; } // El PIN de 4 dígitos generado por el cliente

        [BsonElement("codigo_expira_en")]
        public DateTime? CodeExpiresAt { get; set; } // La fecha/hora exacta en la que el código muere (5 mins)

        [BsonElement("puntos_a_descontar")]
        public int PointsToDeduct { get; set; } = 0; // Cuántos puntos quiere usar con ese código temporal
    }
}