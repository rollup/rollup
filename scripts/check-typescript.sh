#!/usr/bin/env bash

# Exit immediately if a command exits with a non-zero status
set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Remove TypeScript caches to get accurate results.
find test -name '*.tsbuildinfo' -type f -delete

echo -e "${BLUE}=== TypeScript Checks ===${NC}"
echo ""

rm -rf test/typescript/dist
cp -r dist test/typescript/

echo -e "${BLUE}Checking root project...${NC}"
npx tsc --noEmit -p .
echo -e "${GREEN}✓ Root project passed${NC}"
echo ""

echo -e "${BLUE}Checking scripts...${NC}"
npx tsc --noEmit -p scripts
echo -e "${GREEN}✓ Scripts passed${NC}"
echo ""

echo -e "${BLUE}Checking docs...${NC}"
# skip checking vite types because it is not compatible with the current version of Rollup
npx vue-tsc --noEmit --skipLibCheck -p docs
echo -e "${GREEN}✓ Docs passed${NC}"
echo ""

echo -e "${BLUE}Checking the shared test helpers...${NC}"
npx tsc -p test
echo -e "${GREEN}✓ shared test helpers passed${NC}"
echo ""

# The shared helpers are imported from projects that do not list them, so their
# committed declarations are what those projects type-check against.
SHARED_HELPER_DECLARATIONS="test/testHelpers.d.ts test/helpers/decodedScopes.d.ts"
echo -e "${BLUE}Checking for uncommitted changes in the shared helper declarations...${NC}"
if ! git diff --exit-code $SHARED_HELPER_DECLARATIONS > /dev/null 2>&1; then
  echo -e "${RED}ERROR: these shared helper declarations have uncommitted changes, please commit them:${NC}"
  git diff --name-only $SHARED_HELPER_DECLARATIONS
  exit 1
fi
echo -e "${GREEN}✓ the shared helper declarations are up to date${NC}"
echo ""

echo -e "${BLUE}Checking nested test directories...${NC}"
# Find direct children of test/ that contain tsconfig.json
for tsconfig_path in $(find test -mindepth 2 -maxdepth 2 -name "tsconfig.json" -type f | sort); do
  echo -e "${BLUE}Checking $tsconfig_path...${NC}"
  npx tsc -p "$tsconfig_path" --noEmit
  echo -e "${GREEN}✓ $tsconfig_path passed${NC}"
done
echo ""

# Success message
echo -e "${GREEN}=== All TypeScript checks passed! ===${NC}"
