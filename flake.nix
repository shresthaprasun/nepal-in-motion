{
  description = "Nepal in Motion — Nix-managed scripts, devShell, Docker containerization, and dev-server deployment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      forAllSystems = f:
        nixpkgs.lib.genAttrs supportedSystems (system:
          f {
            inherit system;
            pkgs = import nixpkgs { inherit system; };
          });
    in
    {
      packages = forAllSystems ({ pkgs, ... }:
        let
          # Shared shell snippet: find repo root and load .env without overriding explicit env vars
          loadEnvSnippet = ''
            ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
            cd "$ROOT_DIR"

            if [[ -f "$ROOT_DIR/.env" ]]; then
              while IFS= read -r line || [[ -n "$line" ]]; do
                [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
                if [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
                  key="''${BASH_REMATCH[1]}"
                  val="''${BASH_REMATCH[2]}"
                  # Strip optional surrounding single or double quotes
                  if [[ "$val" =~ ^\"(.*)\"$ ]]; then
                    val="''${BASH_REMATCH[1]}"
                  elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
                    val="''${BASH_REMATCH[1]}"
                  fi
                  if [[ -z "''${!key+x}" ]]; then
                    export "$key=$val"
                  fi
                fi
              done < "$ROOT_DIR/.env"
            fi
          '';

          # Shared shell snippet: invoke Docker Compose v2 plugin or standalone docker-compose
          composeHelperSnippet = ''
            run_compose() {
              if docker compose version >/dev/null 2>&1; then
                docker compose "$@"
              else
                docker-compose "$@"
              fi
            }

            ensure_dev_container() {
              if ! run_compose -f docker-compose.yml ps --status running --services 2>/dev/null | grep -qx "nim-dev"; then
                echo "Dev container 'nim-dev' is not running — starting it now..."
                run_compose -f docker-compose.yml up -d --build
              fi
            }
          '';

          mkScript = { name, runtimeInputs ? [ ], text }:
            pkgs.writeShellApplication {
              inherit name runtimeInputs text;
            };

          scripts = {
            help = mkScript {
              name = "ni-help";
              text = ''
                cat <<'EOF'
                Nepal Invites — Nix-managed scripts

                Local workspace:
                  nix run .#dev            (ni-dev)            Build shared pkg & start Vite dev server
                  nix run .#build          (ni-build)          Build all workspace packages
                  nix run .#check          (ni-check)          Run typecheck, lint, and unit tests
                  nix run .#test-e2e       (ni-test-e2e)       Run end-to-end test suite

                Docker development:
                  nix run .#docker-dev       (ni-docker-dev)       Build & start dev container in background
                  nix run .#docker-dev-start (ni-docker-dev-start) Run Vite dev server inside dev container (port 5173)
                  nix run .#docker-shell     (ni-docker-shell)     Open an interactive bash shell inside dev container
                  nix run .#docker-exec      (ni-docker-exec)      Run any command inside dev container
                  nix run .#docker-down      (ni-docker-down)      Stop & remove local dev container
                  nix run .#docker-build     (ni-docker-build)     Build dev-server Docker image
                  nix run .#docker-preview   (ni-docker-preview)   Run dev-server image locally (port 4173)

                Dev server deployment (configured via .env or CLI env vars):
                  nix run .#deploy-dev     (ni-deploy-dev)     Build & deploy container to remote dev server
                  nix run .#deploy-status  (ni-deploy-status)  Check container & HTTP health on dev server
                  nix run .#deploy-logs    (ni-deploy-logs)    Tail container logs from dev server

                Required env vars for deploy-* (copy .env.example to .env):
                  DEV_SERVER_HOST   Remote hostname or IP
                  DEV_SERVER_USER   SSH username (default: deploy)
                  DEV_SERVER_PORT   SSH port (default: 22)
                  DEV_SERVER_DIR    Remote deployment directory (default: /opt/nepal-invites)
                  DEPLOY_MODE       "image" (stream tar over SSH, default) or "sync" (rsync + remote build)
                EOF
              '';
            };

            dev = mkScript {
              name = "ni-dev";
              runtimeInputs = [ pkgs.nodejs_24 pkgs.pnpm pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                pnpm install --frozen-lockfile
                pnpm --filter @nepal-in-motion/shared build
                pnpm --filter @nepal-in-motion/auth build
                exec pnpm dev "$@"
              '';
            };

            build = mkScript {
              name = "ni-build";
              runtimeInputs = [ pkgs.nodejs_24 pkgs.pnpm pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                pnpm install --frozen-lockfile
                exec pnpm build "$@"
              '';
            };

            check = mkScript {
              name = "ni-check";
              runtimeInputs = [ pkgs.nodejs_24 pkgs.pnpm pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                pnpm typecheck
                pnpm lint
                pnpm test
              '';
            };

            test-e2e = mkScript {
              name = "ni-test-e2e";
              runtimeInputs = [ pkgs.nodejs_24 pkgs.pnpm pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                exec pnpm test:e2e "$@"
              '';
            };

            docker-dev = mkScript {
              name = "ni-docker-dev";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                echo "Starting dev container in background..."
                run_compose -f docker-compose.yml up -d --build "$@"
                echo ""
                echo "Dev container is running! Next steps:"
                echo "  pnpm dev:local:start              # Start ALL dev servers (5170, 5173-5179)"
                echo "  pnpm dev:local:start <app>        # Start one app (portal|walks|invites|accounts|makes|competes|invests|innovates)"
                echo "  pnpm dev:local:shell              # Open interactive bash shell inside container"
                echo "  pnpm dev:local:exec pnpm test     # Run any command inside container"
                echo "  pnpm dev:local:down               # Stop and remove container"
              '';
            };

            docker-dev-start = mkScript {
              name = "ni-docker-dev-start";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                ensure_dev_container
                TARGET_APP="''${1:-all}"
                if [[ "$TARGET_APP" == "all" ]]; then
                  echo "Starting ALL Nepal in Motion Next.js dev servers inside container..."
                  echo "  portal    → http://localhost:''${PORTAL_DEV_PORT:-5170}"
                  echo "  walks     → http://localhost:''${WALKS_DEV_PORT:-5173}"
                  echo "  invites   → http://localhost:''${INVITES_DEV_PORT:-5174}"
                  echo "  accounts  → http://localhost:''${ACCOUNTS_DEV_PORT:-5175}"
                  echo "  makes     → http://localhost:''${MAKES_DEV_PORT:-5176}"
                  echo "  competes  → http://localhost:''${COMPETES_DEV_PORT:-5177}"
                  echo "  invests   → http://localhost:''${INVESTS_DEV_PORT:-5178}"
                  echo "  innovates → http://localhost:''${INNOVATES_DEV_PORT:-5179}"
                  run_compose -f docker-compose.yml exec nim-dev \
                    sh -c "pnpm install --frozen-lockfile && pnpm --filter @nepal-in-motion/shared build && pnpm --filter @nepal-in-motion/auth build && HOSTNAME=0.0.0.0 pnpm -r --parallel --filter './apps/*' dev"
                else
                  case "$TARGET_APP" in
                    portal)
                      PKG="@nepal-in-motion/portal"; PORT="5170" ;;
                    invites|web)
                      PKG="@nepal-in-motion/invites"; PORT="5174" ;;
                    walks|walk)
                      PKG="@nepal-in-motion/walks"; PORT="5173" ;;
                    makes)
                      PKG="@nepal-in-motion/makes"; PORT="5176" ;;
                    competes)
                      PKG="@nepal-in-motion/competes"; PORT="5177" ;;
                    invests)
                      PKG="@nepal-in-motion/invests"; PORT="5178" ;;
                    innovates)
                      PKG="@nepal-in-motion/innovates"; PORT="5179" ;;
                    accounts)
                      PKG="@nepal-in-motion/accounts"; PORT="5175" ;;
                    *)
                      echo "Unknown app '$TARGET_APP'. Valid targets: all, portal, walks, invites, accounts, makes, competes, invests, innovates" >&2
                      exit 1 ;;
                  esac
                  echo "Starting $PKG Next.js dev server inside container on http://localhost:$PORT ..."
                  run_compose -f docker-compose.yml exec nim-dev \
                    sh -c "pnpm install --frozen-lockfile && pnpm --filter @nepal-in-motion/shared build && pnpm --filter @nepal-in-motion/auth build && pnpm --filter $PKG exec next dev -H 0.0.0.0 -p $PORT"
                fi
              '';
            };

            docker-shell = mkScript {
              name = "ni-docker-shell";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                ensure_dev_container
                run_compose -f docker-compose.yml exec nim-dev bash
              '';
            };

            docker-exec = mkScript {
              name = "ni-docker-exec";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                if [[ $# -lt 1 ]]; then
                  echo "Usage: pnpm dev:local:exec <command> [args...]" >&2
                  exit 1
                fi
                ensure_dev_container
                run_compose -f docker-compose.yml exec nim-dev "$@"
              '';
            };

            docker-down = mkScript {
              name = "ni-docker-down";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                run_compose -f docker-compose.yml down "$@"
              '';
            };

            docker-build = mkScript {
              name = "ni-docker-build";
              runtimeInputs = [ pkgs.docker-client pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                IMAGE_NAME="''${IMAGE_NAME:-nepal-in-motion-walks}"
                IMAGE_TAG="''${IMAGE_TAG:-dev}"
                DOCKER_PLATFORM="''${DOCKER_PLATFORM:-}"

                build_args=(
                  --target dev-server
                  --tag "$IMAGE_NAME:$IMAGE_TAG"
                )
                if [[ -n "$DOCKER_PLATFORM" ]]; then
                  build_args+=(--platform "$DOCKER_PLATFORM")
                fi

                echo "Building $IMAGE_NAME:$IMAGE_TAG (target: dev-server)..."
                docker build "''${build_args[@]}" "$@" .
              '';
            };

            docker-preview = mkScript {
              name = "ni-docker-preview";
              runtimeInputs = [ pkgs.docker-client pkgs.docker-compose pkgs.git ];
              text = ''
                ${loadEnvSnippet}
                ${composeHelperSnippet}
                echo "Building and starting dev-server container locally on http://localhost:''${HOST_PORT:-4173} ..."
                run_compose -f docker-compose.dev-server.yml up --build "$@"
              '';
            };

            deploy-dev = mkScript {
              name = "ni-deploy-dev";
              runtimeInputs = [
                pkgs.docker-client
                pkgs.openssh
                pkgs.rsync
                pkgs.gzip
                pkgs.curl
                pkgs.git
              ];
              text = ''
                ${loadEnvSnippet}

                : "''${DEV_SERVER_HOST:?Set DEV_SERVER_HOST in .env or environment before deploying}"
                DEV_SERVER_USER="''${DEV_SERVER_USER:-deploy}"
                DEV_SERVER_PORT="''${DEV_SERVER_PORT:-22}"
                DEV_SERVER_DIR="''${DEV_SERVER_DIR:-/opt/nepal-in-motion}"
                IMAGE_NAME="''${IMAGE_NAME:-nepal-in-motion-walks}"
                IMAGE_TAG="''${IMAGE_TAG:-dev}"
                DOCKER_PLATFORM="''${DOCKER_PLATFORM:-linux/amd64}"
                HOST_PORT="''${HOST_PORT:-4173}"
                DEPLOY_MODE="''${DEPLOY_MODE:-image}"

                SSH_TARGET="$DEV_SERVER_USER@$DEV_SERVER_HOST"
                SSH_OPTS=(-p "$DEV_SERVER_PORT" -o StrictHostKeyChecking=accept-new)

                echo "==> Deploying $IMAGE_NAME:$IMAGE_TAG to $SSH_TARGET:$DEV_SERVER_DIR (mode: $DEPLOY_MODE)"
                ssh "''${SSH_OPTS[@]}" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" <<'REMOTE_EOF'
set -eu
mkdir -p "$1"
REMOTE_EOF

                if [[ "$DEPLOY_MODE" == "sync" ]]; then
                  echo "==> Syncing repository to $SSH_TARGET:$DEV_SERVER_DIR ..."
                  rsync -az --delete \
                    -e "ssh -p $DEV_SERVER_PORT -o StrictHostKeyChecking=accept-new" \
                    --exclude ".git" \
                    --exclude "node_modules" \
                    --exclude "**/node_modules" \
                    --exclude "dist" \
                    --exclude "**/dist" \
                    --exclude ".env" \
                    --exclude ".env.local" \
                    --exclude "result" \
                    "$ROOT_DIR/" "$SSH_TARGET:$DEV_SERVER_DIR/"

                  echo "==> Building and starting container on dev server ..."
                  ssh "''${SSH_OPTS[@]}" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" "$IMAGE_NAME" "$IMAGE_TAG" "$HOST_PORT" <<'REMOTE_EOF'
set -eu
cd "$1"
IMAGE_NAME="$2" IMAGE_TAG="$3" HOST_PORT="$4" docker compose -f docker-compose.dev-server.yml up -d --build --remove-orphans
REMOTE_EOF
                else
                  echo "==> Building Docker image locally for $DOCKER_PLATFORM ..."
                  docker build \
                    --platform "$DOCKER_PLATFORM" \
                    --target dev-server \
                    --tag "$IMAGE_NAME:$IMAGE_TAG" \
                    .

                  echo "==> Copying docker-compose.dev-server.yml to $SSH_TARGET:$DEV_SERVER_DIR ..."
                  scp -P "$DEV_SERVER_PORT" -o StrictHostKeyChecking=accept-new \
                    "$ROOT_DIR/docker-compose.dev-server.yml" \
                    "$SSH_TARGET:$DEV_SERVER_DIR/docker-compose.dev-server.yml"

                  echo "==> Streaming compressed Docker image to $SSH_TARGET ..."
                  docker save "$IMAGE_NAME:$IMAGE_TAG" | gzip -c | \
                    ssh "''${SSH_OPTS[@]}" "$SSH_TARGET" 'gunzip -c | docker load'

                  echo "==> Restarting dev-server container ..."
                  ssh "''${SSH_OPTS[@]}" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" "$IMAGE_NAME" "$IMAGE_TAG" "$HOST_PORT" <<'REMOTE_EOF'
set -eu
cd "$1"
IMAGE_NAME="$2" IMAGE_TAG="$3" HOST_PORT="$4" docker compose -f docker-compose.dev-server.yml up -d --no-build --remove-orphans
REMOTE_EOF
                fi

                echo "==> Verifying container health on dev server ..."
                ssh "''${SSH_OPTS[@]}" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" <<'REMOTE_EOF'
set -eu
cd "$1"
docker compose -f docker-compose.dev-server.yml ps
REMOTE_EOF
                echo "==> Deployment complete! App listening on port $HOST_PORT on $DEV_SERVER_HOST."
              '';
            };

            deploy-status = mkScript {
              name = "ni-deploy-status";
              runtimeInputs = [ pkgs.openssh pkgs.git ];
              text = ''
                ${loadEnvSnippet}

                : "''${DEV_SERVER_HOST:?Set DEV_SERVER_HOST in .env or environment}"
                DEV_SERVER_USER="''${DEV_SERVER_USER:-deploy}"
                DEV_SERVER_PORT="''${DEV_SERVER_PORT:-22}"
                DEV_SERVER_DIR="''${DEV_SERVER_DIR:-/opt/nepal-in-motion}"
                HOST_PORT="''${HOST_PORT:-4173}"

                SSH_TARGET="$DEV_SERVER_USER@$DEV_SERVER_HOST"
                ssh -p "$DEV_SERVER_PORT" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" "$HOST_PORT" <<'REMOTE_EOF'
set -eu
cd "$1"
docker compose -f docker-compose.dev-server.yml ps
curl -fsS -I "http://127.0.0.1:$2/" | head -n 5
REMOTE_EOF
              '';
            };

            deploy-logs = mkScript {
              name = "ni-deploy-logs";
              runtimeInputs = [ pkgs.openssh pkgs.git ];
              text = ''
                ${loadEnvSnippet}

                : "''${DEV_SERVER_HOST:?Set DEV_SERVER_HOST in .env or environment}"
                DEV_SERVER_USER="''${DEV_SERVER_USER:-deploy}"
                DEV_SERVER_PORT="''${DEV_SERVER_PORT:-22}"
                DEV_SERVER_DIR="''${DEV_SERVER_DIR:-/opt/nepal-in-motion}"

                SSH_TARGET="$DEV_SERVER_USER@$DEV_SERVER_HOST"
                exec ssh -p "$DEV_SERVER_PORT" "$SSH_TARGET" sh -s -- "$DEV_SERVER_DIR" <<'REMOTE_EOF'
set -eu
cd "$1"
exec docker compose -f docker-compose.dev-server.yml logs -f --tail=100
REMOTE_EOF
              '';
            };
          };
        in
        scripts // { default = scripts.help; }
      );

      apps = forAllSystems ({ system, ... }:
        let
          pkgsForSystem = self.packages.${system};
          mkApp = drv: {
            type = "app";
            program = "${drv}/bin/${drv.name}";
          };
        in
        nixpkgs.lib.mapAttrs (_: mkApp) pkgsForSystem
      );

      devShells = forAllSystems ({ pkgs, system }:
        let
          scriptPackages = builtins.attrValues (builtins.removeAttrs self.packages.${system} [ "default" ]);
        in
        {
          default = pkgs.mkShell {
            name = "nepal-in-motion-dev";
            packages = [
              pkgs.nodejs_24
              pkgs.pnpm
              pkgs.docker-client
              pkgs.docker-compose
              pkgs.openssh
              pkgs.rsync
              pkgs.curl
              pkgs.jq
              pkgs.git
            ] ++ scriptPackages;

            shellHook = ''
              echo "Nepal in Motion devShell ready (Node $(node --version), pnpm $(pnpm --version))."
              echo "Run 'ni-help' to list all Nix-managed dev, Docker, and deploy commands."
            '';
          };
        }
      );
    };
}
