# Multi-stage Dockerfile for all Zenith Java microservices
# Usage: docker build --build-arg SERVICE=zenith-service-user -t zenith-service-user .

FROM maven:3.9-eclipse-temurin-21-alpine AS builder
WORKDIR /app
COPY pom.xml .
COPY zenith-common/pom.xml zenith-common/
COPY zenith-gateway/pom.xml zenith-gateway/
COPY zenith-service-user/pom.xml zenith-service-user/
COPY zenith-service-product/pom.xml zenith-service-product/
COPY zenith-service-order/pom.xml zenith-service-order/
COPY zenith-service-payment/pom.xml zenith-service-payment/
COPY zenith-service-inventory/pom.xml zenith-service-inventory/
COPY zenith-service-cart/pom.xml zenith-service-cart/
COPY zenith-service-notification/pom.xml zenith-service-notification/
RUN mvn dependency:go-offline -B -q 2>/dev/null || true

COPY . .
ARG SERVICE
RUN mvn package -pl zenith-common,${SERVICE} -am -DskipTests -q

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
ARG SERVICE
COPY --from=builder /app/${SERVICE}/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar", "--spring.profiles.active=docker"]
