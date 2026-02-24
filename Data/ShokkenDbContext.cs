using Microsoft.EntityFrameworkCore;
using ShokkenApi.Models;

namespace ShokkenApi.Data
{
    public class ShokkenDbContext : DbContext
    {
        public ShokkenDbContext(DbContextOptions<ShokkenDbContext> options) : base(options)
        {
        }

        // Esta es la "tabla" virtual que se guardará en memoria
        public DbSet<Product> Products { get; set; }
    }
}