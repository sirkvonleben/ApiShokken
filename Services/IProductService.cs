// Importa la capa de Modelos, donde reside nuestra clase Product ya configurada con las etiquetas de MongoDB ([BsonId], etc.).
using ShokkenApi.Models;

namespace ShokkenApi.Services
{
    // Define el contrato público para el servicio de productos. 
    // Garantiza el desacoplamiento: los controladores usarán esta interfaz sin importar si la base de datos detrás es SQL, MongoDB o Redis.
    public interface IProductService
    {
        // Define un método asíncrono que retornará una lista completa de productos.
        Task<IEnumerable<Product>> GetAllAsync();
        
        // Define la búsqueda de un producto por su ID. 
        // El parámetro cambia a 'string' para soportar el formato ObjectId de 24 caracteres hexadecimales nativo de MongoDB.
        Task<Product?> GetByIdAsync(string id);
        
        // Define el método para insertar un nuevo producto en la colección de la base de datos.
        Task<Product> CreateAsync(Product product);
        
        // Define el método de actualización. 
        // Nuevamente, exige que el ID proporcionado sea un 'string' (compatible con NoSQL) junto con los datos a modificar.
        Task<Product?> UpdateAsync(string id, Product product);
        
        // Define el método de eliminación, requiriendo el identificador único en formato 'string'.
        Task<bool> DeleteAsync(string id);
    }
}