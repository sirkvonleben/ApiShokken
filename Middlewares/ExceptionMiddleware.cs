// Importamos librerías para manejar códigos de estado HTTP y serialización JSON
using System.Net;
using System.Text.Json;

namespace ShokkenApi.Middlewares
{
    /// <summary>
    /// Middleware global para interceptar y manejar cualquier excepción no controlada en la aplicación.
    /// Garantiza que la API siempre responda con un formato JSON consistente.
    /// </summary>
    public class ExceptionMiddleware
    {
        // RequestDelegate representa la siguiente función (paso) en el pipeline de la solicitud HTTP
        private readonly RequestDelegate _next;

        // Constructor que recibe el siguiente middleware en la cadena de ejecución
        public ExceptionMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        // Método principal que se ejecuta en cada petición HTTP que entra al servidor
        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                // Intenta ejecutar el siguiente paso en el flujo de la solicitud (proceso normal)
                await _next(context);
            }
            catch (Exception ex)
            {
                // Si ocurre cualquier error en cualquier capa (Controller, Service, Data), se captura aquí
                await HandleExceptionAsync(context, ex);
            }
        }

        // Método privado encargado de construir y enviar la respuesta de error al cliente
        private static Task HandleExceptionAsync(HttpContext context, Exception exception)
        {
            // Establecemos que el formato de respuesta será estrictamente JSON
            context.Response.ContentType = "application/json";
            // Asignamos el código de estado 500 (Error interno del servidor)
            context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;

            // Creamos un objeto anónimo con la estructura de error personalizada exigida por la rúbrica
            var response = new
            {
                // Código de estado numérico (500)
                StatusCode = context.Response.StatusCode,
                // Mensaje amigable para el usuario final
                Message = "Ocurrió un error interno en el servidor. Por favor, intente más tarde.",
                // Detalle técnico del error (útil para la revisión del docente y depuración)
                Detailed = exception.Message 
            };

            // Convertimos el objeto de respuesta a una cadena de texto en formato JSON
            var jsonResponse = JsonSerializer.Serialize(response);
            // Escribimos el JSON directamente en el cuerpo de la respuesta HTTP
            return context.Response.WriteAsync(jsonResponse);
        }
    }
}