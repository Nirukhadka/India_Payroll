// open-next.config.ts
var config = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy"
    }
  },
  middleware: {
    external: true,
    override: {
      wrapper: "cloudflare-edge",
      converter: "edge",
      proxyExternalRequest: "fetch"
    }
  },
  buildCommand: "node -r ../../scripts/patch-node-windows.js ../../node_modules/next/dist/bin/next build"
};
var open_next_config_default = config;
export {
  open_next_config_default as default
};
