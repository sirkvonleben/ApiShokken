# 🍜 Shokken API - Sistema de Autogestión para Restaurante Japonés

![.NET 8](https://img.shields.io/badge/.NET-8.0-purple?style=flat-square&logo=dotnet)
![MongoDB](https://img.shields.io/badge/MongoDB-Driver-green?style=flat-square&logo=mongodb)
![Redis](https://img.shields.io/badge/Redis-Cache-red?style=flat-square&logo=redis)
![Docker](https://img.shields.io/badge/Docker-Container-blue?style=flat-square&logo=docker)

Esta es una API RESTful desarrollada en **.NET 8** para gestionar el ecosistema digital de un restaurante de estilo Shokken (máquinas de autogestión). El sistema implementa una arquitectura híbrida con **Persistencia Políglota**, separando la persistencia de datos financieros y el manejo de estados en tiempo real para la cocina.



## 🏗️ Arquitectura y Tecnologías
Este proyecto abandona las bases de datos relacionales tradicionales para adoptar un enfoque **NoSQL** orientado a la alta disponibilidad y escalabilidad:

* **Capa de Presentación:** Controladores Web API de ASP.NET Core.
* **Lógica de Negocio:** Servicios inyectados por dependencias (Patrón de Arquitectura N-Capas).
* **Base de Datos Principal (MongoDB):** Almacenamiento persistente en formato BSON para el catálogo del menú (`Products`) y el historial contable de tickets pagados (`Orders`).
* **Memoria Caché / KDS (Redis en Docker):** Almacenamiento temporal clave-valor ultrarrápido con TTL (Time To Live) de 2 horas. Se utiliza exclusivamente para la cola de la cocina, permitiendo actualizaciones al milisegundo sin saturar la base de datos principal.

## 📂 Estructura del Proyecto
```text
ShokkenApi/
├── Controllers/       # Endpoints de la API REST (Products, Orders)
├── Models/            # Esquemas BSON de MongoDB y DTOs
├── Services/          # Reglas de negocio e inyección de clientes NoSQL
├── Middlewares/       # Interceptores para manejo de errores globales
├── Program.cs         # Punto de entrada y configuración de DI (Singleton/Scoped)
└── README.md          # Documentación del sistema

🚀 Instalación y Pruebas Locales
Requisitos Previos
.NET 8 SDK

MongoDB Server (o ejecutar localmente en el puerto 27017)

Docker Desktop (para levantar el motor de Redis)

	
	Paso 1: Levantar el cerebro de la cocina (Redis)
Abre tu terminal y ejecuta el siguiente comando para iniciar Redis en un contenedor aislado:

Bash
docker run -d --name mi-redis -p 6379:6379 redis
	





	Paso 2: Ejecutar la API
Clona este repositorio, navega a la carpeta del proyecto y ejecuta:

Bash
dotnet restore
dotnet run
	





	Paso 3: Explorar con Swagger
Una vez que la aplicación esté corriendo, abre tu navegador e ingresa a:
http://localhost:<puerto>/swagger

📡 Endpoints Principales
Catálogo (MongoDB)
GET /api/Products - Obtiene todo el menú.

POST /api/Products - Crea un nuevo plato en formato BSON.

Flujo de Órdenes (Mongo + Redis)
POST /api/Orders - (Super Combo) Guarda el ticket de venta en MongoDB y envía el estado a Redis.

GET /api/Orders/history - Obtiene el registro contable permanente (MongoDB).

GET /api/Orders/{id}/status - Consulta el estado del plato en tiempo real (Redis).

PUT /api/Orders/{id}/status - Actualiza el estado desde la tablet de cocina (Redis).
