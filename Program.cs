using Microsoft.EntityFrameworkCore;
using ShokkenApi.Data;
using ShokkenApi.Middlewares;
using ShokkenApi.Services;

var builder = WebApplication.CreateBuilder(args);

// 1. Configurar la Base de Datos en Memoria (Cumpliendo la rúbrica)
builder.Services.AddDbContext<ShokkenDbContext>(options =>
    options.UseInMemoryDatabase("ShokkenDb"));

// 2. Inyección de Dependencias (Conectando Interfaz con Servicio)
builder.Services.AddScoped<IProductService, ProductService>();

// 3. Agregar soporte para Controladores y Swagger (Documentación)
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// 4. Usar nuestro Manejador de Errores Global (Rúbrica)
app.UseMiddleware<ExceptionMiddleware>();

// 5. Configurar Swagger para visualizar la API
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();