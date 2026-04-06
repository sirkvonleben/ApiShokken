using Microsoft.AspNetCore.Mvc;
using ShokkenApi.Models;
using ShokkenApi.Services;
using MongoDB.Bson; 

namespace ShokkenApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductsController : ControllerBase
    {
        private readonly IProductService _productService;

        public ProductsController(IProductService productService)
        {
            _productService = productService;
        }

        // GET: api/Products -> Obtiene todo el catálogo
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Product>>> GetAll()
        {
            var products = await _productService.GetAllAsync();
            return Ok(products);
        }

        // GET: api/Products/{id} -> Busca un producto por su ID de Mongo
        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> GetById(string id)
        {
            var product = await _productService.GetByIdAsync(id);
            if (product == null) return NotFound(new { message = "Producto no encontrado" });
            return Ok(product);
        }

        // POST: api/Products -> Crea un nuevo producto (Kiosko/Admin)
        [HttpPost]
        public async Task<ActionResult<Product>> Create([FromBody] Product product)
        {
            if (product.Stock < 0) product.Stock = 0;
            
            var createdProduct = await _productService.CreateAsync(product);
            return CreatedAtAction(nameof(GetById), new { id = createdProduct.Id }, createdProduct);
        }

        // 🌟 PUT: api/Products/{id} -> ACTUALIZACIÓN INTELIGENTE MEJORADA 🌟
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] Product incoming)
        {
            var existing = await _productService.GetByIdAsync(id);
            if (existing == null) return NotFound();

            // Mantenemos lo que ya funcionaba
            existing.Name = !string.IsNullOrEmpty(incoming.Name) ? incoming.Name : existing.Name;
            existing.Category = !string.IsNullOrEmpty(incoming.Category) ? incoming.Category : existing.Category;
            existing.Price = incoming.Price > 0 ? incoming.Price : existing.Price;
            
            existing.IsAvailable = incoming.IsAvailable;
            existing.Stock = incoming.Stock;
            
            // 🌟 NUEVAS ACTUALIZACIONES: Promoción, Puntos, Ingredientes y Salsas
            existing.IsPromotion = incoming.IsPromotion;
            existing.Points = incoming.Points;
            
            // Si el front envía una lista de ingredientes, la actualizamos
            if (incoming.Ingredients != null) {
                existing.Ingredients = incoming.Ingredients;
            }

            existing.HasSauces = incoming.HasSauces;
            
            // Si el front envía una lista de salsas, la actualizamos
            if (incoming.Sauces != null) {
                existing.Sauces = incoming.Sauces;
            }

            try {
                await _productService.UpdateAsync(id, existing);
                return Ok(existing);
            } catch (Exception ex) {
                return StatusCode(500, new { message = "Error en Mongo", detailed = ex.Message });
            }
        }

        // DELETE: api/Products/{id} -> Elimina el producto de la carta
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var success = await _productService.DeleteAsync(id);
            if (!success) return NotFound(new { message = "No se pudo eliminar: Producto no encontrado" });

            return Ok(new { message = "Producto eliminado correctamente" });
        }
    }
}