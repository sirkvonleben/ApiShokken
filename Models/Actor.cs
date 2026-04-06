using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ShokkenApi.Models
{
    public class Actor
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("nombre")]
        public string Nombre { get; set; } = string.Empty;

        [BsonElement("rol")]
        public string Rol { get; set; } = "Cocinero";

        [BsonElement("isActive")]
        public bool IsActive { get; set; } = true;
    }
}