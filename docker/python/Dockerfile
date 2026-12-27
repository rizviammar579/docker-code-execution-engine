FROM python:3.13-slim-bookworm

RUN useradd -m -u 1000 -s /bin/bash pythonuser

WORKDIR /workspace

RUN chown pythonuser:pythonuser /workspace

USER pythonuser