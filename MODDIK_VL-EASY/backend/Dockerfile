FROM ubuntu:24.04

# Install FPGA toolchain + Node.js + gcc (for VPI bridge compilation)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    gcc \
    libc6-dev \
    iverilog \
    verilator \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
RUN npm install

COPY tsconfig.json ./
COPY src/ ./src/
RUN npx tsc

# Remove dev dependencies after build
RUN npm prune --omit=dev

# Compile VPI bridge for interactive simulation (Basys3 Digital Twin)
# SessionManager expects vpi_bridge.vpi in dist/simulation/
RUN iverilog-vpi src/simulation/vpi_bridge.c -o dist/simulation/vpi_bridge.vpi

# Tools are installed natively — no Docker-in-Docker needed
ENV TOOLCHAIN_MODE=local
ENV NODE_ENV=production

EXPOSE 10000

CMD ["node", "dist/index.js"]
