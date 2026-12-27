FROM gcc:13-bookworm

RUN useradd -m -u 1000 -s /bin/bash cuser

WORKDIR /workspace

RUN chown cuser:cuser /workspace

USER cuser
