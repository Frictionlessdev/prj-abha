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

# T0.6: Chromium + its system libs for apps/web's Playwright e2e suite
# (`pnpm --filter @abha/web e2e`). The system libs need root; the browser
# binary itself must land in the `node` user's own ~/.cache/ms-playwright,
# since that's the user the tests run as - hence the split either side of
# USER node below.
# Keep PLAYWRIGHT_VERSION in sync with apps/web's "@playwright/test"
# devDependency: a mismatch makes Playwright re-download the browser at
# runtime instead of using the baked-in one.
ENV PLAYWRIGHT_VERSION=1.66.1
RUN npx -y "playwright@${PLAYWRIGHT_VERSION}" install-deps chromium \
    && rm -rf /var/lib/apt/lists/* /root/.npm

USER node

RUN npx -y "playwright@${PLAYWRIGHT_VERSION}" install chromium \
    && rm -rf /home/node/.npm
