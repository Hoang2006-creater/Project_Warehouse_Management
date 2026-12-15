# Stage 1: Build Spring Boot JAR with Gradle Wrapper
# Build context is the monorepo root so Gradle processResources can package ../database/migrations
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /workspace/backend

COPY backend/gradlew ./
COPY backend/gradle ./gradle
COPY backend/build.gradle backend/settings.gradle ./
RUN chmod +x ./gradlew && ./gradlew dependencies --no-daemon || true

COPY backend/src ./src
COPY database/migrations /workspace/database/migrations
RUN ./gradlew bootJar -x test --no-daemon

# Stage 2: Minimal Non-Root Runtime Image
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache wget && \
    addgroup -S soquay && adduser -S soquay -G soquay

COPY --from=builder /workspace/backend/build/libs/*.jar app.jar
RUN chown soquay:soquay app.jar

USER soquay
EXPOSE 8084

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8084/actuator/health || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
