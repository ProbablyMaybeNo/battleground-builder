# syntax=docker/dockerfile:1
#
# Two stages: a build stage that needs the npm toolchain, and a runtime stage
# that does not. The production server uses only Node built-ins and the Python
# standard library, so no node_modules and no pip packages ship to production.
#
# The base is pinned to a Debian release whose python3 is 3.13 — the same minor
# every test and QA run used. Determinism was separately verified against 3.12,
# but production should not be the first place a version difference appears.

FROM node:22-trixie-slim AS build
WORKDIR /app

# Dependencies first so a source-only change reuses the cached install layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Build-time inputs. `.git` is excluded from the context, so the commit can only
# arrive as a build argument. Render converts a service's environment variables
# into Docker build arguments and sets RENDER_GIT_COMMIT itself, so declaring it
# here is what makes the deployed build identify its own revision.
#
# Nothing here may be a secret: build arguments can be read from the image.
ARG GIT_COMMIT=unknown
ARG RENDER_GIT_COMMIT=
ARG SOURCE_DATE_EPOCH=
ARG SUPPORT_CONTACT=
ENV GIT_COMMIT=$GIT_COMMIT
ENV RENDER_GIT_COMMIT=$RENDER_GIT_COMMIT
ENV SOURCE_DATE_EPOCH=$SOURCE_DATE_EPOCH
ENV SUPPORT_CONTACT=$SUPPORT_CONTACT
RUN npm run build


FROM node:22-trixie-slim AS runtime

# tini reaps the Python children the API starts; without a real init they would
# accumulate as zombies under PID 1.
RUN apt-get update && apt-get install -y --no-install-recommends python3 tini && rm -rf /var/lib/apt/lists/* && useradd --system --uid 10001 --create-home app

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
ENV NEXUS_PYTHON=/usr/bin/python3
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PYTHONHASHSEED=0

# Owned by root and only readable by the app user: the service never needs to
# write to its own code, so a compromised process cannot rewrite it.
COPY --from=build --chown=root:root /app/dist ./dist
COPY --chown=root:root server ./server
COPY --chown=root:root simulation ./simulation
COPY --chown=root:root package.json ./

# Precompiled so a read-only filesystem never has to write bytecode at runtime.
RUN python3 -m compileall -q /app/simulation && chmod -R a-w /app

USER app
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server/productionServer.mjs"]
