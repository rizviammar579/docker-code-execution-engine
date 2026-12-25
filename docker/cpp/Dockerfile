FROM gcc:13-bookworm

RUN useradd -m -u 1000 -s /bin/bash cppuser 

WORKDIR /workspace

RUN chown cppuser:cppuser /workspace

USER cppuser

