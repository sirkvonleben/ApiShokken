// Importamos el controlador oficial de MongoDB para poder ejecutar comandos NoSQL desde C#
using MongoDB.Driver;
// Importamos nuestros modelos para saber qué estructura de datos estamos manejando (Product)
using ShokkenApi.Models;

namespace ShokkenApi.Services
{
    // La clase implementa nuestra interfaz actualizada, garantizando que cumplimos con el contrato
    public class ProductService : IProductService
    {
        // Declaramos una variable de solo lectura que representará nuestra colección "Products" en MongoDB
        private readonly IMongoCollection<Product> _products;

        // El constructor recibe el cliente de Mongo (IMongoClient) que inyectamos previamente en el Program.cs
        public ProductService(IMongoClient mongoClient)
        {
            // Nos conectamos a la base de datos específica (si no existe, MongoDB la creará sola)
            var database = mongoClient.GetDatabase("ShokkenDb");
            // Vinculamos nuestra variable a la colección "Products" (el equivalente NoSQL a una tabla)
            _products = database.GetCollection<Product>("Products");
        }

        // Método asíncrono para obtener TODO el menú
        public async Task<IEnumerable<Product>> GetAllAsync()
        {
            // Usamos Find(_ => true) que significa "encuentra todos los documentos sin ningún filtro"
            // y lo convertimos a una lista asíncrona.
            return await _products.Find(_ => true).ToListAsync();
        }

        // Método asíncrono para buscar un solo ramen por su ObjectId (ahora en formato string)
        public async Task<Product?> GetByIdAsync(string id)
        {
            // Filtramos la colección buscando el documento cuyo Id coincida exactamente con el string recibido
            return await _products.Find(p => p.Id == id).FirstOrDefaultAsync();
        }

        // Método asíncrono para insertar un nuevo plato en el menú
        public async Task<Product> CreateAsync(Product product)
        {
            // InsertOneAsync toma el objeto C# y lo transforma automáticamente en un documento BSON en la base de datos
            await _products.InsertOneAsync(product);
            // Retornamos el producto (MongoDB ya le habrá asignado un ObjectId único en este punto)
            return product;
        }

        // Método asíncrono para modificar un plato existente
        public async Task<Product?> UpdateAsync(string id, Product product)
        {
            // Por seguridad, aseguramos que el ID del objeto coincida con el ID de la ruta
            product.Id = id;
            
            // ReplaceOneAsync busca el documento por ID y lo reemplaza por completo con los nuevos datos
            var result = await _products.ReplaceOneAsync(p => p.Id == id, product);
            
            // Si no se modificó nada (porque el ID no existía), retornamos nulo
            if (result.ModifiedCount == 0) return null;
            
            return product;
        }

        // Método asíncrono para sacar un plato del menú
        public async Task<bool> DeleteAsync(string id)
        {
            // DeleteOneAsync busca el documento por su ID y lo elimina físicamente de la colección
            var result = await _products.DeleteOneAsync(p => p.Id == id);
            
            // Retorna true si se eliminó exitosamente al menos un documento, de lo contrario false
            return result.DeletedCount > 0;
        }
    }
}