// ============================================================================
// IMPORTACIÓN DE LIBRERÍAS (ESPACIOS DE NOMBRES)
// ============================================================================
// Driver oficial para comunicarnos con nuestra base de datos orientada a documentos
using MongoDB.Driver;
// Librería principal para comunicarnos con nuestro motor de estructuras Clave-Valor en memoria
using StackExchange.Redis;
// Importamos nuestras interfaces y clases que contienen la lógica del restaurante
using ShokkenApi.Services;
// Importamos la capa de interceptores (como nuestro manejador global de errores)
using ShokkenApi.Middlewares;

// Crea el constructor de la aplicación web, configurando el servidor interno (Kestrel) y el entorno
var builder = WebApplication.CreateBuilder(args);

// ============================================================================
// CONFIGURACIÓN DE INFRAESTRUCTURA DE DATOS (NoSQL)
// ============================================================================

// 1. Inyección del Motor MongoDB (Módulo 4: Base de Datos Principal)
// Usamos 'AddSingleton' porque crear un cliente de base de datos es una operación pesada.
// Singleton asegura que toda la aplicación comparta la MISMA conexión (Connection Pool) 
// a MongoDB durante toda la vida del servidor, optimizando el rendimiento.
builder.Services.AddSingleton<IMongoClient>(new MongoClient("mongodb://localhost:27017"));

// 2. Inyección del Motor Redis (Módulo 5: Base de Datos de Estados)
// Al igual que MongoDB, Redis requiere una única conexión persistente de alto rendimiento.
// 'ConnectionMultiplexer' maneja internamente la concurrencia y los hilos (threads) para 
// que miles de peticiones puedan leer o escribir estados al mismo tiempo sin bloquearse.
builder.Services.AddSingleton<IConnectionMultiplexer>(ConnectionMultiplexer.Connect("localhost:6379"));


// ============================================================================
// INYECCIÓN DE DEPENDENCIAS (LÓGICA DE NEGOCIO)
// ============================================================================

// 3. Inyección de Servicios del 'Shokken Digital'
// Usamos 'AddScoped' para los servicios. Esto significa que cada vez que un cliente 
// (ej. el Kiosco) hace una petición HTTP, el servidor crea una instancia "fresca" 
// de este servicio solo para esa petición, y la destruye al terminar. Es seguro e higiénico.
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IOrderService, OrderService>();


// ============================================================================
// CONFIGURACIÓN DE LA API Y DOCUMENTACIÓN
// ============================================================================

// Le dice al framework que busque todas las clases con [ApiController] y exponga sus rutas
builder.Services.AddControllers();

// 🌟 1. LO NUEVO: CREAMOS LA REGLA DE CORS 🌟
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173") // La URL exacta de tu React
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});



// Activa el explorador de endpoints necesario para generar la documentación visual
builder.Services.AddEndpointsApiExplorer();

// Genera la interfaz de Swagger (La página web para probar la API sin necesidad de Postman)
builder.Services.AddSwaggerGen();

// Construye la aplicación web con todos los servicios configurados anteriormente
var app = builder.Build();


// ============================================================================
// PIPELINE DE PETICIONES HTTP (MIDDLEWARES)
// ============================================================================

// 4. Manejador Global de Excepciones
// Es el primer escudo de la aplicación. Si alguna línea de código falla en los controladores 
// o servicios, este middleware captura el error y devuelve un JSON limpio con un código 500, 
// evitando que el sistema se caiga o muestre código fuente (pantalla de la muerte) al cliente.
app.UseMiddleware<ExceptionMiddleware>();

// 5. Entorno de Desarrollo
// Solo habilitamos la interfaz web de Swagger si estamos programando localmente.
// En producción (internet), esto se oculta por seguridad para que nadie vea nuestros endpoints.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Redirige automáticamente el tráfico inseguro (HTTP) a seguro (HTTPS)
app.UseHttpsRedirection();


// 🌟 2. LO NUEVO: APLICAMOS LA REGLA DE CORS 🌟
app.UseCors("AllowFrontend");


// Habilita el sistema de permisos (aunque en este laboratorio aún no usamos tokens JWT)
app.UseAuthorization();

// Mapea las rutas (URLs) hacia sus respectivos controladores (ProductsController, OrdersController)
app.MapControllers();

// Inicia el servidor web y se queda escuchando peticiones en los puertos configurados (ej. 5000)
app.Run();