using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using ShokkenApi.Models;

namespace ShokkenApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ActorsController : ControllerBase
    {
        private readonly IMongoCollection<Actor> _actors;

        public ActorsController(IMongoClient mongoClient)
        {
            var database = mongoClient.GetDatabase("ShokkenDb");
            _actors = database.GetCollection<Actor>("actores");
        }

        [HttpGet]
        public async Task<ActionResult<List<Actor>>> Get() =>
            await _actors.Find(_ => true).ToListAsync();

        [HttpPost]
        public async Task<IActionResult> Create(Actor actor)
        {
            await _actors.InsertOneAsync(actor);
            return Ok(actor);
        }

        // Mantenemos tu Delete original
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            await _actors.DeleteOneAsync(a => a.Id == id);
            return Ok();
        }

        // 🌟 ESTE ES EL NUEVO MÉTODO ADAPTADO A TU ESTRUCTURA
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] Actor actor)
        {
            // Buscamos si el actor existe directamente en la colección de Mongo
            var existing = await _actors.Find(a => a.Id == id).FirstOrDefaultAsync();
            
            if (existing == null) 
            {
                return NotFound();
            }

            // Actualizamos solo los campos necesarios
            existing.Nombre = actor.Nombre;
            existing.IsActive = actor.IsActive;

            // Guardamos el reemplazo en MongoDB
            await _actors.ReplaceOneAsync(a => a.Id == id, existing);
            
            return Ok(existing);
        }
    }
}