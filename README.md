# Spring Microservices RabbitMQ Lab

A hands-on lab project for testing and learning microservice architecture with Spring Cloud and RabbitMQ.

## Overview

This repository contains a small e-commerce style system split into multiple microservices.  
It is built for architecture practice, service-to-service communication, event-driven workflows, and local distributed system debugging.

## Tech Stack

- Java 21
- Spring Boot 3
- Spring Cloud Alibaba (Nacos)
- Spring Data JPA
- RabbitMQ
- MySQL
- Redis
- Zipkin (tracing)
- Next.js frontend (`zenith-web`)
- Docker Compose

## Service Modules

- `zenith-gateway` - API gateway
- `zenith-service-user` - auth and user features
- `zenith-service-product` - product and category features
- `zenith-service-order` - order workflow
- `zenith-service-payment` - payment workflow
- `zenith-service-inventory` - stock management
- `zenith-service-cart` - cart management
- `zenith-service-notification` - event-based notifications
- `zenith-common` - shared constants, result model, common config
- `zenith-web` - Next.js frontend

## Quick Start

### Option A: Start all backend services locally

```bash
./start-all.sh
```

Stop all:

```bash
./start-all.sh stop
```

### Option B: Start full stack with Docker

```bash
./docker-up.sh
```

## Local URLs

- Frontend: `http://localhost:3000`
- Gateway: `http://localhost:9000`
- Nacos: `http://localhost:8848/nacos`
- RabbitMQ: `http://localhost:15672` (`admin/admin`)
- Zipkin: `http://localhost:9411`

## API Docs (Swagger)

- User: `http://localhost:8081/swagger-ui.html`
- Product: `http://localhost:8082/swagger-ui.html`
- Order: `http://localhost:8083/swagger-ui.html`
- Payment: `http://localhost:8084/swagger-ui.html`
- Inventory: `http://localhost:8085/swagger-ui.html`
- Cart: `http://localhost:8086/swagger-ui.html`

## Notes

- This project is intended as a lab/playground for architecture experiments.
- Some modules and flows are simplified for learning and testing purposes.
