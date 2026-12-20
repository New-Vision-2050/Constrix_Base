#!/bin/bash

set -e
set -x


echo "Validating required environment variables..."

REQUIRED_VARS=(
    "MAPAPIKEY"
)
# The image is built in GitHub Actions; CACHEBUST comes from that build so the
# runtime value matches the one baked into the JS. Generate one only for local runs.
CACHEBUST=${CACHEBUST:-$(date +%s)-$(head /dev/urandom | tr -dc A-Za-z0-9 | head -c 8)}
echo "Cache bust value: $CACHEBUST"

# Export CACHEBUST as an environment variable so Docker Compose can use it
export CACHEBUST

CURRENT_DIR=$(pwd)
if [ "$ISLOCAL" = true ]; then
echo "Deploy On Local Env"
DEPLOY_DIR=$CURRENT_DIR/deployments/$DEPLOYMENT_ID
else
  echo "Deploying to DEVELOPMENT..."
DEPLOY_DIR=/home/deployer/nextjs/deployments/$DEPLOYMENT_ID
fi

echo "Deployment ID: $DEPLOYMENT_ID"
echo "Deployment Directory: $DEPLOY_DIR"

# Navigate to deployment directory
mkdir -p $DEPLOY_DIR
cd $DEPLOY_DIR

PROJECT_NAME=nextjs-$DEPLOYMENT_ID


# Create .env file
cat <<EOF > .env
IMAGE=$IMAGE
NEXT_PUBLIC_API_BASE_URL=$BE_URL
NEXT_PUBLIC_API_PATH=api
NEXT_PUBLIC_API_VERSION=v1
NODE_ENV=$DEPLOYMENT_ID
NEXT_PUBLIC_CACHE_BUST=$CACHEBUST
DEPLOYMENT_ID=$DEPLOYMENT_ID
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="${MAPAPIKEY}"
NEXT_PUBLIC_REVERB_KEY=${NEXT_PUBLIC_REVERB_KEY}
NEXT_PUBLIC_REVERB_PORT=${NEXT_PUBLIC_REVERB_PORT}
NEXT_PUBLIC_REVERB_WSS_PORT=${NEXT_PUBLIC_REVERB_WSS_PORT}
NEXT_PUBLIC_PDFTRON_LICENSE_KEY="${NEXT_PUBLIC_PDFTRON_LICENSE_KEY}"
EOF

cat .env

# Secure the .env file
chmod 600 .env

if [ "$ISLOCAL" = true ]; then
echo "Deploy On Local Env"

echo "You are in: $CURRENT_DIR"
cd "$CURRENT_DIR/dev"
else
if [ "$DEPLOYMENT_ID" = "master" ]; then
  echo "Deploying to PRODUCTION..."
  cd "$DEPLOY_DIR/devops/prod"
else
  echo "Deploying to DEVELOPMENT..."
  cd "$DEPLOY_DIR/devops/dev"
fi

fi


#RUN chmod +x entrypoint.sh
#
#ENTRYPOINT ["devops/entrypoint.sh"]

# Start the containers and remove any orphaned containers
# Only one frontend build at a time on this server: dev and master pushes used
# to build in parallel and slow each other down. The lock waits (it doesn't
# cancel anything) and is released when this script exits.
if [ "$ISLOCAL" != true ]; then
  exec 9>"${DEPLOY_LOCK_FILE:-/tmp/constrix-frontend-deploy.lock}"
  echo "Waiting for frontend deploy lock..."
  flock 9
  echo "Got deploy lock"
fi

if [ -z "$IMAGE" ]; then
  echo "ERROR: IMAGE is not set (the image is built in GitHub Actions)."
  exit 1
fi

# Pull the image built in GitHub Actions (no build on the server any more).
# The old container keeps serving while this downloads.
echo "Pulling $IMAGE"
if [ -n "$GHCR_TOKEN" ]; then
  # Separate docker config per run, so parallel deploys (backend/frontend)
  # never log each other out, and the token is not left on the server.
  PULL_DOCKER_CONFIG=$(mktemp -d)
  set +x
  echo "$GHCR_TOKEN" | DOCKER_CONFIG="$PULL_DOCKER_CONFIG" docker login ghcr.io -u "${GHCR_USER:-github-actions}" --password-stdin
  set -x
  DOCKER_CONFIG="$PULL_DOCKER_CONFIG" docker pull "$IMAGE" || { rm -rf "$PULL_DOCKER_CONFIG"; exit 1; }
  rm -rf "$PULL_DOCKER_CONFIG"
else
  docker pull "$IMAGE"
fi

echo "Starting Docker containers with cache bust: $CACHEBUST"
docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME up --force-recreate --remove-orphans -d

# Verify the container is running
echo "Verifying container is running..."
# Check by compose project: the prod container is named "default-router" and the
# image is now ghcr.io/..., so grepping `docker ps` for the project name finds nothing.
RUNNING=$(docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME ps --status running -q)
if [ -z "$RUNNING" ]; then
  echo "ERROR: no running container for $PROJECT_NAME"
  docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME ps -a || true
  docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME logs --tail 100 || true
  exit 1
fi
docker ps --filter "id=$RUNNING"

# Remove older images of this deployment (keep the one now running), and the
# old server-built image from before images came from GitHub Actions.
IMAGE_REPO="${IMAGE%:*}"
OLD_IMAGES=$( { docker images "$IMAGE_REPO" --format "{{.Repository}}:{{.Tag}}" | grep ":${DEPLOYMENT_ID}-" | grep -vxF "$IMAGE"; docker images "${PROJECT_NAME}-nextjs" --format "{{.Repository}}:{{.Tag}}"; } || true)
for img in $OLD_IMAGES; do
  echo "Removing old image $img"
  docker rmi "$img" || echo "Image $img is still in use, skipping removal"
done
docker image prune -f --filter "until=24h" || true
