#!/bin/bash

set -e
set -x


echo "Validating required environment variables..."

REQUIRED_VARS=(
    "MAPAPIKEY"
)
# Generate a unique cache bust value using the current timestamp and a random string
CACHEBUST=$(date +%s)-$(head /dev/urandom | tr -dc A-Za-z0-9 | head -c 8)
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

# Clean any previous build artifacts
echo "Cleaning previous build artifacts..."
rm -rf .next
rm -rf node_modules/.cache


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

echo "Starting Docker containers with cache bust: $CACHEBUST"
docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME build
docker compose --env-file $DEPLOY_DIR/.env -p $PROJECT_NAME up --force-recreate --remove-orphans -d

# Verify the container is running
echo "Verifying container is running..."
docker ps | grep $PROJECT_NAME
