# syntax=docker/dockerfile:1
#
# Two stages: a build stage that needs the npm toolchain, and a runtime stage
# that does not. The production server uses only Node built-ins and the Python
# standard library, so no node_modules and no pip packages ship to production.
#
# The base is pinned to a Debian release whose python3 is 3.13 — the same minor
# every test and QA run used. Determinism was separately verified against 3.12,
# but production should not be the first place a version difference appears.

# Pinned to an exact patch tag, not `node:22`, so a rebuild does not silently
# change the runtime underneath a verified release. Bumping it is a deliberate
# edit followed by the release checks — see release/DEPLOYMENT.md.
ARG NODE_IMAGE=node:22.23.3-trixie-slim

FROM ${NODE_IMAGE} AS build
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
# The Supabase service-role key is intentionally absent and is runtime-only.
ARG GIT_COMMIT=unknown
ARG RENDER_GIT_COMMIT=
ARG SOURCE_DATE_EPOCH=
ARG SUPPORT_CONTACT=
ARG VITE_SUPABASE_URL=
ARG VITE_SUPABASE_ANON_KEY=
ARG VITE_GOOGLE_AUTH_ENABLED=
ENV GIT_COMMIT=$GIT_COMMIT
ENV RENDER_GIT_COMMIT=$RENDER_GIT_COMMIT
ENV SOURCE_DATE_EPOCH=$SOURCE_DATE_EPOCH
ENV SUPPORT_CONTACT=$SUPPORT_CONTACT
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_GOOGLE_AUTH_ENABLED=$VITE_GOOGLE_AUTH_ENABLED
RUN npm run build


FROM ${NODE_IMAGE} AS runtime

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
# The billing API uses Stripe's official Node SDK. Keep the runtime image lean
# by copying only that dependency (it has no runtime dependencies of its own).
COPY --from=build --chown=root:root /app/node_modules/stripe ./node_modules/stripe

# Precompiled so a read-only filesystem never has to write bytecode at runtime.
# Debian's python3 cannot be pinned reliably, so instead of claiming a version
# the image records the one it actually shipped with. /api/version then reports
# the truth rather than a documented intention.
RUN node -e "const fs=require('node:fs'),cp=require('node:child_process');const python=cp.execFileSync('/usr/bin/python3',['-c','import platform;print(platform.python_version())'],{encoding:'utf8'}).trim();const path='/app/dist/build-info.json';const info=JSON.parse(fs.readFileSync(path,'utf8'));info.runtime={node:process.versions.node,python:python};fs.writeFileSync(path,JSON.stringify(info,null,2));"

RUN python3 -m compileall -q /app/simulation && chmod -R a-w /app

USER app
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server/productionServer.mjs"]
