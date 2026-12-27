FROM node:24-bookworm-slim

RUN useradd -m -u 1001 -s /bin/bash nodeuser

WORKDIR /workspace

RUN chown nodeuser:nodeuser /workspace

USER nodeuser