FROM eclipse-temurin:21-jdk

RUN useradd -m -u 1001 -s /bin/bash javauser

WORKDIR /workspace

RUN chown javauser:javauser /workspace

USER javauser