FROM node:22-bookworm

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

# git, psql client, and prerequisites for the AWS CLI v2 installer
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        less \
        postgresql-client \
        curl \
        unzip \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# AWS CLI v2 (arch-aware so it works on Apple Silicon and x86_64 hosts)
RUN set -eux; \
    arch="$(dpkg --print-architecture)"; \
    case "$arch" in \
      amd64) awsarch=x86_64 ;; \
      arm64) awsarch=aarch64 ;; \
      *) echo "unsupported arch: $arch" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-${awsarch}.zip" -o /tmp/awscliv2.zip; \
    unzip -q /tmp/awscliv2.zip -d /tmp; \
    /tmp/aws/install; \
    rm -rf /tmp/aws /tmp/awscliv2.zip; \
    aws --version

# pnpm via corepack; exact version comes from package.json "packageManager"
RUN corepack enable && corepack install --global pnpm@12.28.0

USER node
