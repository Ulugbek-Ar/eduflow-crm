#!/bin/sh
set -eu

cd /workspace/eduflow-crm
export npm_config_cache=/tmp/eduflow-npm-cache
npm install --prefix /workspace/.eduflow-tools --no-save --no-package-lock --no-audit --no-fund "node@$(cat .nvmrc)"
export PATH="/workspace/.eduflow-tools/node_modules/.bin:$PATH"
node --version
npm ci --no-audit --no-fund
