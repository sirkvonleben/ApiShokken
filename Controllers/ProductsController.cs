using Microsoft.AspNetCore.Mvc;
using ShokkenApi.Models;
using ShokkenApi.Services;

namespace ShokkenApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductsController : ControllerBase
    {
        private readonly IProductService _productService;

        // Inyectamos nuestro servicio
        public ProductsController(IProductService productService)
        {
            _productService = productService;
        }

        // GET: api/products
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Product>>> GetAll()
        {
            var products = await _productService.GetAllAsync();
            return Ok(products); // Devuelve 200 OK
        }

        // GET: api/products/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> GetById(int id)
        {
            var product = await _productService.GetByIdAsync(id);
            if (product == null) return NotFound(); // Devuelve 404 si no existe

            return Ok(product);
        }

        // POST: api/products
        [HttpPost]
        public async Task<ActionResult<Product>> Create([FromBody] Product product)
        {
            // El [ApiController] ya validó el modelo gracias a las anotaciones
            var createdProduct = await _productService.CreateAsync(product);
            
            // Devuelve 201 Created y la ruta para consultar el nuevo producto
            return CreatedAtAction(nameof(GetById), new { id = createdProduct.Id }, createdProduct);
        }

        // PUT: api/products/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] Product product)
        {
            var updatedProduct = await _productService.UpdateAsync(id, product);
            if (updatedProduct == null) return NotFound();

            return NoContent(); // Devuelve 204 No Content (Éxito al actualizar)
        }

        // DELETE: api/products/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _productService.DeleteAsync(id);
            if (!success) return NotFound();

            return NoContent(); // Devuelve 204 No Content (Éxito al eliminar)
        }
    }
}