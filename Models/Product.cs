using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ShokkenApi.Models
{
    // 🌟 NUEVA CLASE: Representa una salsa individual
    public class Sauce
    {
        [BsonElement("name")]
        public string Name { get; set; } = string.Empty;

        [BsonElement("price")]
        public decimal Price { get; set; } = 0; // 0 significa que es Gratis

        [BsonElement("isActive")]
        public bool IsActive { get; set; } = true; // Permite al admin "apagar" la mayonesa si se acaba
    }

    public class Product
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("name")]
        public string Name { get; set; } = string.Empty;

        [BsonElement("category")]
        public string Category { get; set; } = string.Empty;

        [BsonElement("price")]
        public decimal Price { get; set; }

        [BsonElement("isAvailable")]
        public bool IsAvailable { get; set; } = true;

        [BsonElement("stock")]
        public int Stock { get; set; } = 0;

        [BsonElement("isPromotion")]
        public bool IsPromotion { get; set; } = false;

        // 🌟 NUEVO: Los puntos que agregaste en el Kiosko
        [BsonElement("points")]
        public int Points { get; set; } = 5;

        // 🌟 NUEVO: Lista de ingredientes que se pueden quitar (Ej: ["lechuga", "tomate", "cebolla"])
        [BsonElement("ingredients")]
        public List<string> Ingredients { get; set; } = new();

        // 🌟 NUEVO: Interruptor general para saber si este producto lleva salsas
        [BsonElement("hasSauces")]
        public bool HasSauces { get; set; } = false;

        // 🌟 NUEVO: Lista de salsas personalizadas para este producto
        [BsonElement("sauces")]
        public List<Sauce> Sauces { get; set; } = new();

        // Mantenemos esto por compatibilidad con órdenes antiguas, pero pronto lo dejaremos de usar
        [BsonElement("modifiers")]
        public List<string> Modifiers { get; set; } = new();
    }
}