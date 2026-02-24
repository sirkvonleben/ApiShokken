using Microsoft.EntityFrameworkCore;
using ShokkenApi.Data;
using ShokkenApi.Models;

namespace ShokkenApi.Services
{
    public class ProductService : IProductService
    {
        private readonly ShokkenDbContext _context;

        // Inyección de dependencias (Recibimos la base de datos)
        public ProductService(ShokkenDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Product>> GetAllAsync()
        {
            return await _context.Products.ToListAsync();
        }

        public async Task<Product?> GetByIdAsync(int id)
        {
            return await _context.Products.FindAsync(id);
        }

        public async Task<Product> CreateAsync(Product product)
        {
            _context.Products.Add(product);
            await _context.SaveChangesAsync();
            return product;
        }

        public async Task<Product?> UpdateAsync(int id, Product product)
        {
            var existingProduct = await _context.Products.FindAsync(id);
            if (existingProduct == null) return null;

            // Actualizamos los datos
            existingProduct.Name = product.Name;
            existingProduct.Price = product.Price;
            existingProduct.IsAvailable = product.IsAvailable;

            await _context.SaveChangesAsync();
            return existingProduct;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var product = await _context.Products.FindAsync(id);
            if (product == null) return false;

            _context.Products.Remove(product);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}