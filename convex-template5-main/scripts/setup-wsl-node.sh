#!/usr/bin/env bash
set -e

# Configure PATH in ~/.profile and ~/.bashrc
if ! grep -q '/.local/node/bin' ~/.profile 2>/dev/null; then
  echo 'export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"' >> ~/.profile
fi
if ! grep -q '/.local/node/bin' ~/.bashrc 2>/dev/null; then
  echo 'export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"' >> ~/.bashrc
fi

export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"

echo "Node version:"
node -v
echo "NPM version:"
npm -v

# Install pnpm user-space
npm install -g pnpm@10.29.3

echo "Pnpm version:"
pnpm -v
