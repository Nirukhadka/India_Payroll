
import {Buffer} from "node:buffer";
globalThis.Buffer = Buffer;

import {AsyncLocalStorage} from "node:async_hooks";
globalThis.AsyncLocalStorage = AsyncLocalStorage;


const defaultDefineProperty = Object.defineProperty;
Object.defineProperty = function(o, p, a) {
  if(p=== '__import_unsupported' && Boolean(globalThis.__import_unsupported)) {
    return;
  }
  return defaultDefineProperty(o, p, a);
};

  
  
  globalThis.openNextDebug = false;globalThis.openNextVersion = "3.4.2";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __reExport = (target, mod, secondTarget) => (__copyProps(target, mod, "default"), secondTarget && __copyProps(secondTarget, mod, "default"));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../node_modules/@opennextjs/aws/dist/utils/error.js
function isOpenNextError(e) {
  try {
    return "__openNextInternal" in e;
  } catch {
    return false;
  }
}
var init_error = __esm({
  "../../node_modules/@opennextjs/aws/dist/utils/error.js"() {
  }
});

// ../../node_modules/@opennextjs/aws/dist/adapters/logger.js
function debug(...args) {
  if (globalThis.openNextDebug) {
    console.log(...args);
  }
}
function warn(...args) {
  console.warn(...args);
}
function error(...args) {
  if (args.some((arg) => isDownplayedErrorLog(arg))) {
    return debug(...args);
  }
  if (args.some((arg) => isOpenNextError(arg))) {
    const error2 = args.find((arg) => isOpenNextError(arg));
    if (error2.logLevel < getOpenNextErrorLogLevel()) {
      return;
    }
    if (error2.logLevel === 0) {
      return console.log(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    if (error2.logLevel === 1) {
      return warn(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    return console.error(...args);
  }
  console.error(...args);
}
function getOpenNextErrorLogLevel() {
  const strLevel = process.env.OPEN_NEXT_ERROR_LOG_LEVEL ?? "1";
  switch (strLevel.toLowerCase()) {
    case "debug":
    case "0":
      return 0;
    case "error":
    case "2":
      return 2;
    default:
      return 1;
  }
}
var DOWNPLAYED_ERROR_LOGS, isDownplayedErrorLog;
var init_logger = __esm({
  "../../node_modules/@opennextjs/aws/dist/adapters/logger.js"() {
    init_error();
    DOWNPLAYED_ERROR_LOGS = [
      {
        clientName: "S3Client",
        commandName: "GetObjectCommand",
        errorName: "NoSuchKey"
      }
    ];
    isDownplayedErrorLog = (errorLog) => DOWNPLAYED_ERROR_LOGS.some((downplayedInput) => downplayedInput.clientName === errorLog?.clientName && downplayedInput.commandName === errorLog?.commandName && (downplayedInput.errorName === errorLog?.error?.name || downplayedInput.errorName === errorLog?.error?.Code));
  }
});

// ../../node_modules/@opennextjs/aws/dist/http/util.js
function parseCookies(cookies) {
  if (!cookies) {
    return [];
  }
  return typeof cookies === "string" ? cookies.split(/(?<!Expires=\w+),/i).map((c) => c.trim()) : cookies;
}
var init_util = __esm({
  "../../node_modules/@opennextjs/aws/dist/http/util.js"() {
  }
});

// ../../node_modules/@opennextjs/aws/dist/overrides/converters/edge.js
var edge_exports = {};
__export(edge_exports, {
  default: () => edge_default
});
import { Buffer as Buffer2 } from "node:buffer";
var converter, edge_default;
var init_edge = __esm({
  "../../node_modules/@opennextjs/aws/dist/overrides/converters/edge.js"() {
    init_util();
    converter = {
      convertFrom: async (event) => {
        const url = new URL(event.url);
        const searchParams = url.searchParams;
        const query = {};
        for (const [key, value] of searchParams.entries()) {
          if (key in query) {
            if (Array.isArray(query[key])) {
              query[key].push(value);
            } else {
              query[key] = [query[key], value];
            }
          } else {
            query[key] = value;
          }
        }
        const body = await event.arrayBuffer();
        const headers = {};
        event.headers.forEach((value, key) => {
          headers[key] = value;
        });
        const rawPath = url.pathname;
        const method = event.method;
        const shouldHaveBody = method !== "GET" && method !== "HEAD";
        const cookies = Object.fromEntries(parseCookies(event.headers.get("cookie")).map((cookie) => cookie.split("=")));
        return {
          type: "core",
          method,
          rawPath,
          url: event.url,
          body: shouldHaveBody ? Buffer2.from(body) : void 0,
          headers,
          remoteAddress: event.headers.get("x-forwarded-for") ?? "::1",
          query,
          cookies
        };
      },
      convertTo: async (result) => {
        if ("internalEvent" in result) {
          const request = new Request(result.internalEvent.url, {
            body: result.internalEvent.body,
            method: result.internalEvent.method,
            headers: {
              ...result.internalEvent.headers,
              "x-forwarded-host": result.internalEvent.headers.host
            }
          });
          if (globalThis.__dangerous_ON_edge_converter_returns_request === true) {
            return request;
          }
          const cfCache = (result.isISR || result.internalEvent.rawPath.startsWith("/_next/image")) && process.env.DISABLE_CACHE !== "true" ? { cacheEverything: true } : {};
          return fetch(request, {
            // This is a hack to make sure that the response is cached by Cloudflare
            // See https://developers.cloudflare.com/workers/examples/cache-using-fetch/#caching-html-resources
            // @ts-expect-error - This is a Cloudflare specific option
            cf: cfCache
          });
        }
        const headers = new Headers();
        for (const [key, value] of Object.entries(result.headers)) {
          if (key.toLowerCase() === "set-cookie" && Array.isArray(value)) {
            for (const cookie of value) {
              headers.append("set-cookie", cookie);
            }
          } else {
            headers.set(key, Array.isArray(value) ? value.join(",") : value);
          }
        }
        return new Response(result.body, {
          status: result.statusCode,
          headers
        });
      },
      name: "edge"
    };
    edge_default = converter;
  }
});

// ../../node_modules/@opennextjs/aws/dist/overrides/wrappers/cloudflare-edge.js
var cloudflare_edge_exports = {};
__export(cloudflare_edge_exports, {
  default: () => cloudflare_edge_default
});
var cfPropNameMapping, handler, cloudflare_edge_default;
var init_cloudflare_edge = __esm({
  "../../node_modules/@opennextjs/aws/dist/overrides/wrappers/cloudflare-edge.js"() {
    cfPropNameMapping = {
      // The city name is percent-encoded.
      // See https://github.com/vercel/vercel/blob/4cb6143/packages/functions/src/headers.ts#L94C19-L94C37
      city: [encodeURIComponent, "x-open-next-city"],
      country: "x-open-next-country",
      regionCode: "x-open-next-region",
      latitude: "x-open-next-latitude",
      longitude: "x-open-next-longitude"
    };
    handler = async (handler3, converter2) => async (request, env, ctx) => {
      globalThis.process = process;
      for (const [key, value] of Object.entries(env)) {
        if (typeof value === "string") {
          process.env[key] = value;
        }
      }
      const internalEvent = await converter2.convertFrom(request);
      const cfProperties = request.cf;
      for (const [propName, mapping] of Object.entries(cfPropNameMapping)) {
        const propValue = cfProperties?.[propName];
        if (propValue != null) {
          const [encode, headerName] = Array.isArray(mapping) ? mapping : [null, mapping];
          internalEvent.headers[headerName] = encode ? encode(propValue) : propValue;
        }
      }
      const response = await handler3(internalEvent, {
        waitUntil: ctx.waitUntil.bind(ctx)
      });
      const result = await converter2.convertTo(response);
      return result;
    };
    cloudflare_edge_default = {
      wrapper: handler,
      name: "cloudflare-edge",
      supportStreaming: true,
      edgeRuntime: true
    };
  }
});

// ../../node_modules/@opennextjs/aws/dist/overrides/originResolver/pattern-env.js
var pattern_env_exports = {};
__export(pattern_env_exports, {
  default: () => pattern_env_default
});
var envLoader, pattern_env_default;
var init_pattern_env = __esm({
  "../../node_modules/@opennextjs/aws/dist/overrides/originResolver/pattern-env.js"() {
    init_logger();
    envLoader = {
      name: "env",
      resolve: async (_path) => {
        try {
          const origin = JSON.parse(process.env.OPEN_NEXT_ORIGIN ?? "{}");
          for (const [key, value] of Object.entries(globalThis.openNextConfig.functions ?? {}).filter(([key2]) => key2 !== "default")) {
            if (value.patterns.some((pattern) => {
              return new RegExp(
                // transform glob pattern to regex
                `/${pattern.replace(/\*\*/g, "(.*)").replace(/\*/g, "([^/]*)").replace(/\//g, "\\/").replace(/\?/g, ".")}`
              ).test(_path);
            })) {
              debug("Using origin", key, value.patterns);
              return origin[key];
            }
          }
          if (_path.startsWith("/_next/image") && origin.imageOptimizer) {
            debug("Using origin", "imageOptimizer", _path);
            return origin.imageOptimizer;
          }
          if (origin.default) {
            debug("Using default origin", origin.default, _path);
            return origin.default;
          }
          return false;
        } catch (e) {
          error("Error while resolving origin", e);
          return false;
        }
      }
    };
    pattern_env_default = envLoader;
  }
});

// ../../node_modules/@opennextjs/aws/dist/utils/stream.js
import { Readable } from "node:stream";
function toReadableStream(value, isBase64) {
  return Readable.toWeb(Readable.from(Buffer.from(value, isBase64 ? "base64" : "utf8")));
}
function emptyReadableStream() {
  if (process.env.OPEN_NEXT_FORCE_NON_EMPTY_RESPONSE === "true") {
    return Readable.toWeb(Readable.from([Buffer.from("SOMETHING")]));
  }
  return Readable.toWeb(Readable.from([]));
}
var init_stream = __esm({
  "../../node_modules/@opennextjs/aws/dist/utils/stream.js"() {
  }
});

// ../../node_modules/@opennextjs/aws/dist/overrides/proxyExternalRequest/fetch.js
var fetch_exports = {};
__export(fetch_exports, {
  default: () => fetch_default
});
var fetchProxy, fetch_default;
var init_fetch = __esm({
  "../../node_modules/@opennextjs/aws/dist/overrides/proxyExternalRequest/fetch.js"() {
    init_stream();
    fetchProxy = {
      name: "fetch-proxy",
      // @ts-ignore
      proxy: async (internalEvent) => {
        const { url, headers: eventHeaders, method, body } = internalEvent;
        const headers = Object.fromEntries(Object.entries(eventHeaders).filter(([key]) => key.toLowerCase() !== "cf-connecting-ip"));
        const response = await fetch(url, {
          method,
          headers,
          body
        });
        const responseHeaders = {};
        response.headers.forEach((value, key) => {
          responseHeaders[key] = value;
        });
        return {
          type: "core",
          headers: responseHeaders,
          statusCode: response.status,
          isBase64Encoded: true,
          body: response.body ?? emptyReadableStream()
        };
      }
    };
    fetch_default = fetchProxy;
  }
});

// node-built-in-modules:node:buffer
var node_buffer_exports = {};
import * as node_buffer_star from "node:buffer";
var init_node_buffer = __esm({
  "node-built-in-modules:node:buffer"() {
    __reExport(node_buffer_exports, node_buffer_star);
  }
});

// .next/server/edge-instrumentation.js
var require_edge_instrumentation = __commonJS({
  ".next/server/edge-instrumentation.js"() {
    "use strict";
    !function() {
      try {
        var t = "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {}, e = new t.Error().stack;
        e && (t._sentryDebugIds = t._sentryDebugIds || {}, t._sentryDebugIds[e] = "38dbe1d6-bac7-47fa-9a42-8d95d60fa13f", t._sentryDebugIdIdentifier = "sentry-dbid-38dbe1d6-bac7-47fa-9a42-8d95d60fa13f");
      } catch (t2) {
      }
    }(), (self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([[118], { 195: (t) => {
      "use strict";
      t.exports = (init_node_buffer(), __toCommonJS(node_buffer_exports));
    }, 596: (t, e, n) => {
      "use strict";
      let r, i, s, o;
      function a(t10) {
        let e10;
        let n10 = t10[0], r10 = 1;
        for (; r10 < t10.length; ) {
          let i10 = t10[r10], s7 = t10[r10 + 1];
          if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
            return;
          "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t11) => n10.call(e10, ...t11)), e10 = void 0);
        }
        return n10;
      }
      n.r(e);
      let u = "8.55.0", c = globalThis;
      function l(t10, e10, n10) {
        let r10 = n10 || c, i10 = r10.__SENTRY__ = r10.__SENTRY__ || {}, s7 = i10[u] = i10[u] || {};
        return s7[t10] || (s7[t10] = e10());
      }
      let p = ["debug", "info", "warn", "error", "log", "assert", "trace"], f = {};
      function d(t10) {
        if (!("console" in c))
          return t10();
        let e10 = c.console, n10 = {}, r10 = Object.keys(f);
        r10.forEach((t11) => {
          let r11 = f[t11];
          n10[t11] = e10[t11], e10[t11] = r11;
        });
        try {
          return t10();
        } finally {
          r10.forEach((t11) => {
            e10[t11] = n10[t11];
          });
        }
      }
      let h = l("logger", function() {
        let t10 = false, e10 = { enable: () => {
          t10 = true;
        }, disable: () => {
          t10 = false;
        }, isEnabled: () => t10 };
        return p.forEach((t11) => {
          e10[t11] = () => void 0;
        }), e10;
      }), _ = /\(error: (.*)\)/, g = /captureMessage|captureException/;
      function m(...t10) {
        let e10 = t10.sort((t11, e11) => t11[0] - e11[0]).map((t11) => t11[1]);
        return (t11, n10 = 0, r10 = 0) => {
          let i10 = [], s7 = t11.split("\n");
          for (let t12 = n10; t12 < s7.length; t12++) {
            let n11 = s7[t12];
            if (n11.length > 1024)
              continue;
            let o2 = _.test(n11) ? n11.replace(_, "$1") : n11;
            if (!o2.match(/\S*Error: /)) {
              for (let t13 of e10) {
                let e11 = t13(o2);
                if (e11) {
                  i10.push(e11);
                  break;
                }
              }
              if (i10.length >= 50 + r10)
                break;
            }
          }
          return function(t12) {
            if (!t12.length)
              return [];
            let e11 = Array.from(t12);
            return /sentryWrapped/.test(v(e11).function || "") && e11.pop(), e11.reverse(), g.test(v(e11).function || "") && (e11.pop(), g.test(v(e11).function || "") && e11.pop()), e11.slice(0, 50).map((t13) => ({ ...t13, filename: t13.filename || v(e11).filename, function: t13.function || "?" }));
          }(i10.slice(r10));
        };
      }
      function v(t10) {
        return t10[t10.length - 1] || {};
      }
      let y = "<anonymous>";
      function E(t10) {
        let e10 = t10.exception;
        if (e10) {
          let t11 = [];
          try {
            return e10.values.forEach((e11) => {
              e11.stacktrace.frames && t11.push(...e11.stacktrace.frames);
            }), t11;
          } catch (t12) {
          }
        }
      }
      let S = {}, T = {};
      function b(t10, e10) {
        S[t10] = S[t10] || [], S[t10].push(e10);
      }
      function O(t10, e10) {
        if (!T[t10]) {
          T[t10] = true;
          try {
            e10();
          } catch (t11) {
          }
        }
      }
      function A(t10, e10) {
        let n10 = t10 && S[t10];
        if (n10)
          for (let t11 of n10)
            try {
              t11(e10);
            } catch (t12) {
            }
      }
      let R = null;
      function I() {
        R = c.onerror, c.onerror = function(t10, e10, n10, r10, i10) {
          return A("error", { column: r10, error: i10, line: n10, msg: t10, url: e10 }), !!R && R.apply(this, arguments);
        }, c.onerror.__SENTRY_INSTRUMENTED__ = true;
      }
      let L = null;
      function P() {
        L = c.onunhandledrejection, c.onunhandledrejection = function(t10) {
          return A("unhandledrejection", t10), !L || L.apply(this, arguments);
        }, c.onunhandledrejection.__SENTRY_INSTRUMENTED__ = true;
      }
      function w() {
        return C(c), c;
      }
      function C(t10) {
        let e10 = t10.__SENTRY__ = t10.__SENTRY__ || {};
        return e10.version = e10.version || u, e10[u] = e10[u] || {};
      }
      function x() {
        return Date.now() / 1e3;
      }
      let N = function() {
        let { performance: t10 } = c;
        if (!t10 || !t10.now)
          return x;
        let e10 = Date.now() - t10.now(), n10 = void 0 == t10.timeOrigin ? e10 : t10.timeOrigin;
        return () => (n10 + t10.now()) / 1e3;
      }();
      (() => {
        let { performance: t10 } = c;
        if (!t10 || !t10.now)
          return;
        let e10 = t10.now(), n10 = Date.now(), r10 = t10.timeOrigin ? Math.abs(t10.timeOrigin + e10 - n10) : 36e5, i10 = t10.timing && t10.timing.navigationStart, s7 = "number" == typeof i10 ? Math.abs(i10 + e10 - n10) : 36e5;
        if (r10 < 36e5 || s7 < 36e5)
          return r10 <= s7 ? t10.timeOrigin : void 0;
      })();
      let k = Object.prototype.toString;
      function M(t10) {
        switch (k.call(t10)) {
          case "[object Error]":
          case "[object Exception]":
          case "[object DOMException]":
          case "[object WebAssembly.Exception]":
            return true;
          default:
            return F(t10, Error);
        }
      }
      function D(t10, e10) {
        return k.call(t10) === `[object ${e10}]`;
      }
      function U(t10) {
        return D(t10, "String");
      }
      function j(t10) {
        return "object" == typeof t10 && null !== t10 && "__sentry_template_string__" in t10 && "__sentry_template_values__" in t10;
      }
      function B(t10) {
        return D(t10, "Object");
      }
      function $(t10) {
        return !!(t10 && t10.then && "function" == typeof t10.then);
      }
      function F(t10, e10) {
        try {
          return t10 instanceof e10;
        } catch (t11) {
          return false;
        }
      }
      function G(t10, e10 = 0) {
        return "string" != typeof t10 || 0 === e10 ? t10 : t10.length <= e10 ? t10 : `${t10.slice(0, e10)}...`;
      }
      function V(t10, e10 = [], n10 = false) {
        return e10.some((e11) => function(t11, e12, n11 = false) {
          return !!U(t11) && (D(e12, "RegExp") ? e12.test(t11) : !!U(e12) && (n11 ? t11 === e12 : t11.includes(e12)));
        }(t10, e11, n10));
      }
      function X(t10, e10, n10) {
        try {
          Object.defineProperty(t10, e10, { value: n10, writable: true, configurable: true });
        } catch (t11) {
        }
      }
      function H(t10) {
        if (M(t10))
          return { message: t10.message, name: t10.name, stack: t10.stack, ...q(t10) };
        if (!("undefined" != typeof Event && F(t10, Event)))
          return t10;
        {
          let e10 = { type: t10.type, target: z(t10.target), currentTarget: z(t10.currentTarget), ...q(t10) };
          return "undefined" != typeof CustomEvent && F(t10, CustomEvent) && (e10.detail = t10.detail), e10;
        }
      }
      function z(t10) {
        try {
          return "undefined" != typeof Element && F(t10, Element) ? function(t11, e10 = {}) {
            if (!t11)
              return "<unknown>";
            try {
              let n10, r10 = t11, i10 = [], s7 = 0, o2 = 0, a2 = Array.isArray(e10) ? e10 : e10.keyAttrs, u2 = !Array.isArray(e10) && e10.maxStringLength || 80;
              for (; r10 && s7++ < 5 && (n10 = function(t12, e11) {
                let n11 = [];
                if (!t12 || !t12.tagName)
                  return "";
                if (c.HTMLElement && t12 instanceof HTMLElement && t12.dataset) {
                  if (t12.dataset.sentryComponent)
                    return t12.dataset.sentryComponent;
                  if (t12.dataset.sentryElement)
                    return t12.dataset.sentryElement;
                }
                n11.push(t12.tagName.toLowerCase());
                let r11 = e11 && e11.length ? e11.filter((e12) => t12.getAttribute(e12)).map((e12) => [e12, t12.getAttribute(e12)]) : null;
                if (r11 && r11.length)
                  r11.forEach((t13) => {
                    n11.push(`[${t13[0]}="${t13[1]}"]`);
                  });
                else {
                  t12.id && n11.push(`#${t12.id}`);
                  let e12 = t12.className;
                  if (e12 && U(e12))
                    for (let t13 of e12.split(/\s+/))
                      n11.push(`.${t13}`);
                }
                for (let e12 of ["aria-label", "type", "name", "title", "alt"]) {
                  let r12 = t12.getAttribute(e12);
                  r12 && n11.push(`[${e12}="${r12}"]`);
                }
                return n11.join("");
              }(r10, a2), "html" !== n10 && (!(s7 > 1) || !(o2 + 3 * i10.length + n10.length >= u2))); )
                i10.push(n10), o2 += n10.length, r10 = r10.parentNode;
              return i10.reverse().join(" > ");
            } catch (t12) {
              return "<unknown>";
            }
          }(t10) : Object.prototype.toString.call(t10);
        } catch (t11) {
          return "<unknown>";
        }
      }
      function q(t10) {
        if ("object" != typeof t10 || null === t10)
          return {};
        {
          let e10 = {};
          for (let n10 in t10)
            Object.prototype.hasOwnProperty.call(t10, n10) && (e10[n10] = t10[n10]);
          return e10;
        }
      }
      function Y(t10) {
        return function t11(e10, n10) {
          if (function(t12) {
            if (!B(t12))
              return false;
            try {
              let e11 = Object.getPrototypeOf(t12).constructor.name;
              return !e11 || "Object" === e11;
            } catch (t13) {
              return true;
            }
          }(e10)) {
            let r10 = n10.get(e10);
            if (void 0 !== r10)
              return r10;
            let i10 = {};
            for (let r11 of (n10.set(e10, i10), Object.getOwnPropertyNames(e10)))
              void 0 !== e10[r11] && (i10[r11] = t11(e10[r11], n10));
            return i10;
          }
          if (Array.isArray(e10)) {
            let r10 = n10.get(e10);
            if (void 0 !== r10)
              return r10;
            let i10 = [];
            return n10.set(e10, i10), e10.forEach((e11) => {
              i10.push(t11(e11, n10));
            }), i10;
          }
          return e10;
        }(t10, /* @__PURE__ */ new Map());
      }
      function K() {
        let t10 = c.crypto || c.msCrypto, e10 = () => 16 * Math.random();
        try {
          if (t10 && t10.randomUUID)
            return t10.randomUUID().replace(/-/g, "");
          t10 && t10.getRandomValues && (e10 = () => {
            let e11 = new Uint8Array(1);
            return t10.getRandomValues(e11), e11[0];
          });
        } catch (t11) {
        }
        return "10000000100040008000100000000000".replace(/[018]/g, (t11) => (t11 ^ (15 & e10()) >> t11 / 4).toString(16));
      }
      function W(t10, e10) {
        var n10;
        let r10 = (n10 = t10).exception && n10.exception.values ? n10.exception.values[0] : void 0;
        if (!r10)
          return;
        let i10 = r10.mechanism;
        if (r10.mechanism = { type: "generic", handled: true, ...i10, ...e10 }, e10 && "data" in e10) {
          let t11 = { ...i10 && i10.data, ...e10.data };
          r10.mechanism.data = t11;
        }
      }
      function J(t10) {
        if (function(t11) {
          try {
            return t11.__sentry_captured__;
          } catch (t12) {
          }
        }(t10))
          return true;
        try {
          X(t10, "__sentry_captured__", true);
        } catch (t11) {
        }
        return false;
      }
      function Z(t10, e10 = {}) {
        if (!e10.user || (!t10.ipAddress && e10.user.ip_address && (t10.ipAddress = e10.user.ip_address), t10.did || e10.did || (t10.did = e10.user.id || e10.user.email || e10.user.username)), t10.timestamp = e10.timestamp || N(), e10.abnormal_mechanism && (t10.abnormal_mechanism = e10.abnormal_mechanism), e10.ignoreDuration && (t10.ignoreDuration = e10.ignoreDuration), e10.sid && (t10.sid = 32 === e10.sid.length ? e10.sid : K()), void 0 !== e10.init && (t10.init = e10.init), !t10.did && e10.did && (t10.did = `${e10.did}`), "number" == typeof e10.started && (t10.started = e10.started), t10.ignoreDuration)
          t10.duration = void 0;
        else if ("number" == typeof e10.duration)
          t10.duration = e10.duration;
        else {
          let e11 = t10.timestamp - t10.started;
          t10.duration = e11 >= 0 ? e11 : 0;
        }
        e10.release && (t10.release = e10.release), e10.environment && (t10.environment = e10.environment), !t10.ipAddress && e10.ipAddress && (t10.ipAddress = e10.ipAddress), !t10.userAgent && e10.userAgent && (t10.userAgent = e10.userAgent), "number" == typeof e10.errors && (t10.errors = e10.errors), e10.status && (t10.status = e10.status);
      }
      function Q() {
        return K().substring(16);
      }
      function tt(t10, e10, n10 = 2) {
        if (!e10 || "object" != typeof e10 || n10 <= 0)
          return e10;
        if (t10 && e10 && 0 === Object.keys(e10).length)
          return t10;
        let r10 = { ...t10 };
        for (let t11 in e10)
          Object.prototype.hasOwnProperty.call(e10, t11) && (r10[t11] = tt(r10[t11], e10[t11], n10 - 1));
        return r10;
      }
      let te = "_sentrySpan";
      function tn(t10, e10) {
        e10 ? X(t10, te, e10) : delete t10[te];
      }
      class tr {
        constructor() {
          this._notifyingListeners = false, this._scopeListeners = [], this._eventProcessors = [], this._breadcrumbs = [], this._attachments = [], this._user = {}, this._tags = {}, this._extra = {}, this._contexts = {}, this._sdkProcessingMetadata = {}, this._propagationContext = { traceId: K(), spanId: Q() };
        }
        clone() {
          let t10 = new tr();
          return t10._breadcrumbs = [...this._breadcrumbs], t10._tags = { ...this._tags }, t10._extra = { ...this._extra }, t10._contexts = { ...this._contexts }, this._contexts.flags && (t10._contexts.flags = { values: [...this._contexts.flags.values] }), t10._user = this._user, t10._level = this._level, t10._session = this._session, t10._transactionName = this._transactionName, t10._fingerprint = this._fingerprint, t10._eventProcessors = [...this._eventProcessors], t10._requestSession = this._requestSession, t10._attachments = [...this._attachments], t10._sdkProcessingMetadata = { ...this._sdkProcessingMetadata }, t10._propagationContext = { ...this._propagationContext }, t10._client = this._client, t10._lastEventId = this._lastEventId, tn(t10, this[te]), t10;
        }
        setClient(t10) {
          this._client = t10;
        }
        setLastEventId(t10) {
          this._lastEventId = t10;
        }
        getClient() {
          return this._client;
        }
        lastEventId() {
          return this._lastEventId;
        }
        addScopeListener(t10) {
          this._scopeListeners.push(t10);
        }
        addEventProcessor(t10) {
          return this._eventProcessors.push(t10), this;
        }
        setUser(t10) {
          return this._user = t10 || { email: void 0, id: void 0, ip_address: void 0, username: void 0 }, this._session && Z(this._session, { user: t10 }), this._notifyScopeListeners(), this;
        }
        getUser() {
          return this._user;
        }
        getRequestSession() {
          return this._requestSession;
        }
        setRequestSession(t10) {
          return this._requestSession = t10, this;
        }
        setTags(t10) {
          return this._tags = { ...this._tags, ...t10 }, this._notifyScopeListeners(), this;
        }
        setTag(t10, e10) {
          return this._tags = { ...this._tags, [t10]: e10 }, this._notifyScopeListeners(), this;
        }
        setExtras(t10) {
          return this._extra = { ...this._extra, ...t10 }, this._notifyScopeListeners(), this;
        }
        setExtra(t10, e10) {
          return this._extra = { ...this._extra, [t10]: e10 }, this._notifyScopeListeners(), this;
        }
        setFingerprint(t10) {
          return this._fingerprint = t10, this._notifyScopeListeners(), this;
        }
        setLevel(t10) {
          return this._level = t10, this._notifyScopeListeners(), this;
        }
        setTransactionName(t10) {
          return this._transactionName = t10, this._notifyScopeListeners(), this;
        }
        setContext(t10, e10) {
          return null === e10 ? delete this._contexts[t10] : this._contexts[t10] = e10, this._notifyScopeListeners(), this;
        }
        setSession(t10) {
          return t10 ? this._session = t10 : delete this._session, this._notifyScopeListeners(), this;
        }
        getSession() {
          return this._session;
        }
        update(t10) {
          if (!t10)
            return this;
          let e10 = "function" == typeof t10 ? t10(this) : t10, [n10, r10] = e10 instanceof ti ? [e10.getScopeData(), e10.getRequestSession()] : B(e10) ? [t10, t10.requestSession] : [], { tags: i10, extra: s7, user: o2, contexts: a2, level: u2, fingerprint: c2 = [], propagationContext: l2 } = n10 || {};
          return this._tags = { ...this._tags, ...i10 }, this._extra = { ...this._extra, ...s7 }, this._contexts = { ...this._contexts, ...a2 }, o2 && Object.keys(o2).length && (this._user = o2), u2 && (this._level = u2), c2.length && (this._fingerprint = c2), l2 && (this._propagationContext = l2), r10 && (this._requestSession = r10), this;
        }
        clear() {
          return this._breadcrumbs = [], this._tags = {}, this._extra = {}, this._user = {}, this._contexts = {}, this._level = void 0, this._transactionName = void 0, this._fingerprint = void 0, this._requestSession = void 0, this._session = void 0, tn(this, void 0), this._attachments = [], this.setPropagationContext({ traceId: K() }), this._notifyScopeListeners(), this;
        }
        addBreadcrumb(t10, e10) {
          let n10 = "number" == typeof e10 ? e10 : 100;
          if (n10 <= 0)
            return this;
          let r10 = { timestamp: x(), ...t10 };
          return this._breadcrumbs.push(r10), this._breadcrumbs.length > n10 && (this._breadcrumbs = this._breadcrumbs.slice(-n10), this._client && this._client.recordDroppedEvent("buffer_overflow", "log_item")), this._notifyScopeListeners(), this;
        }
        getLastBreadcrumb() {
          return this._breadcrumbs[this._breadcrumbs.length - 1];
        }
        clearBreadcrumbs() {
          return this._breadcrumbs = [], this._notifyScopeListeners(), this;
        }
        addAttachment(t10) {
          return this._attachments.push(t10), this;
        }
        clearAttachments() {
          return this._attachments = [], this;
        }
        getScopeData() {
          return { breadcrumbs: this._breadcrumbs, attachments: this._attachments, contexts: this._contexts, tags: this._tags, extra: this._extra, user: this._user, level: this._level, fingerprint: this._fingerprint || [], eventProcessors: this._eventProcessors, propagationContext: this._propagationContext, sdkProcessingMetadata: this._sdkProcessingMetadata, transactionName: this._transactionName, span: this[te] };
        }
        setSDKProcessingMetadata(t10) {
          return this._sdkProcessingMetadata = tt(this._sdkProcessingMetadata, t10, 2), this;
        }
        setPropagationContext(t10) {
          return this._propagationContext = { spanId: Q(), ...t10 }, this;
        }
        getPropagationContext() {
          return this._propagationContext;
        }
        captureException(t10, e10) {
          let n10 = e10 && e10.event_id ? e10.event_id : K();
          if (!this._client)
            return h.warn("No client configured on scope - will not capture exception!"), n10;
          let r10 = Error("Sentry syntheticException");
          return this._client.captureException(t10, { originalException: t10, syntheticException: r10, ...e10, event_id: n10 }, this), n10;
        }
        captureMessage(t10, e10, n10) {
          let r10 = n10 && n10.event_id ? n10.event_id : K();
          if (!this._client)
            return h.warn("No client configured on scope - will not capture message!"), r10;
          let i10 = Error(t10);
          return this._client.captureMessage(t10, e10, { originalException: t10, syntheticException: i10, ...n10, event_id: r10 }, this), r10;
        }
        captureEvent(t10, e10) {
          let n10 = e10 && e10.event_id ? e10.event_id : K();
          return this._client ? this._client.captureEvent(t10, { ...e10, event_id: n10 }, this) : h.warn("No client configured on scope - will not capture event!"), n10;
        }
        _notifyScopeListeners() {
          this._notifyingListeners || (this._notifyingListeners = true, this._scopeListeners.forEach((t10) => {
            t10(this);
          }), this._notifyingListeners = false);
        }
      }
      let ti = tr;
      function ts() {
        return l("defaultCurrentScope", () => new ti());
      }
      function to() {
        return l("defaultIsolationScope", () => new ti());
      }
      class ta {
        constructor(t10, e10) {
          let n10, r10;
          n10 = t10 || new ti(), r10 = e10 || new ti(), this._stack = [{ scope: n10 }], this._isolationScope = r10;
        }
        withScope(t10) {
          let e10;
          let n10 = this._pushScope();
          try {
            e10 = t10(n10);
          } catch (t11) {
            throw this._popScope(), t11;
          }
          return $(e10) ? e10.then((t11) => (this._popScope(), t11), (t11) => {
            throw this._popScope(), t11;
          }) : (this._popScope(), e10);
        }
        getClient() {
          return this.getStackTop().client;
        }
        getScope() {
          return this.getStackTop().scope;
        }
        getIsolationScope() {
          return this._isolationScope;
        }
        getStackTop() {
          return this._stack[this._stack.length - 1];
        }
        _pushScope() {
          let t10 = this.getScope().clone();
          return this._stack.push({ client: this.getClient(), scope: t10 }), t10;
        }
        _popScope() {
          return !(this._stack.length <= 1) && !!this._stack.pop();
        }
      }
      function tu() {
        let t10 = C(w());
        return t10.stack = t10.stack || new ta(ts(), to());
      }
      function tc(t10) {
        return tu().withScope(t10);
      }
      function tl(t10, e10) {
        let n10 = tu();
        return n10.withScope(() => (n10.getStackTop().scope = t10, e10(t10)));
      }
      function tp(t10) {
        return tu().withScope(() => t10(tu().getIsolationScope()));
      }
      function tf(t10) {
        let e10 = C(t10);
        return e10.acs ? e10.acs : { withIsolationScope: tp, withScope: tc, withSetScope: tl, withSetIsolationScope: (t11, e11) => tp(e11), getCurrentScope: () => tu().getScope(), getIsolationScope: () => tu().getIsolationScope() };
      }
      function td() {
        return tf(w()).getCurrentScope();
      }
      function th() {
        return tf(w()).getIsolationScope();
      }
      function t_(...t10) {
        let e10 = tf(w());
        if (2 === t10.length) {
          let [n10, r10] = t10;
          return n10 ? e10.withSetScope(n10, r10) : e10.withScope(r10);
        }
        return e10.withScope(t10[0]);
      }
      function tg() {
        return td().getClient();
      }
      function tm(t10) {
        let { traceId: e10, spanId: n10, parentSpanId: r10 } = t10.getPropagationContext();
        return Y({ trace_id: e10, span_id: n10, parent_span_id: r10 });
      }
      function tv(t10) {
        let e10 = t10._sentryMetrics;
        if (!e10)
          return;
        let n10 = {};
        for (let [, [t11, r10]] of e10)
          (n10[t11] || (n10[t11] = [])).push(Y(r10));
        return n10;
      }
      let ty = "sentry.source", tE = "sentry.sample_rate", tS = "sentry.op", tT = "sentry.origin", tb = "sentry.custom_span_name";
      function tO(t10) {
        if (t10 < 400 && t10 >= 100)
          return { code: 1 };
        if (t10 >= 400 && t10 < 500)
          switch (t10) {
            case 401:
              return { code: 2, message: "unauthenticated" };
            case 403:
              return { code: 2, message: "permission_denied" };
            case 404:
              return { code: 2, message: "not_found" };
            case 409:
              return { code: 2, message: "already_exists" };
            case 413:
              return { code: 2, message: "failed_precondition" };
            case 429:
              return { code: 2, message: "resource_exhausted" };
            case 499:
              return { code: 2, message: "cancelled" };
            default:
              return { code: 2, message: "invalid_argument" };
          }
        if (t10 >= 500 && t10 < 600)
          switch (t10) {
            case 501:
              return { code: 2, message: "unimplemented" };
            case 503:
              return { code: 2, message: "unavailable" };
            case 504:
              return { code: 2, message: "deadline_exceeded" };
            default:
              return { code: 2, message: "internal_error" };
          }
        return { code: 2, message: "unknown_error" };
      }
      let tA = "sentry-", tR = /^sentry-/;
      function tI(t10) {
        let e10 = tP(t10);
        if (!e10)
          return;
        let n10 = Object.entries(e10).reduce((t11, [e11, n11]) => (e11.match(tR) && (t11[e11.slice(tA.length)] = n11), t11), {});
        return Object.keys(n10).length > 0 ? n10 : void 0;
      }
      function tL(t10) {
        if (t10)
          return function(t11) {
            if (0 !== Object.keys(t11).length)
              return Object.entries(t11).reduce((t12, [e10, n10], r10) => {
                let i10 = `${encodeURIComponent(e10)}=${encodeURIComponent(n10)}`, s7 = 0 === r10 ? i10 : `${t12},${i10}`;
                return s7.length > 8192 ? t12 : s7;
              }, "");
          }(Object.entries(t10).reduce((t11, [e10, n10]) => (n10 && (t11[`${tA}${e10}`] = n10), t11), {}));
      }
      function tP(t10) {
        return t10 && (U(t10) || Array.isArray(t10)) ? Array.isArray(t10) ? t10.reduce((t11, e10) => (Object.entries(tw(e10)).forEach(([e11, n10]) => {
          t11[e11] = n10;
        }), t11), {}) : tw(t10) : void 0;
      }
      function tw(t10) {
        return t10.split(",").map((t11) => t11.split("=").map((t12) => decodeURIComponent(t12.trim()))).reduce((t11, [e10, n10]) => (e10 && n10 && (t11[e10] = n10), t11), {});
      }
      let tC = RegExp("^[ \\t]*([0-9a-f]{32})?-?([0-9a-f]{16})?-?([01])?[ \\t]*$");
      function tx(t10 = K(), e10 = Q(), n10) {
        let r10 = "";
        return void 0 !== n10 && (r10 = n10 ? "-1" : "-0"), `${t10}-${e10}${r10}`;
      }
      let tN = false;
      function tk(t10) {
        let { spanId: e10, traceId: n10, isRemote: r10 } = t10.spanContext();
        return Y({ parent_span_id: r10 ? e10 : tU(t10).parent_span_id, span_id: r10 ? Q() : e10, trace_id: n10 });
      }
      function tM(t10) {
        return "number" == typeof t10 ? tD(t10) : Array.isArray(t10) ? t10[0] + t10[1] / 1e9 : t10 instanceof Date ? tD(t10.getTime()) : N();
      }
      function tD(t10) {
        return t10 > 9999999999 ? t10 / 1e3 : t10;
      }
      function tU(t10) {
        if ("function" == typeof t10.getSpanJSON)
          return t10.getSpanJSON();
        try {
          let { spanId: e10, traceId: n10 } = t10.spanContext();
          if (t10.attributes && t10.startTime && t10.name && t10.endTime && t10.status) {
            let { attributes: r10, startTime: i10, name: s7, endTime: o2, parentSpanId: a2, status: u2 } = t10;
            return Y({ span_id: e10, trace_id: n10, data: r10, description: s7, parent_span_id: a2, start_timestamp: tM(i10), timestamp: tM(o2) || void 0, status: tB(u2), op: r10[tS], origin: r10[tT], _metrics_summary: tv(t10) });
          }
          return { span_id: e10, trace_id: n10 };
        } catch (t11) {
          return {};
        }
      }
      function tj(t10) {
        let { traceFlags: e10 } = t10.spanContext();
        return 1 === e10;
      }
      function tB(t10) {
        return t10 && 0 !== t10.code ? 1 === t10.code ? "ok" : t10.message || "unknown_error" : void 0;
      }
      let t$ = "_sentryChildSpans", tF = "_sentryRootSpan";
      function tG(t10, e10) {
        let n10 = t10[tF] || t10;
        X(e10, tF, n10), t10[t$] ? t10[t$].add(e10) : X(t10, t$, /* @__PURE__ */ new Set([e10]));
      }
      function tV(t10) {
        return t10[tF] || t10;
      }
      function tX() {
        let t10 = tf(w());
        return t10.getActiveSpan ? t10.getActiveSpan() : td()[te];
      }
      function tH() {
        tN || (d(() => {
          console.warn("[Sentry] Deprecation warning: Returning null from `beforeSendSpan` will be disallowed from SDK version 9.0.0 onwards. The callback will only support mutating spans. To drop certain spans, configure the respective integrations directly.");
        }), tN = true);
      }
      let tz = false;
      function tq() {
        tz || (tz = true, function(t10) {
          let e10 = "error";
          b(e10, t10), O(e10, I);
        }(tY), function(t10) {
          let e10 = "unhandledrejection";
          b(e10, t10), O(e10, P);
        }(tY));
      }
      function tY() {
        let t10 = tX(), e10 = t10 && tV(t10);
        e10 && e10.setStatus({ code: 2, message: "internal_error" });
      }
      function tK(t10, e10, n10 = [e10], r10 = "npm") {
        let i10 = t10._metadata || {};
        i10.sdk || (i10.sdk = { name: `sentry.javascript.${e10}`, packages: n10.map((t11) => ({ name: `${r10}:@sentry/${t11}`, version: u })), version: u }), t10._metadata = i10;
      }
      function tW(t10) {
        if (!t10)
          return {};
        let e10 = t10.match(/^(([^:/?#]+):)?(\/\/([^/?#]*))?([^?#]*)(\?([^#]*))?(#(.*))?$/);
        if (!e10)
          return {};
        let n10 = e10[6] || "", r10 = e10[8] || "";
        return { host: e10[4], path: e10[5], protocol: e10[2], search: n10, hash: r10, relative: e10[5] + n10 + r10 };
      }
      function tJ(t10) {
        return t10.split(/[?#]/, 1)[0];
      }
      function tZ(t10) {
        let { protocol: e10, host: n10, path: r10 } = t10, i10 = n10 && n10.replace(/^.*@/, "[filtered]:[filtered]@").replace(/(:80)$/, "").replace(/(:443)$/, "") || "";
        return `${e10 ? `${e10}://` : ""}${i10}${r10}`;
      }
      tY.tag = "sentry_tracingErrorCallback";
      let tQ = "production";
      function t0(t10) {
        if ("boolean" == typeof __SENTRY_TRACING__ && !__SENTRY_TRACING__)
          return false;
        let e10 = tg(), n10 = t10 || e10 && e10.getOptions();
        return !!n10 && (n10.enableTracing || "tracesSampleRate" in n10 || "tracesSampler" in n10);
      }
      let t1 = "_frozenDsc";
      function t2(t10, e10) {
        let n10 = e10.getOptions(), { publicKey: r10 } = e10.getDsn() || {}, i10 = Y({ environment: n10.environment || tQ, release: n10.release, public_key: r10, trace_id: t10 });
        return e10.emit("createDsc", i10), i10;
      }
      function t4(t10, e10) {
        let n10 = e10.getPropagationContext();
        return n10.dsc || t2(n10.traceId, t10);
      }
      function t5(t10) {
        let e10 = tg();
        if (!e10)
          return {};
        let n10 = tV(t10), r10 = n10[t1];
        if (r10)
          return r10;
        let i10 = n10.spanContext().traceState, s7 = i10 && i10.get("sentry.dsc"), o2 = s7 && tI(s7);
        if (o2)
          return o2;
        let a2 = t2(t10.spanContext().traceId, e10), u2 = tU(n10), c2 = u2.data || {}, l2 = c2[tE];
        null != l2 && (a2.sample_rate = `${l2}`);
        let p2 = c2[ty], f2 = u2.description;
        return "url" !== p2 && f2 && (a2.transaction = f2), t0() && (a2.sampled = String(tj(n10))), e10.emit("createDsc", a2, n10), a2;
      }
      let t3 = /^(?:(\w+):)\/\/(?:(\w+)(?::(\w+)?)?@)([\w.-]+)(?::(\d+))?\/(.+)/;
      function t9(t10, e10 = false) {
        let { host: n10, path: r10, pass: i10, port: s7, projectId: o2, protocol: a2, publicKey: u2 } = t10;
        return `${a2}://${u2}${e10 && i10 ? `:${i10}` : ""}@${n10}${s7 ? `:${s7}` : ""}/${r10 ? `${r10}/` : r10}${o2}`;
      }
      function t6(t10) {
        return { protocol: t10.protocol, publicKey: t10.publicKey || "", pass: t10.pass || "", host: t10.host, port: t10.port || "", path: t10.path || "", projectId: t10.projectId };
      }
      function t8(t10, e10 = 100, n10 = Infinity) {
        try {
          return function t11(e11, n11, r10 = Infinity, i10 = Infinity, s7 = function() {
            let t12 = "function" == typeof WeakSet, e12 = t12 ? /* @__PURE__ */ new WeakSet() : [];
            return [function(n12) {
              if (t12)
                return !!e12.has(n12) || (e12.add(n12), false);
              for (let t13 = 0; t13 < e12.length; t13++)
                if (e12[t13] === n12)
                  return true;
              return e12.push(n12), false;
            }, function(n12) {
              if (t12)
                e12.delete(n12);
              else
                for (let t13 = 0; t13 < e12.length; t13++)
                  if (e12[t13] === n12) {
                    e12.splice(t13, 1);
                    break;
                  }
            }];
          }()) {
            let [o2, a2] = s7;
            if (null == n11 || ["boolean", "string"].includes(typeof n11) || "number" == typeof n11 && Number.isFinite(n11))
              return n11;
            let u2 = function(t12, e12) {
              try {
                if ("domain" === t12 && e12 && "object" == typeof e12 && e12._events)
                  return "[Domain]";
                if ("domainEmitter" === t12)
                  return "[DomainEmitter]";
                if ("undefined" != typeof global && e12 === global)
                  return "[Global]";
                if ("undefined" != typeof window && e12 === window)
                  return "[Window]";
                if ("undefined" != typeof document && e12 === document)
                  return "[Document]";
                if ("object" == typeof e12 && null !== e12 && (e12.__isVue || e12._isVue))
                  return "[VueViewModel]";
                if (B(e12) && "nativeEvent" in e12 && "preventDefault" in e12 && "stopPropagation" in e12)
                  return "[SyntheticEvent]";
                if ("number" == typeof e12 && !Number.isFinite(e12))
                  return `[${e12}]`;
                if ("function" == typeof e12)
                  return `[Function: ${function(t13) {
                    try {
                      if (!t13 || "function" != typeof t13)
                        return y;
                      return t13.name || y;
                    } catch (t14) {
                      return y;
                    }
                  }(e12)}]`;
                if ("symbol" == typeof e12)
                  return `[${String(e12)}]`;
                if ("bigint" == typeof e12)
                  return `[BigInt: ${String(e12)}]`;
                let n12 = function(t13) {
                  let e13 = Object.getPrototypeOf(t13);
                  return e13 ? e13.constructor.name : "null prototype";
                }(e12);
                if (/^HTML(\w*)Element$/.test(n12))
                  return `[HTMLElement: ${n12}]`;
                return `[object ${n12}]`;
              } catch (t13) {
                return `**non-serializable** (${t13})`;
              }
            }(e11, n11);
            if (!u2.startsWith("[object "))
              return u2;
            if (n11.__sentry_skip_normalization__)
              return n11;
            let c2 = "number" == typeof n11.__sentry_override_normalization_depth__ ? n11.__sentry_override_normalization_depth__ : r10;
            if (0 === c2)
              return u2.replace("object ", "");
            if (o2(n11))
              return "[Circular ~]";
            if (n11 && "function" == typeof n11.toJSON)
              try {
                let e12 = n11.toJSON();
                return t11("", e12, c2 - 1, i10, s7);
              } catch (t12) {
              }
            let l2 = Array.isArray(n11) ? [] : {}, p2 = 0, f2 = H(n11);
            for (let e12 in f2) {
              if (!Object.prototype.hasOwnProperty.call(f2, e12))
                continue;
              if (p2 >= i10) {
                l2[e12] = "[MaxProperties ~]";
                break;
              }
              let n12 = f2[e12];
              l2[e12] = t11(e12, n12, c2 - 1, i10, s7), p2++;
            }
            return a2(n11), l2;
          }("", t10, e10, n10);
        } catch (t11) {
          return { ERROR: `**non-serializable** (${t11})` };
        }
      }
      function t7(t10, e10 = []) {
        return [t10, e10];
      }
      function et(t10, e10) {
        for (let n10 of t10[1]) {
          let t11 = n10[0].type;
          if (e10(n10, t11))
            return true;
        }
        return false;
      }
      function ee(t10) {
        return c.__SENTRY__ && c.__SENTRY__.encodePolyfill ? c.__SENTRY__.encodePolyfill(t10) : new TextEncoder().encode(t10);
      }
      let en = { session: "session", sessions: "session", attachment: "attachment", transaction: "transaction", event: "error", client_report: "internal", user_report: "default", profile: "profile", profile_chunk: "profile", replay_event: "replay", replay_recording: "replay", check_in: "monitor", feedback: "feedback", span: "span", statsd: "metric_bucket", raw_security: "security" };
      function er(t10) {
        if (!t10 || !t10.sdk)
          return;
        let { name: e10, version: n10 } = t10.sdk;
        return { name: e10, version: n10 };
      }
      let ei = [];
      function es(t10, e10) {
        for (let n10 of e10)
          n10 && n10.afterAllSetup && n10.afterAllSetup(t10);
      }
      function eo(t10, e10, n10) {
        if (!n10[e10.name]) {
          if (n10[e10.name] = e10, -1 === ei.indexOf(e10.name) && "function" == typeof e10.setupOnce && (e10.setupOnce(), ei.push(e10.name)), e10.setup && "function" == typeof e10.setup && e10.setup(t10), "function" == typeof e10.preprocessEvent) {
            let n11 = e10.preprocessEvent.bind(e10);
            t10.on("preprocessEvent", (e11, r10) => n11(e11, r10, t10));
          }
          if ("function" == typeof e10.processEvent) {
            let n11 = e10.processEvent.bind(e10), r10 = Object.assign((e11, r11) => n11(e11, r11, t10), { id: e10.name });
            t10.addEventProcessor(r10);
          }
        }
      }
      class ea extends Error {
        constructor(t10, e10 = "warn") {
          super(t10), this.message = t10, this.logLevel = e10;
        }
      }
      function eu(t10) {
        return new el((e10) => {
          e10(t10);
        });
      }
      function ec(t10) {
        return new el((e10, n10) => {
          n10(t10);
        });
      }
      !function(t10) {
        t10[t10.PENDING = 0] = "PENDING", t10[t10.RESOLVED = 1] = "RESOLVED", t10[t10.REJECTED = 2] = "REJECTED";
      }(nr || (nr = {}));
      class el {
        constructor(t10) {
          el.prototype.__init.call(this), el.prototype.__init2.call(this), el.prototype.__init3.call(this), el.prototype.__init4.call(this), this._state = nr.PENDING, this._handlers = [];
          try {
            t10(this._resolve, this._reject);
          } catch (t11) {
            this._reject(t11);
          }
        }
        then(t10, e10) {
          return new el((n10, r10) => {
            this._handlers.push([false, (e11) => {
              if (t10)
                try {
                  n10(t10(e11));
                } catch (t11) {
                  r10(t11);
                }
              else
                n10(e11);
            }, (t11) => {
              if (e10)
                try {
                  n10(e10(t11));
                } catch (t12) {
                  r10(t12);
                }
              else
                r10(t11);
            }]), this._executeHandlers();
          });
        }
        catch(t10) {
          return this.then((t11) => t11, t10);
        }
        finally(t10) {
          return new el((e10, n10) => {
            let r10, i10;
            return this.then((e11) => {
              i10 = false, r10 = e11, t10 && t10();
            }, (e11) => {
              i10 = true, r10 = e11, t10 && t10();
            }).then(() => {
              if (i10) {
                n10(r10);
                return;
              }
              e10(r10);
            });
          });
        }
        __init() {
          this._resolve = (t10) => {
            this._setResult(nr.RESOLVED, t10);
          };
        }
        __init2() {
          this._reject = (t10) => {
            this._setResult(nr.REJECTED, t10);
          };
        }
        __init3() {
          this._setResult = (t10, e10) => {
            if (this._state === nr.PENDING) {
              if ($(e10)) {
                e10.then(this._resolve, this._reject);
                return;
              }
              this._state = t10, this._value = e10, this._executeHandlers();
            }
          };
        }
        __init4() {
          this._executeHandlers = () => {
            if (this._state === nr.PENDING)
              return;
            let t10 = this._handlers.slice();
            this._handlers = [], t10.forEach((t11) => {
              t11[0] || (this._state === nr.RESOLVED && t11[1](this._value), this._state === nr.REJECTED && t11[2](this._value), t11[0] = true);
            });
          };
        }
      }
      function ep(t10) {
        if ("boolean" == typeof t10)
          return Number(t10);
        let e10 = "string" == typeof t10 ? parseFloat(t10) : t10;
        if (!("number" != typeof e10 || isNaN(e10)) && !(e10 < 0) && !(e10 > 1))
          return e10;
      }
      function ef(t10, e10) {
        let { extra: n10, tags: r10, user: i10, contexts: s7, level: o2, sdkProcessingMetadata: a2, breadcrumbs: u2, fingerprint: c2, eventProcessors: l2, attachments: p2, propagationContext: f2, transactionName: d2, span: h2 } = e10;
        ed(t10, "extra", n10), ed(t10, "tags", r10), ed(t10, "user", i10), ed(t10, "contexts", s7), t10.sdkProcessingMetadata = tt(t10.sdkProcessingMetadata, a2, 2), o2 && (t10.level = o2), d2 && (t10.transactionName = d2), h2 && (t10.span = h2), u2.length && (t10.breadcrumbs = [...t10.breadcrumbs, ...u2]), c2.length && (t10.fingerprint = [...t10.fingerprint, ...c2]), l2.length && (t10.eventProcessors = [...t10.eventProcessors, ...l2]), p2.length && (t10.attachments = [...t10.attachments, ...p2]), t10.propagationContext = { ...t10.propagationContext, ...f2 };
      }
      function ed(t10, e10, n10) {
        t10[e10] = tt(t10[e10], n10, 1);
      }
      class eh {
        constructor(t10) {
          if (this._options = t10, this._integrations = {}, this._numProcessing = 0, this._outcomes = {}, this._hooks = {}, this._eventProcessors = [], t10.dsn && (this._dsn = function(t11) {
            let e11 = "string" == typeof t11 ? function(t12) {
              let e12 = t3.exec(t12);
              if (!e12) {
                d(() => {
                  console.error(`Invalid Sentry Dsn: ${t12}`);
                });
                return;
              }
              let [n10, r10, i10 = "", s7 = "", o2 = "", a2 = ""] = e12.slice(1), u2 = "", c2 = a2, l2 = c2.split("/");
              if (l2.length > 1 && (u2 = l2.slice(0, -1).join("/"), c2 = l2.pop()), c2) {
                let t13 = c2.match(/^\d+/);
                t13 && (c2 = t13[0]);
              }
              return t6({ host: s7, pass: i10, path: u2, projectId: c2, port: o2, protocol: n10, publicKey: r10 });
            }(t11) : t6(t11);
            if (e11)
              return e11;
          }(t10.dsn)), this._dsn) {
            let e11 = function(t11, e12, n10) {
              return e12 || `${function(t12) {
                let e13 = t12.protocol ? `${t12.protocol}:` : "", n11 = t12.port ? `:${t12.port}` : "";
                return `${e13}//${t12.host}${n11}${t12.path ? `/${t12.path}` : ""}/api/`;
              }(t11)}${t11.projectId}/envelope/?${function(t12, e13) {
                let n11 = { sentry_version: "7" };
                return t12.publicKey && (n11.sentry_key = t12.publicKey), e13 && (n11.sentry_client = `${e13.name}/${e13.version}`), new URLSearchParams(n11).toString();
              }(t11, n10)}`;
            }(this._dsn, t10.tunnel, t10._metadata ? t10._metadata.sdk : void 0);
            this._transport = t10.transport({ tunnel: this._options.tunnel, recordDroppedEvent: this.recordDroppedEvent.bind(this), ...t10.transportOptions, url: e11 });
          }
          let e10 = ["enableTracing", "tracesSampleRate", "tracesSampler"].find((e11) => e11 in t10 && void 0 == t10[e11]);
          e10 && d(() => {
            console.warn(`[Sentry] Deprecation warning: \`${e10}\` is set to undefined, which leads to tracing being enabled. In v9, a value of \`undefined\` will result in tracing being disabled.`);
          });
        }
        captureException(t10, e10, n10) {
          let r10 = K();
          if (J(t10))
            return r10;
          let i10 = { event_id: r10, ...e10 };
          return this._process(this.eventFromException(t10, i10).then((t11) => this._captureEvent(t11, i10, n10))), i10.event_id;
        }
        captureMessage(t10, e10, n10, r10) {
          let i10 = { event_id: K(), ...n10 }, s7 = j(t10) ? t10 : String(t10), o2 = null === t10 || j(t10) || "object" != typeof t10 && "function" != typeof t10 ? this.eventFromMessage(s7, e10, i10) : this.eventFromException(t10, i10);
          return this._process(o2.then((t11) => this._captureEvent(t11, i10, r10))), i10.event_id;
        }
        captureEvent(t10, e10, n10) {
          let r10 = K();
          if (e10 && e10.originalException && J(e10.originalException))
            return r10;
          let i10 = { event_id: r10, ...e10 }, s7 = (t10.sdkProcessingMetadata || {}).capturedSpanScope;
          return this._process(this._captureEvent(t10, i10, s7 || n10)), i10.event_id;
        }
        captureSession(t10) {
          "string" != typeof t10.release || (this.sendSession(t10), Z(t10, { init: false }));
        }
        getDsn() {
          return this._dsn;
        }
        getOptions() {
          return this._options;
        }
        getSdkMetadata() {
          return this._options._metadata;
        }
        getTransport() {
          return this._transport;
        }
        flush(t10) {
          let e10 = this._transport;
          return e10 ? (this.emit("flush"), this._isClientDoneProcessing(t10).then((n10) => e10.flush(t10).then((t11) => n10 && t11))) : eu(true);
        }
        close(t10) {
          return this.flush(t10).then((t11) => (this.getOptions().enabled = false, this.emit("close"), t11));
        }
        getEventProcessors() {
          return this._eventProcessors;
        }
        addEventProcessor(t10) {
          this._eventProcessors.push(t10);
        }
        init() {
          (this._isEnabled() || this._options.integrations.some(({ name: t10 }) => t10.startsWith("Spotlight"))) && this._setupIntegrations();
        }
        getIntegrationByName(t10) {
          return this._integrations[t10];
        }
        addIntegration(t10) {
          let e10 = this._integrations[t10.name];
          eo(this, t10, this._integrations), e10 || es(this, [t10]);
        }
        sendEvent(t10, e10 = {}) {
          this.emit("beforeSendEvent", t10, e10);
          let n10 = function(t11, e11, n11, r11) {
            var i10;
            let s7 = er(n11), o2 = t11.type && "replay_event" !== t11.type ? t11.type : "event";
            (i10 = n11 && n11.sdk) && (t11.sdk = t11.sdk || {}, t11.sdk.name = t11.sdk.name || i10.name, t11.sdk.version = t11.sdk.version || i10.version, t11.sdk.integrations = [...t11.sdk.integrations || [], ...i10.integrations || []], t11.sdk.packages = [...t11.sdk.packages || [], ...i10.packages || []]);
            let a2 = function(t12, e12, n12, r12) {
              let i11 = t12.sdkProcessingMetadata && t12.sdkProcessingMetadata.dynamicSamplingContext;
              return { event_id: t12.event_id, sent_at: (/* @__PURE__ */ new Date()).toISOString(), ...e12 && { sdk: e12 }, ...!!n12 && r12 && { dsn: t9(r12) }, ...i11 && { trace: Y({ ...i11 }) } };
            }(t11, s7, r11, e11);
            return delete t11.sdkProcessingMetadata, t7(a2, [[{ type: o2 }, t11]]);
          }(t10, this._dsn, this._options._metadata, this._options.tunnel);
          for (let t11 of e10.attachments || [])
            n10 = function(t12, e11) {
              let [n11, r11] = t12;
              return [n11, [...r11, e11]];
            }(n10, function(t12) {
              let e11 = "string" == typeof t12.data ? ee(t12.data) : t12.data;
              return [Y({ type: "attachment", length: e11.length, filename: t12.filename, content_type: t12.contentType, attachment_type: t12.attachmentType }), e11];
            }(t11));
          let r10 = this.sendEnvelope(n10);
          r10 && r10.then((e11) => this.emit("afterSendEvent", t10, e11), null);
        }
        sendSession(t10) {
          let e10 = function(t11, e11, n10, r10) {
            let i10 = er(n10);
            return t7({ sent_at: (/* @__PURE__ */ new Date()).toISOString(), ...i10 && { sdk: i10 }, ...!!r10 && e11 && { dsn: t9(e11) } }, ["aggregates" in t11 ? [{ type: "sessions" }, t11] : [{ type: "session" }, t11.toJSON()]]);
          }(t10, this._dsn, this._options._metadata, this._options.tunnel);
          this.sendEnvelope(e10);
        }
        recordDroppedEvent(t10, e10, n10) {
          if (this._options.sendClientReports) {
            let r10 = `${t10}:${e10}`;
            this._outcomes[r10] = (this._outcomes[r10] || 0) + ("number" == typeof n10 ? n10 : 1);
          }
        }
        on(t10, e10) {
          let n10 = this._hooks[t10] = this._hooks[t10] || [];
          return n10.push(e10), () => {
            let t11 = n10.indexOf(e10);
            t11 > -1 && n10.splice(t11, 1);
          };
        }
        emit(t10, ...e10) {
          let n10 = this._hooks[t10];
          n10 && n10.forEach((t11) => t11(...e10));
        }
        sendEnvelope(t10) {
          return (this.emit("beforeEnvelope", t10), this._isEnabled() && this._transport) ? this._transport.send(t10).then(null, (t11) => t11) : eu({});
        }
        _setupIntegrations() {
          let { integrations: t10 } = this._options;
          this._integrations = function(t11, e10) {
            let n10 = {};
            return e10.forEach((e11) => {
              e11 && eo(t11, e11, n10);
            }), n10;
          }(this, t10), es(this, t10);
        }
        _updateSessionFromEvent(t10, e10) {
          let n10 = "fatal" === e10.level, r10 = false, i10 = e10.exception && e10.exception.values;
          if (i10)
            for (let t11 of (r10 = true, i10)) {
              let e11 = t11.mechanism;
              if (e11 && false === e11.handled) {
                n10 = true;
                break;
              }
            }
          let s7 = "ok" === t10.status;
          (s7 && 0 === t10.errors || s7 && n10) && (Z(t10, { ...n10 && { status: "crashed" }, errors: t10.errors || Number(r10 || n10) }), this.captureSession(t10));
        }
        _isClientDoneProcessing(t10) {
          return new el((e10) => {
            let n10 = 0, r10 = setInterval(() => {
              0 == this._numProcessing ? (clearInterval(r10), e10(true)) : (n10 += 1, t10 && n10 >= t10 && (clearInterval(r10), e10(false)));
            }, 1);
          });
        }
        _isEnabled() {
          return false !== this.getOptions().enabled && void 0 !== this._transport;
        }
        _prepareEvent(t10, e10, n10 = td(), o2 = th()) {
          let a2 = this.getOptions(), u2 = Object.keys(this._integrations);
          return !e10.integrations && u2.length > 0 && (e10.integrations = u2), this.emit("preprocessEvent", t10, e10), t10.type || o2.setLastEventId(t10.event_id || e10.event_id), function(t11, e11, n11, o3, a3, u3) {
            let { normalizeDepth: p2 = 3, normalizeMaxBreadth: f2 = 1e3 } = t11, d2 = { ...e11, event_id: e11.event_id || n11.event_id || K(), timestamp: e11.timestamp || x() }, h2 = n11.integrations || t11.integrations.map((t12) => t12.name);
            (function(t12, e12) {
              let { environment: n12, release: r10, dist: i10, maxValueLength: s7 = 250 } = e12;
              t12.environment = t12.environment || n12 || tQ, !t12.release && r10 && (t12.release = r10), !t12.dist && i10 && (t12.dist = i10), t12.message && (t12.message = G(t12.message, s7));
              let o4 = t12.exception && t12.exception.values && t12.exception.values[0];
              o4 && o4.value && (o4.value = G(o4.value, s7));
              let a4 = t12.request;
              a4 && a4.url && (a4.url = G(a4.url, s7));
            })(d2, t11), h2.length > 0 && (d2.sdk = d2.sdk || {}, d2.sdk.integrations = [...d2.sdk.integrations || [], ...h2]), a3 && a3.emit("applyFrameMetadata", e11), void 0 === e11.type && function(t12, e12) {
              let n12 = function(t13) {
                let e13 = c._sentryDebugIds;
                if (!e13)
                  return {};
                let n13 = Object.keys(e13);
                return s && n13.length === i ? s : (i = n13.length, s = n13.reduce((n14, i10) => {
                  r || (r = {});
                  let s7 = r[i10];
                  if (s7)
                    n14[s7[0]] = s7[1];
                  else {
                    let s8 = t13(i10);
                    for (let t14 = s8.length - 1; t14 >= 0; t14--) {
                      let o4 = s8[t14], a4 = o4 && o4.filename, u4 = e13[i10];
                      if (a4 && u4) {
                        n14[a4] = u4, r[i10] = [a4, u4];
                        break;
                      }
                    }
                  }
                  return n14;
                }, {}));
              }(e12);
              try {
                t12.exception.values.forEach((t13) => {
                  t13.stacktrace.frames.forEach((t14) => {
                    n12 && t14.filename && (t14.debug_id = n12[t14.filename]);
                  });
                });
              } catch (t13) {
              }
            }(d2, t11.stackParser);
            let _2 = function(t12, e12) {
              if (!e12)
                return t12;
              let n12 = t12 ? t12.clone() : new ti();
              return n12.update(e12), n12;
            }(o3, n11.captureContext);
            n11.mechanism && W(d2, n11.mechanism);
            let g2 = a3 ? a3.getEventProcessors() : [], m2 = l("globalScope", () => new ti()).getScopeData();
            u3 && ef(m2, u3.getScopeData()), _2 && ef(m2, _2.getScopeData());
            let v2 = [...n11.attachments || [], ...m2.attachments];
            return v2.length && (n11.attachments = v2), function(t12, e12) {
              let { fingerprint: n12, span: r10, breadcrumbs: i10, sdkProcessingMetadata: s7 } = e12;
              (function(t13, e13) {
                let { extra: n13, tags: r11, user: i11, contexts: s8, level: o4, transactionName: a4 } = e13, u4 = Y(n13);
                u4 && Object.keys(u4).length && (t13.extra = { ...u4, ...t13.extra });
                let c2 = Y(r11);
                c2 && Object.keys(c2).length && (t13.tags = { ...c2, ...t13.tags });
                let l2 = Y(i11);
                l2 && Object.keys(l2).length && (t13.user = { ...l2, ...t13.user });
                let p3 = Y(s8);
                p3 && Object.keys(p3).length && (t13.contexts = { ...p3, ...t13.contexts }), o4 && (t13.level = o4), a4 && "transaction" !== t13.type && (t13.transaction = a4);
              })(t12, e12), r10 && function(t13, e13) {
                t13.contexts = { trace: tk(e13), ...t13.contexts }, t13.sdkProcessingMetadata = { dynamicSamplingContext: t5(e13), ...t13.sdkProcessingMetadata };
                let n13 = tU(tV(e13)).description;
                n13 && !t13.transaction && "transaction" === t13.type && (t13.transaction = n13);
              }(t12, r10), t12.fingerprint = t12.fingerprint ? Array.isArray(t12.fingerprint) ? t12.fingerprint : [t12.fingerprint] : [], n12 && (t12.fingerprint = t12.fingerprint.concat(n12)), t12.fingerprint && !t12.fingerprint.length && delete t12.fingerprint, function(t13, e13) {
                let n13 = [...t13.breadcrumbs || [], ...e13];
                t13.breadcrumbs = n13.length ? n13 : void 0;
              }(t12, i10), t12.sdkProcessingMetadata = { ...t12.sdkProcessingMetadata, ...s7 };
            }(d2, m2), function t12(e12, n12, r10, i10 = 0) {
              return new el((s7, o4) => {
                let a4 = e12[i10];
                if (null === n12 || "function" != typeof a4)
                  s7(n12);
                else {
                  let u4 = a4({ ...n12 }, r10);
                  $(u4) ? u4.then((n13) => t12(e12, n13, r10, i10 + 1).then(s7)).then(null, o4) : t12(e12, u4, r10, i10 + 1).then(s7).then(null, o4);
                }
              });
            }([...g2, ...m2.eventProcessors], d2, n11).then((t12) => (t12 && function(t13) {
              let e12 = {};
              try {
                t13.exception.values.forEach((t14) => {
                  t14.stacktrace.frames.forEach((t15) => {
                    t15.debug_id && (t15.abs_path ? e12[t15.abs_path] = t15.debug_id : t15.filename && (e12[t15.filename] = t15.debug_id), delete t15.debug_id);
                  });
                });
              } catch (t14) {
              }
              if (0 === Object.keys(e12).length)
                return;
              t13.debug_meta = t13.debug_meta || {}, t13.debug_meta.images = t13.debug_meta.images || [];
              let n12 = t13.debug_meta.images;
              Object.entries(e12).forEach(([t14, e13]) => {
                n12.push({ type: "sourcemap", code_file: t14, debug_id: e13 });
              });
            }(t12), "number" == typeof p2 && p2 > 0) ? function(t13, e12, n12) {
              if (!t13)
                return null;
              let r10 = { ...t13, ...t13.breadcrumbs && { breadcrumbs: t13.breadcrumbs.map((t14) => ({ ...t14, ...t14.data && { data: t8(t14.data, e12, n12) } })) }, ...t13.user && { user: t8(t13.user, e12, n12) }, ...t13.contexts && { contexts: t8(t13.contexts, e12, n12) }, ...t13.extra && { extra: t8(t13.extra, e12, n12) } };
              return t13.contexts && t13.contexts.trace && r10.contexts && (r10.contexts.trace = t13.contexts.trace, t13.contexts.trace.data && (r10.contexts.trace.data = t8(t13.contexts.trace.data, e12, n12))), t13.spans && (r10.spans = t13.spans.map((t14) => ({ ...t14, ...t14.data && { data: t8(t14.data, e12, n12) } }))), t13.contexts && t13.contexts.flags && r10.contexts && (r10.contexts.flags = t8(t13.contexts.flags, 3, n12)), r10;
            }(t12, p2, f2) : t12);
          }(a2, t10, e10, n10, this, o2).then((t11) => {
            if (null === t11)
              return t11;
            t11.contexts = { trace: tm(n10), ...t11.contexts };
            let e11 = t4(this, n10);
            return t11.sdkProcessingMetadata = { dynamicSamplingContext: e11, ...t11.sdkProcessingMetadata }, t11;
          });
        }
        _captureEvent(t10, e10 = {}, n10) {
          return this._processEvent(t10, e10, n10).then((t11) => t11.event_id, (t11) => {
          });
        }
        _processEvent(t10, e10, n10) {
          let r10 = this.getOptions(), { sampleRate: i10 } = r10, s7 = eg(t10), o2 = e_(t10), a2 = t10.type || "error", u2 = `before send for type \`${a2}\``, c2 = void 0 === i10 ? void 0 : ep(i10);
          if (o2 && "number" == typeof c2 && Math.random() > c2)
            return this.recordDroppedEvent("sample_rate", "error", t10), ec(new ea(`Discarding event because it's not included in the random sample (sampling rate = ${i10})`, "log"));
          let l2 = "replay_event" === a2 ? "replay" : a2, p2 = (t10.sdkProcessingMetadata || {}).capturedSpanIsolationScope;
          return this._prepareEvent(t10, e10, n10, p2).then((n11) => {
            if (null === n11)
              throw this.recordDroppedEvent("event_processor", l2, t10), new ea("An event processor returned `null`, will not send event.", "log");
            return e10.data && true === e10.data.__sentry__ ? n11 : function(t11, e11) {
              let n12 = `${e11} must return \`null\` or a valid event.`;
              if ($(t11))
                return t11.then((t12) => {
                  if (!B(t12) && null !== t12)
                    throw new ea(n12);
                  return t12;
                }, (t12) => {
                  throw new ea(`${e11} rejected with ${t12}`);
                });
              if (!B(t11) && null !== t11)
                throw new ea(n12);
              return t11;
            }(function(t11, e11, n12, r11) {
              let { beforeSend: i11, beforeSendTransaction: s8, beforeSendSpan: o3 } = e11;
              if (e_(n12) && i11)
                return i11(n12, r11);
              if (eg(n12)) {
                if (n12.spans && o3) {
                  let e12 = [];
                  for (let r12 of n12.spans) {
                    let n13 = o3(r12);
                    n13 ? e12.push(n13) : (tH(), t11.recordDroppedEvent("before_send", "span"));
                  }
                  n12.spans = e12;
                }
                if (s8) {
                  if (n12.spans) {
                    let t12 = n12.spans.length;
                    n12.sdkProcessingMetadata = { ...n12.sdkProcessingMetadata, spanCountBeforeProcessing: t12 };
                  }
                  return s8(n12, r11);
                }
              }
              return n12;
            }(this, r10, n11, e10), u2);
          }).then((r11) => {
            if (null === r11) {
              if (this.recordDroppedEvent("before_send", l2, t10), s7) {
                let e11 = 1 + (t10.spans || []).length;
                this.recordDroppedEvent("before_send", "span", e11);
              }
              throw new ea(`${u2} returned \`null\`, will not send event.`, "log");
            }
            let i11 = n10 && n10.getSession();
            if (!s7 && i11 && this._updateSessionFromEvent(i11, r11), s7) {
              let t11 = (r11.sdkProcessingMetadata && r11.sdkProcessingMetadata.spanCountBeforeProcessing || 0) - (r11.spans ? r11.spans.length : 0);
              t11 > 0 && this.recordDroppedEvent("before_send", "span", t11);
            }
            let o3 = r11.transaction_info;
            return s7 && o3 && r11.transaction !== t10.transaction && (r11.transaction_info = { ...o3, source: "custom" }), this.sendEvent(r11, e10), r11;
          }).then(null, (t11) => {
            if (t11 instanceof ea)
              throw t11;
            throw this.captureException(t11, { data: { __sentry__: true }, originalException: t11 }), new ea(`Event processing pipeline threw an error, original event will not be sent. Details have been sent as a new event.
Reason: ${t11}`);
          });
        }
        _process(t10) {
          this._numProcessing++, t10.then((t11) => (this._numProcessing--, t11), (t11) => (this._numProcessing--, t11));
        }
        _clearOutcomes() {
          let t10 = this._outcomes;
          return this._outcomes = {}, Object.entries(t10).map(([t11, e10]) => {
            let [n10, r10] = t11.split(":");
            return { reason: n10, category: r10, quantity: e10 };
          });
        }
        _flushOutcomes() {
          var t10;
          let e10 = this._clearOutcomes();
          if (0 === e10.length || !this._dsn)
            return;
          let n10 = t7((t10 = this._options.tunnel && t9(this._dsn)) ? { dsn: t10 } : {}, [[{ type: "client_report" }, { timestamp: x(), discarded_events: e10 }]]);
          this.sendEnvelope(n10);
        }
      }
      function e_(t10) {
        return void 0 === t10.type;
      }
      function eg(t10) {
        return "transaction" === t10.type;
      }
      class em {
        constructor(t10, e10) {
          this._client = t10, this.flushTimeout = 60, this._pendingAggregates = /* @__PURE__ */ new Map(), this._isEnabled = true, this._intervalId = setInterval(() => this.flush(), 1e3 * this.flushTimeout), this._intervalId.unref && this._intervalId.unref(), this._sessionAttrs = e10;
        }
        flush() {
          let t10 = this.getSessionAggregates();
          0 !== t10.aggregates.length && (this._pendingAggregates = /* @__PURE__ */ new Map(), this._client.sendSession(t10));
        }
        getSessionAggregates() {
          let t10 = Array.from(this._pendingAggregates.values());
          return Y({ attrs: this._sessionAttrs, aggregates: t10 });
        }
        close() {
          clearInterval(this._intervalId), this._isEnabled = false, this.flush();
        }
        incrementSessionStatusCount() {
          if (!this._isEnabled)
            return;
          let t10 = th(), e10 = t10.getRequestSession();
          e10 && e10.status && (this._incrementSessionStatusCount(e10.status, /* @__PURE__ */ new Date()), t10.setRequestSession(void 0));
        }
        _incrementSessionStatusCount(t10, e10) {
          let n10 = new Date(e10).setSeconds(0, 0), r10 = this._pendingAggregates.get(n10);
          switch (r10 || (r10 = { started: new Date(n10).toISOString() }, this._pendingAggregates.set(n10, r10)), t10) {
            case "errored":
              return r10.errored = (r10.errored || 0) + 1, r10.errored;
            case "ok":
              return r10.exited = (r10.exited || 0) + 1, r10.exited;
            default:
              return r10.crashed = (r10.crashed || 0) + 1, r10.crashed;
          }
        }
      }
      function ev(t10, e10) {
        return t10(e10.stack || "", 1);
      }
      function ey(t10, e10) {
        let n10 = { type: e10.name || e10.constructor.name, value: e10.message }, r10 = ev(t10, e10);
        return r10.length && (n10.stacktrace = { frames: r10 }), n10;
      }
      class eE extends eh {
        constructor(t10) {
          tq(), super(t10);
        }
        eventFromException(t10, e10) {
          let n10 = function(t11, e11, n11, r10) {
            let i10 = r10 && r10.data && r10.data.mechanism || { handled: true, type: "generic" }, [s7, o2] = function(t12, e12, n12, r11) {
              if (M(n12))
                return [n12, void 0];
              if (e12.synthetic = true, B(n12)) {
                let e13 = { __serialized__: function t13(e14, n13 = 3, r12 = 102400) {
                  let i13 = t8(e14, n13);
                  return ~-encodeURI(JSON.stringify(i13)).split(/%..|./).length > r12 ? t13(e14, n13 - 1, r12) : i13;
                }(n12, t12 && t12.getOptions().normalizeDepth) }, i12 = function(t13) {
                  for (let e14 in t13)
                    if (Object.prototype.hasOwnProperty.call(t13, e14)) {
                      let n13 = t13[e14];
                      if (n13 instanceof Error)
                        return n13;
                    }
                }(n12);
                if (i12)
                  return [i12, e13];
                let s8 = function(t13) {
                  if ("name" in t13 && "string" == typeof t13.name) {
                    let e15 = `'${t13.name}' captured as exception`;
                    return "message" in t13 && "string" == typeof t13.message && (e15 += ` with message '${t13.message}'`), e15;
                  }
                  if ("message" in t13 && "string" == typeof t13.message)
                    return t13.message;
                  let e14 = function(t14, e15 = 40) {
                    let n14 = Object.keys(H(t14));
                    n14.sort();
                    let r12 = n14[0];
                    if (!r12)
                      return "[object has no keys]";
                    if (r12.length >= e15)
                      return G(r12, e15);
                    for (let t15 = n14.length; t15 > 0; t15--) {
                      let r13 = n14.slice(0, t15).join(", ");
                      if (!(r13.length > e15)) {
                        if (t15 === n14.length)
                          return r13;
                        return G(r13, e15);
                      }
                    }
                    return "";
                  }(t13);
                  if (D(t13, "ErrorEvent"))
                    return `Event \`ErrorEvent\` captured as exception with message \`${t13.message}\``;
                  let n13 = function(t14) {
                    try {
                      let e15 = Object.getPrototypeOf(t14);
                      return e15 ? e15.constructor.name : void 0;
                    } catch (t15) {
                    }
                  }(t13);
                  return `${n13 && "Object" !== n13 ? `'${n13}'` : "Object"} captured as exception with keys: ${e14}`;
                }(n12), o3 = r11 && r11.syntheticException || Error(s8);
                return o3.message = s8, [o3, e13];
              }
              let i11 = r11 && r11.syntheticException || Error(n12);
              return i11.message = `${n12}`, [i11, void 0];
            }(t11, i10, n11, r10), a2 = { exception: { values: [ey(e11, s7)] } };
            return o2 && (a2.extra = o2), function(t12, e12, n12) {
              let r11 = t12.exception = t12.exception || {}, i11 = r11.values = r11.values || [], s8 = i11[0] = i11[0] || {};
              s8.value || (s8.value = e12 || ""), s8.type || (s8.type = n12 || "Error");
            }(a2, void 0, void 0), W(a2, i10), { ...a2, event_id: r10 && r10.event_id };
          }(this, this._options.stackParser, t10, e10);
          return n10.level = "error", eu(n10);
        }
        eventFromMessage(t10, e10 = "info", n10) {
          return eu(function(t11, e11, n11 = "info", r10, i10) {
            let s7 = { event_id: r10 && r10.event_id, level: n11 };
            if (i10 && r10 && r10.syntheticException) {
              let n12 = ev(t11, r10.syntheticException);
              n12.length && (s7.exception = { values: [{ value: e11, stacktrace: { frames: n12 } }] }, W(s7, { synthetic: true }));
            }
            if (j(e11)) {
              let { __sentry_template_string__: t12, __sentry_template_values__: n12 } = e11;
              return s7.logentry = { message: t12, params: n12 }, s7;
            }
            return s7.message = e11, s7;
          }(this._options.stackParser, t10, e10, n10, this._options.attachStacktrace));
        }
        captureException(t10, e10, n10) {
          if (this._options.autoSessionTracking && this._sessionFlusher) {
            let t11 = th().getRequestSession();
            t11 && "ok" === t11.status && (t11.status = "errored");
          }
          return super.captureException(t10, e10, n10);
        }
        captureEvent(t10, e10, n10) {
          if (this._options.autoSessionTracking && this._sessionFlusher && "exception" === (t10.type || "exception") && t10.exception && t10.exception.values && t10.exception.values.length > 0) {
            let t11 = th().getRequestSession();
            t11 && "ok" === t11.status && (t11.status = "errored");
          }
          return super.captureEvent(t10, e10, n10);
        }
        close(t10) {
          return this._sessionFlusher && this._sessionFlusher.close(), super.close(t10);
        }
        initSessionFlusher() {
          let { release: t10, environment: e10 } = this._options;
          t10 && (this._sessionFlusher = new em(this, { release: t10, environment: e10 }));
        }
        captureCheckIn(t10, e10, n10) {
          let r10 = "checkInId" in t10 && t10.checkInId ? t10.checkInId : K();
          if (!this._isEnabled())
            return r10;
          let { release: i10, environment: s7, tunnel: o2 } = this.getOptions(), a2 = { check_in_id: r10, monitor_slug: t10.monitorSlug, status: t10.status, release: i10, environment: s7 };
          "duration" in t10 && (a2.duration = t10.duration), e10 && (a2.monitor_config = { schedule: e10.schedule, checkin_margin: e10.checkinMargin, max_runtime: e10.maxRuntime, timezone: e10.timezone, failure_issue_threshold: e10.failureIssueThreshold, recovery_threshold: e10.recoveryThreshold });
          let [u2, c2] = this._getTraceInfoFromScope(n10);
          c2 && (a2.contexts = { trace: c2 });
          let l2 = function(t11, e11, n11, r11, i11) {
            let s8 = { sent_at: (/* @__PURE__ */ new Date()).toISOString() };
            return n11 && n11.sdk && (s8.sdk = { name: n11.sdk.name, version: n11.sdk.version }), r11 && i11 && (s8.dsn = t9(i11)), e11 && (s8.trace = Y(e11)), t7(s8, [[{ type: "check_in" }, t11]]);
          }(a2, u2, this.getSdkMetadata(), o2, this.getDsn());
          return this.sendEnvelope(l2), r10;
        }
        _captureRequestSession() {
          this._sessionFlusher && this._sessionFlusher.incrementSessionStatusCount();
        }
        _prepareEvent(t10, e10, n10, r10) {
          return this._options.platform && (t10.platform = t10.platform || this._options.platform), this._options.runtime && (t10.contexts = { ...t10.contexts, runtime: (t10.contexts || {}).runtime || this._options.runtime }), this._options.serverName && (t10.server_name = t10.server_name || this._options.serverName), super._prepareEvent(t10, e10, n10, r10);
        }
        _getTraceInfoFromScope(t10) {
          if (!t10)
            return [void 0, void 0];
          let e10 = t10[te], n10 = e10 ? tk(e10) : tm(t10);
          return [e10 ? t5(e10) : t4(this, t10), n10];
        }
      }
      class eS {
        constructor(t10) {
          this._maxSize = t10, this._cache = /* @__PURE__ */ new Map();
        }
        get size() {
          return this._cache.size;
        }
        get(t10) {
          let e10 = this._cache.get(t10);
          if (void 0 !== e10)
            return this._cache.delete(t10), this._cache.set(t10, e10), e10;
        }
        set(t10, e10) {
          this._cache.size >= this._maxSize && this._cache.delete(this._cache.keys().next().value), this._cache.set(t10, e10);
        }
        remove(t10) {
          let e10 = this._cache.get(t10);
          return e10 && this._cache.delete(t10), e10;
        }
        clear() {
          this._cache.clear();
        }
        keys() {
          return Array.from(this._cache.keys());
        }
        values() {
          let t10 = [];
          return this._cache.forEach((e10) => t10.push(e10)), t10;
        }
      }
      function eT(t10, e10, n10 = () => {
      }) {
        var r10;
        let i10;
        try {
          i10 = t10();
        } catch (t11) {
          throw e10(t11), n10(), t11;
        }
        return $(r10 = i10) ? r10.then((t11) => (n10(), t11), (t11) => {
          throw e10(t11), n10(), t11;
        }) : (n10(), r10);
      }
      let eb = "_sentryScope", eO = "_sentryIsolationScope";
      function eA(t10, e10, n10) {
        t10 && (X(t10, eO, n10), X(t10, eb, e10));
      }
      function eR(t10) {
        return { scope: t10[eb], isolationScope: t10[eO] };
      }
      function eI(t10) {
        if (!t10 || 0 === t10.length)
          return;
        let e10 = {};
        return t10.forEach((t11) => {
          let n10 = t11.attributes || {}, r10 = n10["sentry.measurement_unit"], i10 = n10["sentry.measurement_value"];
          "string" == typeof r10 && "number" == typeof i10 && (e10[t11.name] = { value: i10, unit: r10 });
        }), e10;
      }
      async function eL(t10) {
        let e10 = tg();
        return e10 ? e10.flush(t10) : Promise.resolve(false);
      }
      function eP(t10, e10) {
        if (!t0(t10))
          return [false];
        let n10 = th().getScopeData().sdkProcessingMetadata.normalizedRequest, r10 = { ...e10, normalizedRequest: e10.normalizedRequest || n10 }, i10 = ep("function" == typeof t10.tracesSampler ? t10.tracesSampler(r10) : void 0 !== r10.parentSampled ? r10.parentSampled : void 0 !== t10.tracesSampleRate ? t10.tracesSampleRate : 1);
        return void 0 === i10 ? [false] : i10 && Math.random() < i10 ? [true, i10] : [false, i10];
      }
      function ew(t10, e10) {
        return !!t10 && "object" == typeof t10 && !!t10[e10];
      }
      function eC(t10) {
        return "string" == typeof t10 ? t10 : t10 ? ew(t10, "url") ? t10.url : t10.toString ? t10.toString() : "" : "";
      }
      function ex(t10) {
        return "/" === t10[t10.length - 1] ? t10.slice(0, -1) : t10;
      }
      class eN {
        constructor(t10 = {}) {
          this._traceId = t10.traceId || K(), this._spanId = t10.spanId || Q();
        }
        spanContext() {
          return { spanId: this._spanId, traceId: this._traceId, traceFlags: 0 };
        }
        end(t10) {
        }
        setAttribute(t10, e10) {
          return this;
        }
        setAttributes(t10) {
          return this;
        }
        setStatus(t10) {
          return this;
        }
        updateName(t10) {
          return this;
        }
        isRecording() {
          return false;
        }
        addEvent(t10, e10, n10) {
          return this;
        }
        addLink(t10) {
          return this;
        }
        addLinks(t10) {
          return this;
        }
        recordException(t10, e10) {
        }
      }
      class ek {
        constructor(t10 = {}) {
          this._traceId = t10.traceId || K(), this._spanId = t10.spanId || Q(), this._startTime = t10.startTimestamp || N(), this._attributes = {}, this.setAttributes({ [tT]: "manual", [tS]: t10.op, ...t10.attributes }), this._name = t10.name, t10.parentSpanId && (this._parentSpanId = t10.parentSpanId), "sampled" in t10 && (this._sampled = t10.sampled), t10.endTimestamp && (this._endTime = t10.endTimestamp), this._events = [], this._isStandaloneSpan = t10.isStandalone, this._endTime && this._onSpanEnded();
        }
        addLink(t10) {
          return this;
        }
        addLinks(t10) {
          return this;
        }
        recordException(t10, e10) {
        }
        spanContext() {
          let { _spanId: t10, _traceId: e10, _sampled: n10 } = this;
          return { spanId: t10, traceId: e10, traceFlags: n10 ? 1 : 0 };
        }
        setAttribute(t10, e10) {
          return void 0 === e10 ? delete this._attributes[t10] : this._attributes[t10] = e10, this;
        }
        setAttributes(t10) {
          return Object.keys(t10).forEach((e10) => this.setAttribute(e10, t10[e10])), this;
        }
        updateStartTime(t10) {
          this._startTime = tM(t10);
        }
        setStatus(t10) {
          return this._status = t10, this;
        }
        updateName(t10) {
          return this._name = t10, this.setAttribute(ty, "custom"), this;
        }
        end(t10) {
          this._endTime || (this._endTime = tM(t10), this._onSpanEnded());
        }
        getSpanJSON() {
          return Y({ data: this._attributes, description: this._name, op: this._attributes[tS], parent_span_id: this._parentSpanId, span_id: this._spanId, start_timestamp: this._startTime, status: tB(this._status), timestamp: this._endTime, trace_id: this._traceId, origin: this._attributes[tT], _metrics_summary: tv(this), profile_id: this._attributes["sentry.profile_id"], exclusive_time: this._attributes["sentry.exclusive_time"], measurements: eI(this._events), is_segment: this._isStandaloneSpan && tV(this) === this || void 0, segment_id: this._isStandaloneSpan ? tV(this).spanContext().spanId : void 0 });
        }
        isRecording() {
          return !this._endTime && !!this._sampled;
        }
        addEvent(t10, e10, n10) {
          let r10 = eM(e10) ? e10 : n10 || N(), i10 = eM(e10) ? {} : e10 || {}, s7 = { name: t10, time: tM(r10), attributes: i10 };
          return this._events.push(s7), this;
        }
        isStandaloneSpan() {
          return !!this._isStandaloneSpan;
        }
        _onSpanEnded() {
          let t10 = tg();
          if (t10 && t10.emit("spanEnd", this), !(this._isStandaloneSpan || this === tV(this)))
            return;
          if (this._isStandaloneSpan) {
            this._sampled ? function(t11) {
              let e11 = tg();
              if (!e11)
                return;
              let n10 = t11[1];
              if (!n10 || 0 === n10.length) {
                e11.recordDroppedEvent("before_send", "span");
                return;
              }
              e11.sendEnvelope(t11);
            }(function(t11, e11) {
              let n10 = t5(t11[0]), r10 = e11 && e11.getDsn(), i10 = e11 && e11.getOptions().tunnel, s7 = { sent_at: (/* @__PURE__ */ new Date()).toISOString(), ...!!n10.trace_id && !!n10.public_key && { trace: n10 }, ...!!i10 && r10 && { dsn: t9(r10) } }, o2 = e11 && e11.getOptions().beforeSendSpan, a2 = o2 ? (t12) => {
                let e12 = o2(tU(t12));
                return e12 || tH(), e12;
              } : (t12) => tU(t12), u2 = [];
              for (let e12 of t11) {
                let t12 = a2(e12);
                t12 && u2.push([{ type: "span" }, t12]);
              }
              return t7(s7, u2);
            }([this], t10)) : t10 && t10.recordDroppedEvent("sample_rate", "span");
            return;
          }
          let e10 = this._convertSpanToTransaction();
          e10 && (eR(this).scope || td()).captureEvent(e10);
        }
        _convertSpanToTransaction() {
          if (!eD(tU(this)))
            return;
          this._name || (this._name = "<unlabeled transaction>");
          let { scope: t10, isolationScope: e10 } = eR(this), n10 = (t10 || td()).getClient() || tg();
          if (true !== this._sampled) {
            n10 && n10.recordDroppedEvent("sample_rate", "transaction");
            return;
          }
          let r10 = function(t11) {
            let e11 = /* @__PURE__ */ new Set();
            return function t12(n11) {
              if (!e11.has(n11) && tj(n11))
                for (let r11 of (e11.add(n11), n11[t$] ? Array.from(n11[t$]) : []))
                  t12(r11);
            }(t11), Array.from(e11);
          }(this).filter((t11) => t11 !== this && !(t11 instanceof ek && t11.isStandaloneSpan())).map((t11) => tU(t11)).filter(eD), i10 = this._attributes[ty];
          delete this._attributes[tb], r10.forEach((t11) => {
            t11.data && delete t11.data[tb];
          });
          let s7 = { contexts: { trace: function(t11) {
            let { spanId: e11, traceId: n11 } = t11.spanContext(), { data: r11, op: i11, parent_span_id: s8, status: o3, origin: a2 } = tU(t11);
            return Y({ parent_span_id: s8, span_id: e11, trace_id: n11, data: r11, op: i11, status: o3, origin: a2 });
          }(this) }, spans: r10.length > 1e3 ? r10.sort((t11, e11) => t11.start_timestamp - e11.start_timestamp).slice(0, 1e3) : r10, start_timestamp: this._startTime, timestamp: this._endTime, transaction: this._name, type: "transaction", sdkProcessingMetadata: { capturedSpanScope: t10, capturedSpanIsolationScope: e10, ...Y({ dynamicSamplingContext: t5(this) }) }, _metrics_summary: tv(this), ...i10 && { transaction_info: { source: i10 } } }, o2 = eI(this._events);
          return o2 && Object.keys(o2).length && (s7.measurements = o2), s7;
        }
      }
      function eM(t10) {
        return t10 && "number" == typeof t10 || t10 instanceof Date || Array.isArray(t10);
      }
      function eD(t10) {
        return !!t10.start_timestamp && !!t10.timestamp && !!t10.span_id && !!t10.trace_id;
      }
      let eU = "__SENTRY_SUPPRESS_TRACING__";
      function ej(t10, e10, n10) {
        let r10 = tg(), i10 = r10 && r10.getOptions() || {}, { name: s7 = "", attributes: o2 } = t10, [a2, u2] = e10.getScopeData().sdkProcessingMetadata[eU] ? [false] : eP(i10, { name: s7, parentSampled: n10, attributes: o2, transactionContext: { name: s7, parentSampled: n10 } }), c2 = new ek({ ...t10, attributes: { [ty]: "custom", ...t10.attributes }, sampled: a2 });
        return void 0 !== u2 && c2.setAttribute(tE, u2), r10 && r10.emit("spanStart", c2), c2;
      }
      function eB(t10) {
        return t10.split(",").filter((t11) => !t11.split("=")[0].startsWith(tA)).join(",");
      }
      function e$(t10, e10) {
        let n10 = tg(), r10 = th();
        if (!n10)
          return;
        let { beforeBreadcrumb: i10 = null, maxBreadcrumbs: s7 = 100 } = n10.getOptions();
        if (s7 <= 0)
          return;
        let o2 = { timestamp: x(), ...t10 }, a2 = i10 ? d(() => i10(o2, e10)) : o2;
        null !== a2 && (n10.emit && n10.emit("beforeAddBreadcrumb", a2, e10), r10.addBreadcrumb(a2, s7));
      }
      function eF(t10, e10) {
        if ("event" === e10 || "transaction" === e10)
          return Array.isArray(t10) ? t10[1] : void 0;
      }
      function eG(t10) {
        return parseInt(t10 || "", 10) || void 0;
      }
      let eV = () => {
        let t10;
        return { name: "Dedupe", processEvent(e10) {
          if (e10.type)
            return e10;
          try {
            var n10;
            if ((n10 = t10) && (function(t11, e11) {
              let n11 = t11.message, r10 = e11.message;
              return !!((n11 || r10) && (!n11 || r10) && (n11 || !r10) && n11 === r10 && eH(t11, e11) && eX(t11, e11));
            }(e10, n10) || function(t11, e11) {
              let n11 = ez(e11), r10 = ez(t11);
              return !!(n11 && r10 && n11.type === r10.type && n11.value === r10.value && eH(t11, e11) && eX(t11, e11));
            }(e10, n10)))
              return null;
          } catch (t11) {
          }
          return t10 = e10;
        } };
      };
      function eX(t10, e10) {
        let n10 = E(t10), r10 = E(e10);
        if (!n10 && !r10)
          return true;
        if (n10 && !r10 || !n10 && r10 || r10.length !== n10.length)
          return false;
        for (let t11 = 0; t11 < r10.length; t11++) {
          let e11 = r10[t11], i10 = n10[t11];
          if (e11.filename !== i10.filename || e11.lineno !== i10.lineno || e11.colno !== i10.colno || e11.function !== i10.function)
            return false;
        }
        return true;
      }
      function eH(t10, e10) {
        let n10 = t10.fingerprint, r10 = e10.fingerprint;
        if (!n10 && !r10)
          return true;
        if (n10 && !r10 || !n10 && r10)
          return false;
        try {
          return !(n10.join("") !== r10.join(""));
        } catch (t11) {
          return false;
        }
      }
      function ez(t10) {
        return t10.exception && t10.exception.values && t10.exception.values[0];
      }
      let eq = [/^Script error\.?$/, /^Javascript error: Script error\.? on line 0$/, /^ResizeObserver loop completed with undelivered notifications.$/, /^Cannot redefine property: googletag$/, "undefined is not an object (evaluating 'a.L')", `can't redefine non-configurable property "solana"`, "vv().getRestrictions is not a function. (In 'vv().getRestrictions(1,a)', 'vv().getRestrictions' is undefined)", "Can't find variable: _AutofillCallbackHandler", /^Non-Error promise rejection captured with value: Object Not Found Matching Id:\d+, MethodName:simulateEvent, ParamCount:\d+$/], eY = (t10 = {}) => ({ name: "InboundFilters", processEvent: (e10, n10, r10) => !function(t11, e11) {
        var n11;
        return !!(e11.ignoreInternal && function(t12) {
          try {
            return "SentryError" === t12.exception.values[0].type;
          } catch (t13) {
          }
          return false;
        }(t11)) || (n11 = e11.ignoreErrors, !!(!t11.type && n11 && n11.length && function(t12) {
          let e12;
          let n12 = [];
          t12.message && n12.push(t12.message);
          try {
            e12 = t12.exception.values[t12.exception.values.length - 1];
          } catch (t13) {
          }
          return e12 && e12.value && (n12.push(e12.value), e12.type && n12.push(`${e12.type}: ${e12.value}`)), n12;
        }(t11).some((t12) => V(t12, n11))) || !!(!t11.type && t11.exception && t11.exception.values && 0 !== t11.exception.values.length && !t11.message && !t11.exception.values.some((t12) => t12.stacktrace || t12.type && "Error" !== t12.type || t12.value)) || !!function(t12, e12) {
          if ("transaction" !== t12.type || !e12 || !e12.length)
            return false;
          let n12 = t12.transaction;
          return !!n12 && V(n12, e12);
        }(t11, e11.ignoreTransactions) || !!function(t12, e12) {
          if (!e12 || !e12.length)
            return false;
          let n12 = eK(t12);
          return !!n12 && V(n12, e12);
        }(t11, e11.denyUrls)) || !function(t12, e12) {
          if (!e12 || !e12.length)
            return true;
          let n12 = eK(t12);
          return !n12 || V(n12, e12);
        }(t11, e11.allowUrls);
      }(e10, function(t11 = {}, e11 = {}) {
        return { allowUrls: [...t11.allowUrls || [], ...e11.allowUrls || []], denyUrls: [...t11.denyUrls || [], ...e11.denyUrls || []], ignoreErrors: [...t11.ignoreErrors || [], ...e11.ignoreErrors || [], ...t11.disableErrorDefaults ? [] : eq], ignoreTransactions: [...t11.ignoreTransactions || [], ...e11.ignoreTransactions || []], ignoreInternal: void 0 === t11.ignoreInternal || t11.ignoreInternal };
      }(t10, r10.getOptions())) ? e10 : null });
      function eK(t10) {
        try {
          let e10;
          try {
            e10 = t10.exception.values[0].stacktrace.frames;
          } catch (t11) {
          }
          return e10 ? function(t11 = []) {
            for (let e11 = t11.length - 1; e11 >= 0; e11--) {
              let n10 = t11[e11];
              if (n10 && "<anonymous>" !== n10.filename && "[native code]" !== n10.filename)
                return n10.filename || null;
            }
            return null;
          }(e10) : null;
        } catch (t11) {
          return null;
        }
      }
      let eW = /* @__PURE__ */ new WeakMap(), eJ = () => ({ name: "FunctionToString", setupOnce() {
        o = Function.prototype.toString;
        try {
          Function.prototype.toString = function(...t10) {
            let e10 = this.__sentry_original__, n10 = eW.has(tg()) && void 0 !== e10 ? e10 : this;
            return o.apply(n10, t10);
          };
        } catch (t10) {
        }
      }, setup(t10) {
        eW.set(t10, true);
      } });
      function eZ(t10, e10) {
        t10.mechanism = t10.mechanism || { type: "generic", handled: true }, t10.mechanism = { ...t10.mechanism, ..."AggregateError" === t10.type && { is_exception_group: true }, exception_id: e10 };
      }
      function eQ(t10, e10, n10, r10) {
        t10.mechanism = t10.mechanism || { type: "generic", handled: true }, t10.mechanism = { ...t10.mechanism, type: "chained", source: e10, exception_id: n10, parent_id: r10 };
      }
      let e0 = (t10 = {}) => {
        let e10 = t10.limit || 5, n10 = t10.key || "cause";
        return { name: "LinkedErrors", preprocessEvent(t11, r10, i10) {
          let s7 = i10.getOptions();
          !function(t12, e11, n11 = 250, r11, i11, s8, o2) {
            if (!s8.exception || !s8.exception.values || !o2 || !F(o2.originalException, Error))
              return;
            let a2 = s8.exception.values.length > 0 ? s8.exception.values[s8.exception.values.length - 1] : void 0;
            a2 && (s8.exception.values = function t13(e12, n12, r12, i12, s10, o3, a3, u2) {
              if (o3.length >= r12 + 1)
                return o3;
              let c2 = [...o3];
              if (F(i12[s10], Error)) {
                eZ(a3, u2);
                let o4 = e12(n12, i12[s10]), l2 = c2.length;
                eQ(o4, s10, l2, u2), c2 = t13(e12, n12, r12, i12[s10], s10, [o4, ...c2], o4, l2);
              }
              return Array.isArray(i12.errors) && i12.errors.forEach((i13, o4) => {
                if (F(i13, Error)) {
                  eZ(a3, u2);
                  let l2 = e12(n12, i13), p2 = c2.length;
                  eQ(l2, `errors[${o4}]`, p2, u2), c2 = t13(e12, n12, r12, i13, s10, [l2, ...c2], l2, p2);
                }
              }), c2;
            }(t12, e11, i11, o2.originalException, r11, s8.exception.values, a2, 0).map((t13) => (t13.value && (t13.value = G(t13.value, n11)), t13)));
          }(ey, s7.stackParser, s7.maxValueLength, n10, e10, t11, r10);
        } };
      };
      function e1(t10) {
        let e10 = {}, n10 = 0;
        for (; n10 < t10.length; ) {
          let r10 = t10.indexOf("=", n10);
          if (-1 === r10)
            break;
          let i10 = t10.indexOf(";", n10);
          if (-1 === i10)
            i10 = t10.length;
          else if (i10 < r10) {
            n10 = t10.lastIndexOf(";", r10 - 1) + 1;
            continue;
          }
          let s7 = t10.slice(n10, r10).trim();
          if (void 0 === e10[s7]) {
            let n11 = t10.slice(r10 + 1, i10).trim();
            34 === n11.charCodeAt(0) && (n11 = n11.slice(1, -1));
            try {
              e10[s7] = -1 !== n11.indexOf("%") ? decodeURIComponent(n11) : n11;
            } catch (t11) {
              e10[s7] = n11;
            }
          }
          n10 = i10 + 1;
        }
        return e10;
      }
      let e2 = ["X-Client-IP", "X-Forwarded-For", "Fly-Client-IP", "CF-Connecting-IP", "Fastly-Client-Ip", "True-Client-Ip", "X-Real-IP", "X-Cluster-Client-IP", "X-Forwarded", "Forwarded-For", "Forwarded", "X-Vercel-Forwarded-For"];
      function e4(t10) {
        return e2.map((e10) => {
          let n10 = t10[e10], r10 = Array.isArray(n10) ? n10.join(";") : n10;
          return "Forwarded" === e10 ? function(t11) {
            if (!t11)
              return null;
            for (let e11 of t11.split(";"))
              if (e11.startsWith("for="))
                return e11.slice(4);
            return null;
          }(r10) : r10 && r10.split(",").map((t11) => t11.trim());
        }).reduce((t11, e10) => e10 ? t11.concat(e10) : t11, []).find((t11) => null !== t11 && /(?:^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}$)|(?:^(?:(?:[a-fA-F\d]{1,4}:){7}(?:[a-fA-F\d]{1,4}|:)|(?:[a-fA-F\d]{1,4}:){6}(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|:[a-fA-F\d]{1,4}|:)|(?:[a-fA-F\d]{1,4}:){5}(?::(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,2}|:)|(?:[a-fA-F\d]{1,4}:){4}(?:(?::[a-fA-F\d]{1,4}){0,1}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,3}|:)|(?:[a-fA-F\d]{1,4}:){3}(?:(?::[a-fA-F\d]{1,4}){0,2}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,4}|:)|(?:[a-fA-F\d]{1,4}:){2}(?:(?::[a-fA-F\d]{1,4}){0,3}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,5}|:)|(?:[a-fA-F\d]{1,4}:){1}(?:(?::[a-fA-F\d]{1,4}){0,4}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,6}|:)|(?::(?:(?::[a-fA-F\d]{1,4}){0,5}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,7}|:)))(?:%[0-9a-zA-Z]{1,})?$)/.test(t11)) || null;
      }
      let e5 = { ip: false, request: true, user: true }, e3 = ["cookies", "data", "headers", "method", "query_string", "url"], e9 = ["id", "username", "email"];
      function e6(t10, e10) {
        let n10 = {};
        return (Array.isArray(e10) ? e10 : e9).forEach((e11) => {
          t10 && e11 in t10 && (n10[e11] = t10[e11]);
        }), n10;
      }
      let e8 = { include: { cookies: true, data: true, headers: true, ip: false, query_string: true, url: true, user: { id: true, username: true, email: true } }, transactionNamingScheme: "methodPath" }, e7 = (t10 = {}) => {
        let e10 = { ...e8, ...t10, include: { ...e8.include, ...t10.include, user: t10.include && "boolean" == typeof t10.include.user ? t10.include.user : { ...e8.include.user, ...(t10.include || {}).user } } };
        return { name: "RequestData", processEvent(t11) {
          let { sdkProcessingMetadata: n10 = {} } = t11, { request: r10, normalizedRequest: i10 } = n10, s7 = function(t12) {
            let e11;
            let { transactionNamingScheme: n11, include: { ip: r11, user: i11, ...s8 } } = t12, o2 = ["method"];
            for (let [t13, e12] of Object.entries(s8))
              e12 && o2.push(t13);
            if (void 0 === i11)
              e11 = true;
            else if ("boolean" == typeof i11)
              e11 = i11;
            else {
              let t13 = [];
              for (let [e12, n12] of Object.entries(i11))
                n12 && t13.push(e12);
              e11 = t13;
            }
            return { include: { ip: r11, user: e11, request: 0 !== o2.length ? o2 : void 0, transaction: n11 } };
          }(e10);
          return i10 ? (function(t12, e11, n11, r11) {
            let i11 = { ...e5, ...r11 && r11.include };
            if (i11.request) {
              let n12 = Array.isArray(i11.request) ? [...i11.request] : [...e3];
              i11.ip && n12.push("ip");
              let r12 = function(t13, { include: e12 }) {
                let n13 = e12 ? Array.isArray(e12) ? e12 : e3 : [], r13 = {}, i12 = { ...t13.headers };
                if (n13.includes("headers") && (r13.headers = i12, e12.includes("cookies") || delete i12.cookie, e12.includes("ip") || e2.forEach((t14) => {
                  delete i12[t14];
                })), n13.includes("method") && (r13.method = t13.method), n13.includes("url") && (r13.url = t13.url), n13.includes("cookies")) {
                  let e13 = t13.cookies || (i12 && i12.cookie ? e1(i12.cookie) : void 0);
                  r13.cookies = e13 || {};
                }
                return n13.includes("query_string") && (r13.query_string = t13.query_string), n13.includes("data") && (r13.data = t13.data), r13;
              }(e11, { include: n12 });
              t12.request = { ...t12.request, ...r12 };
            }
            if (i11.user) {
              let e12 = n11.user && B(n11.user) ? e6(n11.user, i11.user) : {};
              Object.keys(e12).length && (t12.user = { ...e12, ...t12.user });
            }
            if (i11.ip) {
              let r12 = e11.headers && e4(e11.headers) || n11.ipAddress;
              r12 && (t12.user = { ...t12.user, ip_address: r12 });
            }
          }(t11, i10, { ipAddress: r10 ? r10.ip || r10.socket && r10.socket.remoteAddress : void 0, user: r10 ? r10.user : void 0 }, s7), t11) : r10 ? function(t12, e11, n11) {
            let r11 = { ...e5, ...n11 && n11.include };
            if (r11.request) {
              let n12 = Array.isArray(r11.request) ? [...r11.request] : [...e3];
              r11.ip && n12.push("ip");
              let i11 = function(t13, e12 = {}) {
                let { include: n13 = e3 } = e12, r12 = {}, i12 = t13.headers || {}, s8 = t13.method, o2 = i12.host || t13.hostname || t13.host || "<no host>", a2 = "https" === t13.protocol || t13.socket && t13.socket.encrypted ? "https" : "http", u2 = t13.originalUrl || t13.url || "", c2 = u2.startsWith(a2) ? u2 : `${a2}://${o2}${u2}`;
                return n13.forEach((e13) => {
                  switch (e13) {
                    case "headers":
                      r12.headers = i12, n13.includes("cookies") || delete r12.headers.cookie, n13.includes("ip") || e2.forEach((t14) => {
                        delete r12.headers[t14];
                      });
                      break;
                    case "method":
                      r12.method = s8;
                      break;
                    case "url":
                      r12.url = c2;
                      break;
                    case "cookies":
                      r12.cookies = t13.cookies || i12.cookie && e1(i12.cookie) || {};
                      break;
                    case "query_string":
                      r12.query_string = function(t14) {
                        let e14 = t14.originalUrl || t14.url || "";
                        if (e14) {
                          e14.startsWith("/") && (e14 = `http://dogs.are.great${e14}`);
                          try {
                            let n14 = t14.query || new URL(e14).search.slice(1);
                            return n14.length ? n14 : void 0;
                          } catch (t15) {
                            return;
                          }
                        }
                      }(t13);
                      break;
                    case "data": {
                      if ("GET" === s8 || "HEAD" === s8)
                        break;
                      let e14 = t13.body;
                      if (void 0 !== e14) {
                        let t14 = U(e14) ? e14 : B(e14) ? JSON.stringify(t8(e14)) : G(`${e14}`, 1024);
                        t14 && (r12.data = t14);
                      }
                      break;
                    }
                    default:
                      ({}).hasOwnProperty.call(t13, e13) && (r12[e13] = t13[e13]);
                  }
                }), r12;
              }(e11, { include: n12 });
              t12.request = { ...t12.request, ...i11 };
            }
            if (r11.user) {
              let n12 = e11.user && B(e11.user) ? e6(e11.user, r11.user) : {};
              Object.keys(n12).length && (t12.user = { ...t12.user, ...n12 });
            }
            if (r11.ip) {
              let n12 = e11.headers && e4(e11.headers) || e11.ip || e11.socket && e11.socket.remoteAddress;
              n12 && (t12.user = { ...t12.user, ip_address: n12 });
            }
            return t12;
          }(t11, r10, s7) : t11;
        } };
      };
      function nt(t10) {
        return Symbol.for(t10);
      }
      var ne, nn, nr, ni, ns, no, na, nu, nc, nl, np, nf, nd, nh = new function t10(e10) {
        var n10 = this;
        n10._currentContext = e10 ? new Map(e10) : /* @__PURE__ */ new Map(), n10.getValue = function(t11) {
          return n10._currentContext.get(t11);
        }, n10.setValue = function(e11, r10) {
          var i10 = new t10(n10._currentContext);
          return i10._currentContext.set(e11, r10), i10;
        }, n10.deleteValue = function(e11) {
          var r10 = new t10(n10._currentContext);
          return r10._currentContext.delete(e11), r10;
        };
      }(), n_ = function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, ng = function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, nm = function() {
        function t10() {
        }
        return t10.prototype.active = function() {
          return nh;
        }, t10.prototype.with = function(t11, e10, n10) {
          for (var r10 = [], i10 = 3; i10 < arguments.length; i10++)
            r10[i10 - 3] = arguments[i10];
          return e10.call.apply(e10, ng([n10], n_(r10), false));
        }, t10.prototype.bind = function(t11, e10) {
          return e10;
        }, t10.prototype.enable = function() {
          return this;
        }, t10.prototype.disable = function() {
          return this;
        }, t10;
      }(), nv = "object" == typeof globalThis ? globalThis : "object" == typeof self ? self : "object" == typeof window ? window : "object" == typeof n.g ? n.g : {}, ny = "1.9.0", nE = /^(\d+)\.(\d+)\.(\d+)(-(.+))?$/, nS = function(t10) {
        var e10 = /* @__PURE__ */ new Set([t10]), n10 = /* @__PURE__ */ new Set(), r10 = t10.match(nE);
        if (!r10)
          return function() {
            return false;
          };
        var i10 = { major: +r10[1], minor: +r10[2], patch: +r10[3], prerelease: r10[4] };
        if (null != i10.prerelease)
          return function(e11) {
            return e11 === t10;
          };
        function s7(t11) {
          return n10.add(t11), false;
        }
        return function(t11) {
          if (e10.has(t11))
            return true;
          if (n10.has(t11))
            return false;
          var r11 = t11.match(nE);
          if (!r11)
            return s7(t11);
          var o2 = { major: +r11[1], minor: +r11[2], patch: +r11[3], prerelease: r11[4] };
          return null != o2.prerelease || i10.major !== o2.major ? s7(t11) : 0 === i10.major ? i10.minor === o2.minor && i10.patch <= o2.patch ? (e10.add(t11), true) : s7(t11) : i10.minor <= o2.minor ? (e10.add(t11), true) : s7(t11);
        };
      }(ny), nT = Symbol.for("opentelemetry.js.api." + ny.split(".")[0]);
      function nb(t10, e10, n10, r10) {
        void 0 === r10 && (r10 = false);
        var i10, s7 = nv[nT] = null !== (i10 = nv[nT]) && void 0 !== i10 ? i10 : { version: ny };
        if (!r10 && s7[t10]) {
          var o2 = Error("@opentelemetry/api: Attempted duplicate registration of API: " + t10);
          return n10.error(o2.stack || o2.message), false;
        }
        if (s7.version !== ny) {
          var o2 = Error("@opentelemetry/api: Registration of version v" + s7.version + " for " + t10 + " does not match previously registered API v" + ny);
          return n10.error(o2.stack || o2.message), false;
        }
        return s7[t10] = e10, n10.debug("@opentelemetry/api: Registered a global for " + t10 + " v" + ny + "."), true;
      }
      function nO(t10) {
        var e10, n10, r10 = null === (e10 = nv[nT]) || void 0 === e10 ? void 0 : e10.version;
        if (r10 && nS(r10))
          return null === (n10 = nv[nT]) || void 0 === n10 ? void 0 : n10[t10];
      }
      function nA(t10, e10) {
        e10.debug("@opentelemetry/api: Unregistering a global for " + t10 + " v" + ny + ".");
        var n10 = nv[nT];
        n10 && delete n10[t10];
      }
      var nR = function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, nI = function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, nL = function() {
        function t10(t11) {
          this._namespace = t11.namespace || "DiagComponentLogger";
        }
        return t10.prototype.debug = function() {
          for (var t11 = [], e10 = 0; e10 < arguments.length; e10++)
            t11[e10] = arguments[e10];
          return nP("debug", this._namespace, t11);
        }, t10.prototype.error = function() {
          for (var t11 = [], e10 = 0; e10 < arguments.length; e10++)
            t11[e10] = arguments[e10];
          return nP("error", this._namespace, t11);
        }, t10.prototype.info = function() {
          for (var t11 = [], e10 = 0; e10 < arguments.length; e10++)
            t11[e10] = arguments[e10];
          return nP("info", this._namespace, t11);
        }, t10.prototype.warn = function() {
          for (var t11 = [], e10 = 0; e10 < arguments.length; e10++)
            t11[e10] = arguments[e10];
          return nP("warn", this._namespace, t11);
        }, t10.prototype.verbose = function() {
          for (var t11 = [], e10 = 0; e10 < arguments.length; e10++)
            t11[e10] = arguments[e10];
          return nP("verbose", this._namespace, t11);
        }, t10;
      }();
      function nP(t10, e10, n10) {
        var r10 = nO("diag");
        if (r10)
          return n10.unshift(e10), r10[t10].apply(r10, nI([], nR(n10), false));
      }
      !function(t10) {
        t10[t10.NONE = 0] = "NONE", t10[t10.ERROR = 30] = "ERROR", t10[t10.WARN = 50] = "WARN", t10[t10.INFO = 60] = "INFO", t10[t10.DEBUG = 70] = "DEBUG", t10[t10.VERBOSE = 80] = "VERBOSE", t10[t10.ALL = 9999] = "ALL";
      }(ni || (ni = {}));
      var nw = function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, nC = function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, nx = function() {
        function t10() {
          function t11(t12) {
            return function() {
              for (var e11 = [], n10 = 0; n10 < arguments.length; n10++)
                e11[n10] = arguments[n10];
              var r10 = nO("diag");
              if (r10)
                return r10[t12].apply(r10, nC([], nw(e11), false));
            };
          }
          var e10 = this;
          e10.setLogger = function(t12, n10) {
            if (void 0 === n10 && (n10 = { logLevel: ni.INFO }), t12 === e10) {
              var r10, i10, s7, o2 = Error("Cannot use diag as the logger for itself. Please use a DiagLogger implementation like ConsoleDiagLogger or a custom implementation");
              return e10.error(null !== (r10 = o2.stack) && void 0 !== r10 ? r10 : o2.message), false;
            }
            "number" == typeof n10 && (n10 = { logLevel: n10 });
            var a2 = nO("diag"), u2 = function(t13, e11) {
              function n11(n12, r11) {
                var i11 = e11[n12];
                return "function" == typeof i11 && t13 >= r11 ? i11.bind(e11) : function() {
                };
              }
              return t13 < ni.NONE ? t13 = ni.NONE : t13 > ni.ALL && (t13 = ni.ALL), e11 = e11 || {}, { error: n11("error", ni.ERROR), warn: n11("warn", ni.WARN), info: n11("info", ni.INFO), debug: n11("debug", ni.DEBUG), verbose: n11("verbose", ni.VERBOSE) };
            }(null !== (i10 = n10.logLevel) && void 0 !== i10 ? i10 : ni.INFO, t12);
            if (a2 && !n10.suppressOverrideMessage) {
              var c2 = null !== (s7 = Error().stack) && void 0 !== s7 ? s7 : "<failed to generate stacktrace>";
              a2.warn("Current logger will be overwritten from " + c2), u2.warn("Current logger will overwrite one already registered from " + c2);
            }
            return nb("diag", u2, e10, true);
          }, e10.disable = function() {
            nA("diag", e10);
          }, e10.createComponentLogger = function(t12) {
            return new nL(t12);
          }, e10.verbose = t11("verbose"), e10.debug = t11("debug"), e10.info = t11("info"), e10.warn = t11("warn"), e10.error = t11("error");
        }
        return t10.instance = function() {
          return this._instance || (this._instance = new t10()), this._instance;
        }, t10;
      }(), nN = function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, nk = function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, nM = "context", nD = new nm(), nU = function() {
        function t10() {
        }
        return t10.getInstance = function() {
          return this._instance || (this._instance = new t10()), this._instance;
        }, t10.prototype.setGlobalContextManager = function(t11) {
          return nb(nM, t11, nx.instance());
        }, t10.prototype.active = function() {
          return this._getContextManager().active();
        }, t10.prototype.with = function(t11, e10, n10) {
          for (var r10, i10 = [], s7 = 3; s7 < arguments.length; s7++)
            i10[s7 - 3] = arguments[s7];
          return (r10 = this._getContextManager()).with.apply(r10, nk([t11, e10, n10], nN(i10), false));
        }, t10.prototype.bind = function(t11, e10) {
          return this._getContextManager().bind(t11, e10);
        }, t10.prototype._getContextManager = function() {
          return nO(nM) || nD;
        }, t10.prototype.disable = function() {
          this._getContextManager().disable(), nA(nM, nx.instance());
        }, t10;
      }(), nj = nU.getInstance();
      !function(t10) {
        t10[t10.NONE = 0] = "NONE", t10[t10.SAMPLED = 1] = "SAMPLED";
      }(ns || (ns = {}));
      var nB = "0000000000000000", n$ = "00000000000000000000000000000000", nF = { traceId: n$, spanId: nB, traceFlags: ns.NONE }, nG = function() {
        function t10(t11) {
          void 0 === t11 && (t11 = nF), this._spanContext = t11;
        }
        return t10.prototype.spanContext = function() {
          return this._spanContext;
        }, t10.prototype.setAttribute = function(t11, e10) {
          return this;
        }, t10.prototype.setAttributes = function(t11) {
          return this;
        }, t10.prototype.addEvent = function(t11, e10) {
          return this;
        }, t10.prototype.addLink = function(t11) {
          return this;
        }, t10.prototype.addLinks = function(t11) {
          return this;
        }, t10.prototype.setStatus = function(t11) {
          return this;
        }, t10.prototype.updateName = function(t11) {
          return this;
        }, t10.prototype.end = function(t11) {
        }, t10.prototype.isRecording = function() {
          return false;
        }, t10.prototype.recordException = function(t11, e10) {
        }, t10;
      }(), nV = nt("OpenTelemetry Context Key SPAN");
      function nX(t10) {
        return t10.getValue(nV) || void 0;
      }
      function nH() {
        return nX(nU.getInstance().active());
      }
      function nz(t10, e10) {
        return t10.setValue(nV, e10);
      }
      function nq(t10) {
        return t10.deleteValue(nV);
      }
      function nY(t10, e10) {
        return nz(t10, new nG(e10));
      }
      function nK(t10) {
        var e10;
        return null === (e10 = nX(t10)) || void 0 === e10 ? void 0 : e10.spanContext();
      }
      var nW = /^([0-9a-f]{32})$/i, nJ = /^[0-9a-f]{16}$/i;
      function nZ(t10) {
        return nW.test(t10) && t10 !== n$;
      }
      function nQ(t10) {
        var e10;
        return nZ(t10.traceId) && (e10 = t10.spanId, nJ.test(e10) && e10 !== nB);
      }
      function n0(t10) {
        return new nG(t10);
      }
      var n1 = nU.getInstance(), n2 = function() {
        function t10() {
        }
        return t10.prototype.startSpan = function(t11, e10, n10) {
          if (void 0 === n10 && (n10 = n1.active()), null == e10 ? void 0 : e10.root)
            return new nG();
          var r10 = n10 && nK(n10);
          return "object" == typeof r10 && "string" == typeof r10.spanId && "string" == typeof r10.traceId && "number" == typeof r10.traceFlags && nQ(r10) ? new nG(r10) : new nG();
        }, t10.prototype.startActiveSpan = function(t11, e10, n10, r10) {
          if (!(arguments.length < 2)) {
            2 == arguments.length ? o2 = e10 : 3 == arguments.length ? (i10 = e10, o2 = n10) : (i10 = e10, s7 = n10, o2 = r10);
            var i10, s7, o2, a2 = null != s7 ? s7 : n1.active(), u2 = this.startSpan(t11, i10, a2), c2 = nz(a2, u2);
            return n1.with(c2, o2, void 0, u2);
          }
        }, t10;
      }(), n4 = new n2(), n5 = function() {
        function t10(t11, e10, n10, r10) {
          this._provider = t11, this.name = e10, this.version = n10, this.options = r10;
        }
        return t10.prototype.startSpan = function(t11, e10, n10) {
          return this._getTracer().startSpan(t11, e10, n10);
        }, t10.prototype.startActiveSpan = function(t11, e10, n10, r10) {
          var i10 = this._getTracer();
          return Reflect.apply(i10.startActiveSpan, i10, arguments);
        }, t10.prototype._getTracer = function() {
          if (this._delegate)
            return this._delegate;
          var t11 = this._provider.getDelegateTracer(this.name, this.version, this.options);
          return t11 ? (this._delegate = t11, this._delegate) : n4;
        }, t10;
      }(), n3 = new (function() {
        function t10() {
        }
        return t10.prototype.getTracer = function(t11, e10, n10) {
          return new n2();
        }, t10;
      }())(), n9 = function() {
        function t10() {
        }
        return t10.prototype.getTracer = function(t11, e10, n10) {
          var r10;
          return null !== (r10 = this.getDelegateTracer(t11, e10, n10)) && void 0 !== r10 ? r10 : new n5(this, t11, e10, n10);
        }, t10.prototype.getDelegate = function() {
          var t11;
          return null !== (t11 = this._delegate) && void 0 !== t11 ? t11 : n3;
        }, t10.prototype.setDelegate = function(t11) {
          this._delegate = t11;
        }, t10.prototype.getDelegateTracer = function(t11, e10, n10) {
          var r10;
          return null === (r10 = this._delegate) || void 0 === r10 ? void 0 : r10.getTracer(t11, e10, n10);
        }, t10;
      }(), n6 = "trace", n8 = function() {
        function t10() {
          this._proxyTracerProvider = new n9(), this.wrapSpanContext = n0, this.isSpanContextValid = nQ, this.deleteSpan = nq, this.getSpan = nX, this.getActiveSpan = nH, this.getSpanContext = nK, this.setSpan = nz, this.setSpanContext = nY;
        }
        return t10.getInstance = function() {
          return this._instance || (this._instance = new t10()), this._instance;
        }, t10.prototype.setGlobalTracerProvider = function(t11) {
          var e10 = nb(n6, this._proxyTracerProvider, nx.instance());
          return e10 && this._proxyTracerProvider.setDelegate(t11), e10;
        }, t10.prototype.getTracerProvider = function() {
          return nO(n6) || this._proxyTracerProvider;
        }, t10.prototype.getTracer = function(t11, e10) {
          return this.getTracerProvider().getTracer(t11, e10);
        }, t10.prototype.disable = function() {
          nA(n6, nx.instance()), this._proxyTracerProvider = new n9();
        }, t10;
      }().getInstance(), n7 = nx.instance();
      (function(t10) {
        t10[t10.INTERNAL = 0] = "INTERNAL", t10[t10.SERVER = 1] = "SERVER", t10[t10.CLIENT = 2] = "CLIENT", t10[t10.PRODUCER = 3] = "PRODUCER", t10[t10.CONSUMER = 4] = "CONSUMER";
      })(no || (no = {})), function(t10) {
        t10[t10.NOT_RECORD = 0] = "NOT_RECORD", t10[t10.RECORD = 1] = "RECORD", t10[t10.RECORD_AND_SAMPLED = 2] = "RECORD_AND_SAMPLED";
      }(na || (na = {}));
      var rt = function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, re = function(t10) {
        var e10 = "function" == typeof Symbol && Symbol.iterator, n10 = e10 && t10[e10], r10 = 0;
        if (n10)
          return n10.call(t10);
        if (t10 && "number" == typeof t10.length)
          return { next: function() {
            return t10 && r10 >= t10.length && (t10 = void 0), { value: t10 && t10[r10++], done: !t10 };
          } };
        throw TypeError(e10 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, rn = function() {
        function t10(t11) {
          this._entries = t11 ? new Map(t11) : /* @__PURE__ */ new Map();
        }
        return t10.prototype.getEntry = function(t11) {
          var e10 = this._entries.get(t11);
          if (e10)
            return Object.assign({}, e10);
        }, t10.prototype.getAllEntries = function() {
          return Array.from(this._entries.entries()).map(function(t11) {
            var e10 = rt(t11, 2);
            return [e10[0], e10[1]];
          });
        }, t10.prototype.setEntry = function(e10, n10) {
          var r10 = new t10(this._entries);
          return r10._entries.set(e10, n10), r10;
        }, t10.prototype.removeEntry = function(e10) {
          var n10 = new t10(this._entries);
          return n10._entries.delete(e10), n10;
        }, t10.prototype.removeEntries = function() {
          for (var e10, n10, r10 = [], i10 = 0; i10 < arguments.length; i10++)
            r10[i10] = arguments[i10];
          var s7 = new t10(this._entries);
          try {
            for (var o2 = re(r10), a2 = o2.next(); !a2.done; a2 = o2.next()) {
              var u2 = a2.value;
              s7._entries.delete(u2);
            }
          } catch (t11) {
            e10 = { error: t11 };
          } finally {
            try {
              a2 && !a2.done && (n10 = o2.return) && n10.call(o2);
            } finally {
              if (e10)
                throw e10.error;
            }
          }
          return s7;
        }, t10.prototype.clear = function() {
          return new t10();
        }, t10;
      }(), rr = Symbol("BaggageEntryMetadata"), ri = nx.instance();
      function rs(t10) {
        return void 0 === t10 && (t10 = {}), new rn(new Map(Object.entries(t10)));
      }
      var ro = function() {
        function t10() {
        }
        return t10.prototype.inject = function(t11, e10) {
        }, t10.prototype.extract = function(t11, e10) {
          return t11;
        }, t10.prototype.fields = function() {
          return [];
        }, t10;
      }(), ra = { get: function(t10, e10) {
        if (null != t10)
          return t10[e10];
      }, keys: function(t10) {
        return null == t10 ? [] : Object.keys(t10);
      } }, ru = { set: function(t10, e10, n10) {
        null != t10 && (t10[e10] = n10);
      } }, rc = nt("OpenTelemetry Baggage Key");
      function rl(t10) {
        return t10.getValue(rc) || void 0;
      }
      function rp() {
        return rl(nU.getInstance().active());
      }
      function rf(t10, e10) {
        return t10.setValue(rc, e10);
      }
      function rd(t10) {
        return t10.deleteValue(rc);
      }
      var rh = "propagation", r_ = new ro(), rg = function() {
        function t10() {
          this.createBaggage = rs, this.getBaggage = rl, this.getActiveBaggage = rp, this.setBaggage = rf, this.deleteBaggage = rd;
        }
        return t10.getInstance = function() {
          return this._instance || (this._instance = new t10()), this._instance;
        }, t10.prototype.setGlobalPropagator = function(t11) {
          return nb(rh, t11, nx.instance());
        }, t10.prototype.inject = function(t11, e10, n10) {
          return void 0 === n10 && (n10 = ru), this._getGlobalPropagator().inject(t11, e10, n10);
        }, t10.prototype.extract = function(t11, e10, n10) {
          return void 0 === n10 && (n10 = ra), this._getGlobalPropagator().extract(t11, e10, n10);
        }, t10.prototype.fields = function() {
          return this._getGlobalPropagator().fields();
        }, t10.prototype.disable = function() {
          nA(rh, nx.instance());
        }, t10.prototype._getGlobalPropagator = function() {
          return nO(rh) || r_;
        }, t10;
      }().getInstance();
      !function(t10) {
        t10[t10.UNSET = 0] = "UNSET", t10[t10.OK = 1] = "OK", t10[t10.ERROR = 2] = "ERROR";
      }(nu || (nu = {}));
      var rm = n(195).Buffer;
      void 0 === globalThis.performance && (globalThis.performance = { timeOrigin: 0, now: () => Date.now() });
      class rv extends eE {
        constructor(t10) {
          tK(t10, "vercel-edge"), t10._metadata = t10._metadata || {}, super({ ...t10, platform: "javascript", runtime: { name: "vercel-edge" }, serverName: t10.serverName || process.env.SENTRY_NAME });
        }
        async flush(t10) {
          let e10 = function(t11) {
            let e11;
            let n10 = t11[0], r10 = 1;
            for (; r10 < t11.length; ) {
              let i10 = t11[r10], s7 = t11[r10 + 1];
              if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
                return;
              "access" === i10 || "optionalAccess" === i10 ? (e11 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t12) => n10.call(e11, ...t12)), e11 = void 0);
            }
            return n10;
          }([this.traceProvider, "optionalAccess", (t11) => t11.activeSpanProcessor]);
          return e10 && await e10.forceFlush(), this.getOptions().sendClientReports && this._flushOutcomes(), super.flush(t10);
        }
      }
      var ry = "exception.type", rE = "exception.message", rS = "http.method", rT = "http.url", rb = "http.status_code", rO = "telemetry.sdk.name", rA = "telemetry.sdk.language", rR = "telemetry.sdk.version", rI = "http.request.method", rL = "http.response.status_code", rP = "url.full", rw = nt("OpenTelemetry SDK Context Key SUPPRESS_TRACING");
      function rC(t10) {
        return t10.setValue(rw, true);
      }
      function rx(t10) {
        return true === t10.getValue(rw);
      }
      var rN = "baggage", rk = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, rM = function() {
        function t10() {
        }
        return t10.prototype.inject = function(t11, e10, n10) {
          var r10 = rg.getBaggage(t11);
          if (!(!r10 || rx(t11))) {
            var i10 = r10.getAllEntries().map(function(t12) {
              var e11 = rk(t12, 2), n11 = e11[0], r11 = e11[1], i11 = encodeURIComponent(n11) + "=" + encodeURIComponent(r11.value);
              return void 0 !== r11.metadata && (i11 += ";" + r11.metadata.toString()), i11;
            }).filter(function(t12) {
              return t12.length <= 4096;
            }).slice(0, 180).reduce(function(t12, e11) {
              var n11 = "" + t12 + ("" !== t12 ? "," : "") + e11;
              return n11.length > 8192 ? t12 : n11;
            }, "");
            i10.length > 0 && n10.set(e10, rN, i10);
          }
        }, t10.prototype.extract = function(t11, e10, n10) {
          var r10 = n10.get(e10, rN), i10 = Array.isArray(r10) ? r10.join(",") : r10;
          if (!i10)
            return t11;
          var s7 = {};
          return 0 === i10.length ? t11 : (i10.split(",").forEach(function(t12) {
            var e11 = function(t13) {
              var e12, n12 = t13.split(";");
              if (!(n12.length <= 0)) {
                var r11 = n12.shift();
                if (r11) {
                  var i11 = r11.indexOf("=");
                  if (!(i11 <= 0)) {
                    var s8, o2 = decodeURIComponent(r11.substring(0, i11).trim()), a2 = decodeURIComponent(r11.substring(i11 + 1).trim());
                    return n12.length > 0 && ("string" != typeof (s8 = n12.join(";")) && (ri.error("Cannot create baggage metadata from unknown type: " + typeof s8), s8 = ""), e12 = { __TYPE__: rr, toString: function() {
                      return s8;
                    } }), { key: o2, value: a2, metadata: e12 };
                  }
                }
              }
            }(t12);
            if (e11) {
              var n11 = { value: e11.value };
              e11.metadata && (n11.metadata = e11.metadata), s7[e11.key] = n11;
            }
          }), 0 === Object.entries(s7).length) ? t11 : rg.setBaggage(t11, rg.createBaggage(s7));
        }, t10.prototype.fields = function() {
          return [rN];
        }, t10;
      }(), rD = globalThis && globalThis.__values || function(t10) {
        var e10 = "function" == typeof Symbol && Symbol.iterator, n10 = e10 && t10[e10], r10 = 0;
        if (n10)
          return n10.call(t10);
        if (t10 && "number" == typeof t10.length)
          return { next: function() {
            return t10 && r10 >= t10.length && (t10 = void 0), { value: t10 && t10[r10++], done: !t10 };
          } };
        throw TypeError(e10 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, rU = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      };
      function rj(t10) {
        var e10, n10, r10 = {};
        if ("object" != typeof t10 || null == t10)
          return r10;
        try {
          for (var i10 = rD(Object.entries(t10)), s7 = i10.next(); !s7.done; s7 = i10.next()) {
            var o2 = rU(s7.value, 2), a2 = o2[0], u2 = o2[1];
            if ("string" != typeof a2 || !(a2.length > 0)) {
              n7.warn("Invalid attribute key: " + a2);
              continue;
            }
            if (!rB(u2)) {
              n7.warn("Invalid attribute value set for key: " + a2);
              continue;
            }
            Array.isArray(u2) ? r10[a2] = u2.slice() : r10[a2] = u2;
          }
        } catch (t11) {
          e10 = { error: t11 };
        } finally {
          try {
            s7 && !s7.done && (n10 = i10.return) && n10.call(i10);
          } finally {
            if (e10)
              throw e10.error;
          }
        }
        return r10;
      }
      function rB(t10) {
        return null == t10 || (Array.isArray(t10) ? function(t11) {
          try {
            for (var e10, n10, r10, i10 = rD(t11), s7 = i10.next(); !s7.done; s7 = i10.next()) {
              var o2 = s7.value;
              if (null != o2) {
                if (!r10) {
                  if (r$(o2)) {
                    r10 = typeof o2;
                    continue;
                  }
                  return false;
                }
                if (typeof o2 === r10)
                  continue;
                return false;
              }
            }
          } catch (t12) {
            e10 = { error: t12 };
          } finally {
            try {
              s7 && !s7.done && (n10 = i10.return) && n10.call(i10);
            } finally {
              if (e10)
                throw e10.error;
            }
          }
          return true;
        }(t10) : r$(t10));
      }
      function r$(t10) {
        switch (typeof t10) {
          case "number":
          case "boolean":
          case "string":
            return true;
        }
        return false;
      }
      var rF = function(t10) {
        n7.error("string" == typeof t10 ? t10 : JSON.stringify(function(t11) {
          for (var e10 = {}, n10 = t11; null !== n10; )
            Object.getOwnPropertyNames(n10).forEach(function(t12) {
              if (!e10[t12]) {
                var r10 = n10[t12];
                r10 && (e10[t12] = String(r10));
              }
            }), n10 = Object.getPrototypeOf(n10);
          return e10;
        }(t10)));
      };
      function rG(t10) {
        try {
          rF(t10);
        } catch (t11) {
        }
      }
      !function(t10) {
        t10.AlwaysOff = "always_off", t10.AlwaysOn = "always_on", t10.ParentBasedAlwaysOff = "parentbased_always_off", t10.ParentBasedAlwaysOn = "parentbased_always_on", t10.ParentBasedTraceIdRatio = "parentbased_traceidratio", t10.TraceIdRatio = "traceidratio";
      }(nc || (nc = {}));
      var rV = ["OTEL_SDK_DISABLED"], rX = ["OTEL_BSP_EXPORT_TIMEOUT", "OTEL_BSP_MAX_EXPORT_BATCH_SIZE", "OTEL_BSP_MAX_QUEUE_SIZE", "OTEL_BSP_SCHEDULE_DELAY", "OTEL_BLRP_EXPORT_TIMEOUT", "OTEL_BLRP_MAX_EXPORT_BATCH_SIZE", "OTEL_BLRP_MAX_QUEUE_SIZE", "OTEL_BLRP_SCHEDULE_DELAY", "OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT", "OTEL_ATTRIBUTE_COUNT_LIMIT", "OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT", "OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT", "OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT", "OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT", "OTEL_SPAN_EVENT_COUNT_LIMIT", "OTEL_SPAN_LINK_COUNT_LIMIT", "OTEL_SPAN_ATTRIBUTE_PER_EVENT_COUNT_LIMIT", "OTEL_SPAN_ATTRIBUTE_PER_LINK_COUNT_LIMIT", "OTEL_EXPORTER_OTLP_TIMEOUT", "OTEL_EXPORTER_OTLP_TRACES_TIMEOUT", "OTEL_EXPORTER_OTLP_METRICS_TIMEOUT", "OTEL_EXPORTER_OTLP_LOGS_TIMEOUT", "OTEL_EXPORTER_JAEGER_AGENT_PORT"], rH = ["OTEL_NO_PATCH_MODULES", "OTEL_PROPAGATORS", "OTEL_SEMCONV_STABILITY_OPT_IN"], rz = 1 / 0, rq = { OTEL_SDK_DISABLED: false, CONTAINER_NAME: "", ECS_CONTAINER_METADATA_URI_V4: "", ECS_CONTAINER_METADATA_URI: "", HOSTNAME: "", KUBERNETES_SERVICE_HOST: "", NAMESPACE: "", OTEL_BSP_EXPORT_TIMEOUT: 3e4, OTEL_BSP_MAX_EXPORT_BATCH_SIZE: 512, OTEL_BSP_MAX_QUEUE_SIZE: 2048, OTEL_BSP_SCHEDULE_DELAY: 5e3, OTEL_BLRP_EXPORT_TIMEOUT: 3e4, OTEL_BLRP_MAX_EXPORT_BATCH_SIZE: 512, OTEL_BLRP_MAX_QUEUE_SIZE: 2048, OTEL_BLRP_SCHEDULE_DELAY: 5e3, OTEL_EXPORTER_JAEGER_AGENT_HOST: "", OTEL_EXPORTER_JAEGER_AGENT_PORT: 6832, OTEL_EXPORTER_JAEGER_ENDPOINT: "", OTEL_EXPORTER_JAEGER_PASSWORD: "", OTEL_EXPORTER_JAEGER_USER: "", OTEL_EXPORTER_OTLP_ENDPOINT: "", OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: "", OTEL_EXPORTER_OTLP_METRICS_ENDPOINT: "", OTEL_EXPORTER_OTLP_LOGS_ENDPOINT: "", OTEL_EXPORTER_OTLP_HEADERS: "", OTEL_EXPORTER_OTLP_TRACES_HEADERS: "", OTEL_EXPORTER_OTLP_METRICS_HEADERS: "", OTEL_EXPORTER_OTLP_LOGS_HEADERS: "", OTEL_EXPORTER_OTLP_TIMEOUT: 1e4, OTEL_EXPORTER_OTLP_TRACES_TIMEOUT: 1e4, OTEL_EXPORTER_OTLP_METRICS_TIMEOUT: 1e4, OTEL_EXPORTER_OTLP_LOGS_TIMEOUT: 1e4, OTEL_EXPORTER_ZIPKIN_ENDPOINT: "http://localhost:9411/api/v2/spans", OTEL_LOG_LEVEL: ni.INFO, OTEL_NO_PATCH_MODULES: [], OTEL_PROPAGATORS: ["tracecontext", "baggage"], OTEL_RESOURCE_ATTRIBUTES: "", OTEL_SERVICE_NAME: "", OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT: rz, OTEL_ATTRIBUTE_COUNT_LIMIT: 128, OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT: rz, OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT: 128, OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT: rz, OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT: 128, OTEL_SPAN_EVENT_COUNT_LIMIT: 128, OTEL_SPAN_LINK_COUNT_LIMIT: 128, OTEL_SPAN_ATTRIBUTE_PER_EVENT_COUNT_LIMIT: 128, OTEL_SPAN_ATTRIBUTE_PER_LINK_COUNT_LIMIT: 128, OTEL_TRACES_EXPORTER: "", OTEL_TRACES_SAMPLER: nc.ParentBasedAlwaysOn, OTEL_TRACES_SAMPLER_ARG: "", OTEL_LOGS_EXPORTER: "", OTEL_EXPORTER_OTLP_INSECURE: "", OTEL_EXPORTER_OTLP_TRACES_INSECURE: "", OTEL_EXPORTER_OTLP_METRICS_INSECURE: "", OTEL_EXPORTER_OTLP_LOGS_INSECURE: "", OTEL_EXPORTER_OTLP_CERTIFICATE: "", OTEL_EXPORTER_OTLP_TRACES_CERTIFICATE: "", OTEL_EXPORTER_OTLP_METRICS_CERTIFICATE: "", OTEL_EXPORTER_OTLP_LOGS_CERTIFICATE: "", OTEL_EXPORTER_OTLP_COMPRESSION: "", OTEL_EXPORTER_OTLP_TRACES_COMPRESSION: "", OTEL_EXPORTER_OTLP_METRICS_COMPRESSION: "", OTEL_EXPORTER_OTLP_LOGS_COMPRESSION: "", OTEL_EXPORTER_OTLP_CLIENT_KEY: "", OTEL_EXPORTER_OTLP_TRACES_CLIENT_KEY: "", OTEL_EXPORTER_OTLP_METRICS_CLIENT_KEY: "", OTEL_EXPORTER_OTLP_LOGS_CLIENT_KEY: "", OTEL_EXPORTER_OTLP_CLIENT_CERTIFICATE: "", OTEL_EXPORTER_OTLP_TRACES_CLIENT_CERTIFICATE: "", OTEL_EXPORTER_OTLP_METRICS_CLIENT_CERTIFICATE: "", OTEL_EXPORTER_OTLP_LOGS_CLIENT_CERTIFICATE: "", OTEL_EXPORTER_OTLP_PROTOCOL: "http/protobuf", OTEL_EXPORTER_OTLP_TRACES_PROTOCOL: "http/protobuf", OTEL_EXPORTER_OTLP_METRICS_PROTOCOL: "http/protobuf", OTEL_EXPORTER_OTLP_LOGS_PROTOCOL: "http/protobuf", OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE: "cumulative", OTEL_SEMCONV_STABILITY_OPT_IN: [] }, rY = { ALL: ni.ALL, VERBOSE: ni.VERBOSE, DEBUG: ni.DEBUG, INFO: ni.INFO, WARN: ni.WARN, ERROR: ni.ERROR, NONE: ni.NONE };
      function rK(t10) {
        var e10 = {};
        for (var n10 in rq)
          if ("OTEL_LOG_LEVEL" === n10)
            !function(t11, e11, n11) {
              var r11 = n11[t11];
              if ("string" == typeof r11) {
                var i10 = rY[r11.toUpperCase()];
                null != i10 && (e11[t11] = i10);
              }
            }(n10, e10, t10);
          else if (rV.indexOf(n10) > -1)
            !function(t11, e11, n11) {
              if (void 0 !== n11[t11]) {
                var r11 = String(n11[t11]);
                e11[t11] = "true" === r11.toLowerCase();
              }
            }(n10, e10, t10);
          else if (rX.indexOf(n10) > -1)
            !function(t11, e11, n11, r11, i10) {
              if (void 0 === r11 && (r11 = -1 / 0), void 0 === i10 && (i10 = 1 / 0), void 0 !== n11[t11]) {
                var s7 = Number(n11[t11]);
                isNaN(s7) || (s7 < r11 ? e11[t11] = r11 : s7 > i10 ? e11[t11] = i10 : e11[t11] = s7);
              }
            }(n10, e10, t10);
          else if (rH.indexOf(n10) > -1)
            !function(t11, e11, n11, r11) {
              void 0 === r11 && (r11 = ",");
              var i10 = n11[t11];
              "string" == typeof i10 && (e11[t11] = i10.split(r11).map(function(t12) {
                return t12.trim();
              }));
            }(n10, e10, t10);
          else {
            var r10 = t10[n10];
            null != r10 && (e10[n10] = String(r10));
          }
        return e10;
      }
      function rW() {
        return Object.assign({}, rq, rK(process.env));
      }
      var rJ = { timeOrigin: 0, now: () => Date.now() }, rZ = ((nl = {})[rO] = "opentelemetry", nl["process.runtime.name"] = "node", nl[rA] = "nodejs", nl[rR] = "1.30.1", nl);
      function rQ(t10) {
        return [Math.trunc(t10 / 1e3), Math.round(t10 % 1e3 * 1e6)];
      }
      function r0() {
        return rJ.timeOrigin;
      }
      function r1(t10) {
        return Array.isArray(t10) && 2 === t10.length && "number" == typeof t10[0] && "number" == typeof t10[1];
      }
      function r2(t10) {
        return r1(t10) || "number" == typeof t10 || t10 instanceof Date;
      }
      function r4(t10, e10) {
        var n10 = [t10[0] + e10[0], t10[1] + e10[1]];
        return n10[1] >= 1e9 && (n10[1] -= 1e9, n10[0] += 1), n10;
      }
      !function(t10) {
        t10[t10.SUCCESS = 0] = "SUCCESS", t10[t10.FAILED = 1] = "FAILED";
      }(np || (np = {}));
      var r5 = globalThis && globalThis.__values || function(t10) {
        var e10 = "function" == typeof Symbol && Symbol.iterator, n10 = e10 && t10[e10], r10 = 0;
        if (n10)
          return n10.call(t10);
        if (t10 && "number" == typeof t10.length)
          return { next: function() {
            return t10 && r10 >= t10.length && (t10 = void 0), { value: t10 && t10[r10++], done: !t10 };
          } };
        throw TypeError(e10 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, r3 = function() {
        function t10(t11) {
          var e10;
          void 0 === t11 && (t11 = {}), this._propagators = null !== (e10 = t11.propagators) && void 0 !== e10 ? e10 : [], this._fields = Array.from(new Set(this._propagators.map(function(t12) {
            return "function" == typeof t12.fields ? t12.fields() : [];
          }).reduce(function(t12, e11) {
            return t12.concat(e11);
          }, [])));
        }
        return t10.prototype.inject = function(t11, e10, n10) {
          var r10, i10;
          try {
            for (var s7 = r5(this._propagators), o2 = s7.next(); !o2.done; o2 = s7.next()) {
              var a2 = o2.value;
              try {
                a2.inject(t11, e10, n10);
              } catch (t12) {
                n7.warn("Failed to inject with " + a2.constructor.name + ". Err: " + t12.message);
              }
            }
          } catch (t12) {
            r10 = { error: t12 };
          } finally {
            try {
              o2 && !o2.done && (i10 = s7.return) && i10.call(s7);
            } finally {
              if (r10)
                throw r10.error;
            }
          }
        }, t10.prototype.extract = function(t11, e10, n10) {
          return this._propagators.reduce(function(t12, r10) {
            try {
              return r10.extract(t12, e10, n10);
            } catch (t13) {
              n7.warn("Failed to extract with " + r10.constructor.name + ". Err: " + t13.message);
            }
            return t12;
          }, t11);
        }, t10.prototype.fields = function() {
          return this._fields.slice();
        }, t10;
      }(), r9 = "[_0-9a-z-*/]", r6 = RegExp("^(?:[a-z]" + r9 + "{0,255}|" + ("[a-z0-9]" + r9) + "{0,240}@[a-z]" + r9 + "{0,13})$"), r8 = /^[ -~]{0,255}[!-~]$/, r7 = /,|=/, it = function() {
        function t10(t11) {
          this._internalState = /* @__PURE__ */ new Map(), t11 && this._parse(t11);
        }
        return t10.prototype.set = function(t11, e10) {
          var n10 = this._clone();
          return n10._internalState.has(t11) && n10._internalState.delete(t11), n10._internalState.set(t11, e10), n10;
        }, t10.prototype.unset = function(t11) {
          var e10 = this._clone();
          return e10._internalState.delete(t11), e10;
        }, t10.prototype.get = function(t11) {
          return this._internalState.get(t11);
        }, t10.prototype.serialize = function() {
          var t11 = this;
          return this._keys().reduce(function(e10, n10) {
            return e10.push(n10 + "=" + t11.get(n10)), e10;
          }, []).join(",");
        }, t10.prototype._parse = function(t11) {
          !(t11.length > 512) && (this._internalState = t11.split(",").reverse().reduce(function(t12, e10) {
            var n10 = e10.trim(), r10 = n10.indexOf("=");
            if (-1 !== r10) {
              var i10 = n10.slice(0, r10), s7 = n10.slice(r10 + 1, e10.length);
              r6.test(i10) && r8.test(s7) && !r7.test(s7) && t12.set(i10, s7);
            }
            return t12;
          }, /* @__PURE__ */ new Map()), this._internalState.size > 32 && (this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, 32))));
        }, t10.prototype._keys = function() {
          return Array.from(this._internalState.keys()).reverse();
        }, t10.prototype._clone = function() {
          var e10 = new t10();
          return e10._internalState = new Map(this._internalState), e10;
        }, t10;
      }(), ie = "traceparent", ir = "tracestate", ii = RegExp("^\\s?((?!ff)[\\da-f]{2})-((?![0]{32})[\\da-f]{32})-((?![0]{16})[\\da-f]{16})-([\\da-f]{2})(-.*)?\\s?$"), is = function() {
        function t10() {
        }
        return t10.prototype.inject = function(t11, e10, n10) {
          var r10 = n8.getSpanContext(t11);
          if (!(!r10 || rx(t11)) && nQ(r10)) {
            var i10 = "00-" + r10.traceId + "-" + r10.spanId + "-0" + Number(r10.traceFlags || ns.NONE).toString(16);
            n10.set(e10, ie, i10), r10.traceState && n10.set(e10, ir, r10.traceState.serialize());
          }
        }, t10.prototype.extract = function(t11, e10, n10) {
          var r10, i10 = n10.get(e10, ie);
          if (!i10)
            return t11;
          var s7 = Array.isArray(i10) ? i10[0] : i10;
          if ("string" != typeof s7)
            return t11;
          var o2 = (r10 = ii.exec(s7)) && ("00" !== r10[1] || !r10[5]) ? { traceId: r10[2], spanId: r10[3], traceFlags: parseInt(r10[4], 16) } : null;
          if (!o2)
            return t11;
          o2.isRemote = true;
          var a2 = n10.get(e10, ir);
          if (a2) {
            var u2 = Array.isArray(a2) ? a2.join(",") : a2;
            o2.traceState = new it("string" == typeof u2 ? u2 : void 0);
          }
          return n8.setSpanContext(t11, o2);
        }, t10.prototype.fields = function() {
          return [ie, ir];
        }, t10;
      }(), io = Function.prototype.toString, ia = io.call(Object), iu = (ne = Object.getPrototypeOf, nn = Object, function(t10) {
        return ne(nn(t10));
      }), ic = Object.prototype, il = ic.hasOwnProperty, ip = Symbol ? Symbol.toStringTag : void 0, id = ic.toString;
      function ih(t10) {
        if (!(null != t10 && "object" == typeof t10) || "[object Object]" !== (null == t10 ? void 0 === t10 ? "[object Undefined]" : "[object Null]" : ip && ip in Object(t10) ? function(t11) {
          var e11 = il.call(t11, ip), n11 = t11[ip], r10 = false;
          try {
            t11[ip] = void 0, r10 = true;
          } catch (t12) {
          }
          var i10 = id.call(t11);
          return r10 && (e11 ? t11[ip] = n11 : delete t11[ip]), i10;
        }(t10) : id.call(t10)))
          return false;
        var e10 = iu(t10);
        if (null === e10)
          return true;
        var n10 = il.call(e10, "constructor") && e10.constructor;
        return "function" == typeof n10 && n10 instanceof n10 && io.call(n10) === ia;
      }
      function i_(t10) {
        return im(t10) ? t10.slice() : t10;
      }
      function ig(t10, e10, n10) {
        for (var r10 = n10.get(t10[e10]) || [], i10 = 0, s7 = r10.length; i10 < s7; i10++) {
          var o2 = r10[i10];
          if (o2.key === e10 && o2.obj === t10)
            return true;
        }
        return false;
      }
      function im(t10) {
        return Array.isArray(t10);
      }
      function iv(t10) {
        return "function" == typeof t10;
      }
      function iy(t10) {
        return !iE(t10) && !im(t10) && !iv(t10) && "object" == typeof t10;
      }
      function iE(t10) {
        return "string" == typeof t10 || "number" == typeof t10 || "boolean" == typeof t10 || void 0 === t10 || t10 instanceof Date || t10 instanceof RegExp || null === t10;
      }
      var iS = function() {
        function t10() {
          var t11 = this;
          this._promise = new Promise(function(e10, n10) {
            t11._resolve = e10, t11._reject = n10;
          });
        }
        return Object.defineProperty(t10.prototype, "promise", { get: function() {
          return this._promise;
        }, enumerable: false, configurable: true }), t10.prototype.resolve = function(t11) {
          this._resolve(t11);
        }, t10.prototype.reject = function(t11) {
          this._reject(t11);
        }, t10;
      }(), iT = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, ib = globalThis && globalThis.__spreadArray || function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, iO = function() {
        function t10(t11, e10) {
          this._callback = t11, this._that = e10, this._isCalled = false, this._deferred = new iS();
        }
        return Object.defineProperty(t10.prototype, "isCalled", { get: function() {
          return this._isCalled;
        }, enumerable: false, configurable: true }), Object.defineProperty(t10.prototype, "promise", { get: function() {
          return this._deferred.promise;
        }, enumerable: false, configurable: true }), t10.prototype.call = function() {
          for (var t11, e10 = this, n10 = [], r10 = 0; r10 < arguments.length; r10++)
            n10[r10] = arguments[r10];
          if (!this._isCalled) {
            this._isCalled = true;
            try {
              Promise.resolve((t11 = this._callback).call.apply(t11, ib([this._that], iT(n10), false))).then(function(t12) {
                return e10._deferred.resolve(t12);
              }, function(t12) {
                return e10._deferred.reject(t12);
              });
            } catch (t12) {
              this._deferred.reject(t12);
            }
          }
          return this._deferred.promise;
        }, t10;
      }(), iA = globalThis && globalThis.__assign || function() {
        return (iA = Object.assign || function(t10) {
          for (var e10, n10 = 1, r10 = arguments.length; n10 < r10; n10++)
            for (var i10 in e10 = arguments[n10])
              Object.prototype.hasOwnProperty.call(e10, i10) && (t10[i10] = e10[i10]);
          return t10;
        }).apply(this, arguments);
      }, iR = globalThis && globalThis.__awaiter || function(t10, e10, n10, r10) {
        return new (n10 || (n10 = Promise))(function(i10, s7) {
          function o2(t11) {
            try {
              u2(r10.next(t11));
            } catch (t12) {
              s7(t12);
            }
          }
          function a2(t11) {
            try {
              u2(r10.throw(t11));
            } catch (t12) {
              s7(t12);
            }
          }
          function u2(t11) {
            var e11;
            t11.done ? i10(t11.value) : ((e11 = t11.value) instanceof n10 ? e11 : new n10(function(t12) {
              t12(e11);
            })).then(o2, a2);
          }
          u2((r10 = r10.apply(t10, e10 || [])).next());
        });
      }, iI = globalThis && globalThis.__generator || function(t10, e10) {
        var n10, r10, i10, s7, o2 = { label: 0, sent: function() {
          if (1 & i10[0])
            throw i10[1];
          return i10[1];
        }, trys: [], ops: [] };
        return s7 = { next: a2(0), throw: a2(1), return: a2(2) }, "function" == typeof Symbol && (s7[Symbol.iterator] = function() {
          return this;
        }), s7;
        function a2(s8) {
          return function(a3) {
            return function(s10) {
              if (n10)
                throw TypeError("Generator is already executing.");
              for (; o2; )
                try {
                  if (n10 = 1, r10 && (i10 = 2 & s10[0] ? r10.return : s10[0] ? r10.throw || ((i10 = r10.return) && i10.call(r10), 0) : r10.next) && !(i10 = i10.call(r10, s10[1])).done)
                    return i10;
                  switch (r10 = 0, i10 && (s10 = [2 & s10[0], i10.value]), s10[0]) {
                    case 0:
                    case 1:
                      i10 = s10;
                      break;
                    case 4:
                      return o2.label++, { value: s10[1], done: false };
                    case 5:
                      o2.label++, r10 = s10[1], s10 = [0];
                      continue;
                    case 7:
                      s10 = o2.ops.pop(), o2.trys.pop();
                      continue;
                    default:
                      if (!(i10 = (i10 = o2.trys).length > 0 && i10[i10.length - 1]) && (6 === s10[0] || 2 === s10[0])) {
                        o2 = 0;
                        continue;
                      }
                      if (3 === s10[0] && (!i10 || s10[1] > i10[0] && s10[1] < i10[3])) {
                        o2.label = s10[1];
                        break;
                      }
                      if (6 === s10[0] && o2.label < i10[1]) {
                        o2.label = i10[1], i10 = s10;
                        break;
                      }
                      if (i10 && o2.label < i10[2]) {
                        o2.label = i10[2], o2.ops.push(s10);
                        break;
                      }
                      i10[2] && o2.ops.pop(), o2.trys.pop();
                      continue;
                  }
                  s10 = e10.call(t10, o2);
                } catch (t11) {
                  s10 = [6, t11], r10 = 0;
                } finally {
                  n10 = i10 = 0;
                }
              if (5 & s10[0])
                throw s10[1];
              return { value: s10[0] ? s10[1] : void 0, done: true };
            }([s8, a3]);
          };
        }
      }, iL = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, iP = function() {
        function t10(t11, e10) {
          var n10, r10 = this;
          this._attributes = t11, this.asyncAttributesPending = null != e10, this._syncAttributes = null !== (n10 = this._attributes) && void 0 !== n10 ? n10 : {}, this._asyncAttributesPromise = null == e10 ? void 0 : e10.then(function(t12) {
            return r10._attributes = Object.assign({}, r10._attributes, t12), r10.asyncAttributesPending = false, t12;
          }, function(t12) {
            return n7.debug("a resource's async attributes promise rejected: %s", t12), r10.asyncAttributesPending = false, {};
          });
        }
        return t10.empty = function() {
          return t10.EMPTY;
        }, t10.default = function() {
          var e10;
          return new t10(((e10 = {})["service.name"] = "unknown_service:", e10[rA] = rZ[rA], e10[rO] = rZ[rO], e10[rR] = rZ[rR], e10));
        }, Object.defineProperty(t10.prototype, "attributes", { get: function() {
          var t11;
          return this.asyncAttributesPending && n7.error("Accessing resource attributes before async attributes settled"), null !== (t11 = this._attributes) && void 0 !== t11 ? t11 : {};
        }, enumerable: false, configurable: true }), t10.prototype.waitForAsyncAttributes = function() {
          return iR(this, void 0, void 0, function() {
            return iI(this, function(t11) {
              switch (t11.label) {
                case 0:
                  if (!this.asyncAttributesPending)
                    return [3, 2];
                  return [4, this._asyncAttributesPromise];
                case 1:
                  t11.sent(), t11.label = 2;
                case 2:
                  return [2];
              }
            });
          });
        }, t10.prototype.merge = function(e10) {
          var n10, r10 = this;
          if (!e10)
            return this;
          var i10 = iA(iA({}, this._syncAttributes), null !== (n10 = e10._syncAttributes) && void 0 !== n10 ? n10 : e10.attributes);
          return this._asyncAttributesPromise || e10._asyncAttributesPromise ? new t10(i10, Promise.all([this._asyncAttributesPromise, e10._asyncAttributesPromise]).then(function(t11) {
            var n11, i11 = iL(t11, 2), s7 = i11[0], o2 = i11[1];
            return iA(iA(iA(iA({}, r10._syncAttributes), s7), null !== (n11 = e10._syncAttributes) && void 0 !== n11 ? n11 : e10.attributes), o2);
          })) : new t10(i10);
        }, t10.EMPTY = new t10({}), t10;
      }(), iw = globalThis && globalThis.__assign || function() {
        return (iw = Object.assign || function(t10) {
          for (var e10, n10 = 1, r10 = arguments.length; n10 < r10; n10++)
            for (var i10 in e10 = arguments[n10])
              Object.prototype.hasOwnProperty.call(e10, i10) && (t10[i10] = e10[i10]);
          return t10;
        }).apply(this, arguments);
      }, iC = globalThis && globalThis.__values || function(t10) {
        var e10 = "function" == typeof Symbol && Symbol.iterator, n10 = e10 && t10[e10], r10 = 0;
        if (n10)
          return n10.call(t10);
        if (t10 && "number" == typeof t10.length)
          return { next: function() {
            return t10 && r10 >= t10.length && (t10 = void 0), { value: t10 && t10[r10++], done: !t10 };
          } };
        throw TypeError(e10 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, ix = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, iN = globalThis && globalThis.__spreadArray || function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      }, ik = function() {
        function t10(t11, e10, n10, r10, i10, s7, o2, a2, u2, c2) {
          void 0 === o2 && (o2 = []), this.attributes = {}, this.links = [], this.events = [], this._droppedAttributesCount = 0, this._droppedEventsCount = 0, this._droppedLinksCount = 0, this.status = { code: nu.UNSET }, this.endTime = [0, 0], this._ended = false, this._duration = [-1, -1], this.name = n10, this._spanContext = r10, this.parentSpanId = s7, this.kind = i10, this.links = o2;
          var l2 = Date.now();
          this._performanceStartTime = rJ.now(), this._performanceOffset = l2 - (this._performanceStartTime + r0()), this._startTimeProvided = null != a2, this.startTime = this._getTime(null != a2 ? a2 : l2), this.resource = t11.resource, this.instrumentationLibrary = t11.instrumentationLibrary, this._spanLimits = t11.getSpanLimits(), this._attributeValueLengthLimit = this._spanLimits.attributeValueLengthLimit || 0, null != c2 && this.setAttributes(c2), this._spanProcessor = t11.getActiveSpanProcessor(), this._spanProcessor.onStart(this, e10);
        }
        return t10.prototype.spanContext = function() {
          return this._spanContext;
        }, t10.prototype.setAttribute = function(t11, e10) {
          return null == e10 || this._isSpanEnded() || (0 === t11.length ? n7.warn("Invalid attribute key: " + t11) : rB(e10) ? Object.keys(this.attributes).length >= this._spanLimits.attributeCountLimit && !Object.prototype.hasOwnProperty.call(this.attributes, t11) ? this._droppedAttributesCount++ : this.attributes[t11] = this._truncateToSize(e10) : n7.warn("Invalid attribute value set for key: " + t11)), this;
        }, t10.prototype.setAttributes = function(t11) {
          var e10, n10;
          try {
            for (var r10 = iC(Object.entries(t11)), i10 = r10.next(); !i10.done; i10 = r10.next()) {
              var s7 = ix(i10.value, 2), o2 = s7[0], a2 = s7[1];
              this.setAttribute(o2, a2);
            }
          } catch (t12) {
            e10 = { error: t12 };
          } finally {
            try {
              i10 && !i10.done && (n10 = r10.return) && n10.call(r10);
            } finally {
              if (e10)
                throw e10.error;
            }
          }
          return this;
        }, t10.prototype.addEvent = function(t11, e10, n10) {
          if (this._isSpanEnded())
            return this;
          if (0 === this._spanLimits.eventCountLimit)
            return n7.warn("No events allowed."), this._droppedEventsCount++, this;
          this.events.length >= this._spanLimits.eventCountLimit && (0 === this._droppedEventsCount && n7.debug("Dropping extra events."), this.events.shift(), this._droppedEventsCount++), r2(e10) && (r2(n10) || (n10 = e10), e10 = void 0);
          var r10 = rj(e10);
          return this.events.push({ name: t11, attributes: r10, time: this._getTime(n10), droppedAttributesCount: 0 }), this;
        }, t10.prototype.addLink = function(t11) {
          return this.links.push(t11), this;
        }, t10.prototype.addLinks = function(t11) {
          var e10;
          return (e10 = this.links).push.apply(e10, iN([], ix(t11), false)), this;
        }, t10.prototype.setStatus = function(t11) {
          return this._isSpanEnded() || (this.status = iw({}, t11), null != this.status.message && "string" != typeof t11.message && (n7.warn("Dropping invalid status.message of type '" + typeof t11.message + "', expected 'string'"), delete this.status.message)), this;
        }, t10.prototype.updateName = function(t11) {
          return this._isSpanEnded() || (this.name = t11), this;
        }, t10.prototype.end = function(t11) {
          var e10, n10, r10, i10;
          if (this._isSpanEnded()) {
            n7.error(this.name + " " + this._spanContext.traceId + "-" + this._spanContext.spanId + " - You can only call end() on a span once.");
            return;
          }
          this._ended = true, this.endTime = this._getTime(t11), this._duration = (e10 = this.startTime, r10 = (n10 = this.endTime)[0] - e10[0], (i10 = n10[1] - e10[1]) < 0 && (r10 -= 1, i10 += 1e9), [r10, i10]), this._duration[0] < 0 && (n7.warn("Inconsistent start and end time, startTime > endTime. Setting span duration to 0ms.", this.startTime, this.endTime), this.endTime = this.startTime.slice(), this._duration = [0, 0]), this._droppedEventsCount > 0 && n7.warn("Dropped " + this._droppedEventsCount + " events because eventCountLimit reached"), this._spanProcessor.onEnd(this);
        }, t10.prototype._getTime = function(t11) {
          if ("number" == typeof t11 && t11 <= rJ.now()) {
            var e10;
            return e10 = t11 + this._performanceOffset, r4(rQ(r0()), rQ("number" == typeof e10 ? e10 : rJ.now()));
          }
          if ("number" == typeof t11)
            return rQ(t11);
          if (t11 instanceof Date)
            return rQ(t11.getTime());
          if (r1(t11))
            return t11;
          if (this._startTimeProvided)
            return rQ(Date.now());
          var n10 = rJ.now() - this._performanceStartTime;
          return r4(this.startTime, rQ(n10));
        }, t10.prototype.isRecording = function() {
          return false === this._ended;
        }, t10.prototype.recordException = function(t11, e10) {
          var n10 = {};
          "string" == typeof t11 ? n10[rE] = t11 : t11 && (t11.code ? n10[ry] = t11.code.toString() : t11.name && (n10[ry] = t11.name), t11.message && (n10[rE] = t11.message), t11.stack && (n10["exception.stacktrace"] = t11.stack)), n10[ry] || n10[rE] ? this.addEvent("exception", n10, e10) : n7.warn("Failed to record an exception " + t11);
        }, Object.defineProperty(t10.prototype, "duration", { get: function() {
          return this._duration;
        }, enumerable: false, configurable: true }), Object.defineProperty(t10.prototype, "ended", { get: function() {
          return this._ended;
        }, enumerable: false, configurable: true }), Object.defineProperty(t10.prototype, "droppedAttributesCount", { get: function() {
          return this._droppedAttributesCount;
        }, enumerable: false, configurable: true }), Object.defineProperty(t10.prototype, "droppedEventsCount", { get: function() {
          return this._droppedEventsCount;
        }, enumerable: false, configurable: true }), Object.defineProperty(t10.prototype, "droppedLinksCount", { get: function() {
          return this._droppedLinksCount;
        }, enumerable: false, configurable: true }), t10.prototype._isSpanEnded = function() {
          return this._ended && n7.warn("Can not execute the operation on ended Span {traceId: " + this._spanContext.traceId + ", spanId: " + this._spanContext.spanId + "}"), this._ended;
        }, t10.prototype._truncateToLimitUtil = function(t11, e10) {
          return t11.length <= e10 ? t11 : t11.substring(0, e10);
        }, t10.prototype._truncateToSize = function(t11) {
          var e10 = this, n10 = this._attributeValueLengthLimit;
          return n10 <= 0 ? (n7.warn("Attribute value limit must be positive, got " + n10), t11) : "string" == typeof t11 ? this._truncateToLimitUtil(t11, n10) : Array.isArray(t11) ? t11.map(function(t12) {
            return "string" == typeof t12 ? e10._truncateToLimitUtil(t12, n10) : t12;
          }) : t11;
        }, t10;
      }();
      !function(t10) {
        t10[t10.NOT_RECORD = 0] = "NOT_RECORD", t10[t10.RECORD = 1] = "RECORD", t10[t10.RECORD_AND_SAMPLED = 2] = "RECORD_AND_SAMPLED";
      }(nf || (nf = {}));
      var iM = function() {
        function t10() {
        }
        return t10.prototype.shouldSample = function() {
          return { decision: nf.NOT_RECORD };
        }, t10.prototype.toString = function() {
          return "AlwaysOffSampler";
        }, t10;
      }(), iD = function() {
        function t10() {
        }
        return t10.prototype.shouldSample = function() {
          return { decision: nf.RECORD_AND_SAMPLED };
        }, t10.prototype.toString = function() {
          return "AlwaysOnSampler";
        }, t10;
      }(), iU = function() {
        function t10(t11) {
          var e10, n10, r10, i10;
          this._root = t11.root, this._root || (rG(Error("ParentBasedSampler must have a root sampler configured")), this._root = new iD()), this._remoteParentSampled = null !== (e10 = t11.remoteParentSampled) && void 0 !== e10 ? e10 : new iD(), this._remoteParentNotSampled = null !== (n10 = t11.remoteParentNotSampled) && void 0 !== n10 ? n10 : new iM(), this._localParentSampled = null !== (r10 = t11.localParentSampled) && void 0 !== r10 ? r10 : new iD(), this._localParentNotSampled = null !== (i10 = t11.localParentNotSampled) && void 0 !== i10 ? i10 : new iM();
        }
        return t10.prototype.shouldSample = function(t11, e10, n10, r10, i10, s7) {
          var o2 = n8.getSpanContext(t11);
          return o2 && nQ(o2) ? o2.isRemote ? o2.traceFlags & ns.SAMPLED ? this._remoteParentSampled.shouldSample(t11, e10, n10, r10, i10, s7) : this._remoteParentNotSampled.shouldSample(t11, e10, n10, r10, i10, s7) : o2.traceFlags & ns.SAMPLED ? this._localParentSampled.shouldSample(t11, e10, n10, r10, i10, s7) : this._localParentNotSampled.shouldSample(t11, e10, n10, r10, i10, s7) : this._root.shouldSample(t11, e10, n10, r10, i10, s7);
        }, t10.prototype.toString = function() {
          return "ParentBased{root=" + this._root.toString() + ", remoteParentSampled=" + this._remoteParentSampled.toString() + ", remoteParentNotSampled=" + this._remoteParentNotSampled.toString() + ", localParentSampled=" + this._localParentSampled.toString() + ", localParentNotSampled=" + this._localParentNotSampled.toString() + "}";
        }, t10;
      }(), ij = function() {
        function t10(t11) {
          void 0 === t11 && (t11 = 0), this._ratio = t11, this._ratio = this._normalize(t11), this._upperBound = Math.floor(4294967295 * this._ratio);
        }
        return t10.prototype.shouldSample = function(t11, e10) {
          return { decision: nZ(e10) && this._accumulate(e10) < this._upperBound ? nf.RECORD_AND_SAMPLED : nf.NOT_RECORD };
        }, t10.prototype.toString = function() {
          return "TraceIdRatioBased{" + this._ratio + "}";
        }, t10.prototype._normalize = function(t11) {
          return "number" != typeof t11 || isNaN(t11) ? 0 : t11 >= 1 ? 1 : t11 <= 0 ? 0 : t11;
        }, t10.prototype._accumulate = function(t11) {
          for (var e10 = 0, n10 = 0; n10 < t11.length / 8; n10++) {
            var r10 = 8 * n10;
            e10 = (e10 ^ parseInt(t11.slice(r10, r10 + 8), 16)) >>> 0;
          }
          return e10;
        }, t10;
      }(), iB = nc.AlwaysOn;
      function i$() {
        var t10 = rW();
        return { sampler: iF(t10), forceFlushTimeoutMillis: 3e4, generalLimits: { attributeValueLengthLimit: t10.OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT, attributeCountLimit: t10.OTEL_ATTRIBUTE_COUNT_LIMIT }, spanLimits: { attributeValueLengthLimit: t10.OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT, attributeCountLimit: t10.OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT, linkCountLimit: t10.OTEL_SPAN_LINK_COUNT_LIMIT, eventCountLimit: t10.OTEL_SPAN_EVENT_COUNT_LIMIT, attributePerEventCountLimit: t10.OTEL_SPAN_ATTRIBUTE_PER_EVENT_COUNT_LIMIT, attributePerLinkCountLimit: t10.OTEL_SPAN_ATTRIBUTE_PER_LINK_COUNT_LIMIT }, mergeResourceWithDefaults: true };
      }
      function iF(t10) {
        switch (void 0 === t10 && (t10 = rW()), t10.OTEL_TRACES_SAMPLER) {
          case nc.AlwaysOn:
            return new iD();
          case nc.AlwaysOff:
            return new iM();
          case nc.ParentBasedAlwaysOn:
            return new iU({ root: new iD() });
          case nc.ParentBasedAlwaysOff:
            return new iU({ root: new iM() });
          case nc.TraceIdRatio:
            return new ij(iG(t10));
          case nc.ParentBasedTraceIdRatio:
            return new iU({ root: new ij(iG(t10)) });
          default:
            return n7.error('OTEL_TRACES_SAMPLER value "' + t10.OTEL_TRACES_SAMPLER + " invalid, defaulting to " + iB + '".'), new iD();
        }
      }
      function iG(t10) {
        if (void 0 === t10.OTEL_TRACES_SAMPLER_ARG || "" === t10.OTEL_TRACES_SAMPLER_ARG)
          return n7.error("OTEL_TRACES_SAMPLER_ARG is blank, defaulting to 1."), 1;
        var e10 = Number(t10.OTEL_TRACES_SAMPLER_ARG);
        return isNaN(e10) ? (n7.error("OTEL_TRACES_SAMPLER_ARG=" + t10.OTEL_TRACES_SAMPLER_ARG + " was given, but it is invalid, defaulting to 1."), 1) : e10 < 0 || e10 > 1 ? (n7.error("OTEL_TRACES_SAMPLER_ARG=" + t10.OTEL_TRACES_SAMPLER_ARG + " was given, but it is out of range ([0..1]), defaulting to 1."), 1) : e10;
      }
      var iV = function() {
        function t10(t11, e10) {
          this._exporter = t11, this._isExporting = false, this._finishedSpans = [], this._droppedSpansCount = 0;
          var n10 = rW();
          this._maxExportBatchSize = "number" == typeof (null == e10 ? void 0 : e10.maxExportBatchSize) ? e10.maxExportBatchSize : n10.OTEL_BSP_MAX_EXPORT_BATCH_SIZE, this._maxQueueSize = "number" == typeof (null == e10 ? void 0 : e10.maxQueueSize) ? e10.maxQueueSize : n10.OTEL_BSP_MAX_QUEUE_SIZE, this._scheduledDelayMillis = "number" == typeof (null == e10 ? void 0 : e10.scheduledDelayMillis) ? e10.scheduledDelayMillis : n10.OTEL_BSP_SCHEDULE_DELAY, this._exportTimeoutMillis = "number" == typeof (null == e10 ? void 0 : e10.exportTimeoutMillis) ? e10.exportTimeoutMillis : n10.OTEL_BSP_EXPORT_TIMEOUT, this._shutdownOnce = new iO(this._shutdown, this), this._maxExportBatchSize > this._maxQueueSize && (n7.warn("BatchSpanProcessor: maxExportBatchSize must be smaller or equal to maxQueueSize, setting maxExportBatchSize to match maxQueueSize"), this._maxExportBatchSize = this._maxQueueSize);
        }
        return t10.prototype.forceFlush = function() {
          return this._shutdownOnce.isCalled ? this._shutdownOnce.promise : this._flushAll();
        }, t10.prototype.onStart = function(t11, e10) {
        }, t10.prototype.onEnd = function(t11) {
          this._shutdownOnce.isCalled || (t11.spanContext().traceFlags & ns.SAMPLED) == 0 || this._addToBuffer(t11);
        }, t10.prototype.shutdown = function() {
          return this._shutdownOnce.call();
        }, t10.prototype._shutdown = function() {
          var t11 = this;
          return Promise.resolve().then(function() {
            return t11.onShutdown();
          }).then(function() {
            return t11._flushAll();
          }).then(function() {
            return t11._exporter.shutdown();
          });
        }, t10.prototype._addToBuffer = function(t11) {
          if (this._finishedSpans.length >= this._maxQueueSize) {
            0 === this._droppedSpansCount && n7.debug("maxQueueSize reached, dropping spans"), this._droppedSpansCount++;
            return;
          }
          this._droppedSpansCount > 0 && (n7.warn("Dropped " + this._droppedSpansCount + " spans because maxQueueSize reached"), this._droppedSpansCount = 0), this._finishedSpans.push(t11), this._maybeStartTimer();
        }, t10.prototype._flushAll = function() {
          var t11 = this;
          return new Promise(function(e10, n10) {
            for (var r10 = [], i10 = Math.ceil(t11._finishedSpans.length / t11._maxExportBatchSize), s7 = 0; s7 < i10; s7++)
              r10.push(t11._flushOneBatch());
            Promise.all(r10).then(function() {
              e10();
            }).catch(n10);
          });
        }, t10.prototype._flushOneBatch = function() {
          var t11 = this;
          return (this._clearTimer(), 0 === this._finishedSpans.length) ? Promise.resolve() : new Promise(function(e10, n10) {
            var r10 = setTimeout(function() {
              n10(Error("Timeout"));
            }, t11._exportTimeoutMillis);
            nj.with(rC(nj.active()), function() {
              t11._finishedSpans.length <= t11._maxExportBatchSize ? (i10 = t11._finishedSpans, t11._finishedSpans = []) : i10 = t11._finishedSpans.splice(0, t11._maxExportBatchSize);
              for (var i10, s7 = function() {
                return t11._exporter.export(i10, function(t12) {
                  var i11;
                  clearTimeout(r10), t12.code === np.SUCCESS ? e10() : n10(null !== (i11 = t12.error) && void 0 !== i11 ? i11 : Error("BatchSpanProcessor: span export failed"));
                });
              }, o2 = null, a2 = 0, u2 = i10.length; a2 < u2; a2++) {
                var c2 = i10[a2];
                c2.resource.asyncAttributesPending && c2.resource.waitForAsyncAttributes && (null != o2 || (o2 = []), o2.push(c2.resource.waitForAsyncAttributes()));
              }
              null === o2 ? s7() : Promise.all(o2).then(s7, function(t12) {
                rG(t12), n10(t12);
              });
            });
          });
        }, t10.prototype._maybeStartTimer = function() {
          var t11 = this;
          if (!this._isExporting) {
            var e10 = function() {
              t11._isExporting = true, t11._flushOneBatch().finally(function() {
                t11._isExporting = false, t11._finishedSpans.length > 0 && (t11._clearTimer(), t11._maybeStartTimer());
              }).catch(function(e11) {
                t11._isExporting = false, rG(e11);
              });
            };
            if (this._finishedSpans.length >= this._maxExportBatchSize)
              return e10();
            void 0 === this._timer && (this._timer = setTimeout(function() {
              return e10();
            }, this._scheduledDelayMillis), function(t12) {
              t12.unref();
            }(this._timer));
          }
        }, t10.prototype._clearTimer = function() {
          void 0 !== this._timer && (clearTimeout(this._timer), this._timer = void 0);
        }, t10;
      }(), iX = globalThis && globalThis.__extends || function() {
        var t10 = function(e10, n10) {
          return (t10 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(t11, e11) {
            t11.__proto__ = e11;
          } || function(t11, e11) {
            for (var n11 in e11)
              Object.prototype.hasOwnProperty.call(e11, n11) && (t11[n11] = e11[n11]);
          })(e10, n10);
        };
        return function(e10, n10) {
          if ("function" != typeof n10 && null !== n10)
            throw TypeError("Class extends value " + String(n10) + " is not a constructor or null");
          function r10() {
            this.constructor = e10;
          }
          t10(e10, n10), e10.prototype = null === n10 ? Object.create(n10) : (r10.prototype = n10.prototype, new r10());
        };
      }(), iH = function(t10) {
        function e10() {
          return null !== t10 && t10.apply(this, arguments) || this;
        }
        return iX(e10, t10), e10.prototype.onShutdown = function() {
        }, e10;
      }(iV), iz = function() {
        this.generateTraceId = iY(16), this.generateSpanId = iY(8);
      }, iq = rm.allocUnsafe(16);
      function iY(t10) {
        return function() {
          for (var e10 = 0; e10 < t10 / 4; e10++)
            iq.writeUInt32BE(4294967296 * Math.random() >>> 0, 4 * e10);
          for (var e10 = 0; e10 < t10 && !(iq[e10] > 0); e10++)
            e10 === t10 - 1 && (iq[t10 - 1] = 1);
          return iq.toString("hex", 0, t10);
        };
      }
      var iK = function() {
        function t10(t11, e10, n10) {
          this._tracerProvider = n10;
          var r10, i10, s7, o2 = (r10 = { sampler: iF() }, (s7 = Object.assign({}, i10 = i$(), r10, e10)).generalLimits = Object.assign({}, i10.generalLimits, e10.generalLimits || {}), s7.spanLimits = Object.assign({}, i10.spanLimits, e10.spanLimits || {}), s7);
          this._sampler = o2.sampler, this._generalLimits = o2.generalLimits, this._spanLimits = o2.spanLimits, this._idGenerator = e10.idGenerator || new iz(), this.resource = n10.resource, this.instrumentationLibrary = t11;
        }
        return t10.prototype.startSpan = function(t11, e10, n10) {
          void 0 === e10 && (e10 = {}), void 0 === n10 && (n10 = nj.active()), e10.root && (n10 = n8.deleteSpan(n10));
          var r10, i10, s7, o2, a2, u2, c2 = n8.getSpan(n10);
          if (rx(n10)) {
            n7.debug("Instrumentation suppressed, returning Noop Span");
            var l2 = n8.wrapSpanContext(nF);
            return l2;
          }
          var p2 = null == c2 ? void 0 : c2.spanContext(), f2 = this._idGenerator.generateSpanId();
          p2 && n8.isSpanContextValid(p2) ? (o2 = p2.traceId, a2 = p2.traceState, u2 = p2.spanId) : o2 = this._idGenerator.generateTraceId();
          var d2 = null !== (r10 = e10.kind) && void 0 !== r10 ? r10 : no.INTERNAL, h2 = (null !== (i10 = e10.links) && void 0 !== i10 ? i10 : []).map(function(t12) {
            return { context: t12.context, attributes: rj(t12.attributes) };
          }), _2 = rj(e10.attributes), g2 = this._sampler.shouldSample(n10, o2, t11, d2, _2, h2);
          a2 = null !== (s7 = g2.traceState) && void 0 !== s7 ? s7 : a2;
          var m2 = { traceId: o2, spanId: f2, traceFlags: g2.decision === na.RECORD_AND_SAMPLED ? ns.SAMPLED : ns.NONE, traceState: a2 };
          if (g2.decision === na.NOT_RECORD) {
            n7.debug("Recording is off, propagating context in a non-recording span");
            var l2 = n8.wrapSpanContext(m2);
            return l2;
          }
          var v2 = rj(Object.assign(_2, g2.attributes));
          return new ik(this, n10, t11, m2, d2, u2, h2, e10.startTime, void 0, v2);
        }, t10.prototype.startActiveSpan = function(t11, e10, n10, r10) {
          if (!(arguments.length < 2)) {
            2 == arguments.length ? o2 = e10 : 3 == arguments.length ? (i10 = e10, o2 = n10) : (i10 = e10, s7 = n10, o2 = r10);
            var i10, s7, o2, a2 = null != s7 ? s7 : nj.active(), u2 = this.startSpan(t11, i10, a2), c2 = n8.setSpan(a2, u2);
            return nj.with(c2, o2, void 0, u2);
          }
        }, t10.prototype.getGeneralLimits = function() {
          return this._generalLimits;
        }, t10.prototype.getSpanLimits = function() {
          return this._spanLimits;
        }, t10.prototype.getActiveSpanProcessor = function() {
          return this._tracerProvider.getActiveSpanProcessor();
        }, t10;
      }(), iW = globalThis && globalThis.__values || function(t10) {
        var e10 = "function" == typeof Symbol && Symbol.iterator, n10 = e10 && t10[e10], r10 = 0;
        if (n10)
          return n10.call(t10);
        if (t10 && "number" == typeof t10.length)
          return { next: function() {
            return t10 && r10 >= t10.length && (t10 = void 0), { value: t10 && t10[r10++], done: !t10 };
          } };
        throw TypeError(e10 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, iJ = function() {
        function t10(t11) {
          this._spanProcessors = t11;
        }
        return t10.prototype.forceFlush = function() {
          var t11, e10, n10 = [];
          try {
            for (var r10 = iW(this._spanProcessors), i10 = r10.next(); !i10.done; i10 = r10.next()) {
              var s7 = i10.value;
              n10.push(s7.forceFlush());
            }
          } catch (e11) {
            t11 = { error: e11 };
          } finally {
            try {
              i10 && !i10.done && (e10 = r10.return) && e10.call(r10);
            } finally {
              if (t11)
                throw t11.error;
            }
          }
          return new Promise(function(t12) {
            Promise.all(n10).then(function() {
              t12();
            }).catch(function(e11) {
              rG(e11 || Error("MultiSpanProcessor: forceFlush failed")), t12();
            });
          });
        }, t10.prototype.onStart = function(t11, e10) {
          var n10, r10;
          try {
            for (var i10 = iW(this._spanProcessors), s7 = i10.next(); !s7.done; s7 = i10.next())
              s7.value.onStart(t11, e10);
          } catch (t12) {
            n10 = { error: t12 };
          } finally {
            try {
              s7 && !s7.done && (r10 = i10.return) && r10.call(i10);
            } finally {
              if (n10)
                throw n10.error;
            }
          }
        }, t10.prototype.onEnd = function(t11) {
          var e10, n10;
          try {
            for (var r10 = iW(this._spanProcessors), i10 = r10.next(); !i10.done; i10 = r10.next())
              i10.value.onEnd(t11);
          } catch (t12) {
            e10 = { error: t12 };
          } finally {
            try {
              i10 && !i10.done && (n10 = r10.return) && n10.call(r10);
            } finally {
              if (e10)
                throw e10.error;
            }
          }
        }, t10.prototype.shutdown = function() {
          var t11, e10, n10 = [];
          try {
            for (var r10 = iW(this._spanProcessors), i10 = r10.next(); !i10.done; i10 = r10.next()) {
              var s7 = i10.value;
              n10.push(s7.shutdown());
            }
          } catch (e11) {
            t11 = { error: e11 };
          } finally {
            try {
              i10 && !i10.done && (e10 = r10.return) && e10.call(r10);
            } finally {
              if (t11)
                throw t11.error;
            }
          }
          return new Promise(function(t12, e11) {
            Promise.all(n10).then(function() {
              t12();
            }, e11);
          });
        }, t10;
      }(), iZ = function() {
        function t10() {
        }
        return t10.prototype.onStart = function(t11, e10) {
        }, t10.prototype.onEnd = function(t11) {
        }, t10.prototype.shutdown = function() {
          return Promise.resolve();
        }, t10.prototype.forceFlush = function() {
          return Promise.resolve();
        }, t10;
      }(), iQ = globalThis && globalThis.__read || function(t10, e10) {
        var n10 = "function" == typeof Symbol && t10[Symbol.iterator];
        if (!n10)
          return t10;
        var r10, i10, s7 = n10.call(t10), o2 = [];
        try {
          for (; (void 0 === e10 || e10-- > 0) && !(r10 = s7.next()).done; )
            o2.push(r10.value);
        } catch (t11) {
          i10 = { error: t11 };
        } finally {
          try {
            r10 && !r10.done && (n10 = s7.return) && n10.call(s7);
          } finally {
            if (i10)
              throw i10.error;
          }
        }
        return o2;
      }, i0 = globalThis && globalThis.__spreadArray || function(t10, e10, n10) {
        if (n10 || 2 == arguments.length)
          for (var r10, i10 = 0, s7 = e10.length; i10 < s7; i10++)
            !r10 && i10 in e10 || (r10 || (r10 = Array.prototype.slice.call(e10, 0, i10)), r10[i10] = e10[i10]);
        return t10.concat(r10 || Array.prototype.slice.call(e10));
      };
      !function(t10) {
        t10[t10.resolved = 0] = "resolved", t10[t10.timeout = 1] = "timeout", t10[t10.error = 2] = "error", t10[t10.unresolved = 3] = "unresolved";
      }(nd || (nd = {}));
      var i1 = function() {
        function t10(t11) {
          void 0 === t11 && (t11 = {}), this._registeredSpanProcessors = [], this._tracers = /* @__PURE__ */ new Map();
          var e10, n10, r10, i10, s7, o2, a2, u2, c2, l2, p2, f2, d2, h2, _2, g2, m2, v2 = function() {
            for (var t12 = [], e11 = 0; e11 < arguments.length; e11++)
              t12[e11] = arguments[e11];
            for (var n11 = t12.shift(), r11 = /* @__PURE__ */ new WeakMap(); t12.length > 0; )
              n11 = function t13(e12, n12, r12, i11) {
                if (void 0 === r12 && (r12 = 0), !(r12 > 20)) {
                  if (r12++, iE(e12) || iE(n12) || iv(n12))
                    s8 = i_(n12);
                  else if (im(e12)) {
                    if (s8 = e12.slice(), im(n12))
                      for (var s8, o3 = 0, a3 = n12.length; o3 < a3; o3++)
                        s8.push(i_(n12[o3]));
                    else if (iy(n12))
                      for (var u3 = Object.keys(n12), o3 = 0, a3 = u3.length; o3 < a3; o3++) {
                        var c3 = u3[o3];
                        s8[c3] = i_(n12[c3]);
                      }
                  } else if (iy(e12)) {
                    if (iy(n12)) {
                      if (!(ih(e12) && ih(n12)))
                        return n12;
                      s8 = Object.assign({}, e12);
                      for (var u3 = Object.keys(n12), o3 = 0, a3 = u3.length; o3 < a3; o3++) {
                        var c3 = u3[o3], l3 = n12[c3];
                        if (iE(l3))
                          void 0 === l3 ? delete s8[c3] : s8[c3] = l3;
                        else {
                          var p3 = s8[c3];
                          if (ig(e12, c3, i11) || ig(n12, c3, i11))
                            delete s8[c3];
                          else {
                            if (iy(p3) && iy(l3)) {
                              var f3 = i11.get(p3) || [], d3 = i11.get(l3) || [];
                              f3.push({ obj: e12, key: c3 }), d3.push({ obj: n12, key: c3 }), i11.set(p3, f3), i11.set(l3, d3);
                            }
                            s8[c3] = t13(s8[c3], l3, r12, i11);
                          }
                        }
                      }
                    } else
                      s8 = n12;
                  }
                  return s8;
                }
              }(n11, t12.shift(), 0, r11);
            return n11;
          }({}, i$(), (h2 = Object.assign({}, (e10 = t11).spanLimits), _2 = rK(process.env), h2.attributeCountLimit = null !== (a2 = null !== (o2 = null !== (s7 = null !== (r10 = null === (n10 = e10.spanLimits) || void 0 === n10 ? void 0 : n10.attributeCountLimit) && void 0 !== r10 ? r10 : null === (i10 = e10.generalLimits) || void 0 === i10 ? void 0 : i10.attributeCountLimit) && void 0 !== s7 ? s7 : _2.OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT) && void 0 !== o2 ? o2 : _2.OTEL_ATTRIBUTE_COUNT_LIMIT) && void 0 !== a2 ? a2 : 128, h2.attributeValueLengthLimit = null !== (d2 = null !== (f2 = null !== (p2 = null !== (c2 = null === (u2 = e10.spanLimits) || void 0 === u2 ? void 0 : u2.attributeValueLengthLimit) && void 0 !== c2 ? c2 : null === (l2 = e10.generalLimits) || void 0 === l2 ? void 0 : l2.attributeValueLengthLimit) && void 0 !== p2 ? p2 : _2.OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT) && void 0 !== f2 ? f2 : _2.OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT) && void 0 !== d2 ? d2 : rz, Object.assign({}, e10, { spanLimits: h2 })));
          if (this.resource = null !== (g2 = v2.resource) && void 0 !== g2 ? g2 : iP.empty(), v2.mergeResourceWithDefaults && (this.resource = iP.default().merge(this.resource)), this._config = Object.assign({}, v2, { resource: this.resource }), null === (m2 = t11.spanProcessors) || void 0 === m2 ? void 0 : m2.length)
            this._registeredSpanProcessors = i0([], iQ(t11.spanProcessors), false), this.activeSpanProcessor = new iJ(this._registeredSpanProcessors);
          else {
            var y2 = this._buildExporterFromEnv();
            if (void 0 !== y2) {
              var E2 = new iH(y2);
              this.activeSpanProcessor = E2;
            } else
              this.activeSpanProcessor = new iZ();
          }
        }
        return t10.prototype.getTracer = function(t11, e10, n10) {
          var r10 = t11 + "@" + (e10 || "") + ":" + ((null == n10 ? void 0 : n10.schemaUrl) || "");
          return this._tracers.has(r10) || this._tracers.set(r10, new iK({ name: t11, version: e10, schemaUrl: null == n10 ? void 0 : n10.schemaUrl }, this._config, this)), this._tracers.get(r10);
        }, t10.prototype.addSpanProcessor = function(t11) {
          0 === this._registeredSpanProcessors.length && this.activeSpanProcessor.shutdown().catch(function(t12) {
            return n7.error("Error while trying to shutdown current span processor", t12);
          }), this._registeredSpanProcessors.push(t11), this.activeSpanProcessor = new iJ(this._registeredSpanProcessors);
        }, t10.prototype.getActiveSpanProcessor = function() {
          return this.activeSpanProcessor;
        }, t10.prototype.register = function(t11) {
          void 0 === t11 && (t11 = {}), n8.setGlobalTracerProvider(this), void 0 === t11.propagator && (t11.propagator = this._buildPropagatorFromEnv()), t11.contextManager && nj.setGlobalContextManager(t11.contextManager), t11.propagator && rg.setGlobalPropagator(t11.propagator);
        }, t10.prototype.forceFlush = function() {
          var t11 = this._config.forceFlushTimeoutMillis, e10 = this._registeredSpanProcessors.map(function(e11) {
            return new Promise(function(n10) {
              var r10, i10 = setTimeout(function() {
                n10(Error("Span processor did not completed within timeout period of " + t11 + " ms")), r10 = nd.timeout;
              }, t11);
              e11.forceFlush().then(function() {
                clearTimeout(i10), r10 !== nd.timeout && n10(r10 = nd.resolved);
              }).catch(function(t12) {
                clearTimeout(i10), r10 = nd.error, n10(t12);
              });
            });
          });
          return new Promise(function(t12, n10) {
            Promise.all(e10).then(function(e11) {
              var r10 = e11.filter(function(t13) {
                return t13 !== nd.resolved;
              });
              r10.length > 0 ? n10(r10) : t12();
            }).catch(function(t13) {
              return n10([t13]);
            });
          });
        }, t10.prototype.shutdown = function() {
          return this.activeSpanProcessor.shutdown();
        }, t10.prototype._getPropagator = function(t11) {
          var e10;
          return null === (e10 = this.constructor._registeredPropagators.get(t11)) || void 0 === e10 ? void 0 : e10();
        }, t10.prototype._getSpanExporter = function(t11) {
          var e10;
          return null === (e10 = this.constructor._registeredExporters.get(t11)) || void 0 === e10 ? void 0 : e10();
        }, t10.prototype._buildPropagatorFromEnv = function() {
          var t11 = this, e10 = Array.from(new Set(rW().OTEL_PROPAGATORS)), n10 = e10.map(function(e11) {
            var n11 = t11._getPropagator(e11);
            return n11 || n7.warn('Propagator "' + e11 + '" requested through environment variable is unavailable.'), n11;
          }).reduce(function(t12, e11) {
            return e11 && t12.push(e11), t12;
          }, []);
          return 0 === n10.length ? void 0 : 1 === e10.length ? n10[0] : new r3({ propagators: n10 });
        }, t10.prototype._buildExporterFromEnv = function() {
          var t11 = rW().OTEL_TRACES_EXPORTER;
          if ("none" !== t11 && "" !== t11) {
            var e10 = this._getSpanExporter(t11);
            return e10 || n7.error('Exporter "' + t11 + '" requested through environment variable is unavailable.'), e10;
          }
        }, t10._registeredPropagators = /* @__PURE__ */ new Map([["tracecontext", function() {
          return new is();
        }], ["baggage", function() {
          return new rM();
        }]]), t10._registeredExporters = /* @__PURE__ */ new Map(), t10;
      }();
      let i2 = "sentry.parentIsRemote";
      function i4(t10) {
        return !!t10.attributes && "object" == typeof t10.attributes;
      }
      let i5 = "sentry-trace", i3 = "baggage", i9 = "sentry.dsc", i6 = "sentry.sampled_not_recording", i8 = "sentry.url", i7 = nt("sentry_scopes"), st = nt("sentry_fork_isolation_scope"), se = nt("sentry_fork_set_scope"), sn = nt("sentry_fork_set_isolation_scope"), sr = "_scopeContext";
      function si(t10) {
        return t10.getValue(i7);
      }
      function ss(t10, e10) {
        return t10.setValue(i7, e10);
      }
      function so(t10) {
        let e10;
        let n10 = t10[0], r10 = 1;
        for (; r10 < t10.length; ) {
          let i10 = t10[r10], s7 = t10[r10 + 1];
          if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
            return;
          "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t11) => n10.call(e10, ...t11)), e10 = void 0);
        }
        return n10;
      }
      function sa(t10) {
        let { traceFlags: e10, traceState: n10 } = t10, r10 = !!n10 && "1" === n10.get(i6);
        if (e10 === ns.SAMPLED)
          return true;
        if (r10)
          return false;
        let i10 = n10 ? n10.get(i9) : void 0, s7 = i10 ? tI(i10) : void 0;
        return "true" === so([s7, "optionalAccess", (t11) => t11.sampled]) || "false" !== so([s7, "optionalAccess", (t11) => t11.sampled]) && void 0;
      }
      function su(t10, e10, n10) {
        let r10 = e10[rI] || e10[rS];
        if (r10)
          return function({ name: t11, kind: e11, attributes: n11 }, r11) {
            let i11 = ["http"];
            switch (e11) {
              case no.CLIENT:
                i11.push("client");
                break;
              case no.SERVER:
                i11.push("server");
            }
            n11["sentry.http.prefetch"] && i11.push("prefetch");
            let { urlPath: s8, url: o3, query: a3, fragment: u2, hasRoute: c2 } = function(t12, e12) {
              let n12 = t12["http.target"], r12 = t12[rT] || t12[rP], i12 = t12["http.route"], s10 = "string" == typeof r12 ? tW(r12) : void 0, o4 = s10 ? tZ(s10) : void 0, a4 = s10 && s10.search ? s10.search : void 0, u3 = s10 && s10.hash ? s10.hash : void 0;
              return "string" == typeof i12 ? { urlPath: i12, url: o4, query: a4, fragment: u3, hasRoute: true } : e12 === no.SERVER && "string" == typeof n12 ? { urlPath: tJ(n12), url: o4, query: a4, fragment: u3, hasRoute: false } : s10 ? { urlPath: o4, url: o4, query: a4, fragment: u3, hasRoute: false } : "string" == typeof n12 ? { urlPath: tJ(n12), url: o4, query: a4, fragment: u3, hasRoute: false } : { urlPath: void 0, url: o4, query: a4, fragment: u3, hasRoute: false };
            }(n11, e11);
            if (!s8)
              return { ...sl(t11, n11), op: i11.join(".") };
            let l2 = n11["sentry.graphql.operation"], p2 = `${r11} ${s8}`, f2 = l2 ? `${p2} (${function(t12) {
              if (Array.isArray(t12)) {
                let e12 = t12.slice().sort();
                return e12.length <= 5 ? e12.join(", ") : `${e12.slice(0, 5).join(", ")}, +${e12.length - 5}`;
              }
              return `${t12}`;
            }(l2)})` : p2, d2 = {};
            o3 && (d2.url = o3), a3 && (d2["http.query"] = a3), u2 && (d2["http.fragment"] = u2);
            let h2 = e11 === no.CLIENT || e11 === no.SERVER, _2 = n11[tT] || "manual", g2 = !`${_2}`.startsWith("auto"), m2 = "custom" === n11[ty], v2 = n11[tb], { description: y2, source: E2 } = m2 || null != v2 || !h2 && g2 ? sl(t11, n11) : { description: f2, source: c2 || "/" === s8 ? "route" : "url" };
            return { op: i11.join("."), description: y2, source: E2, data: d2 };
          }({ attributes: e10, name: t10, kind: n10 }, r10);
        let i10 = e10["db.system"], s7 = "string" == typeof e10[tS] && e10[tS].startsWith("cache.");
        if (i10 && !s7)
          return function({ attributes: t11, name: e11 }) {
            let n11 = t11[tb];
            if ("string" == typeof n11)
              return { op: "db", description: n11, source: t11[ty] || "custom" };
            if ("custom" === t11[ty])
              return { op: "db", description: e11, source: "custom" };
            let r11 = t11["db.statement"];
            return { op: "db", description: r11 ? r11.toString() : e11, source: "task" };
          }({ attributes: e10, name: t10 });
        let o2 = "custom" === e10[ty] ? "custom" : "route";
        if (e10["rpc.service"])
          return { ...sl(t10, e10, "route"), op: "rpc" };
        if (e10["messaging.system"])
          return { ...sl(t10, e10, o2), op: "message" };
        let a2 = e10["faas.trigger"];
        return a2 ? { ...sl(t10, e10, o2), op: a2.toString() } : { op: void 0, description: t10, source: "custom" };
      }
      function sc(t10) {
        let e10 = i4(t10) ? t10.attributes : {};
        return su(t10.name ? t10.name : "<unknown>", e10, "number" == typeof t10.kind ? t10.kind : no.INTERNAL);
      }
      function sl(t10, e10, n10 = "custom") {
        let r10 = e10[ty] || n10, i10 = e10[tb];
        return i10 && "string" == typeof i10 ? { description: i10, source: r10 } : { description: t10, source: r10 };
      }
      function sp({ dsc: t10, sampled: e10 }) {
        let n10 = t10 ? tL(t10) : void 0, r10 = new it(), i10 = n10 ? r10.set(i9, n10) : r10;
        return false === e10 ? i10.set(i6, "1") : i10;
      }
      function sf() {
        return n8.getActiveSpan();
      }
      let sd = /* @__PURE__ */ new Set();
      function sh(t10) {
        sd.add(t10);
      }
      function s_(t10) {
        let e10;
        let n10 = t10[0], r10 = 1;
        for (; r10 < t10.length; ) {
          let i10 = t10[r10], s7 = t10[r10 + 1];
          if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
            return;
          "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t11) => n10.call(e10, ...t11)), e10 = void 0);
        }
        return n10;
      }
      class sg extends rM {
        constructor() {
          super(), sh("SentryPropagator"), this._urlMatchesTargetsMap = new eS(100);
        }
        inject(t10, e10, n10) {
          if (rx(t10))
            return;
          let r10 = n8.getSpan(t10);
          if (!function(t11, e11, n11) {
            if ("string" != typeof t11 || !e11)
              return true;
            let r11 = s_([n11, "optionalAccess", (t12) => t12.get, "call", (e12) => e12(t11)]);
            if (void 0 !== r11)
              return r11;
            let i11 = V(t11, e11);
            return s_([n11, "optionalAccess", (t12) => t12.set, "call", (e12) => e12(t11, i11)]), i11;
          }(r10 && function(t11) {
            let e11 = tU(t11).data, n11 = s_([e11, "optionalAccess", (t12) => t12[rT]]) || s_([e11, "optionalAccess", (t12) => t12[rP]]);
            if (n11)
              return n11;
            let r11 = s_([t11, "access", (t12) => t12.spanContext, "call", (t12) => t12(), "access", (t12) => t12.traceState, "optionalAccess", (t12) => t12.get, "call", (t12) => t12(i8)]);
            if (r11)
              return r11;
          }(r10), s_([tg, "call", (t11) => t11(), "optionalAccess", (t11) => t11.getOptions, "call", (t11) => t11(), "optionalAccess", (t11) => t11.tracePropagationTargets]), this._urlMatchesTargetsMap))
            return;
          let i10 = function(t11) {
            try {
              let e11 = t11[i3];
              return Array.isArray(e11) ? e11.join(",") : e11;
            } catch (t12) {
              return;
            }
          }(e10), s7 = rg.getBaggage(t10) || rg.createBaggage({}), { dynamicSamplingContext: o2, traceId: a2, spanId: u2, sampled: c2 } = sm(t10);
          if (i10) {
            let t11 = tP(i10);
            t11 && Object.entries(t11).forEach(([t12, e11]) => {
              s7 = s7.setEntry(t12, { value: e11 });
            });
          }
          o2 && (s7 = Object.entries(o2).reduce((t11, [e11, n11]) => n11 ? t11.setEntry(`${tA}${e11}`, { value: n11 }) : t11, s7)), a2 && a2 !== n$ && n10.set(e10, i5, tx(a2, u2, c2)), super.inject(rg.setBaggage(t10, s7), e10, n10);
        }
        extract(t10, e10, n10) {
          let r10 = n10.get(e10, i5), i10 = n10.get(e10, i3);
          return sy(sv(t10, { sentryTrace: r10 ? Array.isArray(r10) ? r10[0] : r10 : void 0, baggage: i10 }));
        }
        fields() {
          return [i5, i3];
        }
      }
      function sm(t10) {
        let e10 = n8.getSpan(t10);
        if (e10 && e10.spanContext().isRemote) {
          let t11 = e10.spanContext();
          return { dynamicSamplingContext: t5(e10), traceId: t11.traceId, spanId: Q(), sampled: sa(t11) };
        }
        if (e10) {
          let t11 = e10.spanContext();
          return { dynamicSamplingContext: t5(e10), traceId: t11.traceId, spanId: t11.spanId, sampled: sa(t11) };
        }
        let n10 = s_([si, "call", (e11) => e11(t10), "optionalAccess", (t11) => t11.scope]) || td(), r10 = tg(), i10 = n10.getPropagationContext();
        return { dynamicSamplingContext: r10 ? t4(r10, n10) : void 0, traceId: i10.traceId, spanId: i10.spanId, sampled: i10.sampled };
      }
      function sv(t10, { sentryTrace: e10, baggage: n10 }) {
        let { traceId: r10, parentSpanId: i10, sampled: s7, dsc: o2 } = function(t11, e11) {
          let n11 = function(t12) {
            let e12;
            if (!t12)
              return;
            let n12 = t12.match(tC);
            if (n12)
              return "1" === n12[3] ? e12 = true : "0" === n12[3] && (e12 = false), { traceId: n12[1], parentSampled: e12, parentSpanId: n12[2] };
          }(t11), r11 = tI(e11);
          if (!n11 || !n11.traceId)
            return { traceId: K(), spanId: Q() };
          let { traceId: i11, parentSpanId: s8, parentSampled: o3 } = n11;
          return { traceId: i11, parentSpanId: s8, spanId: Q(), sampled: o3, dsc: r11 || {} };
        }(e10, n10);
        if (!i10)
          return t10;
        let a2 = function({ spanId: t11, traceId: e11, sampled: n11, dsc: r11 }) {
          let i11 = sp({ dsc: r11, sampled: n11 });
          return { traceId: e11, spanId: t11, isRemote: true, traceFlags: n11 ? ns.SAMPLED : ns.NONE, traceState: i11 };
        }({ traceId: r10, spanId: i10, sampled: s7, dsc: o2 });
        return n8.setSpanContext(t10, a2);
      }
      function sy(t10) {
        let e10 = si(t10);
        return ss(t10, { scope: e10 ? e10.scope : td().clone(), isolationScope: e10 ? e10.isolationScope : th() });
      }
      function sE(t10, e10) {
        let n10 = sO(), { name: r10, parentSpan: i10 } = t10;
        return sL(i10)(() => {
          let i11 = sR(t10.scope, t10.forceTransaction), s7 = t10.onlyIfParent && !n8.getSpan(i11) ? rC(i11) : i11, o2 = sA(t10);
          return n10.startActiveSpan(r10, o2, s7, (t11) => eT(() => e10(t11), () => {
            void 0 === tU(t11).status && t11.setStatus({ code: nu.ERROR });
          }, () => t11.end()));
        });
      }
      function sS(t10, e10) {
        let n10 = sO(), { name: r10, parentSpan: i10 } = t10;
        return sL(i10)(() => {
          let i11 = sR(t10.scope, t10.forceTransaction), s7 = t10.onlyIfParent && !n8.getSpan(i11) ? rC(i11) : i11, o2 = sA(t10);
          return n10.startActiveSpan(r10, o2, s7, (t11) => eT(() => e10(t11, () => t11.end()), () => {
            void 0 === tU(t11).status && t11.setStatus({ code: nu.ERROR });
          }));
        });
      }
      function sT(t10) {
        let e10 = sO(), { name: n10, parentSpan: r10 } = t10;
        return sL(r10)(() => {
          let r11 = sR(t10.scope, t10.forceTransaction), i10 = t10.onlyIfParent && !n8.getSpan(r11) ? rC(r11) : r11, s7 = sA(t10);
          return e10.startSpan(n10, s7, i10);
        });
      }
      function sb(t10, e10) {
        let n10 = t10 ? n8.setSpan(nj.active(), t10) : n8.deleteSpan(nj.active());
        return nj.with(n10, () => e10(td()));
      }
      function sO() {
        let t10 = tg();
        return t10 && t10.tracer || n8.getTracer("@sentry/opentelemetry", u);
      }
      function sA(t10) {
        let { startTime: e10, attributes: n10, kind: r10, op: i10 } = t10;
        return { attributes: i10 ? { [tS]: i10, ...n10 } : n10, kind: r10, startTime: "number" == typeof e10 && e10 < 9999999999 ? 1e3 * e10 : e10 };
      }
      function sR(t10, e10) {
        let n10 = function(t11) {
          if (t11) {
            let e11 = t11[sr];
            if (e11)
              return e11;
          }
          return nj.active();
        }(t10), r10 = n8.getSpan(n10);
        if (!r10 || !e10)
          return n10;
        let i10 = n8.deleteSpan(n10), { spanId: s7, traceId: o2 } = r10.spanContext(), a2 = sa(r10.spanContext()), u2 = sp({ dsc: t5(tV(r10)), sampled: a2 }), c2 = { traceId: o2, spanId: s7, isRemote: true, traceFlags: a2 ? ns.SAMPLED : ns.NONE, traceState: u2 };
        return n8.setSpanContext(i10, c2);
      }
      function sI(t10, e10) {
        return function(t11, e11, n10) {
          let r10 = sy(sv(t11, e11));
          return nj.with(r10, n10);
        }(nj.active(), t10, e10);
      }
      function sL(t10) {
        return void 0 !== t10 ? (e10) => sb(t10, e10) : (t11) => t11();
      }
      function sP(t10) {
        let e10 = rC(nj.active());
        return nj.with(e10, t10);
      }
      function sw({ span: t10 } = {}) {
        let e10 = nj.active();
        if (t10) {
          let { scope: n11 } = eR(t10);
          e10 = n11 && n11[sr] || n8.setSpan(nj.active(), t10);
        }
        let { traceId: n10, spanId: r10, sampled: i10, dynamicSamplingContext: s7 } = sm(e10);
        return { "sentry-trace": tx(n10, r10, i10), baggage: tL(s7) };
      }
      function sC(t10) {
        let e10;
        let n10 = t10[0], r10 = 1;
        for (; r10 < t10.length; ) {
          let i10 = t10[r10], s7 = t10[r10 + 1];
          if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
            return;
          "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t11) => n10.call(e10, ...t11)), e10 = void 0);
        }
        return n10;
      }
      function sx(t10) {
        return true === t10.attributes[i2] ? void 0 : t10.parentSpanId;
      }
      function sN(t10, e10) {
        let n10 = t10.get(e10.id);
        return n10 && n10.span ? n10 : n10 && !n10.span ? (n10.span = e10.span, n10.parentNode = e10.parentNode, n10) : (t10.set(e10.id, e10), e10);
      }
      let sk = { 1: "cancelled", 2: "unknown_error", 3: "invalid_argument", 4: "deadline_exceeded", 5: "not_found", 6: "already_exists", 7: "permission_denied", 8: "resource_exhausted", 9: "failed_precondition", 10: "aborted", 11: "out_of_range", 12: "unimplemented", 13: "internal_error", 14: "unavailable", 15: "data_loss", 16: "unauthenticated" }, sM = (t10) => Object.values(sk).includes(t10);
      function sD(t10) {
        let e10 = i4(t10) ? t10.attributes : {}, n10 = t10.status ? t10.status : void 0;
        if (n10) {
          if (n10.code === nu.OK)
            return { code: 1 };
          if (n10.code === nu.ERROR) {
            if (void 0 === n10.message) {
              let t11 = sU(e10);
              if (t11)
                return t11;
            }
            return n10.message && sM(n10.message) ? { code: 2, message: n10.message } : { code: 2, message: "unknown_error" };
          }
        }
        return sU(e10) || (n10 && n10.code === nu.UNSET ? { code: 1 } : { code: 2, message: "unknown_error" });
      }
      function sU(t10) {
        let e10 = t10[rL] || t10[rb], n10 = t10["rpc.grpc.status_code"], r10 = "number" == typeof e10 ? e10 : "string" == typeof e10 ? parseInt(e10) : void 0;
        return "number" == typeof r10 ? tO(r10) : "string" == typeof n10 ? { code: 2, message: sk[n10] || "unknown_error" } : void 0;
      }
      class sj {
        constructor(t10) {
          this._finishedSpanBucketSize = function(t11) {
            let e10;
            let n10 = t11[0], r10 = 1;
            for (; r10 < t11.length; ) {
              let i10 = t11[r10], s7 = t11[r10 + 1];
              if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
                return;
              "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t12) => n10.call(e10, ...t12)), e10 = void 0);
            }
            return n10;
          }([t10, "optionalAccess", (t11) => t11.timeout]) || 300, this._finishedSpanBuckets = Array(this._finishedSpanBucketSize).fill(void 0), this._lastCleanupTimestampInS = Math.floor(Date.now() / 1e3), this._spansToBucketEntry = /* @__PURE__ */ new WeakMap();
        }
        export(t10) {
          let e10 = Math.floor(Date.now() / 1e3);
          if (this._lastCleanupTimestampInS !== e10) {
            let t11 = 0;
            this._finishedSpanBuckets.forEach((n11, r11) => {
              n11 && n11.timestampInS <= e10 - this._finishedSpanBucketSize && (t11 += n11.spans.size, this._finishedSpanBuckets[r11] = void 0);
            }), this._lastCleanupTimestampInS = e10;
          }
          let n10 = e10 % this._finishedSpanBucketSize, r10 = this._finishedSpanBuckets[n10] || { timestampInS: e10, spans: /* @__PURE__ */ new Set() };
          this._finishedSpanBuckets[n10] = r10, r10.spans.add(t10), this._spansToBucketEntry.set(t10, r10), sx(t10) || (this._clearTimeout(), this._flushTimeout = setTimeout(() => {
            this.flush();
          }, 1));
        }
        flush() {
          this._clearTimeout();
          let t10 = [];
          this._finishedSpanBuckets.forEach((e11) => {
            e11 && t10.push(...e11.spans);
          });
          let e10 = function(t11) {
            let e11 = function(t12) {
              let e12 = /* @__PURE__ */ new Map();
              for (let n11 of t12)
                (function(t13, e13) {
                  var n12, r10;
                  let i10 = e13.spanContext().spanId, s7 = sx(e13);
                  if (!s7) {
                    sN(t13, { id: i10, span: e13, children: [] });
                    return;
                  }
                  let o2 = (n12 = t13, r10 = s7, n12.get(r10) || sN(n12, { id: r10, children: [] })), a2 = sN(t13, { id: i10, span: e13, parentNode: o2, children: [] });
                  o2.children.push(a2);
                })(e12, n11);
              return Array.from(e12, function([t13, e13]) {
                return e13;
              });
            }(t11), n10 = /* @__PURE__ */ new Set();
            return e11.filter(sB).forEach((t12) => {
              let e12 = t12.span;
              n10.add(e12);
              let r10 = function(t13) {
                let { op: e13, description: n11, data: r11, origin: i11 = "manual", source: s8 } = s$(t13), o2 = eR(t13), a2 = t13.attributes[tE], u2 = Y({ [ty]: s8, [tE]: a2, [tS]: e13, [tT]: i11, ...r11, ...sF(t13.attributes) }), { traceId: c2, spanId: l2 } = t13.spanContext(), p2 = Y({ parent_span_id: t13.parentSpanId, span_id: l2, trace_id: c2, data: u2, origin: i11, op: e13, status: tB(sD(t13)) }), f2 = u2[rL];
                return Y({ contexts: { trace: p2, otel: { resource: t13.resource.attributes }, ..."number" == typeof f2 ? { response: { status_code: f2 } } : void 0 }, spans: [], start_timestamp: tM(t13.startTime), timestamp: tM(t13.endTime), transaction: n11, type: "transaction", sdkProcessingMetadata: { ...Y({ capturedSpanScope: o2.scope, capturedSpanIsolationScope: o2.isolationScope, sampleRate: a2, dynamicSamplingContext: t5(t13) }) }, ...s8 && { transaction_info: { source: s8 } }, _metrics_summary: tv(t13) });
              }(e12), i10 = r10.spans || [];
              t12.children.forEach((t13) => {
                (function t14(e13, n11, r11) {
                  let i11 = e13.span;
                  if (i11 && r11.add(i11), !i11) {
                    e13.children.forEach((e14) => {
                      t14(e14, n11, r11);
                    });
                    return;
                  }
                  let s8 = i11.spanContext().spanId, o2 = i11.spanContext().traceId, { attributes: a2, startTime: u2, endTime: c2, parentSpanId: l2 } = i11, { op: p2, description: f2, data: d2, origin: h2 = "manual" } = s$(i11), _2 = Y({ [tT]: h2, [tS]: p2, ...sF(a2), ...d2 }), g2 = sD(i11), m2 = Y({ span_id: s8, trace_id: o2, data: _2, description: f2, parent_span_id: l2, start_timestamp: tM(u2), timestamp: tM(c2) || void 0, status: tB(g2), op: p2, origin: h2, _metrics_summary: tv(i11), measurements: eI(i11.events) });
                  n11.push(m2), e13.children.forEach((e14) => {
                    t14(e14, n11, r11);
                  });
                })(t13, i10, n10);
              }), r10.spans = i10.length > 1e3 ? i10.sort((t13, e13) => t13.start_timestamp - e13.start_timestamp).slice(0, 1e3) : i10;
              let s7 = eI(e12.events);
              s7 && (r10.measurements = s7), td().captureEvent(r10, void 0);
            }), n10;
          }(t10);
          e10.size, t10.length, e10.forEach((t11) => {
            let e11 = this._spansToBucketEntry.get(t11);
            e11 && e11.spans.delete(t11);
          });
        }
        clear() {
          this._finishedSpanBuckets = this._finishedSpanBuckets.fill(void 0), this._clearTimeout();
        }
        _clearTimeout() {
          this._flushTimeout && (clearTimeout(this._flushTimeout), this._flushTimeout = void 0);
        }
      }
      function sB(t10) {
        return !!t10.span && !t10.parentNode;
      }
      function s$(t10) {
        let { op: e10, source: n10, origin: r10 } = function(t11) {
          let e11 = t11.attributes;
          return { origin: e11[tT], op: e11[tS], source: e11[ty] };
        }(t10), { op: i10, description: s7, source: o2, data: a2 } = sc(t10);
        return { op: e10 || i10, description: s7, source: n10 || o2, origin: r10, data: { ...a2, ...function(t11) {
          let e11 = t11.attributes, n11 = {};
          t11.kind !== no.INTERNAL && (n11["otel.kind"] = no[t11.kind]);
          let r11 = e11[rb];
          r11 && (n11[rL] = r11);
          let i11 = function(t12) {
            if (!i4(t12))
              return {};
            let e12 = t12.attributes[rP] || t12.attributes[rT], n12 = { url: e12, "http.method": t12.attributes[rI] || t12.attributes[rS] };
            !n12["http.method"] && n12.url && (n12["http.method"] = "GET");
            try {
              if ("string" == typeof e12) {
                let t13 = tW(e12);
                n12.url = tZ(t13), t13.search && (n12["http.query"] = t13.search), t13.hash && (n12["http.fragment"] = t13.hash);
              }
            } catch (t13) {
            }
            return n12;
          }(t11);
          return i11.url && (n11.url = i11.url), i11["http.query"] && (n11["http.query"] = i11["http.query"].slice(1)), i11["http.fragment"] && (n11["http.fragment"] = i11["http.fragment"].slice(1)), n11;
        }(t10) } };
      }
      function sF(t10) {
        let e10 = { ...t10 };
        return delete e10[tE], delete e10[i2], delete e10[tb], e10;
      }
      function sG(t10) {
        let e10;
        let n10 = t10[0], r10 = 1;
        for (; r10 < t10.length; ) {
          let i10 = t10[r10], s7 = t10[r10 + 1];
          if (r10 += 2, ("optionalAccess" === i10 || "optionalCall" === i10) && null == n10)
            return;
          "access" === i10 || "optionalAccess" === i10 ? (e10 = n10, n10 = s7(n10)) : ("call" === i10 || "optionalCall" === i10) && (n10 = s7((...t11) => n10.call(e10, ...t11)), e10 = void 0);
        }
        return n10;
      }
      class sV {
        constructor(t10) {
          sh("SentrySpanProcessor"), this._exporter = new sj(t10);
        }
        async forceFlush() {
          this._exporter.flush();
        }
        async shutdown() {
          this._exporter.clear();
        }
        onStart(t10, e10) {
          !function(t11, e11) {
            let n10 = n8.getSpan(e11), r10 = si(e11);
            n10 && !n10.spanContext().isRemote && tG(n10, t11), n10 && n10.spanContext().isRemote && t11.setAttribute(i2, true), e11 === nh && (r10 = { scope: ts(), isolationScope: to() }), r10 && eA(t11, r10.scope, r10.isolationScope), sG([tg(), "optionalAccess", (t12) => t12.emit, "call", (e12) => e12("spanStart", t11)]);
          }(t10, e10);
        }
        onEnd(t10) {
          sG([tg(), "optionalAccess", (t11) => t11.emit, "call", (e10) => e10("spanEnd", t10)]), this._exporter.export(t10);
        }
      }
      class sX {
        constructor(t10) {
          this._client = t10, sh("SentrySampler");
        }
        shouldSample(t10, e10, n10, r10, i10, s7) {
          let o2 = this._client.getOptions(), u2 = function(t11) {
            let e11 = n8.getSpan(t11);
            return e11 && nQ(e11.spanContext()) ? e11 : void 0;
          }(t10), c2 = a([u2, "optionalAccess", (t11) => t11.spanContext, "call", (t11) => t11()]);
          if (!t0(o2))
            return sH({ decision: void 0, context: t10, spanAttributes: i10 });
          let l2 = i10[rS] || i10[rI];
          if (r10 === no.CLIENT && l2 && (!u2 || a([c2, "optionalAccess", (t11) => t11.isRemote])))
            return sH({ decision: void 0, context: t10, spanAttributes: i10 });
          let p2 = u2 ? function(t11, e11, n11) {
            let r11 = t11.spanContext();
            if (nQ(r11) && r11.traceId === e11)
              return r11.isRemote ? function(t12) {
                let e12 = t12.spanContext().traceId, n12 = function(t13) {
                  let e13 = t13.spanContext(), { traceId: n13, spanId: r12, traceState: i11 } = e13, s8 = i11 ? i11.get(i9) : void 0, o3 = s8 ? tI(s8) : void 0, a2 = t13.parentSpanId ? t13.parentSpanId : void 0;
                  return { traceId: n13, spanId: r12, sampled: sa(e13), parentSpanId: a2, dsc: o3 || t5(tV(t13)) };
                }(t12);
                return n12 && e12 === n12.traceId ? n12.sampled : void 0;
              }(t11) : sa(r11);
          }(u2, e10, 0) : void 0, { description: f2, data: d2, op: h2 } = su(n10, i10, r10), _2 = { ...d2, ...i10 };
          h2 && (_2[tS] = h2);
          let g2 = { decision: true };
          if (this._client.emit("beforeSampling", { spanAttributes: _2, spanName: f2, parentSampled: p2, parentContext: c2 }, g2), !g2.decision)
            return sH({ decision: void 0, context: t10, spanAttributes: i10 });
          let [m2, v2] = eP(o2, { name: f2, attributes: _2, transactionContext: { name: f2, parentSampled: p2 }, parentSampled: p2 }), y2 = { [tE]: v2 }, E2 = `${l2}`.toUpperCase();
          return "OPTIONS" === E2 || "HEAD" === E2 ? { ...sH({ decision: nf.NOT_RECORD, context: t10, spanAttributes: i10 }), attributes: y2 } : m2 ? { ...sH({ decision: nf.RECORD_AND_SAMPLED, context: t10, spanAttributes: i10 }), attributes: y2 } : { ...sH({ decision: nf.NOT_RECORD, context: t10, spanAttributes: i10 }), attributes: y2 };
        }
        toString() {
          return "SentrySampler";
        }
      }
      function sH({ decision: t10, context: e10, spanAttributes: n10 }) {
        let r10 = function(t11, e11) {
          let n11 = a([n8.getSpan(t11), "optionalAccess", (t12) => t12.spanContext, "call", (t12) => t12()]), r11 = a([n11, "optionalAccess", (t12) => t12.traceState]) || new it(), i10 = e11[rT] || e11[rP];
          return i10 && "string" == typeof i10 && (r11 = r11.set(i8, i10)), r11;
        }(e10, n10);
        return void 0 == t10 ? { decision: nf.NOT_RECORD, traceState: r10 } : t10 === nf.NOT_RECORD ? { decision: t10, traceState: r10.set(i6, "1") } : { decision: t10, traceState: r10 };
      }
      let sz = /* @__PURE__ */ new WeakMap(), sq = (t10 = {}) => {
        let e10 = void 0 === t10.breadcrumbs || t10.breadcrumbs, n10 = t10.shouldCreateSpanForRequest, r10 = new eS(100), i10 = new eS(100), s7 = {};
        function o2(t11) {
          let e11 = tg();
          if (!e11)
            return false;
          let n11 = e11.getOptions();
          if (void 0 === n11.tracePropagationTargets)
            return true;
          let r11 = i10.get(t11);
          if (void 0 !== r11)
            return r11;
          let s8 = V(t11, n11.tracePropagationTargets);
          return i10.set(t11, s8), s8;
        }
        function a2(t11) {
          if (void 0 === n10)
            return true;
          let e11 = r10.get(t11);
          if (void 0 !== e11)
            return e11;
          let i11 = n10(t11);
          return r10.set(t11, i11), i11;
        }
        return { name: "WinterCGFetch", setupOnce() {
          !function(t11, e11) {
            let n11 = "fetch";
            b(n11, t11), O(n11, () => function(t12, e12 = false) {
              !function(t13, e13, n12) {
                if (!(e13 in t13))
                  return;
                let r11 = t13[e13], i11 = n12(r11);
                "function" == typeof i11 && function(t14, e14) {
                  try {
                    let n13 = e14.prototype || {};
                    t14.prototype = e14.prototype = n13, X(t14, "__sentry_original__", e14);
                  } catch (t15) {
                  }
                }(i11, r11);
                try {
                  t13[e13] = i11;
                } catch (t14) {
                }
              }(c, "fetch", function(e13) {
                return function(...n12) {
                  let r11 = Error(), { method: i11, url: s8 } = function(t13) {
                    if (0 === t13.length)
                      return { method: "GET", url: "" };
                    if (2 === t13.length) {
                      let [e15, n13] = t13;
                      return { url: eC(e15), method: ew(n13, "method") ? String(n13.method).toUpperCase() : "GET" };
                    }
                    let e14 = t13[0];
                    return { url: eC(e14), method: ew(e14, "method") ? String(e14.method).toUpperCase() : "GET" };
                  }(n12), o3 = { args: n12, fetchData: { method: i11, url: s8 }, startTimestamp: 1e3 * N(), virtualError: r11 };
                  return t12 || A("fetch", { ...o3 }), e13.apply(c, n12).then(async (e14) => (t12 ? t12(e14) : A("fetch", { ...o3, endTimestamp: 1e3 * N(), response: e14 }), e14), (t13) => {
                    throw A("fetch", { ...o3, endTimestamp: 1e3 * N(), error: t13 }), M(t13) && void 0 === t13.stack && (t13.stack = r11.stack, X(t13, "framesToPop", 1)), t13;
                  });
                };
              });
            }(void 0, void 0));
          }((t11) => {
            let n11 = tg();
            !(!n11 || !sz.get(n11) || function(t12, e11) {
              let n12 = e11 && e11.getDsn(), r11 = e11 && e11.getOptions().tunnel;
              return !!n12 && t12.includes(n12.host) || !!r11 && ex(t12) === ex(r11);
            }(t11.fetchData.url, n11)) && (function(t12, e11, n12, r11, i11 = "auto.http.browser") {
              if (!t12.fetchData)
                return;
              let s8 = t0() && e11(t12.fetchData.url);
              if (t12.endTimestamp && s8) {
                let e12 = t12.fetchData.__span;
                if (!e12)
                  return;
                let n13 = r11[e12];
                n13 && (function(t13, e13) {
                  if (e13.response) {
                    !function(t14, e14) {
                      t14.setAttribute("http.response.status_code", e14);
                      let n15 = tO(e14);
                      "unknown_error" !== n15.message && t14.setStatus(n15);
                    }(t13, e13.response.status);
                    let n14 = e13.response && e13.response.headers && e13.response.headers.get("content-length");
                    if (n14) {
                      let e14 = parseInt(n14);
                      e14 > 0 && t13.setAttribute("http.response_content_length", e14);
                    }
                  } else
                    e13.error && t13.setStatus({ code: 2, message: "internal_error" });
                  t13.end();
                }(n13, t12), delete r11[e12]);
                return;
              }
              let { method: o3, url: a3 } = t12.fetchData, u2 = function(t13) {
                try {
                  return new URL(t13).href;
                } catch (t14) {
                  return;
                }
              }(a3), c2 = u2 ? tW(u2).host : void 0, l2 = !!tX(), p2 = s8 && l2 ? function(t13) {
                let e12 = tf(w());
                if (e12.startInactiveSpan)
                  return e12.startInactiveSpan(t13);
                let n13 = function(t14) {
                  let e13 = { isStandalone: (t14.experimental || {}).standalone, ...t14 };
                  if (t14.startTime) {
                    let n14 = { ...e13 };
                    return n14.startTimestamp = tM(t14.startTime), delete n14.startTime, n14;
                  }
                  return e13;
                }(t13), { forceTransaction: r12, parentSpan: i12 } = t13;
                return (t13.scope ? (e13) => t_(t13.scope, e13) : void 0 !== i12 ? (t14) => function(t15, e13) {
                  let n14 = tf(w());
                  return n14.withActiveSpan ? n14.withActiveSpan(t15, e13) : t_((n15) => (tn(n15, t15 || void 0), e13(n15)));
                }(i12, t14) : (t14) => t14())(() => {
                  let e13 = td(), i13 = function(t14) {
                    let e14 = t14[te];
                    if (!e14)
                      return;
                    let n14 = tg();
                    return (n14 ? n14.getOptions() : {}).parentSpanIsAlwaysRootSpan ? tV(e14) : e14;
                  }(e13);
                  return t13.onlyIfParent && !i13 ? new eN() : function({ parentSpan: t14, spanArguments: e14, forceTransaction: n14, scope: r13 }) {
                    let i14;
                    if (!t0())
                      return new eN();
                    let s10 = th();
                    if (t14 && !n14)
                      i14 = function(t15, e15, n15) {
                        let { spanId: r14, traceId: i15 } = t15.spanContext(), s11 = !e15.getScopeData().sdkProcessingMetadata[eU] && tj(t15), o4 = s11 ? new ek({ ...n15, parentSpanId: r14, traceId: i15, sampled: s11 }) : new eN({ traceId: i15 });
                        tG(t15, o4);
                        let a4 = tg();
                        return a4 && (a4.emit("spanStart", o4), n15.endTimestamp && a4.emit("spanEnd", o4)), o4;
                      }(t14, r13, e14), tG(t14, i14);
                    else if (t14) {
                      let n15 = t5(t14), { traceId: s11, spanId: o4 } = t14.spanContext(), a4 = tj(t14);
                      X(i14 = ej({ traceId: s11, parentSpanId: o4, ...e14 }, r13, a4), t1, n15);
                    } else {
                      let { traceId: t15, dsc: n15, parentSpanId: o4, sampled: a4 } = { ...s10.getPropagationContext(), ...r13.getPropagationContext() };
                      i14 = ej({ traceId: t15, parentSpanId: o4, ...e14 }, r13, a4), n15 && X(i14, t1, n15);
                    }
                    return eA(i14, r13, s10), i14;
                  }({ parentSpan: i13, spanArguments: n13, forceTransaction: r12, scope: e13 });
                });
              }({ name: `${o3} ${a3}`, attributes: { url: a3, type: "fetch", "http.method": o3, "http.url": u2, "server.address": c2, [tT]: i11, [tS]: "http.client" } }) : new eN();
              if (t12.fetchData.__span = p2.spanContext().spanId, r11[p2.spanContext().spanId] = p2, n12(t12.fetchData.url)) {
                let e12 = t12.args[0], n13 = t12.args[1] || {}, r12 = function(t13, e13, n14) {
                  let r13 = function(t14 = {}) {
                    let e14 = tg();
                    if (!function() {
                      let t15 = tg();
                      return !!t15 && false !== t15.getOptions().enabled && !!t15.getTransport();
                    }() || !e14)
                      return {};
                    let n15 = tf(w());
                    if (n15.getTraceData)
                      return n15.getTraceData(t14);
                    let r14 = td(), i13 = t14.span || tX(), s11 = i13 ? function(t15) {
                      let { traceId: e15, spanId: n16 } = t15.spanContext();
                      return tx(e15, n16, tj(t15));
                    }(i13) : function(t15) {
                      let { traceId: e15, sampled: n16, spanId: r15 } = t15.getPropagationContext();
                      return tx(e15, r15, n16);
                    }(r14), o5 = tL(i13 ? t5(i13) : t4(e14, r14));
                    return tC.test(s11) ? { "sentry-trace": s11, baggage: o5 } : (h.warn("Invalid sentry-trace data. Cannot generate trace data"), {});
                  }({ span: n14 }), i12 = r13["sentry-trace"], s10 = r13.baggage;
                  if (!i12)
                    return;
                  let o4 = e13.headers || ("undefined" != typeof Request && F(t13, Request) ? t13.headers : void 0);
                  if (!o4)
                    return { ...r13 };
                  if ("undefined" != typeof Headers && F(o4, Headers)) {
                    let t14 = new Headers(o4);
                    if (t14.set("sentry-trace", i12), s10) {
                      let e14 = t14.get("baggage");
                      if (e14) {
                        let n15 = eB(e14);
                        t14.set("baggage", n15 ? `${n15},${s10}` : s10);
                      } else
                        t14.set("baggage", s10);
                    }
                    return t14;
                  }
                  if (Array.isArray(o4)) {
                    let t14 = [...o4.filter((t15) => !(Array.isArray(t15) && "sentry-trace" === t15[0])).map((t15) => {
                      if (!Array.isArray(t15) || "baggage" !== t15[0] || "string" != typeof t15[1])
                        return t15;
                      {
                        let [e14, n15, ...r14] = t15;
                        return [e14, eB(n15), ...r14];
                      }
                    }), ["sentry-trace", i12]];
                    return s10 && t14.push(["baggage", s10]), t14;
                  }
                  {
                    let t14 = "baggage" in o4 ? o4.baggage : void 0, e14 = [];
                    return Array.isArray(t14) ? e14 = t14.map((t15) => "string" == typeof t15 ? eB(t15) : t15).filter((t15) => "" === t15) : t14 && e14.push(eB(t14)), s10 && e14.push(s10), { ...o4, "sentry-trace": i12, baggage: e14.length > 0 ? e14.join(",") : void 0 };
                  }
                }(e12, n13, t0() && l2 ? p2 : void 0);
                r12 && (t12.args[1] = n13, n13.headers = r12);
              }
            }(t11, a2, o2, s7, "auto.http.wintercg_fetch"), e10 && function(t12) {
              let { startTimestamp: e11, endTimestamp: n12 } = t12;
              if (n12) {
                if (t12.error)
                  e$({ category: "fetch", data: t12.fetchData, level: "error", type: "http" }, { data: t12.error, input: t12.args, startTimestamp: e11, endTimestamp: n12 });
                else {
                  let r11 = { ...t12.fetchData, status_code: t12.response && t12.response.status }, i11 = { input: t12.args, response: t12.response, startTimestamp: e11, endTimestamp: n12 }, s8 = function(t13) {
                    if (void 0 !== t13)
                      return t13 >= 400 && t13 < 500 ? "warning" : t13 >= 500 ? "error" : void 0;
                  }(r11.status_code);
                  e$({ category: "fetch", data: r11, type: "http", level: s8 }, i11);
                }
              }
            }(t11));
          });
        }, setup(t11) {
          sz.set(t11, true);
        } };
      };
      class sY {
        constructor(t10 = 30) {
          this.$ = [], this._taskProducers = [], this._bufferSize = t10;
        }
        add(t10) {
          return this._taskProducers.length >= this._bufferSize ? Promise.reject(new ea("Not adding Promise because buffer limit was reached.")) : (this._taskProducers.push(t10), Promise.resolve({}));
        }
        drain(t10) {
          let e10 = [...this._taskProducers];
          return this._taskProducers = [], new Promise((n10) => {
            let r10 = setTimeout(() => {
              t10 && t10 > 0 && n10(false);
            }, t10);
            Promise.all(e10.map((t11) => t11().then(null, () => {
            }))).then(() => {
              clearTimeout(r10), n10(true);
            });
          });
        }
      }
      function sK(t10) {
        return function(t11, e10, n10 = function(t12) {
          let e11 = [];
          function n11(t13) {
            return e11.splice(e11.indexOf(t13), 1)[0] || Promise.resolve(void 0);
          }
          return { $: e11, add: function(r10) {
            if (!(void 0 === t12 || e11.length < t12))
              return ec(new ea("Not adding Promise because buffer limit was reached."));
            let i10 = r10();
            return -1 === e11.indexOf(i10) && e11.push(i10), i10.then(() => n11(i10)).then(null, () => n11(i10).then(null, () => {
            })), i10;
          }, drain: function(t13) {
            return new el((n12, r10) => {
              let i10 = e11.length;
              if (!i10)
                return n12(true);
              let s7 = setTimeout(() => {
                t13 && t13 > 0 && n12(false);
              }, t13);
              e11.forEach((t14) => {
                eu(t14).then(() => {
                  --i10 || (clearTimeout(s7), n12(true));
                }, r10);
              });
            });
          } };
        }(t11.bufferSize || 64)) {
          let r10 = {};
          return { send: function(i10) {
            let s7 = [];
            if (et(i10, (e11, n11) => {
              let i11 = en[n11];
              if (function(t12, e12, n12 = Date.now()) {
                return (t12[e12] || t12.all || 0) > n12;
              }(r10, i11)) {
                let r11 = eF(e11, n11);
                t11.recordDroppedEvent("ratelimit_backoff", i11, r11);
              } else
                s7.push(e11);
            }), 0 === s7.length)
              return eu({});
            let o2 = t7(i10[0], s7), a2 = (e11) => {
              et(o2, (n11, r11) => {
                let i11 = eF(n11, r11);
                t11.recordDroppedEvent(e11, en[r11], i11);
              });
            };
            return n10.add(() => e10({ body: function(t12) {
              let [e11, n11] = t12, r11 = JSON.stringify(e11);
              function i11(t13) {
                "string" == typeof r11 ? r11 = "string" == typeof t13 ? r11 + t13 : [ee(r11), t13] : r11.push("string" == typeof t13 ? ee(t13) : t13);
              }
              for (let t13 of n11) {
                let [e12, n12] = t13;
                if (i11(`
${JSON.stringify(e12)}
`), "string" == typeof n12 || n12 instanceof Uint8Array)
                  i11(n12);
                else {
                  let t14;
                  try {
                    t14 = JSON.stringify(n12);
                  } catch (e13) {
                    t14 = JSON.stringify(t8(n12));
                  }
                  i11(t14);
                }
              }
              return "string" == typeof r11 ? r11 : function(t13) {
                let e12 = new Uint8Array(t13.reduce((t14, e13) => t14 + e13.length, 0)), n12 = 0;
                for (let r12 of t13)
                  e12.set(r12, n12), n12 += r12.length;
                return e12;
              }(r11);
            }(o2) }).then((t12) => (void 0 !== t12.statusCode && (t12.statusCode < 200 || t12.statusCode), r10 = function(t13, { statusCode: e11, headers: n11 }, r11 = Date.now()) {
              let i11 = { ...t13 }, s8 = n11 && n11["x-sentry-rate-limits"], o3 = n11 && n11["retry-after"];
              if (s8)
                for (let t14 of s8.trim().split(",")) {
                  let [e12, n12, , , s10] = t14.split(":", 5), o4 = parseInt(e12, 10), a3 = (isNaN(o4) ? 60 : o4) * 1e3;
                  if (n12)
                    for (let t15 of n12.split(";"))
                      "metric_bucket" === t15 ? (!s10 || s10.split(";").includes("custom")) && (i11[t15] = r11 + a3) : i11[t15] = r11 + a3;
                  else
                    i11.all = r11 + a3;
                }
              else
                o3 ? i11.all = r11 + function(t14, e12 = Date.now()) {
                  let n12 = parseInt(`${t14}`, 10);
                  if (!isNaN(n12))
                    return 1e3 * n12;
                  let r12 = Date.parse(`${t14}`);
                  return isNaN(r12) ? 6e4 : r12 - e12;
                }(o3, r11) : 429 === e11 && (i11.all = r11 + 6e4);
              return i11;
            }(r10, t12), t12), (t12) => {
              throw a2("network_error"), t12;
            })).then((t12) => t12, (t12) => {
              if (t12 instanceof ea)
                return a2("queue_overflow"), eu({});
              throw t12;
            });
          }, flush: (t12) => n10.drain(t12) };
        }(t10, function(e10) {
          let n10 = { body: e10.body, method: "POST", headers: t10.headers, ...t10.fetchOptions };
          return function(t11) {
            let e11 = tf(w());
            return e11.suppressTracing ? e11.suppressTracing(t11) : t_((e12) => (e12.setSDKProcessingMetadata({ [eU]: true }), t11()));
          }(() => fetch(t10.url, n10).then((t11) => ({ statusCode: t11.status, headers: { "x-sentry-rate-limits": t11.headers.get("X-Sentry-Rate-Limits"), "retry-after": t11.headers.get("Retry-After") } })));
        }, new sY(t10.bufferSize));
      }
      let sW = ["addListener", "on", "once", "prependListener", "prependOnceListener"];
      class sJ {
        constructor() {
          sJ.prototype.__init.call(this), sJ.prototype.__init2.call(this);
        }
        bind(t10, e10) {
          return "object" == typeof e10 && null !== e10 && "on" in e10 ? this._bindEventEmitter(t10, e10) : "function" == typeof e10 ? this._bindFunction(t10, e10) : e10;
        }
        _bindFunction(t10, e10) {
          let n10 = this, r10 = function(...r11) {
            return n10.with(t10, () => e10.apply(this, r11));
          };
          return Object.defineProperty(r10, "length", { enumerable: false, configurable: true, writable: false, value: e10.length }), r10;
        }
        _bindEventEmitter(t10, e10) {
          return void 0 !== this._getPatchMap(e10) || (this._createPatchMap(e10), sW.forEach((n10) => {
            void 0 !== e10[n10] && (e10[n10] = this._patchAddListener(e10, e10[n10], t10));
          }), "function" == typeof e10.removeListener && (e10.removeListener = this._patchRemoveListener(e10, e10.removeListener)), "function" == typeof e10.off && (e10.off = this._patchRemoveListener(e10, e10.off)), "function" == typeof e10.removeAllListeners && (e10.removeAllListeners = this._patchRemoveAllListeners(e10, e10.removeAllListeners))), e10;
        }
        _patchRemoveListener(t10, e10) {
          let n10 = this;
          return function(r10, i10) {
            let s7 = a([n10, "access", (t11) => t11._getPatchMap, "call", (e11) => e11(t10), "optionalAccess", (t11) => t11[r10]]);
            if (void 0 === s7)
              return e10.call(this, r10, i10);
            let o2 = s7.get(i10);
            return e10.call(this, r10, o2 || i10);
          };
        }
        _patchRemoveAllListeners(t10, e10) {
          let n10 = this;
          return function(r10) {
            let i10 = n10._getPatchMap(t10);
            return void 0 !== i10 && (0 == arguments.length ? n10._createPatchMap(t10) : void 0 !== i10[r10] && delete i10[r10]), e10.apply(this, arguments);
          };
        }
        _patchAddListener(t10, e10, n10) {
          let r10 = this;
          return function(i10, s7) {
            if (r10._wrapped)
              return e10.call(this, i10, s7);
            let o2 = r10._getPatchMap(t10);
            void 0 === o2 && (o2 = r10._createPatchMap(t10));
            let a2 = o2[i10];
            void 0 === a2 && (a2 = /* @__PURE__ */ new WeakMap(), o2[i10] = a2);
            let u2 = r10.bind(n10, s7);
            a2.set(s7, u2), r10._wrapped = true;
            try {
              return e10.call(this, i10, u2);
            } finally {
              r10._wrapped = false;
            }
          };
        }
        _createPatchMap(t10) {
          let e10 = /* @__PURE__ */ Object.create(null);
          return t10[this._kOtListeners] = e10, e10;
        }
        _getPatchMap(t10) {
          return t10[this._kOtListeners];
        }
        __init() {
          this._kOtListeners = Symbol("OtListeners");
        }
        __init2() {
          this._wrapped = false;
        }
      }
      class sZ extends sJ {
        constructor() {
          super();
          let t10 = c.AsyncLocalStorage;
          t10 ? this._asyncLocalStorage = new t10() : this._asyncLocalStorage = { getStore() {
          }, run(t11, e10, ...n10) {
            return e10.apply(this, n10);
          }, disable() {
          } };
        }
        active() {
          var t10;
          return t10 = this._asyncLocalStorage.getStore(), null != t10 ? t10 : nh;
        }
        with(t10, e10, n10, ...r10) {
          let i10 = null == n10 ? e10 : e10.bind(n10);
          return this._asyncLocalStorage.run(t10, i10, ...r10);
        }
        enable() {
          return this;
        }
        disable() {
          return this._asyncLocalStorage.disable(), this;
        }
      }
      let sQ = m([90, function(t10) {
        let e10 = /^\s*[-]{4,}$/, n10 = /at (?:async )?(?:(.+?)\s+\()?(?:(.+):(\d+):(\d+)?|([^)]+))\)?/;
        return (r10) => {
          let i10 = r10.match(n10);
          if (i10) {
            let e11, n11, r11, s7, o2;
            if (i10[1]) {
              let t11 = (r11 = i10[1]).lastIndexOf(".");
              if ("." === r11[t11 - 1] && t11--, t11 > 0) {
                e11 = r11.slice(0, t11), n11 = r11.slice(t11 + 1);
                let i11 = e11.indexOf(".Module");
                i11 > 0 && (r11 = r11.slice(i11 + 1), e11 = e11.slice(0, i11));
              }
              s7 = void 0;
            }
            n11 && (s7 = e11, o2 = n11), "<anonymous>" === n11 && (o2 = void 0, r11 = void 0), void 0 === r11 && (o2 = o2 || "?", r11 = s7 ? `${s7}.${o2}` : o2);
            let a2 = i10[2] && i10[2].startsWith("file://") ? i10[2].slice(7) : i10[2], u2 = "native" === i10[5];
            return a2 && a2.match(/\/[A-Z]:/) && (a2 = a2.slice(1)), a2 || !i10[5] || u2 || (a2 = i10[5]), { filename: a2 ? decodeURI(a2) : void 0, module: t10 ? t10(a2) : void 0, function: r11, lineno: eG(i10[3]), colno: eG(i10[4]), in_app: function(t11, e12 = false) {
              return !(e12 || t11 && !t11.startsWith("/") && !t11.match(/^[A-Z]:/) && !t11.startsWith(".") && !t11.match(/^[a-zA-Z]([a-zA-Z0-9.\-+])*:\/\//)) && void 0 !== t11 && !t11.includes("node_modules/");
            }(a2 || "", u2) };
          }
          if (r10.match(e10))
            return { filename: r10 };
        };
      }(void 0)]);
      function s0(t10) {
        return [eV(), eY(), eJ(), e0(), sq(), ...t10.sendDefaultPii ? [e7()] : []];
      }
      n(681);
      let s1 = { client: "client", server: "server", edgeServer: "edge-server" };
      async function s2() {
        try {
          await eL(2e3);
        } catch (t10) {
        }
      }
      s1.client, s1.server, s1.edgeServer, Symbol("polyfills");
      let s4 = /^(\S+:\\|\/?)([\s\S]*?)((?:\.{1,2}|[^/\\]+?|)(\.[^./\\]*|))(?:[/\\]*)$/;
      function s5(...t10) {
        let e10 = "", n10 = false;
        for (let r10 = t10.length - 1; r10 >= -1 && !n10; r10--) {
          let i10 = r10 >= 0 ? t10[r10] : "/";
          i10 && (e10 = `${i10}/${e10}`, n10 = "/" === i10.charAt(0));
        }
        return e10 = function(t11, e11) {
          let n11 = 0;
          for (let e12 = t11.length - 1; e12 >= 0; e12--) {
            let r10 = t11[e12];
            "." === r10 ? t11.splice(e12, 1) : ".." === r10 ? (t11.splice(e12, 1), n11++) : n11 && (t11.splice(e12, 1), n11--);
          }
          if (e11)
            for (; n11--; n11)
              t11.unshift("..");
          return t11;
        }(e10.split("/").filter((t11) => !!t11), !n10).join("/"), (n10 ? "/" : "") + e10 || ".";
      }
      function s3(t10) {
        let e10 = 0;
        for (; e10 < t10.length && "" === t10[e10]; e10++)
          ;
        let n10 = t10.length - 1;
        for (; n10 >= 0 && "" === t10[n10]; n10--)
          ;
        return e10 > n10 ? [] : t10.slice(e10, n10 - e10 + 1);
      }
      let s9 = (t10 = {}) => {
        let e10 = t10.root, n10 = t10.prefix || "app:///", r10 = "window" in c && void 0 !== c.window, i10 = t10.iteratee || function({ isBrowser: t11, root: e11, prefix: n11 }) {
          return (r11) => {
            if (!r11.filename)
              return r11;
            let i11 = /^[a-zA-Z]:\\/.test(r11.filename) || r11.filename.includes("\\") && !r11.filename.includes("/"), s7 = /^\//.test(r11.filename);
            if (t11) {
              if (e11) {
                let t12 = r11.filename;
                0 === t12.indexOf(e11) && (r11.filename = t12.replace(e11, n11));
              }
            } else if (i11 || s7) {
              let t12;
              let s8 = i11 ? r11.filename.replace(/^[a-zA-Z]:/, "").replace(/\\/g, "/") : r11.filename, o2 = e11 ? function(t13, e12) {
                t13 = s5(t13).slice(1), e12 = s5(e12).slice(1);
                let n12 = s3(t13.split("/")), r12 = s3(e12.split("/")), i12 = Math.min(n12.length, r12.length), s10 = i12;
                for (let t14 = 0; t14 < i12; t14++)
                  if (n12[t14] !== r12[t14]) {
                    s10 = t14;
                    break;
                  }
                let o3 = [];
                for (let t14 = s10; t14 < n12.length; t14++)
                  o3.push("..");
                return (o3 = o3.concat(r12.slice(s10))).join("/");
              }(e11, s8) : function(t13) {
                let e12 = t13.length > 1024 ? `<truncated>${t13.slice(-1024)}` : t13, n12 = s4.exec(e12);
                return n12 ? n12.slice(1) : [];
              }(s8)[2] || "";
              r11.filename = `${n11}${o2}`;
            }
            return r11;
          };
        }({ isBrowser: r10, root: e10, prefix: n10 });
        return { name: "RewriteFrames", processEvent(t11) {
          let e11 = t11;
          return t11.exception && Array.isArray(t11.exception.values) && (e11 = function(t12) {
            try {
              return { ...t12, exception: { ...t12.exception, values: t12.exception.values.map((t13) => {
                var e12;
                return { ...t13, ...t13.stacktrace && { stacktrace: { ...e12 = t13.stacktrace, frames: e12 && e12.frames && e12.frames.map((t14) => i10(t14)) } } };
              }) } };
            } catch (e12) {
              return t12;
            }
          }(e11)), e11;
        } };
      }, s6 = ({ distDirName: t10 }) => {
        let e10 = t10.replace(/(\/|\\)$/, ""), n10 = RegExp(`.*${e10.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d")}`);
        return { ...s9({ iteratee: (t11) => (t11.filename = a([t11, "access", (t12) => t12.filename, "optionalAccess", (t12) => t12.replace, "call", (t12) => t12(n10, "app:///_next")]), t11) }), name: "DistDirRewriteFrames" };
      };
      !function(t10 = {}) {
        if (tq(), "phase-production-build" === process.env.NEXT_PHASE)
          return;
        let e10 = s0(t10), n10 = ".next";
        n10 && e10.push(s6({ distDirName: n10 }));
        let r10 = { defaultIntegrations: e10, ...t10 };
        tK(r10, "nextjs");
        let i10 = function(t11 = {}) {
          var e11;
          if (function() {
            var t12;
            function e12() {
              return si(nj.active()) || { scope: ts(), isolationScope: to() };
            }
            function n12() {
              return e12().scope;
            }
            function r11() {
              return e12().isolationScope;
            }
            t12 = { withScope: function(t13) {
              let e13 = nj.active();
              return nj.with(e13, () => t13(n12()));
            }, withSetScope: function(t13, e13) {
              let n13 = nj.active();
              return nj.with(n13.setValue(se, t13), () => e13(t13));
            }, withSetIsolationScope: function(t13, e13) {
              let n13 = nj.active();
              return nj.with(n13.setValue(sn, t13), () => e13(r11()));
            }, withIsolationScope: function(t13) {
              let e13 = nj.active();
              return nj.with(e13.setValue(st, true), () => t13(r11()));
            }, getCurrentScope: n12, getIsolationScope: r11, startSpan: sE, startSpanManual: sS, startInactiveSpan: sT, getActiveSpan: sf, suppressTracing: sP, getTraceData: sw, continueTrace: sI, withActiveSpan: sb }, C(w()).acs = t12;
          }(), td().update(t11.initialScope), void 0 === t11.defaultIntegrations && (t11.defaultIntegrations = s0(t11)), void 0 === t11.dsn && process.env.SENTRY_DSN && (t11.dsn = process.env.SENTRY_DSN), void 0 === t11.tracesSampleRate && process.env.SENTRY_TRACES_SAMPLE_RATE) {
            let e12 = parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE);
            isFinite(e12) && (t11.tracesSampleRate = e12);
          }
          if (void 0 === t11.release) {
            let e12 = function(t12) {
              if (process.env.SENTRY_RELEASE)
                return process.env.SENTRY_RELEASE;
              if (c.SENTRY_RELEASE && c.SENTRY_RELEASE.id)
                return c.SENTRY_RELEASE.id;
              let e13 = process.env.GITHUB_SHA || process.env.CI_MERGE_REQUEST_SOURCE_BRANCH_SHA || process.env.CI_BUILD_REF || process.env.CI_COMMIT_SHA || process.env.BITBUCKET_COMMIT, n12 = process.env.APPVEYOR_PULL_REQUEST_HEAD_COMMIT || process.env.APPVEYOR_REPO_COMMIT || process.env.CODEBUILD_RESOLVED_SOURCE_VERSION || process.env.AWS_COMMIT_ID || process.env.BUILD_SOURCEVERSION || process.env.GIT_CLONE_COMMIT_HASH || process.env.BUDDY_EXECUTION_REVISION || process.env.BUILDKITE_COMMIT || process.env.CIRCLE_SHA1 || process.env.CIRRUS_CHANGE_IN_REPO || process.env.CF_REVISION || process.env.CM_COMMIT || process.env.CF_PAGES_COMMIT_SHA || process.env.DRONE_COMMIT_SHA || process.env.FC_GIT_COMMIT_SHA || process.env.HEROKU_TEST_RUN_COMMIT_VERSION || process.env.HEROKU_SLUG_COMMIT || process.env.RAILWAY_GIT_COMMIT_SHA || process.env.RENDER_GIT_COMMIT || process.env.SEMAPHORE_GIT_SHA || process.env.TRAVIS_PULL_REQUEST_SHA || process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_GITHUB_COMMIT_SHA || process.env.VERCEL_GITLAB_COMMIT_SHA || process.env.VERCEL_BITBUCKET_COMMIT_SHA || process.env.ZEIT_GITHUB_COMMIT_SHA || process.env.ZEIT_GITLAB_COMMIT_SHA || process.env.ZEIT_BITBUCKET_COMMIT_SHA, r11 = process.env.CI_COMMIT_ID || process.env.SOURCE_COMMIT || process.env.SOURCE_VERSION || process.env.GIT_COMMIT || process.env.COMMIT_REF || process.env.BUILD_VCS_NUMBER || process.env.CI_COMMIT_SHA;
              return e13 || n12 || r11 || void 0;
            }();
            void 0 !== e12 ? t11.release = e12 : t11.autoSessionTracking = false;
          }
          t11.environment = t11.environment || process.env.SENTRY_ENVIRONMENT || function(t12) {
            let e12 = process.env.VERCEL_ENV;
            return e12 ? `vercel-${e12}` : void 0;
          }() || "production", void 0 === t11.autoSessionTracking && void 0 !== t11.dsn && (t11.autoSessionTracking = true);
          let n11 = new rv({ ...t11, stackParser: Array.isArray(e11 = t11.stackParser || sQ) ? m(...e11) : e11, integrations: function(t12) {
            let e12;
            let n12 = t12.defaultIntegrations || [], r11 = t12.integrations;
            if (n12.forEach((t13) => {
              t13.isDefaultInstance = true;
            }), Array.isArray(r11))
              e12 = [...n12, ...r11];
            else if ("function" == typeof r11) {
              let t13 = r11(n12);
              e12 = Array.isArray(t13) ? t13 : [t13];
            } else
              e12 = n12;
            let i11 = function(t13) {
              let e13 = {};
              return t13.forEach((t14) => {
                let { name: n13 } = t14, r12 = e13[n13];
                r12 && !r12.isDefaultInstance && t14.isDefaultInstance || (e13[n13] = t14);
              }), Object.values(e13);
            }(e12), s7 = i11.findIndex((t13) => "Debug" === t13.name);
            if (s7 > -1) {
              let [t13] = i11.splice(s7, 1);
              i11.push(t13);
            }
            return i11;
          }(t11), transport: t11.transport || sK });
          return td().setClient(n11), n11.init(), t11.skipOpenTelemetrySetup || function(t12) {
            t12.getOptions().debug && function() {
              let t13 = new Proxy(h, { get: (t14, e13, n13) => Reflect.get(t14, "verbose" === e13 ? "debug" : e13, n13) });
              n7.disable(), n7.setLogger(t13, ni.DEBUG);
            }();
            let e12 = new i1({ sampler: new sX(t12), resource: new iP({ "service.name": "edge", "service.namespace": "sentry", "service.version": u }), forceFlushTimeoutMillis: 500, spanProcessors: [new sV({ timeout: t12.getOptions().maxSpanWaitDuration })] }), n12 = function(t13) {
              class e13 extends t13 {
                constructor(...t14) {
                  super(...t14), sh("SentryContextManager");
                }
                with(t14, e14, n13, ...r11) {
                  let i11 = si(t14), s7 = sC([i11, "optionalAccess", (t15) => t15.scope]) || td(), o2 = sC([i11, "optionalAccess", (t15) => t15.isolationScope]) || th(), a2 = true === t14.getValue(st), u2 = t14.getValue(se), c2 = t14.getValue(sn), l2 = u2 || s7.clone(), p2 = ss(t14, { scope: l2, isolationScope: c2 || (a2 ? o2.clone() : o2) }).deleteValue(st).deleteValue(se).deleteValue(sn);
                  return X(l2, sr, p2), super.with(p2, e14, n13, ...r11);
                }
              }
              return e13;
            }(sZ);
            e12.register({ propagator: new sg(), contextManager: new n12() }), t12.traceProvider = e12;
          }(n11), function(t12) {
            t12.on("createDsc", (t13, e12) => {
              if (!e12)
                return;
              let n12 = (tU(e12).data || {})[ty], { description: r11 } = e12.name ? sc(e12) : { description: void 0 };
              if ("url" !== n12 && r11 && (t13.transaction = r11), t0()) {
                let n13 = sa(e12.spanContext());
                t13.sampled = void 0 == n13 ? void 0 : String(n13);
              }
            });
          }(n11), function(t12) {
            t12.on("preprocessEvent", (t13) => {
              let e12 = sf();
              if (!e12 || "transaction" === t13.type)
                return;
              t13.contexts = { trace: tk(e12), ...t13.contexts };
              let n12 = tV(e12);
              return t13.sdkProcessingMetadata = { dynamicSamplingContext: t5(n12), ...t13.sdkProcessingMetadata }, t13;
            });
          }(n11), n11;
        }(r10);
        a([i10, "optionalAccess", (t11) => t11.on, "call", (t11) => t11("spanStart", (t12) => {
          let e11 = tU(t12).data;
          void 0 !== a([e11, "optionalAccess", (t13) => t13["next.span_type"]]) && t12.setAttribute(tT, "auto"), "Middleware.execute" === a([e11, "optionalAccess", (t13) => t13["next.span_type"]]) && (t12.setAttribute(tS, "http.server.middleware"), t12.setAttribute(ty, "url"));
        })]), a([i10, "optionalAccess", (t11) => t11.on, "call", (t11) => t11("preprocessEvent", (t12) => {
          "transaction" === t12.type && "Middleware.execute" === a([t12, "access", (t13) => t13.contexts, "optionalAccess", (t13) => t13.trace, "optionalAccess", (t13) => t13.data, "optionalAccess", (t13) => t13["next.span_type"]]) && a([t12, "access", (t13) => t13.contexts, "optionalAccess", (t13) => t13.trace, "optionalAccess", (t13) => t13.data, "optionalAccess", (t13) => t13["next.span_name"]]) && t12.transaction && (t12.transaction = tJ(t12.contexts.trace.data["next.span_name"]));
        })]), a([i10, "optionalAccess", (t11) => t11.on, "call", (t11) => t11("spanEnd", (t12) => {
          t12 === tV(t12) && function(t13) {
            let e11 = c[Symbol.for("@vercel/request-context")], n11 = e11 && e11.get && e11.get() ? e11.get() : {};
            n11 && n11.waitUntil && n11.waitUntil(t13);
          }(s2());
        })]);
      }({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, enabled: true, tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 0.1), debug: false });
    }, 285: (t, e, n) => {
      "use strict";
      async function r() {
        await Promise.resolve().then(n.bind(n, 596));
      }
      n.r(e), n.d(e, { register: () => r }), globalThis._sentryRewritesTunnelPath = "/monitoring", globalThis.SENTRY_RELEASE = { id: "aWQ1z1ZMaFgPZl9v-uZ46" }, globalThis._sentryBasePath = void 0, globalThis._sentryRewriteFramesDistDir = ".next";
    }, 681: (t) => {
      "use strict";
      t.exports = ["chrome 64", "edge 79", "firefox 67", "opera 51", "safari 12"];
    } }, (t) => {
      var e = t(t.s = 285);
      (_ENTRIES = "undefined" == typeof _ENTRIES ? {} : _ENTRIES).middleware_instrumentation = e;
    }]);
  }
});

// .next/prerender-manifest.js
var require_prerender_manifest = __commonJS({
  ".next/prerender-manifest.js"() {
    "use strict";
    self.__PRERENDER_MANIFEST = '{"version":4,"routes":{},"dynamicRoutes":{},"notFoundRoutes":[],"preview":{"previewModeId":"process.env.__NEXT_PREVIEW_MODE_ID","previewModeSigningKey":"process.env.__NEXT_PREVIEW_MODE_SIGNING_KEY","previewModeEncryptionKey":"process.env.__NEXT_PREVIEW_MODE_ENCRYPTION_KEY"}}';
  }
});

// .next/server/edge-runtime-webpack.js
var require_edge_runtime_webpack = __commonJS({
  ".next/server/edge-runtime-webpack.js"() {
    "use strict";
    !function() {
      try {
        var e = "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {}, r = new e.Error().stack;
        r && (e._sentryDebugIds = e._sentryDebugIds || {}, e._sentryDebugIds[r] = "5a89aa5a-d2cf-49a4-b370-919b0a15c0f8", e._sentryDebugIdIdentifier = "sentry-dbid-5a89aa5a-d2cf-49a4-b370-919b0a15c0f8");
      } catch (e2) {
      }
    }(), (() => {
      "use strict";
      var e = {}, r = {};
      function t(n) {
        var o = r[n];
        if (void 0 !== o)
          return o.exports;
        var a = r[n] = { exports: {} }, i = true;
        try {
          e[n](a, a.exports, t), i = false;
        } finally {
          i && delete r[n];
        }
        return a.exports;
      }
      t.m = e, t.amdO = {}, (() => {
        var e2 = [];
        t.O = (r2, n, o, a) => {
          if (n) {
            a = a || 0;
            for (var i = e2.length; i > 0 && e2[i - 1][2] > a; i--)
              e2[i] = e2[i - 1];
            e2[i] = [n, o, a];
            return;
          }
          for (var f = 1 / 0, i = 0; i < e2.length; i++) {
            for (var [n, o, a] = e2[i], d = true, l = 0; l < n.length; l++)
              f >= a && Object.keys(t.O).every((e3) => t.O[e3](n[l])) ? n.splice(l--, 1) : (d = false, a < f && (f = a));
            if (d) {
              e2.splice(i--, 1);
              var u = o();
              void 0 !== u && (r2 = u);
            }
          }
          return r2;
        };
      })(), t.n = (e2) => {
        var r2 = e2 && e2.__esModule ? () => e2.default : () => e2;
        return t.d(r2, { a: r2 }), r2;
      }, t.d = (e2, r2) => {
        for (var n in r2)
          t.o(r2, n) && !t.o(e2, n) && Object.defineProperty(e2, n, { enumerable: true, get: r2[n] });
      }, t.g = function() {
        if ("object" == typeof globalThis)
          return globalThis;
        try {
          return this || Function("return this")();
        } catch (e2) {
          if ("object" == typeof window)
            return window;
        }
      }(), t.o = (e2, r2) => Object.prototype.hasOwnProperty.call(e2, r2), t.r = (e2) => {
        "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e2, Symbol.toStringTag, { value: "Module" }), Object.defineProperty(e2, "__esModule", { value: true });
      }, (() => {
        var e2 = { 993: 0 };
        t.O.j = (r3) => 0 === e2[r3];
        var r2 = (r3, n2) => {
          var o, a, [i, f, d] = n2, l = 0;
          if (i.some((r4) => 0 !== e2[r4])) {
            for (o in f)
              t.o(f, o) && (t.m[o] = f[o]);
            if (d)
              var u = d(t);
          }
          for (r3 && r3(n2); l < i.length; l++)
            a = i[l], t.o(e2, a) && e2[a] && e2[a][0](), e2[a] = 0;
          return t.O(u);
        }, n = self.webpackChunk_N_E = self.webpackChunk_N_E || [];
        n.forEach(r2.bind(null, 0)), n.push = r2.bind(null, n.push.bind(n));
      })();
    })();
  }
});

// node-built-in-modules:node:async_hooks
var node_async_hooks_exports = {};
import * as node_async_hooks_star from "node:async_hooks";
var init_node_async_hooks = __esm({
  "node-built-in-modules:node:async_hooks"() {
    __reExport(node_async_hooks_exports, node_async_hooks_star);
  }
});

// .next/server/src/middleware.js
var require_middleware = __commonJS({
  ".next/server/src/middleware.js"() {
    "use strict";
    !function() {
      try {
        var e = "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {}, t = new e.Error().stack;
        t && (e._sentryDebugIds = e._sentryDebugIds || {}, e._sentryDebugIds[t] = "0f2c6b11-e180-45cb-8c4f-259e59523cc1", e._sentryDebugIdIdentifier = "sentry-dbid-0f2c6b11-e180-45cb-8c4f-259e59523cc1");
      } catch (e2) {
      }
    }(), (self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([[727], { 949: (e) => {
      "use strict";
      e.exports = (init_node_async_hooks(), __toCommonJS(node_async_hooks_exports));
    }, 195: (e) => {
      "use strict";
      e.exports = (init_node_buffer(), __toCommonJS(node_buffer_exports));
    }, 383: (e, t, r) => {
      "use strict";
      let n, i, o, s;
      r.r(t), r.d(t, { default: () => il });
      var a, u, l, c, d, h, p, f, g, m, y, v, w, b, _ = {};
      async function x() {
        let e10 = "_ENTRIES" in globalThis && _ENTRIES.middleware_instrumentation && (await _ENTRIES.middleware_instrumentation).register;
        if (e10)
          try {
            await e10();
          } catch (e11) {
            throw e11.message = `An error occurred while loading instrumentation hook: ${e11.message}`, e11;
          }
      }
      r.r(_), r.d(_, { config: () => it, default: () => io, middleware: () => ii });
      let S = null;
      function k() {
        return S || (S = x()), S;
      }
      function E(e10) {
        return `The edge runtime does not support Node.js '${e10}' module.
Learn More: https://nextjs.org/docs/messages/node-module-in-edge-runtime`;
      }
      process !== r.g.process && (process.env = r.g.process.env, r.g.process = process), Object.defineProperty(globalThis, "__import_unsupported", { value: function(e10) {
        let t10 = new Proxy(function() {
        }, { get(t11, r10) {
          if ("then" === r10)
            return {};
          throw Error(E(e10));
        }, construct() {
          throw Error(E(e10));
        }, apply(r10, n10, i2) {
          if ("function" == typeof i2[0])
            return i2[0](t10);
          throw Error(E(e10));
        } });
        return new Proxy({}, { get: () => t10 });
      }, enumerable: false, configurable: false }), k();
      var C = r(907), R = r(693);
      let O = Symbol("response"), T = Symbol("passThrough"), A = Symbol("waitUntil");
      class N {
        constructor(e10) {
          this[A] = [], this[T] = false;
        }
        respondWith(e10) {
          this[O] || (this[O] = Promise.resolve(e10));
        }
        passThroughOnException() {
          this[T] = true;
        }
        waitUntil(e10) {
          this[A].push(e10);
        }
      }
      class I extends N {
        constructor(e10) {
          super(e10.request), this.sourcePage = e10.page;
        }
        get request() {
          throw new C.qJ({ page: this.sourcePage });
        }
        respondWith() {
          throw new C.qJ({ page: this.sourcePage });
        }
      }
      var P = r(71), L = r(574);
      function $(e10, t10) {
        let r10 = "string" == typeof t10 ? new URL(t10) : t10, n10 = new URL(e10, t10), i2 = r10.protocol + "//" + r10.host;
        return n10.protocol + "//" + n10.host === i2 ? n10.toString().replace(i2, "") : n10.toString();
      }
      var j = r(403);
      let q = [["RSC"], ["Next-Router-State-Tree"], ["Next-Router-Prefetch"]], M = ["__nextFallback", "__nextLocale", "__nextInferredLocaleFromDefault", "__nextDefaultLocale", "__nextIsNotFound", "_rsc"], D = ["__nextDataReq"], U = "nxtP", B = { shared: "shared", reactServerComponents: "rsc", serverSideRendering: "ssr", actionBrowser: "action-browser", api: "api", middleware: "middleware", instrument: "instrument", edgeAsset: "edge-asset", appPagesBrowser: "app-pages-browser", appMetadataRoute: "app-metadata-route", appRouteHandler: "app-route-handler" };
      ({ ...B, GROUP: { serverOnly: [B.reactServerComponents, B.actionBrowser, B.appMetadataRoute, B.appRouteHandler, B.instrument], clientOnly: [B.serverSideRendering, B.appPagesBrowser], nonClientServerTarget: [B.middleware, B.api], app: [B.reactServerComponents, B.actionBrowser, B.appMetadataRoute, B.appRouteHandler, B.serverSideRendering, B.appPagesBrowser, B.shared, B.instrument] } });
      class F {
        static get(e10, t10, r10) {
          let n10 = Reflect.get(e10, t10, r10);
          return "function" == typeof n10 ? n10.bind(e10) : n10;
        }
        static set(e10, t10, r10, n10) {
          return Reflect.set(e10, t10, r10, n10);
        }
        static has(e10, t10) {
          return Reflect.has(e10, t10);
        }
        static deleteProperty(e10, t10) {
          return Reflect.deleteProperty(e10, t10);
        }
      }
      class H extends Error {
        constructor() {
          super("Headers cannot be modified. Read more: https://nextjs.org/docs/app/api-reference/functions/headers");
        }
        static callable() {
          throw new H();
        }
      }
      class V extends Headers {
        constructor(e10) {
          super(), this.headers = new Proxy(e10, { get(t10, r10, n10) {
            if ("symbol" == typeof r10)
              return F.get(t10, r10, n10);
            let i2 = r10.toLowerCase(), o2 = Object.keys(e10).find((e11) => e11.toLowerCase() === i2);
            if (void 0 !== o2)
              return F.get(t10, o2, n10);
          }, set(t10, r10, n10, i2) {
            if ("symbol" == typeof r10)
              return F.set(t10, r10, n10, i2);
            let o2 = r10.toLowerCase(), s2 = Object.keys(e10).find((e11) => e11.toLowerCase() === o2);
            return F.set(t10, s2 ?? r10, n10, i2);
          }, has(t10, r10) {
            if ("symbol" == typeof r10)
              return F.has(t10, r10);
            let n10 = r10.toLowerCase(), i2 = Object.keys(e10).find((e11) => e11.toLowerCase() === n10);
            return void 0 !== i2 && F.has(t10, i2);
          }, deleteProperty(t10, r10) {
            if ("symbol" == typeof r10)
              return F.deleteProperty(t10, r10);
            let n10 = r10.toLowerCase(), i2 = Object.keys(e10).find((e11) => e11.toLowerCase() === n10);
            return void 0 === i2 || F.deleteProperty(t10, i2);
          } });
        }
        static seal(e10) {
          return new Proxy(e10, { get(e11, t10, r10) {
            switch (t10) {
              case "append":
              case "delete":
              case "set":
                return H.callable;
              default:
                return F.get(e11, t10, r10);
            }
          } });
        }
        merge(e10) {
          return Array.isArray(e10) ? e10.join(", ") : e10;
        }
        static from(e10) {
          return e10 instanceof Headers ? e10 : new V(e10);
        }
        append(e10, t10) {
          let r10 = this.headers[e10];
          "string" == typeof r10 ? this.headers[e10] = [r10, t10] : Array.isArray(r10) ? r10.push(t10) : this.headers[e10] = t10;
        }
        delete(e10) {
          delete this.headers[e10];
        }
        get(e10) {
          let t10 = this.headers[e10];
          return void 0 !== t10 ? this.merge(t10) : null;
        }
        has(e10) {
          return void 0 !== this.headers[e10];
        }
        set(e10, t10) {
          this.headers[e10] = t10;
        }
        forEach(e10, t10) {
          for (let [r10, n10] of this.entries())
            e10.call(t10, n10, r10, this);
        }
        *entries() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = e10.toLowerCase(), r10 = this.get(t10);
            yield [t10, r10];
          }
        }
        *keys() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = e10.toLowerCase();
            yield t10;
          }
        }
        *values() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = this.get(e10);
            yield t10;
          }
        }
        [Symbol.iterator]() {
          return this.entries();
        }
      }
      var z = r(862);
      let G = Error("Invariant: AsyncLocalStorage accessed in runtime where it is not available");
      class W {
        disable() {
          throw G;
        }
        getStore() {
        }
        run() {
          throw G;
        }
        exit() {
          throw G;
        }
        enterWith() {
          throw G;
        }
      }
      let J = globalThis.AsyncLocalStorage;
      function X() {
        return J ? new J() : new W();
      }
      let K = X();
      class Q extends Error {
        constructor() {
          super("Cookies can only be modified in a Server Action or Route Handler. Read more: https://nextjs.org/docs/app/api-reference/functions/cookies#cookiessetname-value-options");
        }
        static callable() {
          throw new Q();
        }
      }
      class Y {
        static seal(e10) {
          return new Proxy(e10, { get(e11, t10, r10) {
            switch (t10) {
              case "clear":
              case "delete":
              case "set":
                return Q.callable;
              default:
                return F.get(e11, t10, r10);
            }
          } });
        }
      }
      let Z = Symbol.for("next.mutated.cookies");
      class ee {
        static wrap(e10, t10) {
          let r10 = new z.n(new Headers());
          for (let t11 of e10.getAll())
            r10.set(t11);
          let n10 = [], i2 = /* @__PURE__ */ new Set(), o2 = () => {
            let e11 = K.getStore();
            if (e11 && (e11.pathWasRevalidated = true), n10 = r10.getAll().filter((e12) => i2.has(e12.name)), t10) {
              let e12 = [];
              for (let t11 of n10) {
                let r11 = new z.n(new Headers());
                r11.set(t11), e12.push(r11.toString());
              }
              t10(e12);
            }
          };
          return new Proxy(r10, { get(e11, t11, r11) {
            switch (t11) {
              case Z:
                return n10;
              case "delete":
                return function(...t12) {
                  i2.add("string" == typeof t12[0] ? t12[0] : t12[0].name);
                  try {
                    e11.delete(...t12);
                  } finally {
                    o2();
                  }
                };
              case "set":
                return function(...t12) {
                  i2.add("string" == typeof t12[0] ? t12[0] : t12[0].name);
                  try {
                    return e11.set(...t12);
                  } finally {
                    o2();
                  }
                };
              default:
                return F.get(e11, t11, r11);
            }
          } });
        }
      }
      (function(e10) {
        e10.handleRequest = "BaseServer.handleRequest", e10.run = "BaseServer.run", e10.pipe = "BaseServer.pipe", e10.getStaticHTML = "BaseServer.getStaticHTML", e10.render = "BaseServer.render", e10.renderToResponseWithComponents = "BaseServer.renderToResponseWithComponents", e10.renderToResponse = "BaseServer.renderToResponse", e10.renderToHTML = "BaseServer.renderToHTML", e10.renderError = "BaseServer.renderError", e10.renderErrorToResponse = "BaseServer.renderErrorToResponse", e10.renderErrorToHTML = "BaseServer.renderErrorToHTML", e10.render404 = "BaseServer.render404";
      })(a || (a = {})), function(e10) {
        e10.loadDefaultErrorComponents = "LoadComponents.loadDefaultErrorComponents", e10.loadComponents = "LoadComponents.loadComponents";
      }(u || (u = {})), function(e10) {
        e10.getRequestHandler = "NextServer.getRequestHandler", e10.getServer = "NextServer.getServer", e10.getServerRequestHandler = "NextServer.getServerRequestHandler", e10.createServer = "createServer.createServer";
      }(l || (l = {})), function(e10) {
        e10.compression = "NextNodeServer.compression", e10.getBuildId = "NextNodeServer.getBuildId", e10.createComponentTree = "NextNodeServer.createComponentTree", e10.clientComponentLoading = "NextNodeServer.clientComponentLoading", e10.getLayoutOrPageModule = "NextNodeServer.getLayoutOrPageModule", e10.generateStaticRoutes = "NextNodeServer.generateStaticRoutes", e10.generateFsStaticRoutes = "NextNodeServer.generateFsStaticRoutes", e10.generatePublicRoutes = "NextNodeServer.generatePublicRoutes", e10.generateImageRoutes = "NextNodeServer.generateImageRoutes.route", e10.sendRenderResult = "NextNodeServer.sendRenderResult", e10.proxyRequest = "NextNodeServer.proxyRequest", e10.runApi = "NextNodeServer.runApi", e10.render = "NextNodeServer.render", e10.renderHTML = "NextNodeServer.renderHTML", e10.imageOptimizer = "NextNodeServer.imageOptimizer", e10.getPagePath = "NextNodeServer.getPagePath", e10.getRoutesManifest = "NextNodeServer.getRoutesManifest", e10.findPageComponents = "NextNodeServer.findPageComponents", e10.getFontManifest = "NextNodeServer.getFontManifest", e10.getServerComponentManifest = "NextNodeServer.getServerComponentManifest", e10.getRequestHandler = "NextNodeServer.getRequestHandler", e10.renderToHTML = "NextNodeServer.renderToHTML", e10.renderError = "NextNodeServer.renderError", e10.renderErrorToHTML = "NextNodeServer.renderErrorToHTML", e10.render404 = "NextNodeServer.render404", e10.startResponse = "NextNodeServer.startResponse", e10.route = "route", e10.onProxyReq = "onProxyReq", e10.apiResolver = "apiResolver", e10.internalFetch = "internalFetch";
      }(c || (c = {})), (d || (d = {})).startServer = "startServer.startServer", function(e10) {
        e10.getServerSideProps = "Render.getServerSideProps", e10.getStaticProps = "Render.getStaticProps", e10.renderToString = "Render.renderToString", e10.renderDocument = "Render.renderDocument", e10.createBodyResult = "Render.createBodyResult";
      }(h || (h = {})), function(e10) {
        e10.renderToString = "AppRender.renderToString", e10.renderToReadableStream = "AppRender.renderToReadableStream", e10.getBodyResult = "AppRender.getBodyResult", e10.fetch = "AppRender.fetch";
      }(p || (p = {})), (f || (f = {})).executeRoute = "Router.executeRoute", (g || (g = {})).runHandler = "Node.runHandler", (m || (m = {})).runHandler = "AppRouteRouteHandlers.runHandler", function(e10) {
        e10.generateMetadata = "ResolveMetadata.generateMetadata", e10.generateViewport = "ResolveMetadata.generateViewport";
      }(y || (y = {})), (v || (v = {})).execute = "Middleware.execute";
      let et = ["Middleware.execute", "BaseServer.handleRequest", "Render.getServerSideProps", "Render.getStaticProps", "AppRender.fetch", "AppRender.getBodyResult", "Render.renderDocument", "Node.runHandler", "AppRouteRouteHandlers.runHandler", "ResolveMetadata.generateMetadata", "ResolveMetadata.generateViewport", "NextNodeServer.createComponentTree", "NextNodeServer.findPageComponents", "NextNodeServer.getLayoutOrPageModule", "NextNodeServer.startResponse", "NextNodeServer.clientComponentLoading"], er = ["NextNodeServer.findPageComponents", "NextNodeServer.createComponentTree", "NextNodeServer.clientComponentLoading"], { context: en, propagation: ei, trace: eo, SpanStatusCode: es, SpanKind: ea, ROOT_CONTEXT: eu } = n = r(478), el = (e10) => null !== e10 && "object" == typeof e10 && "function" == typeof e10.then, ec = (e10, t10) => {
        (null == t10 ? void 0 : t10.bubble) === true ? e10.setAttribute("next.bubble", true) : (t10 && e10.recordException(t10), e10.setStatus({ code: es.ERROR, message: null == t10 ? void 0 : t10.message })), e10.end();
      }, ed = /* @__PURE__ */ new Map(), eh = n.createContextKey("next.rootSpanId"), ep = 0, ef = () => ep++;
      class eg {
        getTracerInstance() {
          return eo.getTracer("next.js", "0.0.1");
        }
        getContext() {
          return en;
        }
        getActiveScopeSpan() {
          return eo.getSpan(null == en ? void 0 : en.active());
        }
        withPropagatedContext(e10, t10, r10) {
          let n10 = en.active();
          if (eo.getSpanContext(n10))
            return t10();
          let i2 = ei.extract(n10, e10, r10);
          return en.with(i2, t10);
        }
        trace(...e10) {
          var t10;
          let [r10, n10, i2] = e10, { fn: o2, options: s2 } = "function" == typeof n10 ? { fn: n10, options: {} } : { fn: i2, options: { ...n10 } }, a2 = s2.spanName ?? r10;
          if (!et.includes(r10) && "1" !== process.env.NEXT_OTEL_VERBOSE || s2.hideSpan)
            return o2();
          let u2 = this.getSpanContext((null == s2 ? void 0 : s2.parentSpan) ?? this.getActiveScopeSpan()), l2 = false;
          u2 ? (null == (t10 = eo.getSpanContext(u2)) ? void 0 : t10.isRemote) && (l2 = true) : (u2 = (null == en ? void 0 : en.active()) ?? eu, l2 = true);
          let c2 = ef();
          return s2.attributes = { "next.span_name": a2, "next.span_type": r10, ...s2.attributes }, en.with(u2.setValue(eh, c2), () => this.getTracerInstance().startActiveSpan(a2, s2, (e11) => {
            let t11 = "performance" in globalThis ? globalThis.performance.now() : void 0, n11 = () => {
              ed.delete(c2), t11 && process.env.NEXT_OTEL_PERFORMANCE_PREFIX && er.includes(r10 || "") && performance.measure(`${process.env.NEXT_OTEL_PERFORMANCE_PREFIX}:next-${(r10.split(".").pop() || "").replace(/[A-Z]/g, (e12) => "-" + e12.toLowerCase())}`, { start: t11, end: performance.now() });
            };
            l2 && ed.set(c2, new Map(Object.entries(s2.attributes ?? {})));
            try {
              if (o2.length > 1)
                return o2(e11, (t13) => ec(e11, t13));
              let t12 = o2(e11);
              if (el(t12))
                return t12.then((t13) => (e11.end(), t13)).catch((t13) => {
                  throw ec(e11, t13), t13;
                }).finally(n11);
              return e11.end(), n11(), t12;
            } catch (t12) {
              throw ec(e11, t12), n11(), t12;
            }
          }));
        }
        wrap(...e10) {
          let t10 = this, [r10, n10, i2] = 3 === e10.length ? e10 : [e10[0], {}, e10[1]];
          return et.includes(r10) || "1" === process.env.NEXT_OTEL_VERBOSE ? function() {
            let e11 = n10;
            "function" == typeof e11 && "function" == typeof i2 && (e11 = e11.apply(this, arguments));
            let o2 = arguments.length - 1, s2 = arguments[o2];
            if ("function" != typeof s2)
              return t10.trace(r10, e11, () => i2.apply(this, arguments));
            {
              let n11 = t10.getContext().bind(en.active(), s2);
              return t10.trace(r10, e11, (e12, t11) => (arguments[o2] = function(e13) {
                return null == t11 || t11(e13), n11.apply(this, arguments);
              }, i2.apply(this, arguments)));
            }
          } : i2;
        }
        startSpan(...e10) {
          let [t10, r10] = e10, n10 = this.getSpanContext((null == r10 ? void 0 : r10.parentSpan) ?? this.getActiveScopeSpan());
          return this.getTracerInstance().startSpan(t10, r10, n10);
        }
        getSpanContext(e10) {
          return e10 ? eo.setSpan(en.active(), e10) : void 0;
        }
        getRootSpanAttributes() {
          let e10 = en.active().getValue(eh);
          return ed.get(e10);
        }
      }
      let em = (() => {
        let e10 = new eg();
        return () => e10;
      })(), ey = "__prerender_bypass";
      Symbol("__next_preview_data"), Symbol(ey);
      class ev {
        constructor(e10, t10, r10, n10) {
          var i2;
          let o2 = e10 && function(e11, t11) {
            let r11 = V.from(e11.headers);
            return { isOnDemandRevalidate: r11.get("x-prerender-revalidate") === t11.previewModeId, revalidateOnlyGenerated: r11.has("x-prerender-revalidate-if-generated") };
          }(t10, e10).isOnDemandRevalidate, s2 = null == (i2 = r10.get(ey)) ? void 0 : i2.value;
          this.isEnabled = !!(!o2 && s2 && e10 && s2 === e10.previewModeId), this._previewModeId = null == e10 ? void 0 : e10.previewModeId, this._mutableCookies = n10;
        }
        enable() {
          if (!this._previewModeId)
            throw Error("Invariant: previewProps missing previewModeId this should never happen");
          this._mutableCookies.set({ name: ey, value: this._previewModeId, httpOnly: true, sameSite: "none", secure: true, path: "/" });
        }
        disable() {
          this._mutableCookies.set({ name: ey, value: "", httpOnly: true, sameSite: "none", secure: true, path: "/", expires: /* @__PURE__ */ new Date(0) });
        }
      }
      let ew = { wrap(e10, { req: t10, res: r10, renderOpts: n10 }, i2) {
        let o2;
        function s2(e11) {
          r10 && r10.setHeader("Set-Cookie", e11);
        }
        n10 && "previewProps" in n10 && (o2 = n10.previewProps);
        let a2 = {}, u2 = { get headers() {
          return a2.headers || (a2.headers = function(e11) {
            let t11 = V.from(e11);
            for (let e12 of q)
              t11.delete(e12.toString().toLowerCase());
            return V.seal(t11);
          }(t10.headers)), a2.headers;
        }, get cookies() {
          return a2.cookies || (a2.cookies = function(e11) {
            let t11 = new z.q(V.from(e11));
            return Y.seal(t11);
          }(t10.headers)), a2.cookies;
        }, get mutableCookies() {
          return a2.mutableCookies || (a2.mutableCookies = function(e11, t11) {
            let r11 = new z.q(V.from(e11));
            return ee.wrap(r11, t11);
          }(t10.headers, (null == n10 ? void 0 : n10.onUpdateCookies) || (r10 ? s2 : void 0))), a2.mutableCookies;
        }, get draftMode() {
          return a2.draftMode || (a2.draftMode = new ev(o2, t10, this.cookies, this.mutableCookies)), a2.draftMode;
        }, reactLoadableManifest: (null == n10 ? void 0 : n10.reactLoadableManifest) || {}, assetPrefix: (null == n10 ? void 0 : n10.assetPrefix) || "" };
        return e10.run(u2, i2, u2);
      } }, eb = X();
      function e_(e10) {
        let t10 = eb.getStore();
        if (t10)
          return t10;
        throw Error("`" + e10 + "` was called outside a request scope. Read more: https://nextjs.org/docs/messages/next-dynamic-api-wrong-context");
      }
      class ex extends P.I {
        constructor(e10) {
          super(e10.input, e10.init), this.sourcePage = e10.page;
        }
        get request() {
          throw new C.qJ({ page: this.sourcePage });
        }
        respondWith() {
          throw new C.qJ({ page: this.sourcePage });
        }
        waitUntil() {
          throw new C.qJ({ page: this.sourcePage });
        }
      }
      let eS = { keys: (e10) => Array.from(e10.keys()), get: (e10, t10) => e10.get(t10) ?? void 0 }, ek = (e10, t10) => em().withPropagatedContext(e10.headers, t10, eS), eE = false;
      async function eC(e10) {
        let t10, n10;
        (function() {
          if (!eE && (eE = true, "true" === process.env.NEXT_PRIVATE_TEST_PROXY)) {
            let { interceptTestApis: e11, wrapRequestHandler: t11 } = r(186);
            e11(), ek = t11(ek);
          }
        })(), await k();
        let i2 = void 0 !== self.__BUILD_MANIFEST, o2 = "string" == typeof self.__PRERENDER_MANIFEST ? JSON.parse(self.__PRERENDER_MANIFEST) : void 0;
        e10.request.url = e10.request.url.replace(/\.rsc($|\?)/, "$1");
        let s2 = new j.c(e10.request.url, { headers: e10.request.headers, nextConfig: e10.request.nextConfig });
        for (let e11 of [...s2.searchParams.keys()]) {
          let t11 = s2.searchParams.getAll(e11);
          if (e11 !== U && e11.startsWith(U)) {
            let r10 = e11.substring(U.length);
            for (let e12 of (s2.searchParams.delete(r10), t11))
              s2.searchParams.append(r10, e12);
            s2.searchParams.delete(e11);
          }
        }
        let a2 = s2.buildId;
        s2.buildId = "";
        let u2 = e10.request.headers["x-nextjs-data"];
        u2 && "/index" === s2.pathname && (s2.pathname = "/");
        let l2 = (0, R.EK)(e10.request.headers), c2 = /* @__PURE__ */ new Map();
        if (!i2)
          for (let e11 of q) {
            let t11 = e11.toString().toLowerCase();
            l2.get(t11) && (c2.set(t11, l2.get(t11)), l2.delete(t11));
          }
        let d2 = new ex({ page: e10.page, input: function(e11, t11) {
          let r10 = "string" == typeof e11, n11 = r10 ? new URL(e11) : e11;
          for (let e12 of M)
            n11.searchParams.delete(e12);
          if (t11)
            for (let e12 of D)
              n11.searchParams.delete(e12);
          return r10 ? n11.toString() : n11;
        }(s2, true).toString(), init: { body: e10.request.body, geo: e10.request.geo, headers: l2, ip: e10.request.ip, method: e10.request.method, nextConfig: e10.request.nextConfig, signal: e10.request.signal } });
        u2 && Object.defineProperty(d2, "__isData", { enumerable: false, value: true }), !globalThis.__incrementalCache && e10.IncrementalCache && (globalThis.__incrementalCache = new e10.IncrementalCache({ appDir: true, fetchCache: true, minimalMode: true, fetchCacheKeyPrefix: "", dev: false, requestHeaders: e10.request.headers, requestProtocol: "https", getPrerenderManifest: () => ({ version: -1, routes: {}, dynamicRoutes: {}, notFoundRoutes: [], preview: { previewModeId: "development-id" } }) }));
        let h2 = new I({ request: d2, page: e10.page });
        if ((t10 = await ek(d2, () => "/middleware" === e10.page || "/src/middleware" === e10.page ? em().trace(v.execute, { spanName: `middleware ${d2.method} ${d2.nextUrl.pathname}`, attributes: { "http.target": d2.nextUrl.pathname, "http.method": d2.method } }, () => ew.wrap(eb, { req: d2, renderOpts: { onUpdateCookies: (e11) => {
          n10 = e11;
        }, previewProps: (null == o2 ? void 0 : o2.preview) || { previewModeId: "development-id", previewModeEncryptionKey: "", previewModeSigningKey: "" } } }, () => e10.handler(d2, h2))) : e10.handler(d2, h2))) && !(t10 instanceof Response))
          throw TypeError("Expected an instance of Response to be returned");
        t10 && n10 && t10.headers.set("set-cookie", n10);
        let p2 = null == t10 ? void 0 : t10.headers.get("x-middleware-rewrite");
        if (t10 && p2 && !i2) {
          let r10 = new j.c(p2, { forceLocale: true, headers: e10.request.headers, nextConfig: e10.request.nextConfig });
          r10.host === d2.nextUrl.host && (r10.buildId = a2 || r10.buildId, t10.headers.set("x-middleware-rewrite", String(r10)));
          let n11 = $(String(r10), String(s2));
          u2 && t10.headers.set("x-nextjs-rewrite", n11);
        }
        let f2 = null == t10 ? void 0 : t10.headers.get("Location");
        if (t10 && f2 && !i2) {
          let r10 = new j.c(f2, { forceLocale: false, headers: e10.request.headers, nextConfig: e10.request.nextConfig });
          t10 = new Response(t10.body, t10), r10.host === d2.nextUrl.host && (r10.buildId = a2 || r10.buildId, t10.headers.set("Location", String(r10))), u2 && (t10.headers.delete("Location"), t10.headers.set("x-nextjs-redirect", $(String(r10), String(s2))));
        }
        let g2 = t10 || L.x.next(), m2 = g2.headers.get("x-middleware-override-headers"), y2 = [];
        if (m2) {
          for (let [e11, t11] of c2)
            g2.headers.set(`x-middleware-request-${e11}`, t11), y2.push(e11);
          y2.length > 0 && g2.headers.set("x-middleware-override-headers", m2 + "," + y2.join(","));
        }
        return { response: g2, waitUntil: Promise.all(h2[A]), fetchMetrics: d2.fetchMetrics };
      }
      let eR = "8.55.0", eO = globalThis;
      function eT(e10, t10, r10) {
        let n10 = r10 || eO, i2 = n10.__SENTRY__ = n10.__SENTRY__ || {}, o2 = i2[eR] = i2[eR] || {};
        return o2[e10] || (o2[e10] = t10());
      }
      function eA() {
        return eN(eO), eO;
      }
      function eN(e10) {
        let t10 = e10.__SENTRY__ = e10.__SENTRY__ || {};
        return t10.version = t10.version || eR, t10[eR] = t10[eR] || {};
      }
      function eI() {
        return Date.now() / 1e3;
      }
      let eP = function() {
        let { performance: e10 } = eO;
        if (!e10 || !e10.now)
          return eI;
        let t10 = Date.now() - e10.now(), r10 = void 0 == e10.timeOrigin ? t10 : e10.timeOrigin;
        return () => (r10 + e10.now()) / 1e3;
      }();
      function eL() {
        let e10 = eO.crypto || eO.msCrypto, t10 = () => 16 * Math.random();
        try {
          if (e10 && e10.randomUUID)
            return e10.randomUUID().replace(/-/g, "");
          e10 && e10.getRandomValues && (t10 = () => {
            let t11 = new Uint8Array(1);
            return e10.getRandomValues(t11), t11[0];
          });
        } catch (e11) {
        }
        return "10000000100040008000100000000000".replace(/[018]/g, (e11) => (e11 ^ (15 & t10()) >> e11 / 4).toString(16));
      }
      (() => {
        let { performance: e10 } = eO;
        if (!e10 || !e10.now)
          return;
        let t10 = e10.now(), r10 = Date.now(), n10 = e10.timeOrigin ? Math.abs(e10.timeOrigin + t10 - r10) : 36e5, i2 = e10.timing && e10.timing.navigationStart, o2 = "number" == typeof i2 ? Math.abs(i2 + t10 - r10) : 36e5;
        if (n10 < 36e5 || o2 < 36e5)
          return n10 <= o2 ? e10.timeOrigin : void 0;
      })();
      let e$ = Object.prototype.toString;
      function ej(e10, t10) {
        return e$.call(e10) === `[object ${t10}]`;
      }
      function eq(e10) {
        return ej(e10, "Object");
      }
      function eM(e10) {
        return !!(e10 && e10.then && "function" == typeof e10.then);
      }
      let eD = ["debug", "info", "warn", "error", "log", "assert", "trace"], eU = {}, eB = eT("logger", function() {
        let e10 = false, t10 = { enable: () => {
          e10 = true;
        }, disable: () => {
          e10 = false;
        }, isEnabled: () => e10 };
        return eD.forEach((e11) => {
          t10[e11] = () => void 0;
        }), t10;
      });
      function eF() {
        return eL().substring(16);
      }
      function eH(e10, t10, r10) {
        try {
          Object.defineProperty(e10, t10, { value: r10, writable: true, configurable: true });
        } catch (e11) {
        }
      }
      function eV(e10) {
        return function e11(t10, r10) {
          if (function(e12) {
            if (!eq(e12))
              return false;
            try {
              let t11 = Object.getPrototypeOf(e12).constructor.name;
              return !t11 || "Object" === t11;
            } catch (e13) {
              return true;
            }
          }(t10)) {
            let n10 = r10.get(t10);
            if (void 0 !== n10)
              return n10;
            let i2 = {};
            for (let n11 of (r10.set(t10, i2), Object.getOwnPropertyNames(t10)))
              void 0 !== t10[n11] && (i2[n11] = e11(t10[n11], r10));
            return i2;
          }
          if (Array.isArray(t10)) {
            let n10 = r10.get(t10);
            if (void 0 !== n10)
              return n10;
            let i2 = [];
            return r10.set(t10, i2), t10.forEach((t11) => {
              i2.push(e11(t11, r10));
            }), i2;
          }
          return t10;
        }(e10, /* @__PURE__ */ new Map());
      }
      let ez = "_sentrySpan";
      function eG(e10, t10) {
        t10 ? eH(e10, ez, t10) : delete e10[ez];
      }
      class eW {
        constructor() {
          this._notifyingListeners = false, this._scopeListeners = [], this._eventProcessors = [], this._breadcrumbs = [], this._attachments = [], this._user = {}, this._tags = {}, this._extra = {}, this._contexts = {}, this._sdkProcessingMetadata = {}, this._propagationContext = { traceId: eL(), spanId: eF() };
        }
        clone() {
          let e10 = new eW();
          return e10._breadcrumbs = [...this._breadcrumbs], e10._tags = { ...this._tags }, e10._extra = { ...this._extra }, e10._contexts = { ...this._contexts }, this._contexts.flags && (e10._contexts.flags = { values: [...this._contexts.flags.values] }), e10._user = this._user, e10._level = this._level, e10._session = this._session, e10._transactionName = this._transactionName, e10._fingerprint = this._fingerprint, e10._eventProcessors = [...this._eventProcessors], e10._requestSession = this._requestSession, e10._attachments = [...this._attachments], e10._sdkProcessingMetadata = { ...this._sdkProcessingMetadata }, e10._propagationContext = { ...this._propagationContext }, e10._client = this._client, e10._lastEventId = this._lastEventId, eG(e10, this[ez]), e10;
        }
        setClient(e10) {
          this._client = e10;
        }
        setLastEventId(e10) {
          this._lastEventId = e10;
        }
        getClient() {
          return this._client;
        }
        lastEventId() {
          return this._lastEventId;
        }
        addScopeListener(e10) {
          this._scopeListeners.push(e10);
        }
        addEventProcessor(e10) {
          return this._eventProcessors.push(e10), this;
        }
        setUser(e10) {
          return this._user = e10 || { email: void 0, id: void 0, ip_address: void 0, username: void 0 }, this._session && function(e11, t10 = {}) {
            if (!t10.user || (!e11.ipAddress && t10.user.ip_address && (e11.ipAddress = t10.user.ip_address), e11.did || t10.did || (e11.did = t10.user.id || t10.user.email || t10.user.username)), e11.timestamp = t10.timestamp || eP(), t10.abnormal_mechanism && (e11.abnormal_mechanism = t10.abnormal_mechanism), t10.ignoreDuration && (e11.ignoreDuration = t10.ignoreDuration), t10.sid && (e11.sid = 32 === t10.sid.length ? t10.sid : eL()), void 0 !== t10.init && (e11.init = t10.init), !e11.did && t10.did && (e11.did = `${t10.did}`), "number" == typeof t10.started && (e11.started = t10.started), e11.ignoreDuration)
              e11.duration = void 0;
            else if ("number" == typeof t10.duration)
              e11.duration = t10.duration;
            else {
              let t11 = e11.timestamp - e11.started;
              e11.duration = t11 >= 0 ? t11 : 0;
            }
            t10.release && (e11.release = t10.release), t10.environment && (e11.environment = t10.environment), !e11.ipAddress && t10.ipAddress && (e11.ipAddress = t10.ipAddress), !e11.userAgent && t10.userAgent && (e11.userAgent = t10.userAgent), "number" == typeof t10.errors && (e11.errors = t10.errors), t10.status && (e11.status = t10.status);
          }(this._session, { user: e10 }), this._notifyScopeListeners(), this;
        }
        getUser() {
          return this._user;
        }
        getRequestSession() {
          return this._requestSession;
        }
        setRequestSession(e10) {
          return this._requestSession = e10, this;
        }
        setTags(e10) {
          return this._tags = { ...this._tags, ...e10 }, this._notifyScopeListeners(), this;
        }
        setTag(e10, t10) {
          return this._tags = { ...this._tags, [e10]: t10 }, this._notifyScopeListeners(), this;
        }
        setExtras(e10) {
          return this._extra = { ...this._extra, ...e10 }, this._notifyScopeListeners(), this;
        }
        setExtra(e10, t10) {
          return this._extra = { ...this._extra, [e10]: t10 }, this._notifyScopeListeners(), this;
        }
        setFingerprint(e10) {
          return this._fingerprint = e10, this._notifyScopeListeners(), this;
        }
        setLevel(e10) {
          return this._level = e10, this._notifyScopeListeners(), this;
        }
        setTransactionName(e10) {
          return this._transactionName = e10, this._notifyScopeListeners(), this;
        }
        setContext(e10, t10) {
          return null === t10 ? delete this._contexts[e10] : this._contexts[e10] = t10, this._notifyScopeListeners(), this;
        }
        setSession(e10) {
          return e10 ? this._session = e10 : delete this._session, this._notifyScopeListeners(), this;
        }
        getSession() {
          return this._session;
        }
        update(e10) {
          if (!e10)
            return this;
          let t10 = "function" == typeof e10 ? e10(this) : e10, [r10, n10] = t10 instanceof eJ ? [t10.getScopeData(), t10.getRequestSession()] : eq(t10) ? [e10, e10.requestSession] : [], { tags: i2, extra: o2, user: s2, contexts: a2, level: u2, fingerprint: l2 = [], propagationContext: c2 } = r10 || {};
          return this._tags = { ...this._tags, ...i2 }, this._extra = { ...this._extra, ...o2 }, this._contexts = { ...this._contexts, ...a2 }, s2 && Object.keys(s2).length && (this._user = s2), u2 && (this._level = u2), l2.length && (this._fingerprint = l2), c2 && (this._propagationContext = c2), n10 && (this._requestSession = n10), this;
        }
        clear() {
          return this._breadcrumbs = [], this._tags = {}, this._extra = {}, this._user = {}, this._contexts = {}, this._level = void 0, this._transactionName = void 0, this._fingerprint = void 0, this._requestSession = void 0, this._session = void 0, eG(this, void 0), this._attachments = [], this.setPropagationContext({ traceId: eL() }), this._notifyScopeListeners(), this;
        }
        addBreadcrumb(e10, t10) {
          let r10 = "number" == typeof t10 ? t10 : 100;
          if (r10 <= 0)
            return this;
          let n10 = { timestamp: eI(), ...e10 };
          return this._breadcrumbs.push(n10), this._breadcrumbs.length > r10 && (this._breadcrumbs = this._breadcrumbs.slice(-r10), this._client && this._client.recordDroppedEvent("buffer_overflow", "log_item")), this._notifyScopeListeners(), this;
        }
        getLastBreadcrumb() {
          return this._breadcrumbs[this._breadcrumbs.length - 1];
        }
        clearBreadcrumbs() {
          return this._breadcrumbs = [], this._notifyScopeListeners(), this;
        }
        addAttachment(e10) {
          return this._attachments.push(e10), this;
        }
        clearAttachments() {
          return this._attachments = [], this;
        }
        getScopeData() {
          return { breadcrumbs: this._breadcrumbs, attachments: this._attachments, contexts: this._contexts, tags: this._tags, extra: this._extra, user: this._user, level: this._level, fingerprint: this._fingerprint || [], eventProcessors: this._eventProcessors, propagationContext: this._propagationContext, sdkProcessingMetadata: this._sdkProcessingMetadata, transactionName: this._transactionName, span: this[ez] };
        }
        setSDKProcessingMetadata(e10) {
          return this._sdkProcessingMetadata = function e11(t10, r10, n10 = 2) {
            if (!r10 || "object" != typeof r10 || n10 <= 0)
              return r10;
            if (t10 && r10 && 0 === Object.keys(r10).length)
              return t10;
            let i2 = { ...t10 };
            for (let t11 in r10)
              Object.prototype.hasOwnProperty.call(r10, t11) && (i2[t11] = e11(i2[t11], r10[t11], n10 - 1));
            return i2;
          }(this._sdkProcessingMetadata, e10, 2), this;
        }
        setPropagationContext(e10) {
          return this._propagationContext = { spanId: eF(), ...e10 }, this;
        }
        getPropagationContext() {
          return this._propagationContext;
        }
        captureException(e10, t10) {
          let r10 = t10 && t10.event_id ? t10.event_id : eL();
          if (!this._client)
            return eB.warn("No client configured on scope - will not capture exception!"), r10;
          let n10 = Error("Sentry syntheticException");
          return this._client.captureException(e10, { originalException: e10, syntheticException: n10, ...t10, event_id: r10 }, this), r10;
        }
        captureMessage(e10, t10, r10) {
          let n10 = r10 && r10.event_id ? r10.event_id : eL();
          if (!this._client)
            return eB.warn("No client configured on scope - will not capture message!"), n10;
          let i2 = Error(e10);
          return this._client.captureMessage(e10, t10, { originalException: e10, syntheticException: i2, ...r10, event_id: n10 }, this), n10;
        }
        captureEvent(e10, t10) {
          let r10 = t10 && t10.event_id ? t10.event_id : eL();
          return this._client ? this._client.captureEvent(e10, { ...t10, event_id: r10 }, this) : eB.warn("No client configured on scope - will not capture event!"), r10;
        }
        _notifyScopeListeners() {
          this._notifyingListeners || (this._notifyingListeners = true, this._scopeListeners.forEach((e10) => {
            e10(this);
          }), this._notifyingListeners = false);
        }
      }
      let eJ = eW;
      class eX {
        constructor(e10, t10) {
          let r10, n10;
          r10 = e10 || new eJ(), n10 = t10 || new eJ(), this._stack = [{ scope: r10 }], this._isolationScope = n10;
        }
        withScope(e10) {
          let t10;
          let r10 = this._pushScope();
          try {
            t10 = e10(r10);
          } catch (e11) {
            throw this._popScope(), e11;
          }
          return eM(t10) ? t10.then((e11) => (this._popScope(), e11), (e11) => {
            throw this._popScope(), e11;
          }) : (this._popScope(), t10);
        }
        getClient() {
          return this.getStackTop().client;
        }
        getScope() {
          return this.getStackTop().scope;
        }
        getIsolationScope() {
          return this._isolationScope;
        }
        getStackTop() {
          return this._stack[this._stack.length - 1];
        }
        _pushScope() {
          let e10 = this.getScope().clone();
          return this._stack.push({ client: this.getClient(), scope: e10 }), e10;
        }
        _popScope() {
          return !(this._stack.length <= 1) && !!this._stack.pop();
        }
      }
      function eK() {
        let e10 = eN(eA());
        return e10.stack = e10.stack || new eX(eT("defaultCurrentScope", () => new eJ()), eT("defaultIsolationScope", () => new eJ()));
      }
      function eQ(e10) {
        return eK().withScope(e10);
      }
      function eY(e10, t10) {
        let r10 = eK();
        return r10.withScope(() => (r10.getStackTop().scope = e10, t10(e10)));
      }
      function eZ(e10) {
        return eK().withScope(() => e10(eK().getIsolationScope()));
      }
      function e0(e10) {
        let t10 = eN(e10);
        return t10.acs ? t10.acs : { withIsolationScope: eZ, withScope: eQ, withSetScope: eY, withSetIsolationScope: (e11, t11) => eZ(t11), getCurrentScope: () => eK().getScope(), getIsolationScope: () => eK().getIsolationScope() };
      }
      function e1() {
        return e0(eA()).getCurrentScope();
      }
      function e2() {
        return e0(eA()).getIsolationScope();
      }
      function e3(...e10) {
        let t10 = e0(eA());
        if (2 === e10.length) {
          let [r10, n10] = e10;
          return r10 ? t10.withSetScope(r10, n10) : t10.withScope(n10);
        }
        return t10.withScope(e10[0]);
      }
      function e4() {
        return e1().getClient();
      }
      function e6(e10) {
        let t10 = e10._sentryMetrics;
        if (!t10)
          return;
        let r10 = {};
        for (let [, [e11, n10]] of t10)
          (r10[e11] || (r10[e11] = [])).push(eV(n10));
        return r10;
      }
      let e5 = "sentry.source", e9 = "sentry.sample_rate", e8 = "sentry.op", e7 = "sentry.origin", te = "sentry.custom_span_name", tt = false;
      function tr(e10) {
        return "number" == typeof e10 ? tn(e10) : Array.isArray(e10) ? e10[0] + e10[1] / 1e9 : e10 instanceof Date ? tn(e10.getTime()) : eP();
      }
      function tn(e10) {
        return e10 > 9999999999 ? e10 / 1e3 : e10;
      }
      function ti(e10) {
        if ("function" == typeof e10.getSpanJSON)
          return e10.getSpanJSON();
        try {
          let { spanId: t10, traceId: r10 } = e10.spanContext();
          if (e10.attributes && e10.startTime && e10.name && e10.endTime && e10.status) {
            let { attributes: n10, startTime: i2, name: o2, endTime: s2, parentSpanId: a2, status: u2 } = e10;
            return eV({ span_id: t10, trace_id: r10, data: n10, description: o2, parent_span_id: a2, start_timestamp: tr(i2), timestamp: tr(s2) || void 0, status: ts(u2), op: n10[e8], origin: n10[e7], _metrics_summary: e6(e10) });
          }
          return { span_id: t10, trace_id: r10 };
        } catch (e11) {
          return {};
        }
      }
      function to(e10) {
        let { traceFlags: t10 } = e10.spanContext();
        return 1 === t10;
      }
      function ts(e10) {
        return e10 && 0 !== e10.code ? 1 === e10.code ? "ok" : e10.message || "unknown_error" : void 0;
      }
      let ta = "_sentryChildSpans", tu = "_sentryRootSpan";
      function tl(e10, t10) {
        let r10 = e10[tu] || e10;
        eH(t10, tu, r10), e10[ta] ? e10[ta].add(t10) : eH(e10, ta, /* @__PURE__ */ new Set([t10]));
      }
      function tc(e10) {
        return e10[tu] || e10;
      }
      let td = "_sentryScope", th = "_sentryIsolationScope";
      function tp(e10, t10, r10) {
        e10 && (eH(e10, th, r10), eH(e10, td, t10));
      }
      function tf(e10) {
        return { scope: e10[td], isolationScope: e10[th] };
      }
      function tg(e10, t10, r10 = () => {
      }) {
        var n10;
        let i2;
        try {
          i2 = e10();
        } catch (e11) {
          throw t10(e11), r10(), e11;
        }
        return eM(n10 = i2) ? n10.then((e11) => (r10(), e11), (e11) => {
          throw t10(e11), r10(), e11;
        }) : (r10(), n10);
      }
      function tm(e10) {
        if ("boolean" == typeof __SENTRY_TRACING__ && !__SENTRY_TRACING__)
          return false;
        let t10 = e4(), r10 = e10 || t10 && t10.getOptions();
        return !!r10 && (r10.enableTracing || "tracesSampleRate" in r10 || "tracesSampler" in r10);
      }
      let ty = /^sentry-/;
      function tv(e10) {
        return e10.split(",").map((e11) => e11.split("=").map((e12) => decodeURIComponent(e12.trim()))).reduce((e11, [t10, r10]) => (t10 && r10 && (e11[t10] = r10), e11), {});
      }
      let tw = "_frozenDsc";
      function tb(e10) {
        let t10 = e4();
        if (!t10)
          return {};
        let r10 = tc(e10), n10 = r10[tw];
        if (n10)
          return n10;
        let i2 = r10.spanContext().traceState, o2 = i2 && i2.get("sentry.dsc"), s2 = o2 && function(e11) {
          let t11 = e11 && (ej(e11, "String") || Array.isArray(e11)) ? Array.isArray(e11) ? e11.reduce((e12, t12) => (Object.entries(tv(t12)).forEach(([t13, r12]) => {
            e12[t13] = r12;
          }), e12), {}) : tv(e11) : void 0;
          if (!t11)
            return;
          let r11 = Object.entries(t11).reduce((e12, [t12, r12]) => (t12.match(ty) && (e12[t12.slice("sentry-".length)] = r12), e12), {});
          return Object.keys(r11).length > 0 ? r11 : void 0;
        }(o2);
        if (s2)
          return s2;
        let a2 = function(e11, t11) {
          let r11 = t11.getOptions(), { publicKey: n11 } = t11.getDsn() || {}, i3 = eV({ environment: r11.environment || "production", release: r11.release, public_key: n11, trace_id: e11 });
          return t11.emit("createDsc", i3), i3;
        }(e10.spanContext().traceId, t10), u2 = ti(r10), l2 = u2.data || {}, c2 = l2[e9];
        null != c2 && (a2.sample_rate = `${c2}`);
        let d2 = l2[e5], h2 = u2.description;
        return "url" !== d2 && h2 && (a2.transaction = h2), tm() && (a2.sampled = String(to(r10))), t10.emit("createDsc", a2, r10), a2;
      }
      class t_ {
        constructor(e10 = {}) {
          this._traceId = e10.traceId || eL(), this._spanId = e10.spanId || eF();
        }
        spanContext() {
          return { spanId: this._spanId, traceId: this._traceId, traceFlags: 0 };
        }
        end(e10) {
        }
        setAttribute(e10, t10) {
          return this;
        }
        setAttributes(e10) {
          return this;
        }
        setStatus(e10) {
          return this;
        }
        updateName(e10) {
          return this;
        }
        isRecording() {
          return false;
        }
        addEvent(e10, t10, r10) {
          return this;
        }
        addLink(e10) {
          return this;
        }
        addLinks(e10) {
          return this;
        }
        recordException(e10, t10) {
        }
      }
      function tx(e10) {
        if (!e10 || 0 === e10.length)
          return;
        let t10 = {};
        return e10.forEach((e11) => {
          let r10 = e11.attributes || {}, n10 = r10["sentry.measurement_unit"], i2 = r10["sentry.measurement_value"];
          "string" == typeof n10 && "number" == typeof i2 && (t10[e11.name] = { value: i2, unit: n10 });
        }), t10;
      }
      class tS {
        constructor(e10 = {}) {
          this._traceId = e10.traceId || eL(), this._spanId = e10.spanId || eF(), this._startTime = e10.startTimestamp || eP(), this._attributes = {}, this.setAttributes({ [e7]: "manual", [e8]: e10.op, ...e10.attributes }), this._name = e10.name, e10.parentSpanId && (this._parentSpanId = e10.parentSpanId), "sampled" in e10 && (this._sampled = e10.sampled), e10.endTimestamp && (this._endTime = e10.endTimestamp), this._events = [], this._isStandaloneSpan = e10.isStandalone, this._endTime && this._onSpanEnded();
        }
        addLink(e10) {
          return this;
        }
        addLinks(e10) {
          return this;
        }
        recordException(e10, t10) {
        }
        spanContext() {
          let { _spanId: e10, _traceId: t10, _sampled: r10 } = this;
          return { spanId: e10, traceId: t10, traceFlags: r10 ? 1 : 0 };
        }
        setAttribute(e10, t10) {
          return void 0 === t10 ? delete this._attributes[e10] : this._attributes[e10] = t10, this;
        }
        setAttributes(e10) {
          return Object.keys(e10).forEach((t10) => this.setAttribute(t10, e10[t10])), this;
        }
        updateStartTime(e10) {
          this._startTime = tr(e10);
        }
        setStatus(e10) {
          return this._status = e10, this;
        }
        updateName(e10) {
          return this._name = e10, this.setAttribute(e5, "custom"), this;
        }
        end(e10) {
          this._endTime || (this._endTime = tr(e10), this._onSpanEnded());
        }
        getSpanJSON() {
          return eV({ data: this._attributes, description: this._name, op: this._attributes[e8], parent_span_id: this._parentSpanId, span_id: this._spanId, start_timestamp: this._startTime, status: ts(this._status), timestamp: this._endTime, trace_id: this._traceId, origin: this._attributes[e7], _metrics_summary: e6(this), profile_id: this._attributes["sentry.profile_id"], exclusive_time: this._attributes["sentry.exclusive_time"], measurements: tx(this._events), is_segment: this._isStandaloneSpan && tc(this) === this || void 0, segment_id: this._isStandaloneSpan ? tc(this).spanContext().spanId : void 0 });
        }
        isRecording() {
          return !this._endTime && !!this._sampled;
        }
        addEvent(e10, t10, r10) {
          let n10 = tk(t10) ? t10 : r10 || eP(), i2 = tk(t10) ? {} : t10 || {}, o2 = { name: e10, time: tr(n10), attributes: i2 };
          return this._events.push(o2), this;
        }
        isStandaloneSpan() {
          return !!this._isStandaloneSpan;
        }
        _onSpanEnded() {
          let e10 = e4();
          if (e10 && e10.emit("spanEnd", this), !(this._isStandaloneSpan || this === tc(this)))
            return;
          if (this._isStandaloneSpan) {
            this._sampled ? function(e11) {
              let t11 = e4();
              if (!t11)
                return;
              let r10 = e11[1];
              if (!r10 || 0 === r10.length) {
                t11.recordDroppedEvent("before_send", "span");
                return;
              }
              t11.sendEnvelope(e11);
            }(function(e11, t11) {
              let r10 = tb(e11[0]), n10 = t11 && t11.getDsn(), i2 = t11 && t11.getOptions().tunnel, o2 = { sent_at: (/* @__PURE__ */ new Date()).toISOString(), ...!!r10.trace_id && !!r10.public_key && { trace: r10 }, ...!!i2 && n10 && { dsn: function(e12, t12 = false) {
                let { host: r11, path: n11, pass: i3, port: o3, projectId: s3, protocol: a3, publicKey: u3 } = e12;
                return `${a3}://${u3}${t12 && i3 ? `:${i3}` : ""}@${r11}${o3 ? `:${o3}` : ""}/${n11 ? `${n11}/` : n11}${s3}`;
              }(n10) } }, s2 = t11 && t11.getOptions().beforeSendSpan, a2 = s2 ? (e12) => {
                let t12 = s2(ti(e12));
                return !t12 && (tt || (function(e13) {
                  if (!("console" in eO))
                    return e13();
                  let t13 = eO.console, r11 = {}, n11 = Object.keys(eU);
                  n11.forEach((e14) => {
                    let n12 = eU[e14];
                    r11[e14] = t13[e14], t13[e14] = n12;
                  });
                  try {
                    return e13();
                  } finally {
                    n11.forEach((e14) => {
                      t13[e14] = r11[e14];
                    });
                  }
                }(() => {
                  console.warn("[Sentry] Deprecation warning: Returning null from `beforeSendSpan` will be disallowed from SDK version 9.0.0 onwards. The callback will only support mutating spans. To drop certain spans, configure the respective integrations directly.");
                }), tt = true)), t12;
              } : (e12) => ti(e12), u2 = [];
              for (let t12 of e11) {
                let e12 = a2(t12);
                e12 && u2.push([{ type: "span" }, e12]);
              }
              return function(e12, t12 = []) {
                return [e12, t12];
              }(o2, u2);
            }([this], e10)) : e10 && e10.recordDroppedEvent("sample_rate", "span");
            return;
          }
          let t10 = this._convertSpanToTransaction();
          t10 && (tf(this).scope || e1()).captureEvent(t10);
        }
        _convertSpanToTransaction() {
          if (!tE(ti(this)))
            return;
          this._name || (this._name = "<unlabeled transaction>");
          let { scope: e10, isolationScope: t10 } = tf(this), r10 = (e10 || e1()).getClient() || e4();
          if (true !== this._sampled) {
            r10 && r10.recordDroppedEvent("sample_rate", "transaction");
            return;
          }
          let n10 = function(e11) {
            let t11 = /* @__PURE__ */ new Set();
            return function e12(r11) {
              if (!t11.has(r11) && to(r11))
                for (let n11 of (t11.add(r11), r11[ta] ? Array.from(r11[ta]) : []))
                  e12(n11);
            }(e11), Array.from(t11);
          }(this).filter((e11) => e11 !== this && !(e11 instanceof tS && e11.isStandaloneSpan())).map((e11) => ti(e11)).filter(tE), i2 = this._attributes[e5];
          delete this._attributes[te], n10.forEach((e11) => {
            e11.data && delete e11.data[te];
          });
          let o2 = { contexts: { trace: function(e11) {
            let { spanId: t11, traceId: r11 } = e11.spanContext(), { data: n11, op: i3, parent_span_id: o3, status: s3, origin: a2 } = ti(e11);
            return eV({ parent_span_id: o3, span_id: t11, trace_id: r11, data: n11, op: i3, status: s3, origin: a2 });
          }(this) }, spans: n10.length > 1e3 ? n10.sort((e11, t11) => e11.start_timestamp - t11.start_timestamp).slice(0, 1e3) : n10, start_timestamp: this._startTime, timestamp: this._endTime, transaction: this._name, type: "transaction", sdkProcessingMetadata: { capturedSpanScope: e10, capturedSpanIsolationScope: t10, ...eV({ dynamicSamplingContext: tb(this) }) }, _metrics_summary: e6(this), ...i2 && { transaction_info: { source: i2 } } }, s2 = tx(this._events);
          return s2 && Object.keys(s2).length && (o2.measurements = s2), o2;
        }
      }
      function tk(e10) {
        return e10 && "number" == typeof e10 || e10 instanceof Date || Array.isArray(e10);
      }
      function tE(e10) {
        return !!e10.start_timestamp && !!e10.timestamp && !!e10.span_id && !!e10.trace_id;
      }
      let tC = "__SENTRY_SUPPRESS_TRACING__";
      function tR(e10, t10, r10) {
        let n10 = e4(), i2 = n10 && n10.getOptions() || {}, { name: o2 = "", attributes: s2 } = e10, [a2, u2] = t10.getScopeData().sdkProcessingMetadata[tC] ? [false] : function(e11, t11) {
          if (!tm(e11))
            return [false];
          let r11 = e2().getScopeData().sdkProcessingMetadata.normalizedRequest, n11 = { ...t11, normalizedRequest: t11.normalizedRequest || r11 }, i3 = function(e12) {
            if ("boolean" == typeof e12)
              return Number(e12);
            let t12 = "string" == typeof e12 ? parseFloat(e12) : e12;
            if (!("number" != typeof t12 || isNaN(t12)) && !(t12 < 0) && !(t12 > 1))
              return t12;
          }("function" == typeof e11.tracesSampler ? e11.tracesSampler(n11) : void 0 !== n11.parentSampled ? n11.parentSampled : void 0 !== e11.tracesSampleRate ? e11.tracesSampleRate : 1);
          return void 0 === i3 ? [false] : i3 && Math.random() < i3 ? [true, i3] : [false, i3];
        }(i2, { name: o2, parentSampled: r10, attributes: s2, transactionContext: { name: o2, parentSampled: r10 } }), l2 = new tS({ ...e10, attributes: { [e5]: "custom", ...e10.attributes }, sampled: a2 });
        return void 0 !== u2 && l2.setAttribute(e9, u2), n10 && n10.emit("spanStart", l2), l2;
      }
      let tO = ["user", "level", "extra", "contexts", "tags", "fingerprint", "requestSession", "propagationContext"];
      async function tT(e10) {
        let t10 = e4();
        return t10 ? t10.flush(e10) : Promise.resolve(false);
      }
      async function tA() {
        try {
          await tT(2e3);
        } catch (e10) {
        }
      }
      function tN(e10) {
        return new Proxy(e10, { apply: async (e11, t10, r10) => function(...e12) {
          let t11 = e0(eA());
          if (2 === e12.length) {
            let [r11, n10] = e12;
            return r11 ? t11.withSetIsolationScope(r11, n10) : t11.withIsolationScope(n10);
          }
          return t11.withIsolationScope(e12[0]);
        }((n10) => {
          let i2, o2;
          let s2 = r10[0], a2 = e1();
          s2 instanceof Request ? (n10.setSDKProcessingMetadata({ normalizedRequest: function(e12) {
            let t11 = function(e13) {
              let t12 = {};
              try {
                e13.forEach((e14, r11) => {
                  "string" == typeof e14 && (t12[r11] = e14);
                });
              } catch (e14) {
              }
              return t12;
            }(e12.headers);
            return { method: e12.method, url: e12.url, query_string: function(e13) {
              if (e13)
                try {
                  let t12 = new URL(e13, "http://dogs.are.great").search.slice(1);
                  return t12.length ? t12 : void 0;
                } catch (e14) {
                  return;
                }
            }(e12.url), headers: t11 };
          }(s2) }), i2 = `middleware ${s2.method} ${new URL(s2.url).pathname}`, o2 = "url") : (i2 = "middleware", o2 = "component"), a2.setTransactionName(i2);
          let u2 = function() {
            let e12 = e0(eA());
            return e12.getActiveSpan ? e12.getActiveSpan() : e1()[ez];
          }();
          if (u2) {
            i2 = "middleware", o2 = "component";
            let e12 = tc(u2);
            e12 && tp(e12, a2, n10);
          }
          return function(e12, t11) {
            let r11 = e0(eA());
            if (r11.startSpan)
              return r11.startSpan(e12, t11);
            let n11 = function(e13) {
              let t12 = { isStandalone: (e13.experimental || {}).standalone, ...e13 };
              if (e13.startTime) {
                let r12 = { ...t12 };
                return r12.startTimestamp = tr(e13.startTime), delete r12.startTime, r12;
              }
              return t12;
            }(e12), { forceTransaction: i3, parentSpan: o3 } = e12;
            return e3(e12.scope, () => (void 0 !== o3 ? (e13) => function(e14, t12) {
              let r12 = e0(eA());
              return r12.withActiveSpan ? r12.withActiveSpan(e14, t12) : e3((r13) => (eG(r13, e14 || void 0), t12(r13)));
            }(o3, e13) : (e13) => e13())(() => {
              let r12 = e1(), o4 = function(e13) {
                let t12 = e13[ez];
                if (!t12)
                  return;
                let r13 = e4();
                return (r13 ? r13.getOptions() : {}).parentSpanIsAlwaysRootSpan ? tc(t12) : t12;
              }(r12), s3 = e12.onlyIfParent && !o4 ? new t_() : function({ parentSpan: e13, spanArguments: t12, forceTransaction: r13, scope: n12 }) {
                let i4;
                if (!tm())
                  return new t_();
                let o5 = e2();
                if (e13 && !r13)
                  i4 = function(e14, t13, r14) {
                    let { spanId: n13, traceId: i5 } = e14.spanContext(), o6 = !t13.getScopeData().sdkProcessingMetadata[tC] && to(e14), s4 = o6 ? new tS({ ...r14, parentSpanId: n13, traceId: i5, sampled: o6 }) : new t_({ traceId: i5 });
                    tl(e14, s4);
                    let a3 = e4();
                    return a3 && (a3.emit("spanStart", s4), r14.endTimestamp && a3.emit("spanEnd", s4)), s4;
                  }(e13, n12, t12), tl(e13, i4);
                else if (e13) {
                  let r14 = tb(e13), { traceId: o6, spanId: s4 } = e13.spanContext(), a3 = to(e13);
                  eH(i4 = tR({ traceId: o6, parentSpanId: s4, ...t12 }, n12, a3), tw, r14);
                } else {
                  let { traceId: e14, dsc: r14, parentSpanId: s4, sampled: a3 } = { ...o5.getPropagationContext(), ...n12.getPropagationContext() };
                  i4 = tR({ traceId: e14, parentSpanId: s4, ...t12 }, n12, a3), r14 && eH(i4, tw, r14);
                }
                return tp(i4, n12, o5), i4;
              }({ parentSpan: o4, spanArguments: n11, forceTransaction: i3, scope: r12 });
              return eG(r12, s3), tg(() => t11(s3), () => {
                let { status: e13 } = ti(s3);
                s3.isRecording() && (!e13 || "ok" === e13) && s3.setStatus({ code: 2, message: "internal_error" });
              }, () => s3.end());
            }));
          }({ name: i2, op: "http.server.middleware", attributes: { [e5]: o2, [e7]: "auto.function.nextjs.wrapMiddlewareWithSentry" } }, () => tg(() => e11.apply(t10, r10), (e12) => {
            var t11;
            t11 = { mechanism: { type: "instrument", handled: false } }, e1().captureException(e12, t11 ? t11 instanceof eJ || Object.keys(t11).some((e13) => tO.includes(e13)) ? { captureContext: t11 } : t11 : void 0);
          }, () => {
            !function(e12) {
              let t11 = eO[Symbol.for("@vercel/request-context")], r11 = t11 && t11.get && t11.get() ? t11.get() : {};
              r11 && r11.waitUntil && r11.waitUntil(e12);
            }(tA());
          }));
        }) });
      }
      function tI(e10) {
        return e10.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
      }
      function tP(e10) {
        return e10 && e10.sensitive ? "" : "i";
      }
      let tL = (e10) => e10.map((e11) => e11 instanceof RegExp ? e11 : function(e12) {
        try {
          return function e13(t10, r10, n10) {
            var i2;
            return t10 instanceof RegExp ? function(e14, t11) {
              if (!t11)
                return e14;
              for (var r11 = /\((?:\?<(.*?)>)?(?!\?)/g, n11 = 0, i3 = r11.exec(e14.source); i3; )
                t11.push({ name: i3[1] || n11++, prefix: "", suffix: "", modifier: "", pattern: "" }), i3 = r11.exec(e14.source);
              return e14;
            }(t10, r10) : Array.isArray(t10) ? (i2 = t10.map(function(t11) {
              return e13(t11, r10, n10).source;
            }), new RegExp("(?:".concat(i2.join("|"), ")"), tP(n10))) : function(e14, t11, r11) {
              void 0 === r11 && (r11 = {});
              for (var n11 = r11.strict, i3 = void 0 !== n11 && n11, o2 = r11.start, s2 = r11.end, a2 = r11.encode, u2 = void 0 === a2 ? function(e15) {
                return e15;
              } : a2, l2 = r11.delimiter, c2 = r11.endsWith, d2 = "[".concat(tI(void 0 === c2 ? "" : c2), "]|$"), h2 = "[".concat(tI(void 0 === l2 ? "/#?" : l2), "]"), p2 = void 0 === o2 || o2 ? "^" : "", f2 = 0; f2 < e14.length; f2++) {
                var g2 = e14[f2];
                if ("string" == typeof g2)
                  p2 += tI(u2(g2));
                else {
                  var m2 = tI(u2(g2.prefix)), y2 = tI(u2(g2.suffix));
                  if (g2.pattern) {
                    if (t11 && t11.push(g2), m2 || y2) {
                      if ("+" === g2.modifier || "*" === g2.modifier) {
                        var v2 = "*" === g2.modifier ? "?" : "";
                        p2 += "(?:".concat(m2, "((?:").concat(g2.pattern, ")(?:").concat(y2).concat(m2, "(?:").concat(g2.pattern, "))*)").concat(y2, ")").concat(v2);
                      } else
                        p2 += "(?:".concat(m2, "(").concat(g2.pattern, ")").concat(y2, ")").concat(g2.modifier);
                    } else {
                      if ("+" === g2.modifier || "*" === g2.modifier)
                        throw TypeError('Can not repeat "'.concat(g2.name, '" without a prefix and suffix'));
                      p2 += "(".concat(g2.pattern, ")").concat(g2.modifier);
                    }
                  } else
                    p2 += "(?:".concat(m2).concat(y2, ")").concat(g2.modifier);
                }
              }
              if (void 0 === s2 || s2)
                i3 || (p2 += "".concat(h2, "?")), p2 += r11.endsWith ? "(?=".concat(d2, ")") : "$";
              else {
                var w2 = e14[e14.length - 1], b2 = "string" == typeof w2 ? h2.indexOf(w2[w2.length - 1]) > -1 : void 0 === w2;
                i3 || (p2 += "(?:".concat(h2, "(?=").concat(d2, "))?")), b2 || (p2 += "(?=".concat(h2, "|").concat(d2, ")"));
              }
              return new RegExp(p2, tP(r11));
            }(function(e14, t11) {
              void 0 === t11 && (t11 = {});
              for (var r11 = function(e15) {
                for (var t12 = [], r12 = 0; r12 < e15.length; ) {
                  var n12 = e15[r12];
                  if ("*" === n12 || "+" === n12 || "?" === n12) {
                    t12.push({ type: "MODIFIER", index: r12, value: e15[r12++] });
                    continue;
                  }
                  if ("\\" === n12) {
                    t12.push({ type: "ESCAPED_CHAR", index: r12++, value: e15[r12++] });
                    continue;
                  }
                  if ("{" === n12) {
                    t12.push({ type: "OPEN", index: r12, value: e15[r12++] });
                    continue;
                  }
                  if ("}" === n12) {
                    t12.push({ type: "CLOSE", index: r12, value: e15[r12++] });
                    continue;
                  }
                  if (":" === n12) {
                    for (var i4 = "", o3 = r12 + 1; o3 < e15.length; ) {
                      var s3 = e15.charCodeAt(o3);
                      if (s3 >= 48 && s3 <= 57 || s3 >= 65 && s3 <= 90 || s3 >= 97 && s3 <= 122 || 95 === s3) {
                        i4 += e15[o3++];
                        continue;
                      }
                      break;
                    }
                    if (!i4)
                      throw TypeError("Missing parameter name at ".concat(r12));
                    t12.push({ type: "NAME", index: r12, value: i4 }), r12 = o3;
                    continue;
                  }
                  if ("(" === n12) {
                    var a3 = 1, u3 = "", o3 = r12 + 1;
                    if ("?" === e15[o3])
                      throw TypeError('Pattern cannot start with "?" at '.concat(o3));
                    for (; o3 < e15.length; ) {
                      if ("\\" === e15[o3]) {
                        u3 += e15[o3++] + e15[o3++];
                        continue;
                      }
                      if (")" === e15[o3]) {
                        if (0 == --a3) {
                          o3++;
                          break;
                        }
                      } else if ("(" === e15[o3] && (a3++, "?" !== e15[o3 + 1]))
                        throw TypeError("Capturing groups are not allowed at ".concat(o3));
                      u3 += e15[o3++];
                    }
                    if (a3)
                      throw TypeError("Unbalanced pattern at ".concat(r12));
                    if (!u3)
                      throw TypeError("Missing pattern at ".concat(r12));
                    t12.push({ type: "PATTERN", index: r12, value: u3 }), r12 = o3;
                    continue;
                  }
                  t12.push({ type: "CHAR", index: r12, value: e15[r12++] });
                }
                return t12.push({ type: "END", index: r12, value: "" }), t12;
              }(e14), n11 = t11.prefixes, i3 = void 0 === n11 ? "./" : n11, o2 = t11.delimiter, s2 = void 0 === o2 ? "/#?" : o2, a2 = [], u2 = 0, l2 = 0, c2 = "", d2 = function(e15) {
                if (l2 < r11.length && r11[l2].type === e15)
                  return r11[l2++].value;
              }, h2 = function(e15) {
                var t12 = d2(e15);
                if (void 0 !== t12)
                  return t12;
                var n12 = r11[l2], i4 = n12.type, o3 = n12.index;
                throw TypeError("Unexpected ".concat(i4, " at ").concat(o3, ", expected ").concat(e15));
              }, p2 = function() {
                for (var e15, t12 = ""; e15 = d2("CHAR") || d2("ESCAPED_CHAR"); )
                  t12 += e15;
                return t12;
              }, f2 = function(e15) {
                for (var t12 = 0; t12 < s2.length; t12++) {
                  var r12 = s2[t12];
                  if (e15.indexOf(r12) > -1)
                    return true;
                }
                return false;
              }, g2 = function(e15) {
                var t12 = a2[a2.length - 1], r12 = e15 || (t12 && "string" == typeof t12 ? t12 : "");
                if (t12 && !r12)
                  throw TypeError('Must have text between two parameters, missing text after "'.concat(t12.name, '"'));
                return !r12 || f2(r12) ? "[^".concat(tI(s2), "]+?") : "(?:(?!".concat(tI(r12), ")[^").concat(tI(s2), "])+?");
              }; l2 < r11.length; ) {
                var m2 = d2("CHAR"), y2 = d2("NAME"), v2 = d2("PATTERN");
                if (y2 || v2) {
                  var w2 = m2 || "";
                  -1 === i3.indexOf(w2) && (c2 += w2, w2 = ""), c2 && (a2.push(c2), c2 = ""), a2.push({ name: y2 || u2++, prefix: w2, suffix: "", pattern: v2 || g2(w2), modifier: d2("MODIFIER") || "" });
                  continue;
                }
                var b2 = m2 || d2("ESCAPED_CHAR");
                if (b2) {
                  c2 += b2;
                  continue;
                }
                if (c2 && (a2.push(c2), c2 = ""), d2("OPEN")) {
                  var w2 = p2(), _2 = d2("NAME") || "", x2 = d2("PATTERN") || "", S2 = p2();
                  h2("CLOSE"), a2.push({ name: _2 || (x2 ? u2++ : ""), pattern: _2 && !x2 ? g2(w2) : x2, prefix: w2, suffix: S2, modifier: d2("MODIFIER") || "" });
                  continue;
                }
                h2("END");
              }
              return a2;
            }(t10, n10), r10, n10);
          }(e12);
        } catch (t10) {
          throw Error(`Invalid path: ${e12}.
Consult the documentation of path-to-regexp here: https://github.com/pillarjs/path-to-regexp
${t10.message}`);
        }
      }(e11));
      r(74);
      for (var t$ = [], tj = [], tq = Uint8Array, tM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", tD = 0, tU = tM.length; tD < tU; ++tD)
        t$[tD] = tM[tD], tj[tM.charCodeAt(tD)] = tD;
      function tB(e10) {
        var t10, r10, n10 = function(e11) {
          var t11 = e11.length;
          if (t11 % 4 > 0)
            throw Error("Invalid string. Length must be a multiple of 4");
          var r11 = e11.indexOf("=");
          -1 === r11 && (r11 = t11);
          var n11 = r11 === t11 ? 0 : 4 - r11 % 4;
          return [r11, n11];
        }(e10), i2 = n10[0], o2 = n10[1], s2 = new tq((i2 + o2) * 3 / 4 - o2), a2 = 0, u2 = o2 > 0 ? i2 - 4 : i2;
        for (r10 = 0; r10 < u2; r10 += 4)
          t10 = tj[e10.charCodeAt(r10)] << 18 | tj[e10.charCodeAt(r10 + 1)] << 12 | tj[e10.charCodeAt(r10 + 2)] << 6 | tj[e10.charCodeAt(r10 + 3)], s2[a2++] = t10 >> 16 & 255, s2[a2++] = t10 >> 8 & 255, s2[a2++] = 255 & t10;
        return 2 === o2 && (t10 = tj[e10.charCodeAt(r10)] << 2 | tj[e10.charCodeAt(r10 + 1)] >> 4, s2[a2++] = 255 & t10), 1 === o2 && (t10 = tj[e10.charCodeAt(r10)] << 10 | tj[e10.charCodeAt(r10 + 1)] << 4 | tj[e10.charCodeAt(r10 + 2)] >> 2, s2[a2++] = t10 >> 8 & 255, s2[a2++] = 255 & t10), s2;
      }
      function tF(e10) {
        for (var t10, r10 = e10.length, n10 = r10 % 3, i2 = [], o2 = 0, s2 = r10 - n10; o2 < s2; o2 += 16383)
          i2.push(function(e11, t11, r11) {
            for (var n11, i3 = [], o3 = t11; o3 < r11; o3 += 3)
              i3.push(t$[(n11 = (e11[o3] << 16 & 16711680) + (e11[o3 + 1] << 8 & 65280) + (255 & e11[o3 + 2])) >> 18 & 63] + t$[n11 >> 12 & 63] + t$[n11 >> 6 & 63] + t$[63 & n11]);
            return i3.join("");
          }(e10, o2, o2 + 16383 > s2 ? s2 : o2 + 16383));
        return 1 === n10 ? i2.push(t$[(t10 = e10[r10 - 1]) >> 2] + t$[t10 << 4 & 63] + "==") : 2 === n10 && i2.push(t$[(t10 = (e10[r10 - 2] << 8) + e10[r10 - 1]) >> 10] + t$[t10 >> 4 & 63] + t$[t10 << 2 & 63] + "="), i2.join("");
      }
      function tH(e10) {
        if (void 0 === e10)
          return {};
        if (!tz(e10))
          throw Error(`The arguments to a Convex function must be an object. Received: ${e10}`);
        return e10;
      }
      function tV(e10) {
        if (void 0 === e10)
          throw Error("Client created with undefined deployment address. If you used an environment variable, check that it's set.");
        if ("string" != typeof e10)
          throw Error(`Invalid deployment address: found ${e10}".`);
        if (!(e10.startsWith("http:") || e10.startsWith("https:")))
          throw Error(`Invalid deployment address: Must start with "https://" or "http://". Found "${e10}".`);
        try {
          new URL(e10);
        } catch {
          throw Error(`Invalid deployment address: "${e10}" is not a valid URL. If you believe this URL is correct, use the \`skipConvexDeploymentUrlCheck\` option to bypass this.`);
        }
        if (e10.endsWith(".convex.site"))
          throw Error(`Invalid deployment address: "${e10}" ends with .convex.site, which is used for HTTP Actions. Convex deployment URLs typically end with .convex.cloud? If you believe this URL is correct, use the \`skipConvexDeploymentUrlCheck\` option to bypass this.`);
      }
      function tz(e10) {
        let t10 = "object" == typeof e10, r10 = Object.getPrototypeOf(e10), n10 = null === r10 || r10 === Object.prototype || r10?.constructor?.name === "Object";
        return t10 && n10;
      }
      tj["-".charCodeAt(0)] = 62, tj["_".charCodeAt(0)] = 63;
      let tG = BigInt("-9223372036854775808"), tW = BigInt("9223372036854775807"), tJ = BigInt("0"), tX = BigInt("8"), tK = BigInt("256");
      function tQ(e10) {
        return Number.isNaN(e10) || !Number.isFinite(e10) || Object.is(e10, -0);
      }
      let tY = DataView.prototype.setBigInt64 ? function(e10) {
        if (e10 < tG || tW < e10)
          throw Error(`BigInt ${e10} does not fit into a 64-bit signed integer.`);
        let t10 = new ArrayBuffer(8);
        return new DataView(t10).setBigInt64(0, e10, true), tF(new Uint8Array(t10));
      } : function(e10) {
        e10 < tJ && (e10 -= tG + tG);
        let t10 = e10.toString(16);
        t10.length % 2 == 1 && (t10 = "0" + t10);
        let r10 = new Uint8Array(new ArrayBuffer(8)), n10 = 0;
        for (let i2 of t10.match(/.{2}/g).reverse())
          r10.set([parseInt(i2, 16)], n10++), e10 >>= tX;
        return tF(r10);
      }, tZ = DataView.prototype.getBigInt64 ? function(e10) {
        let t10 = tB(e10);
        if (8 !== t10.byteLength)
          throw Error(`Received ${t10.byteLength} bytes, expected 8 for $integer`);
        return new DataView(t10.buffer).getBigInt64(0, true);
      } : function(e10) {
        let t10 = tB(e10);
        if (8 !== t10.byteLength)
          throw Error(`Received ${t10.byteLength} bytes, expected 8 for $integer`);
        let r10 = tJ, n10 = tJ;
        for (let e11 of t10)
          r10 += BigInt(e11) * tK ** n10, n10++;
        return r10 > tW && (r10 += tG + tG), r10;
      };
      function t0(e10) {
        if (e10.length > 1024)
          throw Error(`Field name ${e10} exceeds maximum field name length 1024.`);
        if (e10.startsWith("$"))
          throw Error(`Field name ${e10} starts with a '$', which is reserved.`);
        for (let t10 = 0; t10 < e10.length; t10 += 1) {
          let r10 = e10.charCodeAt(t10);
          if (r10 < 32 || r10 >= 127)
            throw Error(`Field name ${e10} has invalid character '${e10[t10]}': Field names can only contain non-control ASCII characters`);
        }
      }
      function t1(e10) {
        if (null === e10 || "boolean" == typeof e10 || "number" == typeof e10 || "string" == typeof e10)
          return e10;
        if (Array.isArray(e10))
          return e10.map((e11) => t1(e11));
        if ("object" != typeof e10)
          throw Error(`Unexpected type of ${e10}`);
        let t10 = Object.entries(e10);
        if (1 === t10.length) {
          let r11 = t10[0][0];
          if ("$bytes" === r11) {
            if ("string" != typeof e10.$bytes)
              throw Error(`Malformed $bytes field on ${e10}`);
            return tB(e10.$bytes).buffer;
          }
          if ("$integer" === r11) {
            if ("string" != typeof e10.$integer)
              throw Error(`Malformed $integer field on ${e10}`);
            return tZ(e10.$integer);
          }
          if ("$float" === r11) {
            if ("string" != typeof e10.$float)
              throw Error(`Malformed $float field on ${e10}`);
            let t11 = tB(e10.$float);
            if (8 !== t11.byteLength)
              throw Error(`Received ${t11.byteLength} bytes, expected 8 for $float`);
            let r12 = new DataView(t11.buffer).getFloat64(0, true);
            if (!tQ(r12))
              throw Error(`Float ${r12} should be encoded as a number`);
            return r12;
          }
          if ("$set" === r11)
            throw Error("Received a Set which is no longer supported as a Convex type.");
          if ("$map" === r11)
            throw Error("Received a Map which is no longer supported as a Convex type.");
        }
        let r10 = {};
        for (let [t11, n10] of Object.entries(e10))
          t0(t11), r10[t11] = t1(n10);
        return r10;
      }
      function t2(e10) {
        return JSON.stringify(e10, (e11, t10) => void 0 === t10 ? "undefined" : "bigint" == typeof t10 ? `${t10.toString()}n` : t10);
      }
      function t3(e10, t10, r10, n10) {
        if (void 0 === e10) {
          let e11 = r10 && ` (present at path ${r10} in original object ${t2(t10)})`;
          throw Error(`undefined is not a valid Convex value${e11}. To learn about Convex's supported types, see https://docs.convex.dev/using/types.`);
        }
        if (null === e10)
          return e10;
        if ("bigint" == typeof e10) {
          if (e10 < tG || tW < e10)
            throw Error(`BigInt ${e10} does not fit into a 64-bit signed integer.`);
          return { $integer: tY(e10) };
        }
        if ("number" == typeof e10) {
          if (!tQ(e10))
            return e10;
          {
            let t11 = new ArrayBuffer(8);
            return new DataView(t11).setFloat64(0, e10, true), { $float: tF(new Uint8Array(t11)) };
          }
        }
        if ("boolean" == typeof e10 || "string" == typeof e10)
          return e10;
        if (e10 instanceof ArrayBuffer)
          return { $bytes: tF(new Uint8Array(e10)) };
        if (Array.isArray(e10))
          return e10.map((e11, n11) => t3(e11, t10, r10 + `[${n11}]`, false));
        if (e10 instanceof Set)
          throw Error(t4(r10, "Set", [...e10], t10));
        if (e10 instanceof Map)
          throw Error(t4(r10, "Map", [...e10], t10));
        if (!tz(e10)) {
          let n11 = e10?.constructor?.name;
          throw Error(t4(r10, n11 ? `${n11} ` : "", e10, t10));
        }
        let i2 = {}, o2 = Object.entries(e10);
        for (let [e11, s2] of (o2.sort(([e12, t11], [r11, n11]) => e12 === r11 ? 0 : e12 < r11 ? -1 : 1), o2))
          void 0 !== s2 ? (t0(e11), i2[e11] = t3(s2, t10, r10 + `.${e11}`, false)) : n10 && (t0(e11), i2[e11] = t6(s2, t10, r10 + `.${e11}`));
        return i2;
      }
      function t4(e10, t10, r10, n10) {
        return e10 ? `${t10}${t2(r10)} is not a supported Convex type (present at path ${e10} in original object ${t2(n10)}). To learn about Convex's supported types, see https://docs.convex.dev/using/types.` : `${t10}${t2(r10)} is not a supported Convex type.`;
      }
      function t6(e10, t10, r10) {
        if (void 0 === e10)
          return { $undefined: null };
        if (void 0 === t10)
          throw Error(`Programming error. Current value is ${t2(e10)} but original value is undefined`);
        return t3(e10, t10, r10, false);
      }
      function t5(e10) {
        return t3(e10, e10, "", false);
      }
      function t9(e10) {
        return t6(e10, e10, "");
      }
      var t8 = Object.defineProperty, t7 = (e10, t10, r10) => t10 in e10 ? t8(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, re = (e10, t10, r10) => t7(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class rt {
        constructor({ isOptional: e10 }) {
          re(this, "type"), re(this, "fieldPaths"), re(this, "isOptional"), re(this, "isConvexValidator"), this.isOptional = e10, this.isConvexValidator = true;
        }
        get optional() {
          return "optional" === this.isOptional;
        }
      }
      class rr extends rt {
        constructor({ isOptional: e10, tableName: t10 }) {
          super({ isOptional: e10 }), re(this, "tableName"), re(this, "kind", "id"), this.tableName = t10;
        }
        get json() {
          return { type: "id", tableName: this.tableName };
        }
        asOptional() {
          return new rr({ isOptional: "optional", tableName: this.tableName });
        }
      }
      class rn extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "float64");
        }
        get json() {
          return { type: "number" };
        }
        asOptional() {
          return new rn({ isOptional: "optional" });
        }
      }
      class ri extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "int64");
        }
        get json() {
          return { type: "bigint" };
        }
        asOptional() {
          return new ri({ isOptional: "optional" });
        }
      }
      class ro extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "boolean");
        }
        get json() {
          return { type: this.kind };
        }
        asOptional() {
          return new ro({ isOptional: "optional" });
        }
      }
      class rs extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "bytes");
        }
        get json() {
          return { type: this.kind };
        }
        asOptional() {
          return new rs({ isOptional: "optional" });
        }
      }
      class ra extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "string");
        }
        get json() {
          return { type: this.kind };
        }
        asOptional() {
          return new ra({ isOptional: "optional" });
        }
      }
      class ru extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "null");
        }
        get json() {
          return { type: this.kind };
        }
        asOptional() {
          return new ru({ isOptional: "optional" });
        }
      }
      class rl extends rt {
        constructor() {
          super(...arguments), re(this, "kind", "any");
        }
        get json() {
          return { type: this.kind };
        }
        asOptional() {
          return new rl({ isOptional: "optional" });
        }
      }
      class rc extends rt {
        constructor({ isOptional: e10, fields: t10 }) {
          super({ isOptional: e10 }), re(this, "fields"), re(this, "kind", "object"), this.fields = t10;
        }
        get json() {
          return { type: this.kind, value: globalThis.Object.fromEntries(globalThis.Object.entries(this.fields).map(([e10, t10]) => [e10, { fieldType: t10.json, optional: "optional" === t10.isOptional }])) };
        }
        asOptional() {
          return new rc({ isOptional: "optional", fields: this.fields });
        }
      }
      class rd extends rt {
        constructor({ isOptional: e10, value: t10 }) {
          super({ isOptional: e10 }), re(this, "value"), re(this, "kind", "literal"), this.value = t10;
        }
        get json() {
          return { type: this.kind, value: t5(this.value) };
        }
        asOptional() {
          return new rd({ isOptional: "optional", value: this.value });
        }
      }
      class rh extends rt {
        constructor({ isOptional: e10, element: t10 }) {
          super({ isOptional: e10 }), re(this, "element"), re(this, "kind", "array"), this.element = t10;
        }
        get json() {
          return { type: this.kind, value: this.element.json };
        }
        asOptional() {
          return new rh({ isOptional: "optional", element: this.element });
        }
      }
      class rp extends rt {
        constructor({ isOptional: e10, key: t10, value: r10 }) {
          if (super({ isOptional: e10 }), re(this, "key"), re(this, "value"), re(this, "kind", "record"), "optional" === t10.isOptional)
            throw Error("Record validator cannot have optional keys");
          if ("optional" === r10.isOptional)
            throw Error("Record validator cannot have optional values");
          this.key = t10, this.value = r10;
        }
        get json() {
          return { type: this.kind, keys: this.key.json, values: { fieldType: this.value.json, optional: false } };
        }
        asOptional() {
          return new rp({ isOptional: "optional", key: this.key, value: this.value });
        }
      }
      class rf extends rt {
        constructor({ isOptional: e10, members: t10 }) {
          super({ isOptional: e10 }), re(this, "members"), re(this, "kind", "union"), this.members = t10;
        }
        get json() {
          return { type: this.kind, value: this.members.map((e10) => e10.json) };
        }
        asOptional() {
          return new rf({ isOptional: "optional", members: this.members });
        }
      }
      let rg = { null: () => new ru({ isOptional: "required" }), number: () => new rn({ isOptional: "required" }), float64: () => new rn({ isOptional: "required" }), string: () => new ra({ isOptional: "required" }), literal: (e10) => new rd({ isOptional: "required", value: e10 }), array: (e10) => new rh({ isOptional: "required", element: e10 }), object: (e10) => new rc({ isOptional: "required", fields: e10 }), union: (...e10) => new rf({ isOptional: "required", members: e10 }), any: () => new rl({ isOptional: "required" }), optional: (e10) => e10.asOptional() };
      var rm = Object.defineProperty, ry = (e10, t10, r10) => t10 in e10 ? rm(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rv = (e10, t10, r10) => ry(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      let rw = Symbol.for("ConvexError");
      class rb extends (b = Error, w = rw, b) {
        constructor(e10) {
          super("string" == typeof e10 ? e10 : t2(e10)), rv(this, "name", "ConvexError"), rv(this, "data"), rv(this, w, true), this.data = e10;
        }
      }
      var r_ = Object.defineProperty, rx = (e10, t10, r10) => t10 in e10 ? r_(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rS = (e10, t10, r10) => rx(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class rk {
        constructor(e10) {
          rS(this, "_onLogLineFuncs"), rS(this, "_verbose"), this._onLogLineFuncs = {}, this._verbose = e10.verbose;
        }
        addLogLineListener(e10) {
          let t10 = Math.random().toString(36).substring(2, 15);
          for (let e11 = 0; e11 < 10 && void 0 !== this._onLogLineFuncs[t10]; e11++)
            t10 = Math.random().toString(36).substring(2, 15);
          return this._onLogLineFuncs[t10] = e10, () => {
            delete this._onLogLineFuncs[t10];
          };
        }
        logVerbose(...e10) {
          if (this._verbose)
            for (let t10 of Object.values(this._onLogLineFuncs))
              t10("debug", `${(/* @__PURE__ */ new Date()).toISOString()}`, ...e10);
        }
        log(...e10) {
          for (let t10 of Object.values(this._onLogLineFuncs))
            t10("info", ...e10);
        }
        warn(...e10) {
          for (let t10 of Object.values(this._onLogLineFuncs))
            t10("warn", ...e10);
        }
        error(...e10) {
          for (let t10 of Object.values(this._onLogLineFuncs))
            t10("error", ...e10);
        }
      }
      function rE(e10, t10, r10, n10, i2) {
        let o2 = function(e11) {
          switch (e11) {
            case "query":
              return "Q";
            case "mutation":
              return "M";
            case "action":
              return "A";
            case "any":
              return "?";
          }
        }(r10);
        if ("object" == typeof i2 && (i2 = `ConvexError ${JSON.stringify(i2.errorData, null, 2)}`), "info" === t10) {
          let t11 = i2.match(/^\[.*?\] /);
          if (null === t11) {
            e10.error(`[CONVEX ${o2}(${n10})] Could not parse console.log`);
            return;
          }
          let r11 = i2.slice(1, t11[0].length - 2), s2 = i2.slice(t11[0].length);
          e10.log(`%c[CONVEX ${o2}(${n10})] [${r11}]`, "color:rgb(0, 145, 255)", s2);
        } else
          e10.error(`[CONVEX ${o2}(${n10})] ${i2}`);
      }
      let rC = Symbol.for("functionName"), rR = Symbol.for("toReferencePath");
      function rO(e10) {
        let t10 = function(e11) {
          let t11;
          if ("string" == typeof e11)
            t11 = e11.startsWith("function://") ? { functionHandle: e11 } : { name: e11 };
          else if (e11[rC])
            t11 = { name: e11[rC] };
          else {
            let r11 = e11[rR] ?? null;
            if (!r11)
              throw Error(`${e11} is not a functionReference`);
            t11 = { reference: r11 };
          }
          return t11;
        }(e10);
        if (void 0 === t10.name) {
          if (void 0 !== t10.functionHandle)
            throw Error(`Expected function reference like "api.file.func" or "internal.file.func", but received function handle ${t10.functionHandle}`);
          if (void 0 !== t10.reference)
            throw Error(`Expected function reference in the current component like "api.file.func" or "internal.file.func", but received reference ${t10.reference}`);
          throw Error(`Expected function reference like "api.file.func" or "internal.file.func", but received ${JSON.stringify(t10)}`);
        }
        if ("string" == typeof e10)
          return e10;
        let r10 = e10[rC];
        if (!r10)
          throw Error(`${e10} is not a functionReference`);
        return r10;
      }
      !function e10(t10 = []) {
        return new Proxy({}, { get(r10, n10) {
          if ("string" == typeof n10)
            return e10([...t10, n10]);
          if (n10 === rC) {
            if (t10.length < 2) {
              let e12 = ["api", ...t10].join(".");
              throw Error(`API path is expected to be of the form \`api.moduleName.functionName\`. Found: \`${e12}\``);
            }
            let e11 = t10.slice(0, -1).join("/"), r11 = t10[t10.length - 1];
            return "default" === r11 ? e11 : e11 + ":" + r11;
          }
          return n10 === Symbol.toStringTag ? "FunctionReference" : void 0;
        } });
      }();
      var rT = Object.defineProperty, rA = (e10, t10, r10) => t10 in e10 ? rT(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rN = (e10, t10, r10) => rA(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class rI {
        constructor(e10, t10) {
          rN(this, "low"), rN(this, "high"), rN(this, "__isUnsignedLong__"), this.low = 0 | e10, this.high = 0 | t10, this.__isUnsignedLong__ = true;
        }
        static isLong(e10) {
          return true === (e10 && e10.__isUnsignedLong__);
        }
        static fromBytesLE(e10) {
          return new rI(e10[0] | e10[1] << 8 | e10[2] << 16 | e10[3] << 24, e10[4] | e10[5] << 8 | e10[6] << 16 | e10[7] << 24);
        }
        toBytesLE() {
          let e10 = this.high, t10 = this.low;
          return [255 & t10, t10 >>> 8 & 255, t10 >>> 16 & 255, t10 >>> 24, 255 & e10, e10 >>> 8 & 255, e10 >>> 16 & 255, e10 >>> 24];
        }
        static fromNumber(e10) {
          return isNaN(e10) || e10 < 0 ? rP : e10 >= r$ ? rj : new rI(e10 % rL | 0, e10 / rL | 0);
        }
        toString() {
          return (BigInt(this.high) * BigInt(rL) + BigInt(this.low)).toString();
        }
        equals(e10) {
          return rI.isLong(e10) || (e10 = rI.fromValue(e10)), (this.high >>> 31 != 1 || e10.high >>> 31 != 1) && this.high === e10.high && this.low === e10.low;
        }
        notEquals(e10) {
          return !this.equals(e10);
        }
        comp(e10) {
          return (rI.isLong(e10) || (e10 = rI.fromValue(e10)), this.equals(e10)) ? 0 : e10.high >>> 0 > this.high >>> 0 || e10.high === this.high && e10.low >>> 0 > this.low >>> 0 ? -1 : 1;
        }
        lessThanOrEqual(e10) {
          return 0 >= this.comp(e10);
        }
        static fromValue(e10) {
          return "number" == typeof e10 ? rI.fromNumber(e10) : new rI(e10.low, e10.high);
        }
      }
      let rP = new rI(0, 0), rL = 4294967296, r$ = 18446744073709552e3, rj = new rI(-1, -1);
      function rq(e10) {
        this.message = e10;
      }
      function rM(e10) {
        this.message = e10;
      }
      rq.prototype = Error(), rq.prototype.name = "InvalidCharacterError", "undefined" != typeof window && window.atob && window.atob.bind(window), rM.prototype = Error(), rM.prototype.name = "InvalidTokenError";
      let rD = "1.19.2";
      var rU = Object.defineProperty, rB = (e10, t10, r10) => t10 in e10 ? rU(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rF = (e10, t10, r10) => rB(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class rH {
        constructor(e10, t10) {
          if (rF(this, "address"), rF(this, "auth"), rF(this, "adminAuth"), rF(this, "encodedTsPromise"), rF(this, "debug"), rF(this, "fetchOptions"), rF(this, "logger"), "boolean" == typeof t10)
            throw Error("skipConvexDeploymentUrlCheck as the second argument is no longer supported. Please pass an options object, `{ skipConvexDeploymentUrlCheck: true }`.");
          let r10 = t10 ?? {};
          true !== r10.skipConvexDeploymentUrlCheck && tV(e10), this.logger = r10.logger ?? function(e11) {
            let t11 = new rk(e11);
            return t11.addLogLineListener((e12, ...t12) => {
              switch (e12) {
                case "debug":
                  console.debug(...t12);
                  break;
                case "info":
                default:
                  console.log(...t12);
                  break;
                case "warn":
                  console.warn(...t12);
                  break;
                case "error":
                  console.error(...t12);
              }
            }), t11;
          }({ verbose: false }), this.address = e10, this.debug = true;
        }
        backendUrl() {
          return `${this.address}/api`;
        }
        get url() {
          return this.address;
        }
        setAuth(e10) {
          this.clearAuth(), this.auth = e10;
        }
        setAdminAuth(e10, t10) {
          if (this.clearAuth(), void 0 !== t10) {
            let r10 = btoa(String.fromCodePoint(...new TextEncoder().encode(JSON.stringify(t10))));
            this.adminAuth = `${e10}:${r10}`;
          } else
            this.adminAuth = e10;
        }
        clearAuth() {
          this.auth = void 0, this.adminAuth = void 0;
        }
        setDebug(e10) {
          this.debug = e10;
        }
        setFetchOptions(e10) {
          this.fetchOptions = e10;
        }
        async consistentQuery(e10, ...t10) {
          let r10 = tH(t10[0]), n10 = this.getTimestamp();
          return await this.queryInner(e10, r10, { timestampPromise: n10 });
        }
        async getTimestamp() {
          return this.encodedTsPromise ? this.encodedTsPromise : this.encodedTsPromise = this.getTimestampInner();
        }
        async getTimestampInner() {
          let e10 = i || fetch, t10 = { "Content-Type": "application/json", "Convex-Client": `npm-${rD}` }, r10 = await e10(`${this.address}/api/query_ts`, { ...this.fetchOptions, method: "POST", headers: t10 });
          if (!r10.ok)
            throw Error(await r10.text());
          let { ts: n10 } = await r10.json();
          return n10;
        }
        async query(e10, ...t10) {
          let r10 = tH(t10[0]);
          return await this.queryInner(e10, r10, {});
        }
        async queryInner(e10, t10, r10) {
          let n10 = rO(e10), o2 = [t5(t10)], s2 = { "Content-Type": "application/json", "Convex-Client": `npm-${rD}` };
          this.adminAuth ? s2.Authorization = `Convex ${this.adminAuth}` : this.auth && (s2.Authorization = `Bearer ${this.auth}`);
          let a2 = i || fetch, u2 = r10.timestampPromise ? await r10.timestampPromise : void 0, l2 = JSON.stringify({ path: n10, format: "convex_encoded_json", args: o2, ...u2 ? { ts: u2 } : {} }), c2 = u2 ? `${this.address}/api/query_at_ts` : `${this.address}/api/query`, d2 = await a2(c2, { ...this.fetchOptions, body: l2, method: "POST", headers: s2 });
          if (!d2.ok && 560 !== d2.status)
            throw Error(await d2.text());
          let h2 = await d2.json();
          if (this.debug)
            for (let e11 of h2.logLines ?? [])
              rE(this.logger, "info", "query", n10, e11);
          switch (h2.status) {
            case "success":
              return t1(h2.value);
            case "error":
              if (void 0 !== h2.errorData)
                throw rV(h2.errorData, new rb(h2.errorMessage));
              throw Error(h2.errorMessage);
            default:
              throw Error(`Invalid response: ${JSON.stringify(h2)}`);
          }
        }
        async mutation(e10, ...t10) {
          let r10 = tH(t10[0]), n10 = rO(e10), o2 = JSON.stringify({ path: n10, format: "convex_encoded_json", args: [t5(r10)] }), s2 = { "Content-Type": "application/json", "Convex-Client": `npm-${rD}` };
          this.adminAuth ? s2.Authorization = `Convex ${this.adminAuth}` : this.auth && (s2.Authorization = `Bearer ${this.auth}`);
          let a2 = i || fetch, u2 = await a2(`${this.address}/api/mutation`, { ...this.fetchOptions, body: o2, method: "POST", headers: s2 });
          if (!u2.ok && 560 !== u2.status)
            throw Error(await u2.text());
          let l2 = await u2.json();
          if (this.debug)
            for (let e11 of l2.logLines ?? [])
              rE(this.logger, "info", "mutation", n10, e11);
          switch (l2.status) {
            case "success":
              return t1(l2.value);
            case "error":
              if (void 0 !== l2.errorData)
                throw rV(l2.errorData, new rb(l2.errorMessage));
              throw Error(l2.errorMessage);
            default:
              throw Error(`Invalid response: ${JSON.stringify(l2)}`);
          }
        }
        async action(e10, ...t10) {
          let r10 = tH(t10[0]), n10 = rO(e10), o2 = JSON.stringify({ path: n10, format: "convex_encoded_json", args: [t5(r10)] }), s2 = { "Content-Type": "application/json", "Convex-Client": `npm-${rD}` };
          this.adminAuth ? s2.Authorization = `Convex ${this.adminAuth}` : this.auth && (s2.Authorization = `Bearer ${this.auth}`);
          let a2 = i || fetch, u2 = await a2(`${this.address}/api/action`, { ...this.fetchOptions, body: o2, method: "POST", headers: s2 });
          if (!u2.ok && 560 !== u2.status)
            throw Error(await u2.text());
          let l2 = await u2.json();
          if (this.debug)
            for (let e11 of l2.logLines ?? [])
              rE(this.logger, "info", "action", n10, e11);
          switch (l2.status) {
            case "success":
              return t1(l2.value);
            case "error":
              if (void 0 !== l2.errorData)
                throw rV(l2.errorData, new rb(l2.errorMessage));
              throw Error(l2.errorMessage);
            default:
              throw Error(`Invalid response: ${JSON.stringify(l2)}`);
          }
        }
        async function(e10, t10, ...r10) {
          let n10 = tH(r10[0]), o2 = "string" == typeof e10 ? e10 : rO(e10), s2 = JSON.stringify({ componentPath: t10, path: o2, format: "convex_encoded_json", args: t5(n10) }), a2 = { "Content-Type": "application/json", "Convex-Client": `npm-${rD}` };
          this.adminAuth ? a2.Authorization = `Convex ${this.adminAuth}` : this.auth && (a2.Authorization = `Bearer ${this.auth}`);
          let u2 = i || fetch, l2 = await u2(`${this.address}/api/function`, { ...this.fetchOptions, body: s2, method: "POST", headers: a2 });
          if (!l2.ok && 560 !== l2.status)
            throw Error(await l2.text());
          let c2 = await l2.json();
          if (this.debug)
            for (let e11 of c2.logLines ?? [])
              rE(this.logger, "info", "any", o2, e11);
          switch (c2.status) {
            case "success":
              return t1(c2.value);
            case "error":
              if (void 0 !== c2.errorData)
                throw rV(c2.errorData, new rb(c2.errorMessage));
              throw Error(c2.errorMessage);
            default:
              throw Error(`Invalid response: ${JSON.stringify(c2)}`);
          }
        }
      }
      function rV(e10, t10) {
        return t10.data = t1(e10), t10;
      }
      function rz(e10, t10) {
        if ("undefined" == typeof Convex || void 0 === Convex.syscall)
          throw Error("The Convex database and auth objects are being used outside of a Convex backend. Did you mean to use `useQuery` or `useMutation` to call a Convex function?");
        return JSON.parse(Convex.syscall(e10, JSON.stringify(t10)));
      }
      async function rG(e10, t10) {
        let r10;
        if ("undefined" == typeof Convex || void 0 === Convex.asyncSyscall)
          throw Error("The Convex database and auth objects are being used outside of a Convex backend. Did you mean to use `useQuery` or `useMutation` to call a Convex function?");
        try {
          r10 = await Convex.asyncSyscall(e10, JSON.stringify(t10));
        } catch (e11) {
          if (void 0 !== e11.data) {
            let t11 = new rb(e11.message);
            throw t11.data = t1(e11.data), t11;
          }
          throw Error(e11.message);
        }
        return JSON.parse(r10);
      }
      var rW = Object.defineProperty, rJ = (e10, t10, r10) => t10 in e10 ? rW(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rX = (e10, t10, r10) => rJ(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class rK {
        constructor() {
          rX(this, "_isExpression"), rX(this, "_value");
        }
      }
      var rQ = Object.defineProperty, rY = (e10, t10, r10) => t10 in e10 ? rQ(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, rZ = (e10, t10, r10) => rY(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class r0 extends rK {
        constructor(e10) {
          super(), rZ(this, "inner"), this.inner = e10;
        }
        serialize() {
          return this.inner;
        }
      }
      function r1(e10) {
        return e10 instanceof r0 ? e10.serialize() : { $literal: t9(e10) };
      }
      var r2 = Object.defineProperty, r3 = (e10, t10, r10) => t10 in e10 ? r2(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, r4 = (e10, t10, r10) => r3(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class r6 {
        constructor() {
          r4(this, "_isExpression"), r4(this, "_value");
        }
      }
      var r5 = Object.defineProperty, r9 = (e10, t10, r10) => t10 in e10 ? r5(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, r8 = (e10, t10, r10) => r9(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class r7 extends r6 {
        constructor(e10) {
          super(), r8(this, "inner"), this.inner = e10;
        }
        serialize() {
          return this.inner;
        }
      }
      function ne(e10) {
        return e10 instanceof r7 ? e10.serialize() : { $literal: t9(e10) };
      }
      let nt = { eq: (e10, t10) => new r7({ $eq: [ne(e10), ne(t10)] }), neq: (e10, t10) => new r7({ $neq: [ne(e10), ne(t10)] }), lt: (e10, t10) => new r7({ $lt: [ne(e10), ne(t10)] }), lte: (e10, t10) => new r7({ $lte: [ne(e10), ne(t10)] }), gt: (e10, t10) => new r7({ $gt: [ne(e10), ne(t10)] }), gte: (e10, t10) => new r7({ $gte: [ne(e10), ne(t10)] }), add: (e10, t10) => new r7({ $add: [ne(e10), ne(t10)] }), sub: (e10, t10) => new r7({ $sub: [ne(e10), ne(t10)] }), mul: (e10, t10) => new r7({ $mul: [ne(e10), ne(t10)] }), div: (e10, t10) => new r7({ $div: [ne(e10), ne(t10)] }), mod: (e10, t10) => new r7({ $mod: [ne(e10), ne(t10)] }), neg: (e10) => new r7({ $neg: ne(e10) }), and: (...e10) => new r7({ $and: e10.map(ne) }), or: (...e10) => new r7({ $or: e10.map(ne) }), not: (e10) => new r7({ $not: ne(e10) }), field: (e10) => new r7({ $field: e10 }) };
      var nr = Object.defineProperty, nn = (e10, t10, r10) => t10 in e10 ? nr(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, ni = (e10, t10, r10) => nn(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class no {
        constructor() {
          ni(this, "_isIndexRange");
        }
      }
      var ns = Object.defineProperty, na = (e10, t10, r10) => t10 in e10 ? ns(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, nu = (e10, t10, r10) => na(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class nl extends no {
        constructor(e10) {
          super(), nu(this, "rangeExpressions"), nu(this, "isConsumed"), this.rangeExpressions = e10, this.isConsumed = false;
        }
        static new() {
          return new nl([]);
        }
        consume() {
          if (this.isConsumed)
            throw Error("IndexRangeBuilder has already been used! Chain your method calls like `q => q.eq(...).eq(...)`. See https://docs.convex.dev/using/indexes");
          this.isConsumed = true;
        }
        eq(e10, t10) {
          return this.consume(), new nl(this.rangeExpressions.concat({ type: "Eq", fieldPath: e10, value: t9(t10) }));
        }
        gt(e10, t10) {
          return this.consume(), new nl(this.rangeExpressions.concat({ type: "Gt", fieldPath: e10, value: t5(t10) }));
        }
        gte(e10, t10) {
          return this.consume(), new nl(this.rangeExpressions.concat({ type: "Gte", fieldPath: e10, value: t5(t10) }));
        }
        lt(e10, t10) {
          return this.consume(), new nl(this.rangeExpressions.concat({ type: "Lt", fieldPath: e10, value: t5(t10) }));
        }
        lte(e10, t10) {
          return this.consume(), new nl(this.rangeExpressions.concat({ type: "Lte", fieldPath: e10, value: t5(t10) }));
        }
        export() {
          return this.consume(), this.rangeExpressions;
        }
      }
      var nc = Object.defineProperty, nd = (e10, t10, r10) => t10 in e10 ? nc(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, nh = (e10, t10, r10) => nd(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class np {
        constructor() {
          nh(this, "_isSearchFilter");
        }
      }
      function nf(e10, t10, r10, n10) {
        if (void 0 === e10)
          throw TypeError(`Must provide arg ${t10} \`${n10}\` to \`${r10}\``);
      }
      var ng = Object.defineProperty, nm = (e10, t10, r10) => t10 in e10 ? ng(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, ny = (e10, t10, r10) => nm(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class nv extends np {
        constructor(e10) {
          super(), ny(this, "filters"), ny(this, "isConsumed"), this.filters = e10, this.isConsumed = false;
        }
        static new() {
          return new nv([]);
        }
        consume() {
          if (this.isConsumed)
            throw Error("SearchFilterBuilder has already been used! Chain your method calls like `q => q.search(...).eq(...)`.");
          this.isConsumed = true;
        }
        search(e10, t10) {
          return nf(e10, 1, "search", "fieldName"), nf(t10, 2, "search", "query"), this.consume(), new nv(this.filters.concat({ type: "Search", fieldPath: e10, value: t10 }));
        }
        eq(e10, t10) {
          return nf(e10, 1, "eq", "fieldName"), 2 != arguments.length && nf(t10, 2, "search", "value"), this.consume(), new nv(this.filters.concat({ type: "Eq", fieldPath: e10, value: t9(t10) }));
        }
        export() {
          return this.consume(), this.filters;
        }
      }
      var nw = Object.defineProperty, nb = (e10, t10, r10) => t10 in e10 ? nw(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, n_ = (e10, t10, r10) => nb(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      function nx(e10) {
        throw Error("consumed" === e10 ? "This query is closed and can't emit any more values." : "This query has been chained with another operator and can't be reused.");
      }
      Symbol.asyncIterator;
      class nS {
        constructor(e10) {
          n_(this, "state"), this.state = { type: "preparing", query: e10 };
        }
        takeQuery() {
          if ("preparing" !== this.state.type)
            throw Error("A query can only be chained once and can't be chained after iteration begins.");
          let e10 = this.state.query;
          return this.state = { type: "closed" }, e10;
        }
        startQuery() {
          if ("executing" === this.state.type)
            throw Error("Iteration can only begin on a query once.");
          ("closed" === this.state.type || "consumed" === this.state.type) && nx(this.state.type);
          let { queryId: e10 } = rz("1.0/queryStream", { query: this.state.query, version: rD });
          return this.state = { type: "executing", queryId: e10 }, e10;
        }
        closeQuery() {
          "executing" === this.state.type && rz("1.0/queryCleanup", { queryId: this.state.queryId }), this.state = { type: "consumed" };
        }
        order(e10) {
          nf(e10, 1, "order", "order");
          let t10 = this.takeQuery();
          if ("Search" === t10.source.type)
            throw Error("Search queries must always be in relevance order. Can not set order manually.");
          if (null !== t10.source.order)
            throw Error("Queries may only specify order at most once");
          return t10.source.order = e10, new nS(t10);
        }
        filter(e10) {
          nf(e10, 1, "filter", "predicate");
          let t10 = this.takeQuery();
          return t10.operators.push({ filter: ne(e10(nt)) }), new nS(t10);
        }
        limit(e10) {
          nf(e10, 1, "limit", "n");
          let t10 = this.takeQuery();
          return t10.operators.push({ limit: e10 }), new nS(t10);
        }
        [Symbol.asyncIterator]() {
          return this.startQuery(), this;
        }
        async next() {
          ("closed" === this.state.type || "consumed" === this.state.type) && nx(this.state.type);
          let e10 = "preparing" === this.state.type ? this.startQuery() : this.state.queryId, { value: t10, done: r10 } = await rG("1.0/queryStreamNext", { queryId: e10 });
          return r10 && this.closeQuery(), { value: t1(t10), done: r10 };
        }
        return() {
          return this.closeQuery(), Promise.resolve({ done: true, value: void 0 });
        }
        async paginate(e10) {
          if (nf(e10, 1, "paginate", "options"), "number" != typeof e10?.numItems || e10.numItems < 0)
            throw Error(`\`options.numItems\` must be a positive number. Received \`${e10?.numItems}\`.`);
          let t10 = this.takeQuery(), r10 = e10.numItems, n10 = e10.cursor, i2 = e10?.endCursor ?? null, o2 = e10.maximumRowsRead ?? null, { page: s2, isDone: a2, continueCursor: u2, splitCursor: l2, pageStatus: c2 } = await rG("1.0/queryPage", { query: t10, cursor: n10, endCursor: i2, pageSize: r10, maximumRowsRead: o2, maximumBytesRead: e10.maximumBytesRead, version: rD });
          return { page: s2.map((e11) => t1(e11)), isDone: a2, continueCursor: u2, splitCursor: l2, pageStatus: c2 };
        }
        async collect() {
          let e10 = [];
          for await (let t10 of this)
            e10.push(t10);
          return e10;
        }
        async take(e10) {
          return nf(e10, 1, "take", "n"), function(e11, t10, r10, n10) {
            if (!Number.isInteger(e11) || e11 < 0)
              throw TypeError(`Arg 1 \`n\` to \`${r10}\` must be a non-negative integer`);
          }(e10, 0, "take", 0), this.limit(e10).collect();
        }
        async first() {
          let e10 = await this.take(1);
          return 0 === e10.length ? null : e10[0];
        }
        async unique() {
          let e10 = await this.take(2);
          if (0 === e10.length)
            return null;
          if (2 === e10.length)
            throw Error("unique() query returned more than one result");
          return e10[0];
        }
      }
      rg.object({ numItems: rg.number(), cursor: rg.union(rg.string(), rg.null()), endCursor: rg.optional(rg.union(rg.string(), rg.null())), id: rg.optional(rg.number()), maximumRowsRead: rg.optional(rg.number()), maximumBytesRead: rg.optional(rg.number()) });
      var nk = Object.defineProperty, nE = (e10, t10, r10) => t10 in e10 ? nk(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, nC = (e10, t10, r10) => nE(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10), nR = Object.defineProperty, nO = (e10, t10, r10) => t10 in e10 ? nR(e10, t10, { enumerable: true, configurable: true, writable: true, value: r10 }) : e10[t10] = r10, nT = (e10, t10, r10) => nO(e10, "symbol" != typeof t10 ? t10 + "" : t10, r10);
      class nA {
        constructor(e10) {
          nT(this, "indexes"), nT(this, "searchIndexes"), nT(this, "vectorIndexes"), nT(this, "validator"), this.indexes = [], this.searchIndexes = [], this.vectorIndexes = [], this.validator = e10;
        }
        index(e10, t10) {
          return this.indexes.push({ indexDescriptor: e10, fields: t10 }), this;
        }
        searchIndex(e10, t10) {
          return this.searchIndexes.push({ indexDescriptor: e10, searchField: t10.searchField, filterFields: t10.filterFields || [] }), this;
        }
        vectorIndex(e10, t10) {
          return this.vectorIndexes.push({ indexDescriptor: e10, vectorField: t10.vectorField, dimensions: t10.dimensions, filterFields: t10.filterFields || [] }), this;
        }
        self() {
          return this;
        }
        export() {
          return { indexes: this.indexes, searchIndexes: this.searchIndexes, vectorIndexes: this.vectorIndexes, documentType: this.validator.json };
        }
      }
      function nN(e10) {
        return new nA(e10.isConvexValidator ? e10 : rg.object(e10));
      }
      class nI {
        constructor(e10, t10) {
          nT(this, "tables"), nT(this, "strictTableNameTypes"), nT(this, "schemaValidation"), this.tables = e10, this.schemaValidation = t10?.schemaValidation === void 0 || t10.schemaValidation;
        }
        export() {
          return JSON.stringify({ tables: Object.entries(this.tables).map(([e10, t10]) => {
            let { indexes: r10, searchIndexes: n10, vectorIndexes: i2, documentType: o2 } = t10.export();
            return { tableName: e10, indexes: r10, searchIndexes: n10, vectorIndexes: i2, documentType: o2 };
          }), schemaValidation: this.schemaValidation });
        }
      }
      async function nP(e10, ...t10) {
        let [r10, n10] = t10;
        return n$(n10 ?? {}).query(e10, r10);
      }
      async function nL(e10, ...t10) {
        let [r10, n10] = t10;
        return n$(n10 ?? {}).action(e10, r10);
      }
      function n$(e10) {
        let t10 = new rH(function(e11, t11) {
          let r10 = e11 ?? "https://cheerful-herring-749.convex.cloud";
          if ("string" != typeof r10)
            throw Error(void 0 === e11 ? "Environment variable NEXT_PUBLIC_CONVEX_URL is not set." : "Convex function called with invalid deployment address.");
          return t11 || tV(r10), r10;
        }(e10.url, e10.skipConvexDeploymentUrlCheck ?? false));
        return void 0 !== e10.token && t10.setAuth(e10.token), void 0 !== e10.adminToken && t10.setAdminAuth(e10.adminToken), t10.setFetchOptions({ cache: "no-store" }), t10;
      }
      new nI({ _scheduled_functions: nN({ name: rg.string(), args: rg.array(rg.any()), scheduledTime: rg.float64(), completedTime: rg.optional(rg.float64()), state: rg.union(rg.object({ kind: rg.literal("pending") }), rg.object({ kind: rg.literal("inProgress") }), rg.object({ kind: rg.literal("success") }), rg.object({ kind: rg.literal("failed"), error: rg.string() }), rg.object({ kind: rg.literal("canceled") })) }), _storage: nN({ sha256: rg.string(), size: rg.float64(), contentType: rg.optional(rg.string()) }) }, void 0);
      var nj = r(346);
      let nq = X();
      var nM = r(999);
      class nD extends Error {
        constructor(e10) {
          super("Dynamic server usage: " + e10), this.description = e10, this.digest = "DYNAMIC_SERVER_USAGE";
        }
      }
      class nU extends Error {
        constructor(...e10) {
          super(...e10), this.code = "NEXT_STATIC_GEN_BAILOUT";
        }
      }
      let nB = "function" == typeof nM.unstable_postpone;
      function nF(e10, t10) {
        let r10 = new URL(e10.urlPathname, "http://n").pathname;
        if (e10.isUnstableCacheCallback)
          throw Error(`Route ${r10} used "${t10}" inside a function cached with "unstable_cache(...)". Accessing Dynamic data sources inside a cache scope is not supported. If you need this data inside a cached function use "${t10}" outside of the cached function and pass the required dynamic data in as an argument. See more info here: https://nextjs.org/docs/app/api-reference/functions/unstable_cache`);
        if (e10.dynamicShouldError)
          throw new nU(`Route ${r10} with \`dynamic = "error"\` couldn't be rendered statically because it used \`${t10}\`. See more info here: https://nextjs.org/docs/app/building-your-application/rendering/static-and-dynamic#dynamic-rendering`);
        if (e10.prerenderState)
          (function(e11, t11, r11) {
            (function() {
              if (!nB)
                throw Error("Invariant: React.unstable_postpone is not defined. This suggests the wrong version of React was loaded. This is a bug in Next.js");
            })();
            let n10 = `Route ${r11} needs to bail out of prerendering at this point because it used ${t11}. React throws this special object to indicate where. It should not be caught by your own try/catch. Learn more: https://nextjs.org/docs/messages/ppr-caught-error`;
            e11.dynamicAccesses.push({ stack: e11.isDebugSkeleton ? Error().stack : void 0, expression: t11 }), nM.unstable_postpone(n10);
          })(e10.prerenderState, t10, r10);
        else if (e10.revalidate = 0, e10.isStaticGeneration) {
          let n10 = new nD(`Route ${r10} couldn't be rendered statically because it used \`${t10}\`. See more info here: https://nextjs.org/docs/messages/dynamic-server-error`);
          throw e10.dynamicUsageDescription = t10, e10.dynamicUsageStack = n10.stack, n10;
        }
      }
      let nH = function() {
        let e10 = "cookies", t10 = K.getStore();
        if (t10) {
          if (t10.forceStatic)
            return Y.seal(new z.q(new Headers({})));
          nF(t10, e10);
        }
        let r10 = e_(e10), n10 = nq.getStore();
        return (null == n10 ? void 0 : n10.isAction) || (null == n10 ? void 0 : n10.isAppRoute) ? r10.mutableCookies : r10.cookies;
      }, nV = function() {
        let e10 = "headers", t10 = K.getStore();
        if (t10) {
          if (t10.forceStatic)
            return V.seal(new Headers({}));
          nF(t10, e10);
        }
        return e_(e10).headers;
      };
      async function nz() {
        return nJ(await nV(), await nH(), { maxAge: null });
      }
      async function nG(e10) {
        return nJ(await nV(), e10.cookies, { maxAge: null });
      }
      async function nW(e10, t10) {
        return nJ(await nV(), e10.cookies, t10);
      }
      function nJ(e10, t10, r10) {
        var n10;
        let i2 = (n10 = e10.get("Host") ?? "", /(localhost|127\.0\.0\.1):\d+/.test(n10 ?? "")), o2 = i2 ? "" : "__Host-", s2 = o2 + "__convexAuthJWT", a2 = o2 + "__convexAuthRefreshToken", u2 = o2 + "__convexAuthOAuthVerifier";
        function l2(e11) {
          return t10.get(e11)?.value ?? null;
        }
        let c2 = { secure: !i2, httpOnly: true, sameSite: "lax", path: "/", maxAge: r10.maxAge ?? void 0 };
        function d2(e11, r11) {
          null === r11 ? "size" in t10 ? t10.delete(e11) : t10.set(e11, "", { ...c2, maxAge: void 0, expires: 0 }) : t10.set(e11, r11, c2);
        }
        return { get token() {
          return l2(s2);
        }, set token(value) {
          d2(s2, value);
        }, get refreshToken() {
          return l2(a2);
        }, set refreshToken(value) {
          d2(a2, value);
        }, get verifier() {
          return l2(u2);
        }, set verifier(value) {
          d2(u2, value);
        } };
      }
      function nX(e10) {
        return new nj.NextResponse(JSON.stringify(e10), { headers: { "Content-Type": "application/json" } });
      }
      async function nK(e10, t10, r10) {
        let n10 = await nW(e10, r10);
        null === t10 ? (n10.token = null, n10.refreshToken = null) : (n10.token = t10.token, n10.refreshToken = t10.refreshToken), n10.verifier = null;
      }
      async function nQ(e10, t10) {
        let r10 = await nG(e10);
        null === t10 ? (r10.token = null, r10.refreshToken = null) : (r10.token = t10.token, r10.refreshToken = t10.refreshToken);
      }
      function nY(e10) {
        let t10 = e10.headers.get("Origin"), r10 = t10 ? new URL(t10) : null;
        return null !== r10 && (r10.host !== e10.headers.get("Host") || r10.protocol !== new URL(e10.url).protocol);
      }
      function nZ(e10, t10) {
        t10 && console.debug(`[verbose] ${(/* @__PURE__ */ new Date()).toISOString()} [ConvexAuthNextjs] ${e10}`);
      }
      async function n0(e10, t10) {
        var r10;
        let n10;
        let i2 = t10?.cookieConfig ?? { maxAge: null }, o2 = t10?.verbose ?? false;
        if ("POST" !== e10.method)
          return new Response("Invalid method", { status: 405 });
        if (nY(e10))
          return new Response("Invalid origin", { status: 403 });
        let { action: s2, args: a2 } = await e10.json();
        if ("auth:signIn" !== s2 && "auth:signOut" !== s2)
          return nZ(`Invalid action ${s2}, returning 400`, o2), new Response("Invalid action", { status: 400 });
        if ("auth:signIn" === s2 && void 0 !== a2.refreshToken) {
          let e11 = (await nz()).refreshToken;
          if (null === e11)
            return console.error("Convex Auth: Unexpected missing refreshToken cookie during client refresh"), new Response(JSON.stringify({ tokens: null }));
          a2.refreshToken = e11;
        } else
          n10 = (await nz()).token ?? void 0;
        if (nZ(`Fetching action ${s2} with args ${JSON.stringify({ ...a2, refreshToken: (r10 = a2?.refreshToken ?? "").length < 10 ? "<redacted>" : r10.substring(0, 5) + "<redacted>" + r10.substring(r10.length - 5) })}`, o2), "auth:signIn" === s2) {
          let e11;
          let r11 = void 0 !== a2.refreshToken || a2.params?.code !== void 0 ? {} : { token: n10 };
          try {
            e11 = await nL(s2, a2, { url: t10?.convexUrl, ...r11 });
          } catch (t11) {
            console.error("Hit error while running `auth:signIn`:"), console.error(t11), nZ("Clearing auth cookies", o2);
            let e12 = nX(null);
            return await nK(e12, null, i2), e12;
          }
          if (void 0 !== e11.redirect) {
            let { redirect: t11 } = e11, r12 = nX({ redirect: t11 });
            return (await nW(r12, i2)).verifier = e11.verifier, nZ(`Redirecting to ${t11}`, o2), r12;
          }
          if (void 0 !== e11.tokens) {
            nZ(null === e11.tokens ? "No tokens returned, clearing auth cookies" : "Setting auth cookies with returned tokens", o2);
            let t11 = nX({ tokens: null !== e11.tokens ? { token: e11.tokens.token, refreshToken: "dummy" } : null });
            return await nK(t11, e11.tokens, i2), t11;
          }
          return nX(e11);
        }
        {
          try {
            await nL(s2, a2, { url: t10?.convexUrl, token: n10 });
          } catch (e12) {
            console.error("Hit error while running `auth:signOut`:"), console.error(e12);
          }
          nZ("Clearing auth cookies", o2);
          let e11 = nX(null);
          return await nK(e11, null, i2), e11;
        }
      }
      class n1 extends Error {
      }
      async function n2(e10, t10, r10) {
        nZ("Begin handleAuthenticationInRequest", t10);
        let n10 = new URL(e10.url);
        await n3(e10);
        let i2 = await n4(t10), o2 = n10.searchParams.get("code");
        if (o2 && "GET" === e10.method && e10.headers.get("accept")?.includes("text/html")) {
          nZ("Handling code exchange for OAuth or magic link", t10);
          let e11 = (await nz()).verifier ?? void 0, i3 = new URL(n10);
          i3.searchParams.delete("code");
          try {
            let n11 = await nL("auth:signIn", { params: { code: o2 }, verifier: e11 });
            if (void 0 === n11.tokens)
              throw Error("Invalid `signIn` action result for code exchange");
            let s2 = nj.NextResponse.redirect(i3);
            return await nK(s2, n11.tokens, r10), nZ(`Successfully validated code, redirecting to ${i3.toString()} with auth cookies`, t10), { kind: "redirect", response: s2 };
          } catch (n11) {
            console.error(n11), nZ(`Error validating code, redirecting to ${i3.toString()} and clearing auth cookies`, t10);
            let e12 = nj.NextResponse.redirect(i3);
            return await nK(e12, null, r10), { kind: "redirect", response: e12 };
          }
        }
        return { kind: "refreshTokens", refreshTokens: i2 };
      }
      async function n3(e10) {
        if (nY(e10)) {
          let t10 = await nG(e10);
          t10.token = null, t10.refreshToken = null, t10.verifier = null;
        }
      }
      async function n4(e10) {
        let { token: t10, refreshToken: r10 } = await nz();
        if (null === r10 && null === t10) {
          nZ("No tokens to refresh, returning undefined", e10);
          return;
        }
        if (null === r10 || null === t10)
          return nZ(`Refresh token null? ${null === r10}, token null? ${null === t10}, returning null`, e10), null;
        let n10 = function(e11) {
          try {
            return function(e12, t11) {
              let r11;
              if ("string" != typeof e12)
                throw new n1("Invalid token specified: must be a string");
              t11 || (t11 = {});
              let n11 = true === t11.header ? 0 : 1, i3 = e12.split(".")[n11];
              if ("string" != typeof i3)
                throw new n1(`Invalid token specified: missing part #${n11 + 1}`);
              try {
                r11 = function(e13) {
                  let t12 = e13.replace(/-/g, "+").replace(/_/g, "/");
                  switch (t12.length % 4) {
                    case 0:
                      break;
                    case 2:
                      t12 += "==";
                      break;
                    case 3:
                      t12 += "=";
                      break;
                    default:
                      throw Error("base64 string is not of the correct length");
                  }
                  try {
                    var r12;
                    return r12 = t12, decodeURIComponent(atob(r12).replace(/(.)/g, (e14, t13) => {
                      let r13 = t13.charCodeAt(0).toString(16).toUpperCase();
                      return r13.length < 2 && (r13 = "0" + r13), "%" + r13;
                    }));
                  } catch (e14) {
                    return atob(t12);
                  }
                }(i3);
              } catch (e13) {
                throw new n1(`Invalid token specified: invalid base64 for part #${n11 + 1} (${e13.message})`);
              }
              try {
                return JSON.parse(r11);
              } catch (e13) {
                throw new n1(`Invalid token specified: invalid json for part #${n11 + 1} (${e13.message})`);
              }
            }(e11);
          } catch (e12) {
            return null;
          }
        }(t10);
        if (null === n10)
          return nZ("Failed to decode token, returning null", e10), null;
        let i2 = 1e3 * n10.exp - 1e3 * n10.iat, o2 = Date.now() + Math.min(6e4, Math.max(1e4, i2 / 10));
        if (1e3 * n10.exp > o2) {
          nZ("Token expires far enough in the future, no need to refresh, returning undefined", e10);
          return;
        }
        try {
          let t11 = await nL("auth:signIn", { refreshToken: r10 });
          if (void 0 === t11.tokens)
            throw Error("Invalid `signIn` action result for token refresh");
          return nZ(`Successfully refreshed tokens: is null? ${null === t11.tokens}`, e10), t11.tokens;
        } catch (t11) {
          return console.error(t11), nZ("Failed to refresh tokens, returning null", e10), null;
        }
      }
      function n6(e10, t10) {
        let r10 = e10.nextUrl.clone();
        return r10.pathname = t10, nj.NextResponse.redirect(r10);
      }
      async function n5(e10) {
        if (!e10)
          return false;
        try {
          return await nP("auth:isAuthenticated", {}, { token: e10 });
        } catch (e11) {
          if (e11.message.includes("Could not find public function"))
            throw Error("Server Error: could not find api.auth.isAuthenticated. convex-auth 0.0.76 introduced a new export in convex/auth.ts. Add `isAuthenticated` to the list of functions returned from convexAuth(). See convex-auth changelog for more https://github.com/get-convex/convex-auth/blob/main/CHANGELOG.md");
          return console.log("Returning false from isAuthenticated because", e11), false;
        }
      }
      n1.prototype.name = "InvalidTokenError";
      let n9 = (0, r(699).createI18nMiddleware)({ locales: ["en", "fr", "es"], defaultLocale: "en", urlMappingStrategy: "rewrite" }), n8 = ((e10) => {
        if ("function" == typeof e10)
          return (t11) => e10(t11);
        let t10 = tL([e10 || ""].flat().filter(Boolean));
        return (e11) => t10.some((t11) => t11.test(e11.nextUrl.pathname));
      })(["/login", "/:locale/login", "/(.*)/login"]);
      function n7(e10) {
        return e10?.headers && (e10.headers.set("X-Content-Type-Options", "nosniff"), e10.headers.set("X-Frame-Options", "SAMEORIGIN"), e10.headers.set("Referrer-Policy", "strict-origin-when-cross-origin"), e10.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")), e10;
      }
      var ie = function(e10, t10 = {}) {
        return async (r10, n10) => {
          let i2 = t10.verbose ?? false, o2 = t10.cookieConfig ?? { maxAge: null };
          if (null !== o2.maxAge && o2.maxAge <= 0)
            throw Error("cookieConfig.maxAge must be null or a positive number of seconds");
          nZ(`Begin middleware for request with URL ${r10.url}`, i2);
          let s2 = new URL(r10.url), a2 = t10?.apiRoute ?? "/api/auth";
          if (function(e11, t11) {
            let r11 = new URL(e11.url);
            return t11.endsWith("/") ? r11.pathname === t11 || r11.pathname === t11.slice(0, -1) : r11.pathname === t11 || r11.pathname === t11 + "/";
          }(r10, a2))
            return nZ(`Proxying auth action to Convex, path matches ${a2} with or without trailing slash`, i2), await n0(r10, t10);
          nZ(`Not proxying auth action to Convex, path ${s2.pathname} does not match ${a2}`, i2);
          let u2 = await n2(r10, i2, o2);
          if ("redirect" === u2.kind)
            return nZ(`Redirecting to ${u2.response.headers.get("Location")}`, i2), u2.response;
          let l2 = null;
          if ("refreshTokens" === u2.kind && void 0 !== u2.refreshTokens && (nZ("Forwarding cookies to request", i2), await nQ(r10, u2.refreshTokens)), void 0 === e10 ? (nZ("No custom handler", i2), l2 = nj.NextResponse.next({ request: { headers: r10.headers } })) : (nZ("Calling custom handler", i2), l2 = await e10(r10, { event: n10, convexAuth: { getToken: async () => (await nG(r10)).token ?? void 0, isAuthenticated: async () => n5((await nG(r10)).token) } }) ?? nj.NextResponse.next({ request: { headers: r10.headers } })), "refreshTokens" === u2.kind && void 0 !== u2.refreshTokens) {
            let e11 = nj.NextResponse.next(l2);
            return await nK(e11, u2.refreshTokens, o2), e11;
          }
          return l2;
        };
      }(async (e10, { convexAuth: t10 }) => {
        if (e10.headers.has("next-action"))
          return;
        let r10 = n8(e10), n10 = e10.nextUrl.searchParams.has("expired") || e10.nextUrl.searchParams.has("force");
        if (r10 && n10) {
          let t11 = n9(e10), r11 = e10.headers.get("Host") ?? "", n11 = r11.includes("localhost") || r11.includes("127.0.0.1") ? "" : "__Host-";
          return t11.cookies.delete(`${n11}__convexAuthJWT`), t11.cookies.delete(`${n11}__convexAuthRefreshToken`), t11.cookies.delete(`${n11}__convexAuthOAuthVerifier`), n7(t11);
        }
        let i2 = await t10.isAuthenticated();
        if (r10 && i2)
          return n7(n6(e10, "/"));
        if (!r10 && !i2) {
          let t11 = n6(e10, "/login");
          return t11.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate"), t11.headers.set("Pragma", "no-cache"), t11.headers.set("Expires", "0"), n7(t11);
        }
        let o2 = n9(e10);
        return o2 && !r10 && (o2.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate"), o2.headers.set("Pragma", "no-cache"), o2.headers.set("Expires", "0")), n7(o2);
      });
      let it = { matcher: ["/((?!_next/static|api|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)", "/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"] };
      var ir = Object.freeze({ __proto__: null, config: it, default: ie });
      "middleware" in ir && "function" == typeof ir.middleware ? o = ir.middleware : "default" in ir && "function" == typeof ir.default ? s = ir.default : "function" == typeof ir && (s = ir);
      let ii = o ? tN(o) : void 0, io = s ? tN(s) : void 0, is = { ..._ }, ia = is.middleware || is.default, iu = "/src/middleware";
      if ("function" != typeof ia)
        throw Error(`The Middleware "${iu}" must export a \`middleware\` or a \`default\` function`);
      function il(e10) {
        return eC({ ...e10, page: iu, handler: ia });
      }
    }, 478: (e, t, r) => {
      "use strict";
      r.r(t), r.d(t, { DiagConsoleLogger: () => L, DiagLogLevel: () => n, INVALID_SPANID: () => ed, INVALID_SPAN_CONTEXT: () => ep, INVALID_TRACEID: () => eh, ProxyTracer: () => eN, ProxyTracerProvider: () => eP, ROOT_CONTEXT: () => I, SamplingDecision: () => s, SpanKind: () => a, SpanStatusCode: () => u, TraceFlags: () => o, ValueType: () => i, baggageEntryMetadataFromString: () => A, context: () => eU, createContextKey: () => N, createNoopMeter: () => ee, createTraceState: () => eD, default: () => e2, defaultTextMapGetter: () => et, defaultTextMapSetter: () => er, diag: () => eB, isSpanContextValid: () => eC, isValidSpanId: () => eE, isValidTraceId: () => ek, metrics: () => eV, propagation: () => eZ, trace: () => e1 });
      var n, i, o, s, a, u, l = "object" == typeof globalThis ? globalThis : "object" == typeof self ? self : "object" == typeof window ? window : "object" == typeof r.g ? r.g : {}, c = "1.9.0", d = /^(\d+)\.(\d+)\.(\d+)(-(.+))?$/, h = function(e3) {
        var t2 = /* @__PURE__ */ new Set([e3]), r2 = /* @__PURE__ */ new Set(), n2 = e3.match(d);
        if (!n2)
          return function() {
            return false;
          };
        var i2 = { major: +n2[1], minor: +n2[2], patch: +n2[3], prerelease: n2[4] };
        if (null != i2.prerelease)
          return function(t3) {
            return t3 === e3;
          };
        function o2(e4) {
          return r2.add(e4), false;
        }
        return function(e4) {
          if (t2.has(e4))
            return true;
          if (r2.has(e4))
            return false;
          var n3 = e4.match(d);
          if (!n3)
            return o2(e4);
          var s2 = { major: +n3[1], minor: +n3[2], patch: +n3[3], prerelease: n3[4] };
          return null != s2.prerelease || i2.major !== s2.major ? o2(e4) : 0 === i2.major ? i2.minor === s2.minor && i2.patch <= s2.patch ? (t2.add(e4), true) : o2(e4) : i2.minor <= s2.minor ? (t2.add(e4), true) : o2(e4);
        };
      }(c), p = Symbol.for("opentelemetry.js.api." + c.split(".")[0]);
      function f(e3, t2, r2, n2) {
        void 0 === n2 && (n2 = false);
        var i2, o2 = l[p] = null !== (i2 = l[p]) && void 0 !== i2 ? i2 : { version: c };
        if (!n2 && o2[e3]) {
          var s2 = Error("@opentelemetry/api: Attempted duplicate registration of API: " + e3);
          return r2.error(s2.stack || s2.message), false;
        }
        if (o2.version !== c) {
          var s2 = Error("@opentelemetry/api: Registration of version v" + o2.version + " for " + e3 + " does not match previously registered API v" + c);
          return r2.error(s2.stack || s2.message), false;
        }
        return o2[e3] = t2, r2.debug("@opentelemetry/api: Registered a global for " + e3 + " v" + c + "."), true;
      }
      function g(e3) {
        var t2, r2, n2 = null === (t2 = l[p]) || void 0 === t2 ? void 0 : t2.version;
        if (n2 && h(n2))
          return null === (r2 = l[p]) || void 0 === r2 ? void 0 : r2[e3];
      }
      function m(e3, t2) {
        t2.debug("@opentelemetry/api: Unregistering a global for " + e3 + " v" + c + ".");
        var r2 = l[p];
        r2 && delete r2[e3];
      }
      var y = function(e3, t2) {
        var r2 = "function" == typeof Symbol && e3[Symbol.iterator];
        if (!r2)
          return e3;
        var n2, i2, o2 = r2.call(e3), s2 = [];
        try {
          for (; (void 0 === t2 || t2-- > 0) && !(n2 = o2.next()).done; )
            s2.push(n2.value);
        } catch (e4) {
          i2 = { error: e4 };
        } finally {
          try {
            n2 && !n2.done && (r2 = o2.return) && r2.call(o2);
          } finally {
            if (i2)
              throw i2.error;
          }
        }
        return s2;
      }, v = function(e3, t2, r2) {
        if (r2 || 2 == arguments.length)
          for (var n2, i2 = 0, o2 = t2.length; i2 < o2; i2++)
            !n2 && i2 in t2 || (n2 || (n2 = Array.prototype.slice.call(t2, 0, i2)), n2[i2] = t2[i2]);
        return e3.concat(n2 || Array.prototype.slice.call(t2));
      }, w = function() {
        function e3(e4) {
          this._namespace = e4.namespace || "DiagComponentLogger";
        }
        return e3.prototype.debug = function() {
          for (var e4 = [], t2 = 0; t2 < arguments.length; t2++)
            e4[t2] = arguments[t2];
          return b("debug", this._namespace, e4);
        }, e3.prototype.error = function() {
          for (var e4 = [], t2 = 0; t2 < arguments.length; t2++)
            e4[t2] = arguments[t2];
          return b("error", this._namespace, e4);
        }, e3.prototype.info = function() {
          for (var e4 = [], t2 = 0; t2 < arguments.length; t2++)
            e4[t2] = arguments[t2];
          return b("info", this._namespace, e4);
        }, e3.prototype.warn = function() {
          for (var e4 = [], t2 = 0; t2 < arguments.length; t2++)
            e4[t2] = arguments[t2];
          return b("warn", this._namespace, e4);
        }, e3.prototype.verbose = function() {
          for (var e4 = [], t2 = 0; t2 < arguments.length; t2++)
            e4[t2] = arguments[t2];
          return b("verbose", this._namespace, e4);
        }, e3;
      }();
      function b(e3, t2, r2) {
        var n2 = g("diag");
        if (n2)
          return r2.unshift(t2), n2[e3].apply(n2, v([], y(r2), false));
      }
      !function(e3) {
        e3[e3.NONE = 0] = "NONE", e3[e3.ERROR = 30] = "ERROR", e3[e3.WARN = 50] = "WARN", e3[e3.INFO = 60] = "INFO", e3[e3.DEBUG = 70] = "DEBUG", e3[e3.VERBOSE = 80] = "VERBOSE", e3[e3.ALL = 9999] = "ALL";
      }(n || (n = {}));
      var _ = function(e3, t2) {
        var r2 = "function" == typeof Symbol && e3[Symbol.iterator];
        if (!r2)
          return e3;
        var n2, i2, o2 = r2.call(e3), s2 = [];
        try {
          for (; (void 0 === t2 || t2-- > 0) && !(n2 = o2.next()).done; )
            s2.push(n2.value);
        } catch (e4) {
          i2 = { error: e4 };
        } finally {
          try {
            n2 && !n2.done && (r2 = o2.return) && r2.call(o2);
          } finally {
            if (i2)
              throw i2.error;
          }
        }
        return s2;
      }, x = function(e3, t2, r2) {
        if (r2 || 2 == arguments.length)
          for (var n2, i2 = 0, o2 = t2.length; i2 < o2; i2++)
            !n2 && i2 in t2 || (n2 || (n2 = Array.prototype.slice.call(t2, 0, i2)), n2[i2] = t2[i2]);
        return e3.concat(n2 || Array.prototype.slice.call(t2));
      }, S = function() {
        function e3() {
          function e4(e5) {
            return function() {
              for (var t3 = [], r2 = 0; r2 < arguments.length; r2++)
                t3[r2] = arguments[r2];
              var n2 = g("diag");
              if (n2)
                return n2[e5].apply(n2, x([], _(t3), false));
            };
          }
          var t2 = this;
          t2.setLogger = function(e5, r2) {
            if (void 0 === r2 && (r2 = { logLevel: n.INFO }), e5 === t2) {
              var i2, o2, s2, a2 = Error("Cannot use diag as the logger for itself. Please use a DiagLogger implementation like ConsoleDiagLogger or a custom implementation");
              return t2.error(null !== (i2 = a2.stack) && void 0 !== i2 ? i2 : a2.message), false;
            }
            "number" == typeof r2 && (r2 = { logLevel: r2 });
            var u2 = g("diag"), l2 = function(e6, t3) {
              function r3(r4, n2) {
                var i3 = t3[r4];
                return "function" == typeof i3 && e6 >= n2 ? i3.bind(t3) : function() {
                };
              }
              return e6 < n.NONE ? e6 = n.NONE : e6 > n.ALL && (e6 = n.ALL), t3 = t3 || {}, { error: r3("error", n.ERROR), warn: r3("warn", n.WARN), info: r3("info", n.INFO), debug: r3("debug", n.DEBUG), verbose: r3("verbose", n.VERBOSE) };
            }(null !== (o2 = r2.logLevel) && void 0 !== o2 ? o2 : n.INFO, e5);
            if (u2 && !r2.suppressOverrideMessage) {
              var c2 = null !== (s2 = Error().stack) && void 0 !== s2 ? s2 : "<failed to generate stacktrace>";
              u2.warn("Current logger will be overwritten from " + c2), l2.warn("Current logger will overwrite one already registered from " + c2);
            }
            return f("diag", l2, t2, true);
          }, t2.disable = function() {
            m("diag", t2);
          }, t2.createComponentLogger = function(e5) {
            return new w(e5);
          }, t2.verbose = e4("verbose"), t2.debug = e4("debug"), t2.info = e4("info"), t2.warn = e4("warn"), t2.error = e4("error");
        }
        return e3.instance = function() {
          return this._instance || (this._instance = new e3()), this._instance;
        }, e3;
      }(), k = function(e3, t2) {
        var r2 = "function" == typeof Symbol && e3[Symbol.iterator];
        if (!r2)
          return e3;
        var n2, i2, o2 = r2.call(e3), s2 = [];
        try {
          for (; (void 0 === t2 || t2-- > 0) && !(n2 = o2.next()).done; )
            s2.push(n2.value);
        } catch (e4) {
          i2 = { error: e4 };
        } finally {
          try {
            n2 && !n2.done && (r2 = o2.return) && r2.call(o2);
          } finally {
            if (i2)
              throw i2.error;
          }
        }
        return s2;
      }, E = function(e3) {
        var t2 = "function" == typeof Symbol && Symbol.iterator, r2 = t2 && e3[t2], n2 = 0;
        if (r2)
          return r2.call(e3);
        if (e3 && "number" == typeof e3.length)
          return { next: function() {
            return e3 && n2 >= e3.length && (e3 = void 0), { value: e3 && e3[n2++], done: !e3 };
          } };
        throw TypeError(t2 ? "Object is not iterable." : "Symbol.iterator is not defined.");
      }, C = function() {
        function e3(e4) {
          this._entries = e4 ? new Map(e4) : /* @__PURE__ */ new Map();
        }
        return e3.prototype.getEntry = function(e4) {
          var t2 = this._entries.get(e4);
          if (t2)
            return Object.assign({}, t2);
        }, e3.prototype.getAllEntries = function() {
          return Array.from(this._entries.entries()).map(function(e4) {
            var t2 = k(e4, 2);
            return [t2[0], t2[1]];
          });
        }, e3.prototype.setEntry = function(t2, r2) {
          var n2 = new e3(this._entries);
          return n2._entries.set(t2, r2), n2;
        }, e3.prototype.removeEntry = function(t2) {
          var r2 = new e3(this._entries);
          return r2._entries.delete(t2), r2;
        }, e3.prototype.removeEntries = function() {
          for (var t2, r2, n2 = [], i2 = 0; i2 < arguments.length; i2++)
            n2[i2] = arguments[i2];
          var o2 = new e3(this._entries);
          try {
            for (var s2 = E(n2), a2 = s2.next(); !a2.done; a2 = s2.next()) {
              var u2 = a2.value;
              o2._entries.delete(u2);
            }
          } catch (e4) {
            t2 = { error: e4 };
          } finally {
            try {
              a2 && !a2.done && (r2 = s2.return) && r2.call(s2);
            } finally {
              if (t2)
                throw t2.error;
            }
          }
          return o2;
        }, e3.prototype.clear = function() {
          return new e3();
        }, e3;
      }(), R = Symbol("BaggageEntryMetadata"), O = S.instance();
      function T(e3) {
        return void 0 === e3 && (e3 = {}), new C(new Map(Object.entries(e3)));
      }
      function A(e3) {
        return "string" != typeof e3 && (O.error("Cannot create baggage metadata from unknown type: " + typeof e3), e3 = ""), { __TYPE__: R, toString: function() {
          return e3;
        } };
      }
      function N(e3) {
        return Symbol.for(e3);
      }
      var I = new function e3(t2) {
        var r2 = this;
        r2._currentContext = t2 ? new Map(t2) : /* @__PURE__ */ new Map(), r2.getValue = function(e4) {
          return r2._currentContext.get(e4);
        }, r2.setValue = function(t3, n2) {
          var i2 = new e3(r2._currentContext);
          return i2._currentContext.set(t3, n2), i2;
        }, r2.deleteValue = function(t3) {
          var n2 = new e3(r2._currentContext);
          return n2._currentContext.delete(t3), n2;
        };
      }(), P = [{ n: "error", c: "error" }, { n: "warn", c: "warn" }, { n: "info", c: "info" }, { n: "debug", c: "debug" }, { n: "verbose", c: "trace" }], L = function() {
        for (var e3 = 0; e3 < P.length; e3++)
          this[P[e3].n] = function(e4) {
            return function() {
              for (var t2 = [], r2 = 0; r2 < arguments.length; r2++)
                t2[r2] = arguments[r2];
              if (console) {
                var n2 = console[e4];
                if ("function" != typeof n2 && (n2 = console.log), "function" == typeof n2)
                  return n2.apply(console, t2);
              }
            };
          }(P[e3].c);
      }, $ = function() {
        var e3 = function(t2, r2) {
          return (e3 = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e4, t3) {
            e4.__proto__ = t3;
          } || function(e4, t3) {
            for (var r3 in t3)
              Object.prototype.hasOwnProperty.call(t3, r3) && (e4[r3] = t3[r3]);
          })(t2, r2);
        };
        return function(t2, r2) {
          if ("function" != typeof r2 && null !== r2)
            throw TypeError("Class extends value " + String(r2) + " is not a constructor or null");
          function n2() {
            this.constructor = t2;
          }
          e3(t2, r2), t2.prototype = null === r2 ? Object.create(r2) : (n2.prototype = r2.prototype, new n2());
        };
      }(), j = function() {
        function e3() {
        }
        return e3.prototype.createGauge = function(e4, t2) {
          return J;
        }, e3.prototype.createHistogram = function(e4, t2) {
          return X;
        }, e3.prototype.createCounter = function(e4, t2) {
          return W;
        }, e3.prototype.createUpDownCounter = function(e4, t2) {
          return K;
        }, e3.prototype.createObservableGauge = function(e4, t2) {
          return Y;
        }, e3.prototype.createObservableCounter = function(e4, t2) {
          return Q;
        }, e3.prototype.createObservableUpDownCounter = function(e4, t2) {
          return Z;
        }, e3.prototype.addBatchObservableCallback = function(e4, t2) {
        }, e3.prototype.removeBatchObservableCallback = function(e4) {
        }, e3;
      }(), q = function() {
      }, M = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2.prototype.add = function(e4, t3) {
        }, t2;
      }(q), D = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2.prototype.add = function(e4, t3) {
        }, t2;
      }(q), U = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2.prototype.record = function(e4, t3) {
        }, t2;
      }(q), B = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2.prototype.record = function(e4, t3) {
        }, t2;
      }(q), F = function() {
        function e3() {
        }
        return e3.prototype.addCallback = function(e4) {
        }, e3.prototype.removeCallback = function(e4) {
        }, e3;
      }(), H = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2;
      }(F), V = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2;
      }(F), z = function(e3) {
        function t2() {
          return null !== e3 && e3.apply(this, arguments) || this;
        }
        return $(t2, e3), t2;
      }(F), G = new j(), W = new M(), J = new U(), X = new B(), K = new D(), Q = new H(), Y = new V(), Z = new z();
      function ee() {
        return G;
      }
      !function(e3) {
        e3[e3.INT = 0] = "INT", e3[e3.DOUBLE = 1] = "DOUBLE";
      }(i || (i = {}));
      var et = { get: function(e3, t2) {
        if (null != e3)
          return e3[t2];
      }, keys: function(e3) {
        return null == e3 ? [] : Object.keys(e3);
      } }, er = { set: function(e3, t2, r2) {
        null != e3 && (e3[t2] = r2);
      } }, en = function(e3, t2) {
        var r2 = "function" == typeof Symbol && e3[Symbol.iterator];
        if (!r2)
          return e3;
        var n2, i2, o2 = r2.call(e3), s2 = [];
        try {
          for (; (void 0 === t2 || t2-- > 0) && !(n2 = o2.next()).done; )
            s2.push(n2.value);
        } catch (e4) {
          i2 = { error: e4 };
        } finally {
          try {
            n2 && !n2.done && (r2 = o2.return) && r2.call(o2);
          } finally {
            if (i2)
              throw i2.error;
          }
        }
        return s2;
      }, ei = function(e3, t2, r2) {
        if (r2 || 2 == arguments.length)
          for (var n2, i2 = 0, o2 = t2.length; i2 < o2; i2++)
            !n2 && i2 in t2 || (n2 || (n2 = Array.prototype.slice.call(t2, 0, i2)), n2[i2] = t2[i2]);
        return e3.concat(n2 || Array.prototype.slice.call(t2));
      }, eo = function() {
        function e3() {
        }
        return e3.prototype.active = function() {
          return I;
        }, e3.prototype.with = function(e4, t2, r2) {
          for (var n2 = [], i2 = 3; i2 < arguments.length; i2++)
            n2[i2 - 3] = arguments[i2];
          return t2.call.apply(t2, ei([r2], en(n2), false));
        }, e3.prototype.bind = function(e4, t2) {
          return t2;
        }, e3.prototype.enable = function() {
          return this;
        }, e3.prototype.disable = function() {
          return this;
        }, e3;
      }(), es = function(e3, t2) {
        var r2 = "function" == typeof Symbol && e3[Symbol.iterator];
        if (!r2)
          return e3;
        var n2, i2, o2 = r2.call(e3), s2 = [];
        try {
          for (; (void 0 === t2 || t2-- > 0) && !(n2 = o2.next()).done; )
            s2.push(n2.value);
        } catch (e4) {
          i2 = { error: e4 };
        } finally {
          try {
            n2 && !n2.done && (r2 = o2.return) && r2.call(o2);
          } finally {
            if (i2)
              throw i2.error;
          }
        }
        return s2;
      }, ea = function(e3, t2, r2) {
        if (r2 || 2 == arguments.length)
          for (var n2, i2 = 0, o2 = t2.length; i2 < o2; i2++)
            !n2 && i2 in t2 || (n2 || (n2 = Array.prototype.slice.call(t2, 0, i2)), n2[i2] = t2[i2]);
        return e3.concat(n2 || Array.prototype.slice.call(t2));
      }, eu = "context", el = new eo(), ec = function() {
        function e3() {
        }
        return e3.getInstance = function() {
          return this._instance || (this._instance = new e3()), this._instance;
        }, e3.prototype.setGlobalContextManager = function(e4) {
          return f(eu, e4, S.instance());
        }, e3.prototype.active = function() {
          return this._getContextManager().active();
        }, e3.prototype.with = function(e4, t2, r2) {
          for (var n2, i2 = [], o2 = 3; o2 < arguments.length; o2++)
            i2[o2 - 3] = arguments[o2];
          return (n2 = this._getContextManager()).with.apply(n2, ea([e4, t2, r2], es(i2), false));
        }, e3.prototype.bind = function(e4, t2) {
          return this._getContextManager().bind(e4, t2);
        }, e3.prototype._getContextManager = function() {
          return g(eu) || el;
        }, e3.prototype.disable = function() {
          this._getContextManager().disable(), m(eu, S.instance());
        }, e3;
      }();
      !function(e3) {
        e3[e3.NONE = 0] = "NONE", e3[e3.SAMPLED = 1] = "SAMPLED";
      }(o || (o = {}));
      var ed = "0000000000000000", eh = "00000000000000000000000000000000", ep = { traceId: eh, spanId: ed, traceFlags: o.NONE }, ef = function() {
        function e3(e4) {
          void 0 === e4 && (e4 = ep), this._spanContext = e4;
        }
        return e3.prototype.spanContext = function() {
          return this._spanContext;
        }, e3.prototype.setAttribute = function(e4, t2) {
          return this;
        }, e3.prototype.setAttributes = function(e4) {
          return this;
        }, e3.prototype.addEvent = function(e4, t2) {
          return this;
        }, e3.prototype.addLink = function(e4) {
          return this;
        }, e3.prototype.addLinks = function(e4) {
          return this;
        }, e3.prototype.setStatus = function(e4) {
          return this;
        }, e3.prototype.updateName = function(e4) {
          return this;
        }, e3.prototype.end = function(e4) {
        }, e3.prototype.isRecording = function() {
          return false;
        }, e3.prototype.recordException = function(e4, t2) {
        }, e3;
      }(), eg = N("OpenTelemetry Context Key SPAN");
      function em(e3) {
        return e3.getValue(eg) || void 0;
      }
      function ey() {
        return em(ec.getInstance().active());
      }
      function ev(e3, t2) {
        return e3.setValue(eg, t2);
      }
      function ew(e3) {
        return e3.deleteValue(eg);
      }
      function eb(e3, t2) {
        return ev(e3, new ef(t2));
      }
      function e_(e3) {
        var t2;
        return null === (t2 = em(e3)) || void 0 === t2 ? void 0 : t2.spanContext();
      }
      var ex = /^([0-9a-f]{32})$/i, eS = /^[0-9a-f]{16}$/i;
      function ek(e3) {
        return ex.test(e3) && e3 !== eh;
      }
      function eE(e3) {
        return eS.test(e3) && e3 !== ed;
      }
      function eC(e3) {
        return ek(e3.traceId) && eE(e3.spanId);
      }
      function eR(e3) {
        return new ef(e3);
      }
      var eO = ec.getInstance(), eT = function() {
        function e3() {
        }
        return e3.prototype.startSpan = function(e4, t2, r2) {
          if (void 0 === r2 && (r2 = eO.active()), null == t2 ? void 0 : t2.root)
            return new ef();
          var n2 = r2 && e_(r2);
          return "object" == typeof n2 && "string" == typeof n2.spanId && "string" == typeof n2.traceId && "number" == typeof n2.traceFlags && eC(n2) ? new ef(n2) : new ef();
        }, e3.prototype.startActiveSpan = function(e4, t2, r2, n2) {
          if (!(arguments.length < 2)) {
            2 == arguments.length ? s2 = t2 : 3 == arguments.length ? (i2 = t2, s2 = r2) : (i2 = t2, o2 = r2, s2 = n2);
            var i2, o2, s2, a2 = null != o2 ? o2 : eO.active(), u2 = this.startSpan(e4, i2, a2), l2 = ev(a2, u2);
            return eO.with(l2, s2, void 0, u2);
          }
        }, e3;
      }(), eA = new eT(), eN = function() {
        function e3(e4, t2, r2, n2) {
          this._provider = e4, this.name = t2, this.version = r2, this.options = n2;
        }
        return e3.prototype.startSpan = function(e4, t2, r2) {
          return this._getTracer().startSpan(e4, t2, r2);
        }, e3.prototype.startActiveSpan = function(e4, t2, r2, n2) {
          var i2 = this._getTracer();
          return Reflect.apply(i2.startActiveSpan, i2, arguments);
        }, e3.prototype._getTracer = function() {
          if (this._delegate)
            return this._delegate;
          var e4 = this._provider.getDelegateTracer(this.name, this.version, this.options);
          return e4 ? (this._delegate = e4, this._delegate) : eA;
        }, e3;
      }(), eI = new (function() {
        function e3() {
        }
        return e3.prototype.getTracer = function(e4, t2, r2) {
          return new eT();
        }, e3;
      }())(), eP = function() {
        function e3() {
        }
        return e3.prototype.getTracer = function(e4, t2, r2) {
          var n2;
          return null !== (n2 = this.getDelegateTracer(e4, t2, r2)) && void 0 !== n2 ? n2 : new eN(this, e4, t2, r2);
        }, e3.prototype.getDelegate = function() {
          var e4;
          return null !== (e4 = this._delegate) && void 0 !== e4 ? e4 : eI;
        }, e3.prototype.setDelegate = function(e4) {
          this._delegate = e4;
        }, e3.prototype.getDelegateTracer = function(e4, t2, r2) {
          var n2;
          return null === (n2 = this._delegate) || void 0 === n2 ? void 0 : n2.getTracer(e4, t2, r2);
        }, e3;
      }();
      (function(e3) {
        e3[e3.NOT_RECORD = 0] = "NOT_RECORD", e3[e3.RECORD = 1] = "RECORD", e3[e3.RECORD_AND_SAMPLED = 2] = "RECORD_AND_SAMPLED";
      })(s || (s = {})), function(e3) {
        e3[e3.INTERNAL = 0] = "INTERNAL", e3[e3.SERVER = 1] = "SERVER", e3[e3.CLIENT = 2] = "CLIENT", e3[e3.PRODUCER = 3] = "PRODUCER", e3[e3.CONSUMER = 4] = "CONSUMER";
      }(a || (a = {})), function(e3) {
        e3[e3.UNSET = 0] = "UNSET", e3[e3.OK = 1] = "OK", e3[e3.ERROR = 2] = "ERROR";
      }(u || (u = {}));
      var eL = "[_0-9a-z-*/]", e$ = RegExp("^(?:[a-z]" + eL + "{0,255}|" + ("[a-z0-9]" + eL) + "{0,240}@[a-z]" + eL + "{0,13})$"), ej = /^[ -~]{0,255}[!-~]$/, eq = /,|=/, eM = function() {
        function e3(e4) {
          this._internalState = /* @__PURE__ */ new Map(), e4 && this._parse(e4);
        }
        return e3.prototype.set = function(e4, t2) {
          var r2 = this._clone();
          return r2._internalState.has(e4) && r2._internalState.delete(e4), r2._internalState.set(e4, t2), r2;
        }, e3.prototype.unset = function(e4) {
          var t2 = this._clone();
          return t2._internalState.delete(e4), t2;
        }, e3.prototype.get = function(e4) {
          return this._internalState.get(e4);
        }, e3.prototype.serialize = function() {
          var e4 = this;
          return this._keys().reduce(function(t2, r2) {
            return t2.push(r2 + "=" + e4.get(r2)), t2;
          }, []).join(",");
        }, e3.prototype._parse = function(e4) {
          !(e4.length > 512) && (this._internalState = e4.split(",").reverse().reduce(function(e5, t2) {
            var r2 = t2.trim(), n2 = r2.indexOf("=");
            if (-1 !== n2) {
              var i2 = r2.slice(0, n2), o2 = r2.slice(n2 + 1, t2.length);
              e$.test(i2) && ej.test(o2) && !eq.test(o2) && e5.set(i2, o2);
            }
            return e5;
          }, /* @__PURE__ */ new Map()), this._internalState.size > 32 && (this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, 32))));
        }, e3.prototype._keys = function() {
          return Array.from(this._internalState.keys()).reverse();
        }, e3.prototype._clone = function() {
          var t2 = new e3();
          return t2._internalState = new Map(this._internalState), t2;
        }, e3;
      }();
      function eD(e3) {
        return new eM(e3);
      }
      var eU = ec.getInstance(), eB = S.instance(), eF = new (function() {
        function e3() {
        }
        return e3.prototype.getMeter = function(e4, t2, r2) {
          return G;
        }, e3;
      }())(), eH = "metrics", eV = function() {
        function e3() {
        }
        return e3.getInstance = function() {
          return this._instance || (this._instance = new e3()), this._instance;
        }, e3.prototype.setGlobalMeterProvider = function(e4) {
          return f(eH, e4, S.instance());
        }, e3.prototype.getMeterProvider = function() {
          return g(eH) || eF;
        }, e3.prototype.getMeter = function(e4, t2, r2) {
          return this.getMeterProvider().getMeter(e4, t2, r2);
        }, e3.prototype.disable = function() {
          m(eH, S.instance());
        }, e3;
      }().getInstance(), ez = function() {
        function e3() {
        }
        return e3.prototype.inject = function(e4, t2) {
        }, e3.prototype.extract = function(e4, t2) {
          return e4;
        }, e3.prototype.fields = function() {
          return [];
        }, e3;
      }(), eG = N("OpenTelemetry Baggage Key");
      function eW(e3) {
        return e3.getValue(eG) || void 0;
      }
      function eJ() {
        return eW(ec.getInstance().active());
      }
      function eX(e3, t2) {
        return e3.setValue(eG, t2);
      }
      function eK(e3) {
        return e3.deleteValue(eG);
      }
      var eQ = "propagation", eY = new ez(), eZ = function() {
        function e3() {
          this.createBaggage = T, this.getBaggage = eW, this.getActiveBaggage = eJ, this.setBaggage = eX, this.deleteBaggage = eK;
        }
        return e3.getInstance = function() {
          return this._instance || (this._instance = new e3()), this._instance;
        }, e3.prototype.setGlobalPropagator = function(e4) {
          return f(eQ, e4, S.instance());
        }, e3.prototype.inject = function(e4, t2, r2) {
          return void 0 === r2 && (r2 = er), this._getGlobalPropagator().inject(e4, t2, r2);
        }, e3.prototype.extract = function(e4, t2, r2) {
          return void 0 === r2 && (r2 = et), this._getGlobalPropagator().extract(e4, t2, r2);
        }, e3.prototype.fields = function() {
          return this._getGlobalPropagator().fields();
        }, e3.prototype.disable = function() {
          m(eQ, S.instance());
        }, e3.prototype._getGlobalPropagator = function() {
          return g(eQ) || eY;
        }, e3;
      }().getInstance(), e0 = "trace", e1 = function() {
        function e3() {
          this._proxyTracerProvider = new eP(), this.wrapSpanContext = eR, this.isSpanContextValid = eC, this.deleteSpan = ew, this.getSpan = em, this.getActiveSpan = ey, this.getSpanContext = e_, this.setSpan = ev, this.setSpanContext = eb;
        }
        return e3.getInstance = function() {
          return this._instance || (this._instance = new e3()), this._instance;
        }, e3.prototype.setGlobalTracerProvider = function(e4) {
          var t2 = f(e0, this._proxyTracerProvider, S.instance());
          return t2 && this._proxyTracerProvider.setDelegate(e4), t2;
        }, e3.prototype.getTracerProvider = function() {
          return g(e0) || this._proxyTracerProvider;
        }, e3.prototype.getTracer = function(e4, t2) {
          return this.getTracerProvider().getTracer(e4, t2);
        }, e3.prototype.disable = function() {
          m(e0, S.instance()), this._proxyTracerProvider = new eP();
        }, e3;
      }().getInstance();
      let e2 = { context: eU, diag: eB, metrics: eV, propagation: eZ, trace: e1 };
    }, 699: (e, t, r) => {
      "use strict";
      var n = Object.defineProperty, i = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.prototype.hasOwnProperty, a = {};
      ((e2, t2) => {
        for (var r2 in t2)
          n(e2, r2, { get: t2[r2], enumerable: true });
      })(a, { createI18nMiddleware: () => d }), e.exports = ((e2, t2, r2, a2) => {
        if (t2 && "object" == typeof t2 || "function" == typeof t2)
          for (let u2 of o(t2))
            s.call(e2, u2) || u2 === r2 || n(e2, u2, { get: () => t2[u2], enumerable: !(a2 = i(t2, u2)) || a2.enumerable });
        return e2;
      })(n({}, "__esModule", { value: true }), a);
      var u = r(346), l = "Next-Locale", c = (e2) => null;
      function d(e2) {
        return function(t2) {
          var r2, n2, i2, o2, s2;
          let a2 = null != (r2 = function(e3, t3, r3 = h) {
            var n3, i3;
            let o3 = null != (i3 = null == (n3 = t3.cookies.get(l)) ? void 0 : n3.value) ? i3 : r3(t3);
            return o3 && e3.includes(o3) ? o3 : null;
          }(e2.locales, t2, e2.resolveLocaleFromRequest)) ? r2 : e2.defaultLocale, d2 = t2.nextUrl;
          if (o2 = e2.locales, s2 = d2.pathname, o2.every((e3) => !(s2 === `/${e3}` || s2.startsWith(`/${e3}/`)))) {
            d2.pathname = `/${a2}${d2.pathname}`;
            let r3 = null != (n2 = e2.urlMappingStrategy) ? n2 : "redirect";
            return "rewrite" === r3 || "rewriteDefault" === r3 && a2 === e2.defaultLocale ? p(t2, u.NextResponse.rewrite(d2), a2) : (["redirect", "rewriteDefault"].includes(r3) || c(`Invalid urlMappingStrategy: ${r3}. Defaulting to redirect.`), p(t2, u.NextResponse.redirect(d2), a2));
          }
          let f = u.NextResponse.next(), g = null == (i2 = d2.pathname.split("/", 2)) ? void 0 : i2[1];
          if (!g || e2.locales.includes(g)) {
            if ("rewrite" === e2.urlMappingStrategy && g !== a2 || "rewriteDefault" === e2.urlMappingStrategy && (g !== a2 || g === e2.defaultLocale)) {
              let e3 = new URL(d2.pathname.slice(g.length + 1) || "/", t2.url);
              e3.search = d2.search, f = u.NextResponse.redirect(e3);
            }
            return p(t2, f, null != g ? g : e2.defaultLocale);
          }
          return f;
        };
      }
      var h = (e2) => {
        var t2, r2, n2;
        let i2 = e2.headers.get("Accept-Language"), o2 = null == (n2 = null == (r2 = null == (t2 = null == i2 ? void 0 : i2.split(",", 1)) ? void 0 : t2[0]) ? void 0 : r2.split("-", 1)) ? void 0 : n2[0];
        return null != o2 ? o2 : null;
      };
      function p(e2, t2, r2) {
        var n2;
        return t2.headers.set("X-Next-Locale", r2), (null == (n2 = e2.cookies.get(l)) ? void 0 : n2.value) !== r2 && t2.cookies.set(l, r2, { sameSite: "strict" }), t2;
      }
    }, 491: (e) => {
      "use strict";
      var t = Object.defineProperty, r = Object.getOwnPropertyDescriptor, n = Object.getOwnPropertyNames, i = Object.prototype.hasOwnProperty, o = {};
      function s(e2) {
        var t2;
        let r2 = ["path" in e2 && e2.path && `Path=${e2.path}`, "expires" in e2 && (e2.expires || 0 === e2.expires) && `Expires=${("number" == typeof e2.expires ? new Date(e2.expires) : e2.expires).toUTCString()}`, "maxAge" in e2 && "number" == typeof e2.maxAge && `Max-Age=${e2.maxAge}`, "domain" in e2 && e2.domain && `Domain=${e2.domain}`, "secure" in e2 && e2.secure && "Secure", "httpOnly" in e2 && e2.httpOnly && "HttpOnly", "sameSite" in e2 && e2.sameSite && `SameSite=${e2.sameSite}`, "partitioned" in e2 && e2.partitioned && "Partitioned", "priority" in e2 && e2.priority && `Priority=${e2.priority}`].filter(Boolean), n2 = `${e2.name}=${encodeURIComponent(null != (t2 = e2.value) ? t2 : "")}`;
        return 0 === r2.length ? n2 : `${n2}; ${r2.join("; ")}`;
      }
      function a(e2) {
        let t2 = /* @__PURE__ */ new Map();
        for (let r2 of e2.split(/; */)) {
          if (!r2)
            continue;
          let e3 = r2.indexOf("=");
          if (-1 === e3) {
            t2.set(r2, "true");
            continue;
          }
          let [n2, i2] = [r2.slice(0, e3), r2.slice(e3 + 1)];
          try {
            t2.set(n2, decodeURIComponent(null != i2 ? i2 : "true"));
          } catch {
          }
        }
        return t2;
      }
      function u(e2) {
        var t2, r2;
        if (!e2)
          return;
        let [[n2, i2], ...o2] = a(e2), { domain: s2, expires: u2, httponly: d2, maxage: h2, path: p, samesite: f, secure: g, partitioned: m, priority: y } = Object.fromEntries(o2.map(([e3, t3]) => [e3.toLowerCase(), t3]));
        return function(e3) {
          let t3 = {};
          for (let r3 in e3)
            e3[r3] && (t3[r3] = e3[r3]);
          return t3;
        }({ name: n2, value: decodeURIComponent(i2), domain: s2, ...u2 && { expires: new Date(u2) }, ...d2 && { httpOnly: true }, ..."string" == typeof h2 && { maxAge: Number(h2) }, path: p, ...f && { sameSite: l.includes(t2 = (t2 = f).toLowerCase()) ? t2 : void 0 }, ...g && { secure: true }, ...y && { priority: c.includes(r2 = (r2 = y).toLowerCase()) ? r2 : void 0 }, ...m && { partitioned: true } });
      }
      ((e2, r2) => {
        for (var n2 in r2)
          t(e2, n2, { get: r2[n2], enumerable: true });
      })(o, { RequestCookies: () => d, ResponseCookies: () => h, parseCookie: () => a, parseSetCookie: () => u, stringifyCookie: () => s }), e.exports = ((e2, o2, s2, a2) => {
        if (o2 && "object" == typeof o2 || "function" == typeof o2)
          for (let u2 of n(o2))
            i.call(e2, u2) || u2 === s2 || t(e2, u2, { get: () => o2[u2], enumerable: !(a2 = r(o2, u2)) || a2.enumerable });
        return e2;
      })(t({}, "__esModule", { value: true }), o);
      var l = ["strict", "lax", "none"], c = ["low", "medium", "high"], d = class {
        constructor(e2) {
          this._parsed = /* @__PURE__ */ new Map(), this._headers = e2;
          let t2 = e2.get("cookie");
          if (t2)
            for (let [e3, r2] of a(t2))
              this._parsed.set(e3, { name: e3, value: r2 });
        }
        [Symbol.iterator]() {
          return this._parsed[Symbol.iterator]();
        }
        get size() {
          return this._parsed.size;
        }
        get(...e2) {
          let t2 = "string" == typeof e2[0] ? e2[0] : e2[0].name;
          return this._parsed.get(t2);
        }
        getAll(...e2) {
          var t2;
          let r2 = Array.from(this._parsed);
          if (!e2.length)
            return r2.map(([e3, t3]) => t3);
          let n2 = "string" == typeof e2[0] ? e2[0] : null == (t2 = e2[0]) ? void 0 : t2.name;
          return r2.filter(([e3]) => e3 === n2).map(([e3, t3]) => t3);
        }
        has(e2) {
          return this._parsed.has(e2);
        }
        set(...e2) {
          let [t2, r2] = 1 === e2.length ? [e2[0].name, e2[0].value] : e2, n2 = this._parsed;
          return n2.set(t2, { name: t2, value: r2 }), this._headers.set("cookie", Array.from(n2).map(([e3, t3]) => s(t3)).join("; ")), this;
        }
        delete(e2) {
          let t2 = this._parsed, r2 = Array.isArray(e2) ? e2.map((e3) => t2.delete(e3)) : t2.delete(e2);
          return this._headers.set("cookie", Array.from(t2).map(([e3, t3]) => s(t3)).join("; ")), r2;
        }
        clear() {
          return this.delete(Array.from(this._parsed.keys())), this;
        }
        [Symbol.for("edge-runtime.inspect.custom")]() {
          return `RequestCookies ${JSON.stringify(Object.fromEntries(this._parsed))}`;
        }
        toString() {
          return [...this._parsed.values()].map((e2) => `${e2.name}=${encodeURIComponent(e2.value)}`).join("; ");
        }
      }, h = class {
        constructor(e2) {
          var t2, r2, n2;
          this._parsed = /* @__PURE__ */ new Map(), this._headers = e2;
          let i2 = null != (n2 = null != (r2 = null == (t2 = e2.getSetCookie) ? void 0 : t2.call(e2)) ? r2 : e2.get("set-cookie")) ? n2 : [];
          for (let e3 of Array.isArray(i2) ? i2 : function(e4) {
            if (!e4)
              return [];
            var t3, r3, n3, i3, o2, s2 = [], a2 = 0;
            function u2() {
              for (; a2 < e4.length && /\s/.test(e4.charAt(a2)); )
                a2 += 1;
              return a2 < e4.length;
            }
            for (; a2 < e4.length; ) {
              for (t3 = a2, o2 = false; u2(); )
                if ("," === (r3 = e4.charAt(a2))) {
                  for (n3 = a2, a2 += 1, u2(), i3 = a2; a2 < e4.length && "=" !== (r3 = e4.charAt(a2)) && ";" !== r3 && "," !== r3; )
                    a2 += 1;
                  a2 < e4.length && "=" === e4.charAt(a2) ? (o2 = true, a2 = i3, s2.push(e4.substring(t3, n3)), t3 = a2) : a2 = n3 + 1;
                } else
                  a2 += 1;
              (!o2 || a2 >= e4.length) && s2.push(e4.substring(t3, e4.length));
            }
            return s2;
          }(i2)) {
            let t3 = u(e3);
            t3 && this._parsed.set(t3.name, t3);
          }
        }
        get(...e2) {
          let t2 = "string" == typeof e2[0] ? e2[0] : e2[0].name;
          return this._parsed.get(t2);
        }
        getAll(...e2) {
          var t2;
          let r2 = Array.from(this._parsed.values());
          if (!e2.length)
            return r2;
          let n2 = "string" == typeof e2[0] ? e2[0] : null == (t2 = e2[0]) ? void 0 : t2.name;
          return r2.filter((e3) => e3.name === n2);
        }
        has(e2) {
          return this._parsed.has(e2);
        }
        set(...e2) {
          let [t2, r2, n2] = 1 === e2.length ? [e2[0].name, e2[0].value, e2[0]] : e2, i2 = this._parsed;
          return i2.set(t2, function(e3 = { name: "", value: "" }) {
            return "number" == typeof e3.expires && (e3.expires = new Date(e3.expires)), e3.maxAge && (e3.expires = new Date(Date.now() + 1e3 * e3.maxAge)), (null === e3.path || void 0 === e3.path) && (e3.path = "/"), e3;
          }({ name: t2, value: r2, ...n2 })), function(e3, t3) {
            for (let [, r3] of (t3.delete("set-cookie"), e3)) {
              let e4 = s(r3);
              t3.append("set-cookie", e4);
            }
          }(i2, this._headers), this;
        }
        delete(...e2) {
          let [t2, r2, n2] = "string" == typeof e2[0] ? [e2[0]] : [e2[0].name, e2[0].path, e2[0].domain];
          return this.set({ name: t2, path: r2, domain: n2, value: "", expires: /* @__PURE__ */ new Date(0) });
        }
        [Symbol.for("edge-runtime.inspect.custom")]() {
          return `ResponseCookies ${JSON.stringify(Object.fromEntries(this._parsed))}`;
        }
        toString() {
          return [...this._parsed.values()].map(s).join("; ");
        }
      };
    }, 128: (e) => {
      (() => {
        "use strict";
        "undefined" != typeof __nccwpck_require__ && (__nccwpck_require__.ab = "//");
        var t = {};
        (() => {
          t.parse = function(t2, r2) {
            if ("string" != typeof t2)
              throw TypeError("argument str must be a string");
            for (var i2 = {}, o = t2.split(n), s = (r2 || {}).decode || e2, a = 0; a < o.length; a++) {
              var u = o[a], l = u.indexOf("=");
              if (!(l < 0)) {
                var c = u.substr(0, l).trim(), d = u.substr(++l, u.length).trim();
                '"' == d[0] && (d = d.slice(1, -1)), void 0 == i2[c] && (i2[c] = function(e3, t3) {
                  try {
                    return t3(e3);
                  } catch (t4) {
                    return e3;
                  }
                }(d, s));
              }
            }
            return i2;
          }, t.serialize = function(e3, t2, n2) {
            var o = n2 || {}, s = o.encode || r;
            if ("function" != typeof s)
              throw TypeError("option encode is invalid");
            if (!i.test(e3))
              throw TypeError("argument name is invalid");
            var a = s(t2);
            if (a && !i.test(a))
              throw TypeError("argument val is invalid");
            var u = e3 + "=" + a;
            if (null != o.maxAge) {
              var l = o.maxAge - 0;
              if (isNaN(l) || !isFinite(l))
                throw TypeError("option maxAge is invalid");
              u += "; Max-Age=" + Math.floor(l);
            }
            if (o.domain) {
              if (!i.test(o.domain))
                throw TypeError("option domain is invalid");
              u += "; Domain=" + o.domain;
            }
            if (o.path) {
              if (!i.test(o.path))
                throw TypeError("option path is invalid");
              u += "; Path=" + o.path;
            }
            if (o.expires) {
              if ("function" != typeof o.expires.toUTCString)
                throw TypeError("option expires is invalid");
              u += "; Expires=" + o.expires.toUTCString();
            }
            if (o.httpOnly && (u += "; HttpOnly"), o.secure && (u += "; Secure"), o.sameSite)
              switch ("string" == typeof o.sameSite ? o.sameSite.toLowerCase() : o.sameSite) {
                case true:
                case "strict":
                  u += "; SameSite=Strict";
                  break;
                case "lax":
                  u += "; SameSite=Lax";
                  break;
                case "none":
                  u += "; SameSite=None";
                  break;
                default:
                  throw TypeError("option sameSite is invalid");
              }
            return u;
          };
          var e2 = decodeURIComponent, r = encodeURIComponent, n = /; */, i = /^[\u0009\u0020-\u007e\u0080-\u00ff]+$/;
        })(), e.exports = t;
      })();
    }, 130: (e, t, r) => {
      var n;
      (() => {
        var i = { 226: function(i2, o2) {
          !function(s2, a2) {
            "use strict";
            var u = "function", l = "undefined", c = "object", d = "string", h = "major", p = "model", f = "name", g = "type", m = "vendor", y = "version", v = "architecture", w = "console", b = "mobile", _ = "tablet", x = "smarttv", S = "wearable", k = "embedded", E = "Amazon", C = "Apple", R = "ASUS", O = "BlackBerry", T = "Browser", A = "Chrome", N = "Firefox", I = "Google", P = "Huawei", L = "Microsoft", $ = "Motorola", j = "Opera", q = "Samsung", M = "Sharp", D = "Sony", U = "Xiaomi", B = "Zebra", F = "Facebook", H = "Chromium OS", V = "Mac OS", z = function(e2, t2) {
              var r2 = {};
              for (var n2 in e2)
                t2[n2] && t2[n2].length % 2 == 0 ? r2[n2] = t2[n2].concat(e2[n2]) : r2[n2] = e2[n2];
              return r2;
            }, G = function(e2) {
              for (var t2 = {}, r2 = 0; r2 < e2.length; r2++)
                t2[e2[r2].toUpperCase()] = e2[r2];
              return t2;
            }, W = function(e2, t2) {
              return typeof e2 === d && -1 !== J(t2).indexOf(J(e2));
            }, J = function(e2) {
              return e2.toLowerCase();
            }, X = function(e2, t2) {
              if (typeof e2 === d)
                return e2 = e2.replace(/^\s\s*/, ""), typeof t2 === l ? e2 : e2.substring(0, 350);
            }, K = function(e2, t2) {
              for (var r2, n2, i3, o3, s3, l2, d2 = 0; d2 < t2.length && !s3; ) {
                var h2 = t2[d2], p2 = t2[d2 + 1];
                for (r2 = n2 = 0; r2 < h2.length && !s3 && h2[r2]; )
                  if (s3 = h2[r2++].exec(e2))
                    for (i3 = 0; i3 < p2.length; i3++)
                      l2 = s3[++n2], typeof (o3 = p2[i3]) === c && o3.length > 0 ? 2 === o3.length ? typeof o3[1] == u ? this[o3[0]] = o3[1].call(this, l2) : this[o3[0]] = o3[1] : 3 === o3.length ? typeof o3[1] !== u || o3[1].exec && o3[1].test ? this[o3[0]] = l2 ? l2.replace(o3[1], o3[2]) : void 0 : this[o3[0]] = l2 ? o3[1].call(this, l2, o3[2]) : void 0 : 4 === o3.length && (this[o3[0]] = l2 ? o3[3].call(this, l2.replace(o3[1], o3[2])) : void 0) : this[o3] = l2 || a2;
                d2 += 2;
              }
            }, Q = function(e2, t2) {
              for (var r2 in t2)
                if (typeof t2[r2] === c && t2[r2].length > 0) {
                  for (var n2 = 0; n2 < t2[r2].length; n2++)
                    if (W(t2[r2][n2], e2))
                      return "?" === r2 ? a2 : r2;
                } else if (W(t2[r2], e2))
                  return "?" === r2 ? a2 : r2;
              return e2;
            }, Y = { ME: "4.90", "NT 3.11": "NT3.51", "NT 4.0": "NT4.0", 2e3: "NT 5.0", XP: ["NT 5.1", "NT 5.2"], Vista: "NT 6.0", 7: "NT 6.1", 8: "NT 6.2", 8.1: "NT 6.3", 10: ["NT 6.4", "NT 10.0"], RT: "ARM" }, Z = { browser: [[/\b(?:crmo|crios)\/([\w\.]+)/i], [y, [f, "Chrome"]], [/edg(?:e|ios|a)?\/([\w\.]+)/i], [y, [f, "Edge"]], [/(opera mini)\/([-\w\.]+)/i, /(opera [mobiletab]{3,6})\b.+version\/([-\w\.]+)/i, /(opera)(?:.+version\/|[\/ ]+)([\w\.]+)/i], [f, y], [/opios[\/ ]+([\w\.]+)/i], [y, [f, j + " Mini"]], [/\bopr\/([\w\.]+)/i], [y, [f, j]], [/(kindle)\/([\w\.]+)/i, /(lunascape|maxthon|netfront|jasmine|blazer)[\/ ]?([\w\.]*)/i, /(avant |iemobile|slim)(?:browser)?[\/ ]?([\w\.]*)/i, /(ba?idubrowser)[\/ ]?([\w\.]+)/i, /(?:ms|\()(ie) ([\w\.]+)/i, /(flock|rockmelt|midori|epiphany|silk|skyfire|bolt|iron|vivaldi|iridium|phantomjs|bowser|quark|qupzilla|falkon|rekonq|puffin|brave|whale(?!.+naver)|qqbrowserlite|qq|duckduckgo)\/([-\w\.]+)/i, /(heytap|ovi)browser\/([\d\.]+)/i, /(weibo)__([\d\.]+)/i], [f, y], [/(?:\buc? ?browser|(?:juc.+)ucweb)[\/ ]?([\w\.]+)/i], [y, [f, "UC" + T]], [/microm.+\bqbcore\/([\w\.]+)/i, /\bqbcore\/([\w\.]+).+microm/i], [y, [f, "WeChat(Win) Desktop"]], [/micromessenger\/([\w\.]+)/i], [y, [f, "WeChat"]], [/konqueror\/([\w\.]+)/i], [y, [f, "Konqueror"]], [/trident.+rv[: ]([\w\.]{1,9})\b.+like gecko/i], [y, [f, "IE"]], [/ya(?:search)?browser\/([\w\.]+)/i], [y, [f, "Yandex"]], [/(avast|avg)\/([\w\.]+)/i], [[f, /(.+)/, "$1 Secure " + T], y], [/\bfocus\/([\w\.]+)/i], [y, [f, N + " Focus"]], [/\bopt\/([\w\.]+)/i], [y, [f, j + " Touch"]], [/coc_coc\w+\/([\w\.]+)/i], [y, [f, "Coc Coc"]], [/dolfin\/([\w\.]+)/i], [y, [f, "Dolphin"]], [/coast\/([\w\.]+)/i], [y, [f, j + " Coast"]], [/miuibrowser\/([\w\.]+)/i], [y, [f, "MIUI " + T]], [/fxios\/([-\w\.]+)/i], [y, [f, N]], [/\bqihu|(qi?ho?o?|360)browser/i], [[f, "360 " + T]], [/(oculus|samsung|sailfish|huawei)browser\/([\w\.]+)/i], [[f, /(.+)/, "$1 " + T], y], [/(comodo_dragon)\/([\w\.]+)/i], [[f, /_/g, " "], y], [/(electron)\/([\w\.]+) safari/i, /(tesla)(?: qtcarbrowser|\/(20\d\d\.[-\w\.]+))/i, /m?(qqbrowser|baiduboxapp|2345Explorer)[\/ ]?([\w\.]+)/i], [f, y], [/(metasr)[\/ ]?([\w\.]+)/i, /(lbbrowser)/i, /\[(linkedin)app\]/i], [f], [/((?:fban\/fbios|fb_iab\/fb4a)(?!.+fbav)|;fbav\/([\w\.]+);)/i], [[f, F], y], [/(kakao(?:talk|story))[\/ ]([\w\.]+)/i, /(naver)\(.*?(\d+\.[\w\.]+).*\)/i, /safari (line)\/([\w\.]+)/i, /\b(line)\/([\w\.]+)\/iab/i, /(chromium|instagram)[\/ ]([-\w\.]+)/i], [f, y], [/\bgsa\/([\w\.]+) .*safari\//i], [y, [f, "GSA"]], [/musical_ly(?:.+app_?version\/|_)([\w\.]+)/i], [y, [f, "TikTok"]], [/headlesschrome(?:\/([\w\.]+)| )/i], [y, [f, A + " Headless"]], [/ wv\).+(chrome)\/([\w\.]+)/i], [[f, A + " WebView"], y], [/droid.+ version\/([\w\.]+)\b.+(?:mobile safari|safari)/i], [y, [f, "Android " + T]], [/(chrome|omniweb|arora|[tizenoka]{5} ?browser)\/v?([\w\.]+)/i], [f, y], [/version\/([\w\.\,]+) .*mobile\/\w+ (safari)/i], [y, [f, "Mobile Safari"]], [/version\/([\w(\.|\,)]+) .*(mobile ?safari|safari)/i], [y, f], [/webkit.+?(mobile ?safari|safari)(\/[\w\.]+)/i], [f, [y, Q, { "1.0": "/8", 1.2: "/1", 1.3: "/3", "2.0": "/412", "2.0.2": "/416", "2.0.3": "/417", "2.0.4": "/419", "?": "/" }]], [/(webkit|khtml)\/([\w\.]+)/i], [f, y], [/(navigator|netscape\d?)\/([-\w\.]+)/i], [[f, "Netscape"], y], [/mobile vr; rv:([\w\.]+)\).+firefox/i], [y, [f, N + " Reality"]], [/ekiohf.+(flow)\/([\w\.]+)/i, /(swiftfox)/i, /(icedragon|iceweasel|camino|chimera|fennec|maemo browser|minimo|conkeror|klar)[\/ ]?([\w\.\+]+)/i, /(seamonkey|k-meleon|icecat|iceape|firebird|phoenix|palemoon|basilisk|waterfox)\/([-\w\.]+)$/i, /(firefox)\/([\w\.]+)/i, /(mozilla)\/([\w\.]+) .+rv\:.+gecko\/\d+/i, /(polaris|lynx|dillo|icab|doris|amaya|w3m|netsurf|sleipnir|obigo|mosaic|(?:go|ice|up)[\. ]?browser)[-\/ ]?v?([\w\.]+)/i, /(links) \(([\w\.]+)/i, /panasonic;(viera)/i], [f, y], [/(cobalt)\/([\w\.]+)/i], [f, [y, /master.|lts./, ""]]], cpu: [[/(?:(amd|x(?:(?:86|64)[-_])?|wow|win)64)[;\)]/i], [[v, "amd64"]], [/(ia32(?=;))/i], [[v, J]], [/((?:i[346]|x)86)[;\)]/i], [[v, "ia32"]], [/\b(aarch64|arm(v?8e?l?|_?64))\b/i], [[v, "arm64"]], [/\b(arm(?:v[67])?ht?n?[fl]p?)\b/i], [[v, "armhf"]], [/windows (ce|mobile); ppc;/i], [[v, "arm"]], [/((?:ppc|powerpc)(?:64)?)(?: mac|;|\))/i], [[v, /ower/, "", J]], [/(sun4\w)[;\)]/i], [[v, "sparc"]], [/((?:avr32|ia64(?=;))|68k(?=\))|\barm(?=v(?:[1-7]|[5-7]1)l?|;|eabi)|(?=atmel )avr|(?:irix|mips|sparc)(?:64)?\b|pa-risc)/i], [[v, J]]], device: [[/\b(sch-i[89]0\d|shw-m380s|sm-[ptx]\w{2,4}|gt-[pn]\d{2,4}|sgh-t8[56]9|nexus 10)/i], [p, [m, q], [g, _]], [/\b((?:s[cgp]h|gt|sm)-\w+|sc[g-]?[\d]+a?|galaxy nexus)/i, /samsung[- ]([-\w]+)/i, /sec-(sgh\w+)/i], [p, [m, q], [g, b]], [/(?:\/|\()(ip(?:hone|od)[\w, ]*)(?:\/|;)/i], [p, [m, C], [g, b]], [/\((ipad);[-\w\),; ]+apple/i, /applecoremedia\/[\w\.]+ \((ipad)/i, /\b(ipad)\d\d?,\d\d?[;\]].+ios/i], [p, [m, C], [g, _]], [/(macintosh);/i], [p, [m, C]], [/\b(sh-?[altvz]?\d\d[a-ekm]?)/i], [p, [m, M], [g, b]], [/\b((?:ag[rs][23]?|bah2?|sht?|btv)-a?[lw]\d{2})\b(?!.+d\/s)/i], [p, [m, P], [g, _]], [/(?:huawei|honor)([-\w ]+)[;\)]/i, /\b(nexus 6p|\w{2,4}e?-[atu]?[ln][\dx][012359c][adn]?)\b(?!.+d\/s)/i], [p, [m, P], [g, b]], [/\b(poco[\w ]+)(?: bui|\))/i, /\b; (\w+) build\/hm\1/i, /\b(hm[-_ ]?note?[_ ]?(?:\d\w)?) bui/i, /\b(redmi[\-_ ]?(?:note|k)?[\w_ ]+)(?: bui|\))/i, /\b(mi[-_ ]?(?:a\d|one|one[_ ]plus|note lte|max|cc)?[_ ]?(?:\d?\w?)[_ ]?(?:plus|se|lite)?)(?: bui|\))/i], [[p, /_/g, " "], [m, U], [g, b]], [/\b(mi[-_ ]?(?:pad)(?:[\w_ ]+))(?: bui|\))/i], [[p, /_/g, " "], [m, U], [g, _]], [/; (\w+) bui.+ oppo/i, /\b(cph[12]\d{3}|p(?:af|c[al]|d\w|e[ar])[mt]\d0|x9007|a101op)\b/i], [p, [m, "OPPO"], [g, b]], [/vivo (\w+)(?: bui|\))/i, /\b(v[12]\d{3}\w?[at])(?: bui|;)/i], [p, [m, "Vivo"], [g, b]], [/\b(rmx[12]\d{3})(?: bui|;|\))/i], [p, [m, "Realme"], [g, b]], [/\b(milestone|droid(?:[2-4x]| (?:bionic|x2|pro|razr))?:?( 4g)?)\b[\w ]+build\//i, /\bmot(?:orola)?[- ](\w*)/i, /((?:moto[\w\(\) ]+|xt\d{3,4}|nexus 6)(?= bui|\)))/i], [p, [m, $], [g, b]], [/\b(mz60\d|xoom[2 ]{0,2}) build\//i], [p, [m, $], [g, _]], [/((?=lg)?[vl]k\-?\d{3}) bui| 3\.[-\w; ]{10}lg?-([06cv9]{3,4})/i], [p, [m, "LG"], [g, _]], [/(lm(?:-?f100[nv]?|-[\w\.]+)(?= bui|\))|nexus [45])/i, /\blg[-e;\/ ]+((?!browser|netcast|android tv)\w+)/i, /\blg-?([\d\w]+) bui/i], [p, [m, "LG"], [g, b]], [/(ideatab[-\w ]+)/i, /lenovo ?(s[56]000[-\w]+|tab(?:[\w ]+)|yt[-\d\w]{6}|tb[-\d\w]{6})/i], [p, [m, "Lenovo"], [g, _]], [/(?:maemo|nokia).*(n900|lumia \d+)/i, /nokia[-_ ]?([-\w\.]*)/i], [[p, /_/g, " "], [m, "Nokia"], [g, b]], [/(pixel c)\b/i], [p, [m, I], [g, _]], [/droid.+; (pixel[\daxl ]{0,6})(?: bui|\))/i], [p, [m, I], [g, b]], [/droid.+ (a?\d[0-2]{2}so|[c-g]\d{4}|so[-gl]\w+|xq-a\w[4-7][12])(?= bui|\).+chrome\/(?![1-6]{0,1}\d\.))/i], [p, [m, D], [g, b]], [/sony tablet [ps]/i, /\b(?:sony)?sgp\w+(?: bui|\))/i], [[p, "Xperia Tablet"], [m, D], [g, _]], [/ (kb2005|in20[12]5|be20[12][59])\b/i, /(?:one)?(?:plus)? (a\d0\d\d)(?: b|\))/i], [p, [m, "OnePlus"], [g, b]], [/(alexa)webm/i, /(kf[a-z]{2}wi|aeo[c-r]{2})( bui|\))/i, /(kf[a-z]+)( bui|\)).+silk\//i], [p, [m, E], [g, _]], [/((?:sd|kf)[0349hijorstuw]+)( bui|\)).+silk\//i], [[p, /(.+)/g, "Fire Phone $1"], [m, E], [g, b]], [/(playbook);[-\w\),; ]+(rim)/i], [p, m, [g, _]], [/\b((?:bb[a-f]|st[hv])100-\d)/i, /\(bb10; (\w+)/i], [p, [m, O], [g, b]], [/(?:\b|asus_)(transfo[prime ]{4,10} \w+|eeepc|slider \w+|nexus 7|padfone|p00[cj])/i], [p, [m, R], [g, _]], [/ (z[bes]6[027][012][km][ls]|zenfone \d\w?)\b/i], [p, [m, R], [g, b]], [/(nexus 9)/i], [p, [m, "HTC"], [g, _]], [/(htc)[-;_ ]{1,2}([\w ]+(?=\)| bui)|\w+)/i, /(zte)[- ]([\w ]+?)(?: bui|\/|\))/i, /(alcatel|geeksphone|nexian|panasonic(?!(?:;|\.))|sony(?!-bra))[-_ ]?([-\w]*)/i], [m, [p, /_/g, " "], [g, b]], [/droid.+; ([ab][1-7]-?[0178a]\d\d?)/i], [p, [m, "Acer"], [g, _]], [/droid.+; (m[1-5] note) bui/i, /\bmz-([-\w]{2,})/i], [p, [m, "Meizu"], [g, b]], [/(blackberry|benq|palm(?=\-)|sonyericsson|acer|asus|dell|meizu|motorola|polytron)[-_ ]?([-\w]*)/i, /(hp) ([\w ]+\w)/i, /(asus)-?(\w+)/i, /(microsoft); (lumia[\w ]+)/i, /(lenovo)[-_ ]?([-\w]+)/i, /(jolla)/i, /(oppo) ?([\w ]+) bui/i], [m, p, [g, b]], [/(kobo)\s(ereader|touch)/i, /(archos) (gamepad2?)/i, /(hp).+(touchpad(?!.+tablet)|tablet)/i, /(kindle)\/([\w\.]+)/i, /(nook)[\w ]+build\/(\w+)/i, /(dell) (strea[kpr\d ]*[\dko])/i, /(le[- ]+pan)[- ]+(\w{1,9}) bui/i, /(trinity)[- ]*(t\d{3}) bui/i, /(gigaset)[- ]+(q\w{1,9}) bui/i, /(vodafone) ([\w ]+)(?:\)| bui)/i], [m, p, [g, _]], [/(surface duo)/i], [p, [m, L], [g, _]], [/droid [\d\.]+; (fp\du?)(?: b|\))/i], [p, [m, "Fairphone"], [g, b]], [/(u304aa)/i], [p, [m, "AT&T"], [g, b]], [/\bsie-(\w*)/i], [p, [m, "Siemens"], [g, b]], [/\b(rct\w+) b/i], [p, [m, "RCA"], [g, _]], [/\b(venue[\d ]{2,7}) b/i], [p, [m, "Dell"], [g, _]], [/\b(q(?:mv|ta)\w+) b/i], [p, [m, "Verizon"], [g, _]], [/\b(?:barnes[& ]+noble |bn[rt])([\w\+ ]*) b/i], [p, [m, "Barnes & Noble"], [g, _]], [/\b(tm\d{3}\w+) b/i], [p, [m, "NuVision"], [g, _]], [/\b(k88) b/i], [p, [m, "ZTE"], [g, _]], [/\b(nx\d{3}j) b/i], [p, [m, "ZTE"], [g, b]], [/\b(gen\d{3}) b.+49h/i], [p, [m, "Swiss"], [g, b]], [/\b(zur\d{3}) b/i], [p, [m, "Swiss"], [g, _]], [/\b((zeki)?tb.*\b) b/i], [p, [m, "Zeki"], [g, _]], [/\b([yr]\d{2}) b/i, /\b(dragon[- ]+touch |dt)(\w{5}) b/i], [[m, "Dragon Touch"], p, [g, _]], [/\b(ns-?\w{0,9}) b/i], [p, [m, "Insignia"], [g, _]], [/\b((nxa|next)-?\w{0,9}) b/i], [p, [m, "NextBook"], [g, _]], [/\b(xtreme\_)?(v(1[045]|2[015]|[3469]0|7[05])) b/i], [[m, "Voice"], p, [g, b]], [/\b(lvtel\-)?(v1[12]) b/i], [[m, "LvTel"], p, [g, b]], [/\b(ph-1) /i], [p, [m, "Essential"], [g, b]], [/\b(v(100md|700na|7011|917g).*\b) b/i], [p, [m, "Envizen"], [g, _]], [/\b(trio[-\w\. ]+) b/i], [p, [m, "MachSpeed"], [g, _]], [/\btu_(1491) b/i], [p, [m, "Rotor"], [g, _]], [/(shield[\w ]+) b/i], [p, [m, "Nvidia"], [g, _]], [/(sprint) (\w+)/i], [m, p, [g, b]], [/(kin\.[onetw]{3})/i], [[p, /\./g, " "], [m, L], [g, b]], [/droid.+; (cc6666?|et5[16]|mc[239][23]x?|vc8[03]x?)\)/i], [p, [m, B], [g, _]], [/droid.+; (ec30|ps20|tc[2-8]\d[kx])\)/i], [p, [m, B], [g, b]], [/smart-tv.+(samsung)/i], [m, [g, x]], [/hbbtv.+maple;(\d+)/i], [[p, /^/, "SmartTV"], [m, q], [g, x]], [/(nux; netcast.+smarttv|lg (netcast\.tv-201\d|android tv))/i], [[m, "LG"], [g, x]], [/(apple) ?tv/i], [m, [p, C + " TV"], [g, x]], [/crkey/i], [[p, A + "cast"], [m, I], [g, x]], [/droid.+aft(\w)( bui|\))/i], [p, [m, E], [g, x]], [/\(dtv[\);].+(aquos)/i, /(aquos-tv[\w ]+)\)/i], [p, [m, M], [g, x]], [/(bravia[\w ]+)( bui|\))/i], [p, [m, D], [g, x]], [/(mitv-\w{5}) bui/i], [p, [m, U], [g, x]], [/Hbbtv.*(technisat) (.*);/i], [m, p, [g, x]], [/\b(roku)[\dx]*[\)\/]((?:dvp-)?[\d\.]*)/i, /hbbtv\/\d+\.\d+\.\d+ +\([\w\+ ]*; *([\w\d][^;]*);([^;]*)/i], [[m, X], [p, X], [g, x]], [/\b(android tv|smart[- ]?tv|opera tv|tv; rv:)\b/i], [[g, x]], [/(ouya)/i, /(nintendo) ([wids3utch]+)/i], [m, p, [g, w]], [/droid.+; (shield) bui/i], [p, [m, "Nvidia"], [g, w]], [/(playstation [345portablevi]+)/i], [p, [m, D], [g, w]], [/\b(xbox(?: one)?(?!; xbox))[\); ]/i], [p, [m, L], [g, w]], [/((pebble))app/i], [m, p, [g, S]], [/(watch)(?: ?os[,\/]|\d,\d\/)[\d\.]+/i], [p, [m, C], [g, S]], [/droid.+; (glass) \d/i], [p, [m, I], [g, S]], [/droid.+; (wt63?0{2,3})\)/i], [p, [m, B], [g, S]], [/(quest( 2| pro)?)/i], [p, [m, F], [g, S]], [/(tesla)(?: qtcarbrowser|\/[-\w\.]+)/i], [m, [g, k]], [/(aeobc)\b/i], [p, [m, E], [g, k]], [/droid .+?; ([^;]+?)(?: bui|\) applew).+? mobile safari/i], [p, [g, b]], [/droid .+?; ([^;]+?)(?: bui|\) applew).+?(?! mobile) safari/i], [p, [g, _]], [/\b((tablet|tab)[;\/]|focus\/\d(?!.+mobile))/i], [[g, _]], [/(phone|mobile(?:[;\/]| [ \w\/\.]*safari)|pda(?=.+windows ce))/i], [[g, b]], [/(android[-\w\. ]{0,9});.+buil/i], [p, [m, "Generic"]]], engine: [[/windows.+ edge\/([\w\.]+)/i], [y, [f, "EdgeHTML"]], [/webkit\/537\.36.+chrome\/(?!27)([\w\.]+)/i], [y, [f, "Blink"]], [/(presto)\/([\w\.]+)/i, /(webkit|trident|netfront|netsurf|amaya|lynx|w3m|goanna)\/([\w\.]+)/i, /ekioh(flow)\/([\w\.]+)/i, /(khtml|tasman|links)[\/ ]\(?([\w\.]+)/i, /(icab)[\/ ]([23]\.[\d\.]+)/i, /\b(libweb)/i], [f, y], [/rv\:([\w\.]{1,9})\b.+(gecko)/i], [y, f]], os: [[/microsoft (windows) (vista|xp)/i], [f, y], [/(windows) nt 6\.2; (arm)/i, /(windows (?:phone(?: os)?|mobile))[\/ ]?([\d\.\w ]*)/i, /(windows)[\/ ]?([ntce\d\. ]+\w)(?!.+xbox)/i], [f, [y, Q, Y]], [/(win(?=3|9|n)|win 9x )([nt\d\.]+)/i], [[f, "Windows"], [y, Q, Y]], [/ip[honead]{2,4}\b(?:.*os ([\w]+) like mac|; opera)/i, /ios;fbsv\/([\d\.]+)/i, /cfnetwork\/.+darwin/i], [[y, /_/g, "."], [f, "iOS"]], [/(mac os x) ?([\w\. ]*)/i, /(macintosh|mac_powerpc\b)(?!.+haiku)/i], [[f, V], [y, /_/g, "."]], [/droid ([\w\.]+)\b.+(android[- ]x86|harmonyos)/i], [y, f], [/(android|webos|qnx|bada|rim tablet os|maemo|meego|sailfish)[-\/ ]?([\w\.]*)/i, /(blackberry)\w*\/([\w\.]*)/i, /(tizen|kaios)[\/ ]([\w\.]+)/i, /\((series40);/i], [f, y], [/\(bb(10);/i], [y, [f, O]], [/(?:symbian ?os|symbos|s60(?=;)|series60)[-\/ ]?([\w\.]*)/i], [y, [f, "Symbian"]], [/mozilla\/[\d\.]+ \((?:mobile|tablet|tv|mobile; [\w ]+); rv:.+ gecko\/([\w\.]+)/i], [y, [f, N + " OS"]], [/web0s;.+rt(tv)/i, /\b(?:hp)?wos(?:browser)?\/([\w\.]+)/i], [y, [f, "webOS"]], [/watch(?: ?os[,\/]|\d,\d\/)([\d\.]+)/i], [y, [f, "watchOS"]], [/crkey\/([\d\.]+)/i], [y, [f, A + "cast"]], [/(cros) [\w]+(?:\)| ([\w\.]+)\b)/i], [[f, H], y], [/panasonic;(viera)/i, /(netrange)mmh/i, /(nettv)\/(\d+\.[\w\.]+)/i, /(nintendo|playstation) ([wids345portablevuch]+)/i, /(xbox); +xbox ([^\);]+)/i, /\b(joli|palm)\b ?(?:os)?\/?([\w\.]*)/i, /(mint)[\/\(\) ]?(\w*)/i, /(mageia|vectorlinux)[; ]/i, /([kxln]?ubuntu|debian|suse|opensuse|gentoo|arch(?= linux)|slackware|fedora|mandriva|centos|pclinuxos|red ?hat|zenwalk|linpus|raspbian|plan 9|minix|risc os|contiki|deepin|manjaro|elementary os|sabayon|linspire)(?: gnu\/linux)?(?: enterprise)?(?:[- ]linux)?(?:-gnu)?[-\/ ]?(?!chrom|package)([-\w\.]*)/i, /(hurd|linux) ?([\w\.]*)/i, /(gnu) ?([\w\.]*)/i, /\b([-frentopcghs]{0,5}bsd|dragonfly)[\/ ]?(?!amd|[ix346]{1,2}86)([\w\.]*)/i, /(haiku) (\w+)/i], [f, y], [/(sunos) ?([\w\.\d]*)/i], [[f, "Solaris"], y], [/((?:open)?solaris)[-\/ ]?([\w\.]*)/i, /(aix) ((\d)(?=\.|\)| )[\w\.])*/i, /\b(beos|os\/2|amigaos|morphos|openvms|fuchsia|hp-ux|serenityos)/i, /(unix) ?([\w\.]*)/i], [f, y]] }, ee = function(e2, t2) {
              if (typeof e2 === c && (t2 = e2, e2 = a2), !(this instanceof ee))
                return new ee(e2, t2).getResult();
              var r2 = typeof s2 !== l && s2.navigator ? s2.navigator : a2, n2 = e2 || (r2 && r2.userAgent ? r2.userAgent : ""), i3 = r2 && r2.userAgentData ? r2.userAgentData : a2, o3 = t2 ? z(Z, t2) : Z, w2 = r2 && r2.userAgent == n2;
              return this.getBrowser = function() {
                var e3, t3 = {};
                return t3[f] = a2, t3[y] = a2, K.call(t3, n2, o3.browser), t3[h] = typeof (e3 = t3[y]) === d ? e3.replace(/[^\d\.]/g, "").split(".")[0] : a2, w2 && r2 && r2.brave && typeof r2.brave.isBrave == u && (t3[f] = "Brave"), t3;
              }, this.getCPU = function() {
                var e3 = {};
                return e3[v] = a2, K.call(e3, n2, o3.cpu), e3;
              }, this.getDevice = function() {
                var e3 = {};
                return e3[m] = a2, e3[p] = a2, e3[g] = a2, K.call(e3, n2, o3.device), w2 && !e3[g] && i3 && i3.mobile && (e3[g] = b), w2 && "Macintosh" == e3[p] && r2 && typeof r2.standalone !== l && r2.maxTouchPoints && r2.maxTouchPoints > 2 && (e3[p] = "iPad", e3[g] = _), e3;
              }, this.getEngine = function() {
                var e3 = {};
                return e3[f] = a2, e3[y] = a2, K.call(e3, n2, o3.engine), e3;
              }, this.getOS = function() {
                var e3 = {};
                return e3[f] = a2, e3[y] = a2, K.call(e3, n2, o3.os), w2 && !e3[f] && i3 && "Unknown" != i3.platform && (e3[f] = i3.platform.replace(/chrome os/i, H).replace(/macos/i, V)), e3;
              }, this.getResult = function() {
                return { ua: this.getUA(), browser: this.getBrowser(), engine: this.getEngine(), os: this.getOS(), device: this.getDevice(), cpu: this.getCPU() };
              }, this.getUA = function() {
                return n2;
              }, this.setUA = function(e3) {
                return n2 = typeof e3 === d && e3.length > 350 ? X(e3, 350) : e3, this;
              }, this.setUA(n2), this;
            };
            ee.VERSION = "1.0.35", ee.BROWSER = G([f, y, h]), ee.CPU = G([v]), ee.DEVICE = G([p, m, g, w, b, x, _, S, k]), ee.ENGINE = ee.OS = G([f, y]), typeof o2 !== l ? (i2.exports && (o2 = i2.exports = ee), o2.UAParser = ee) : r.amdO ? void 0 !== (n = function() {
              return ee;
            }.call(t, r, t, e)) && (e.exports = n) : typeof s2 !== l && (s2.UAParser = ee);
            var et = typeof s2 !== l && (s2.jQuery || s2.Zepto);
            if (et && !et.ua) {
              var er = new ee();
              et.ua = er.getResult(), et.ua.get = function() {
                return er.getUA();
              }, et.ua.set = function(e2) {
                er.setUA(e2);
                var t2 = er.getResult();
                for (var r2 in t2)
                  et.ua[r2] = t2[r2];
              };
            }
          }("object" == typeof window ? window : this);
        } }, o = {};
        function s(e2) {
          var t2 = o[e2];
          if (void 0 !== t2)
            return t2.exports;
          var r2 = o[e2] = { exports: {} }, n2 = true;
          try {
            i[e2].call(r2.exports, r2, r2.exports, s), n2 = false;
          } finally {
            n2 && delete o[e2];
          }
          return r2.exports;
        }
        s.ab = "//";
        var a = s(226);
        e.exports = a;
      })();
    }, 346: (e, t, r) => {
      "use strict";
      function n() {
        throw Error('ImageResponse moved from "next/server" to "next/og" since Next.js 14, please import from "next/og" instead');
      }
      r.r(t), r.d(t, { ImageResponse: () => n, NextRequest: () => i.I, NextResponse: () => o.x, URLPattern: () => c, userAgent: () => l, userAgentFromString: () => u });
      var i = r(71), o = r(574), s = r(130), a = r.n(s);
      function u(e2) {
        return { ...a()(e2), isBot: void 0 !== e2 && /Googlebot|Mediapartners-Google|AdsBot-Google|googleweblight|Storebot-Google|Google-PageRenderer|Google-InspectionTool|Bingbot|BingPreview|Slurp|DuckDuckBot|baiduspider|yandex|sogou|LinkedInBot|bitlybot|tumblr|vkShare|quora link preview|facebookexternalhit|facebookcatalog|Twitterbot|applebot|redditbot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|ia_archiver/i.test(e2) };
      }
      function l({ headers: e2 }) {
        return u(e2.get("user-agent") || void 0);
      }
      let c = "undefined" == typeof URLPattern ? void 0 : URLPattern;
    }, 907: (e, t, r) => {
      "use strict";
      r.d(t, { Y5: () => o, cR: () => i, qJ: () => n });
      class n extends Error {
        constructor({ page: e2 }) {
          super(`The middleware "${e2}" accepts an async API directly with the form:
  
  export function middleware(request, event) {
    return NextResponse.redirect('/new-location')
  }
  
  Read more: https://nextjs.org/docs/messages/middleware-new-signature
  `);
        }
      }
      class i extends Error {
        constructor() {
          super(`The request.page has been deprecated in favour of \`URLPattern\`.
  Read more: https://nextjs.org/docs/messages/middleware-request-page
  `);
        }
      }
      class o extends Error {
        constructor() {
          super(`The request.ua has been removed in favour of \`userAgent\` function.
  Read more: https://nextjs.org/docs/messages/middleware-parse-user-agent
  `);
        }
      }
    }, 403: (e, t, r) => {
      "use strict";
      function n(e2) {
        return e2.replace(/\/$/, "") || "/";
      }
      function i(e2) {
        let t2 = e2.indexOf("#"), r2 = e2.indexOf("?"), n2 = r2 > -1 && (t2 < 0 || r2 < t2);
        return n2 || t2 > -1 ? { pathname: e2.substring(0, n2 ? r2 : t2), query: n2 ? e2.substring(r2, t2 > -1 ? t2 : void 0) : "", hash: t2 > -1 ? e2.slice(t2) : "" } : { pathname: e2, query: "", hash: "" };
      }
      function o(e2, t2) {
        if (!e2.startsWith("/") || !t2)
          return e2;
        let { pathname: r2, query: n2, hash: o2 } = i(e2);
        return "" + t2 + r2 + n2 + o2;
      }
      function s(e2, t2) {
        if (!e2.startsWith("/") || !t2)
          return e2;
        let { pathname: r2, query: n2, hash: o2 } = i(e2);
        return "" + r2 + t2 + n2 + o2;
      }
      function a(e2, t2) {
        if ("string" != typeof e2)
          return false;
        let { pathname: r2 } = i(e2);
        return r2 === t2 || r2.startsWith(t2 + "/");
      }
      function u(e2, t2) {
        let r2;
        let n2 = e2.split("/");
        return (t2 || []).some((t3) => !!n2[1] && n2[1].toLowerCase() === t3.toLowerCase() && (r2 = t3, n2.splice(1, 1), e2 = n2.join("/") || "/", true)), { pathname: e2, detectedLocale: r2 };
      }
      r.d(t, { c: () => h });
      let l = /(?!^https?:\/\/)(127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}|\[::1\]|localhost)/;
      function c(e2, t2) {
        return new URL(String(e2).replace(l, "localhost"), t2 && String(t2).replace(l, "localhost"));
      }
      let d = Symbol("NextURLInternal");
      class h {
        constructor(e2, t2, r2) {
          let n2, i2;
          "object" == typeof t2 && "pathname" in t2 || "string" == typeof t2 ? (n2 = t2, i2 = r2 || {}) : i2 = r2 || t2 || {}, this[d] = { url: c(e2, n2 ?? i2.base), options: i2, basePath: "" }, this.analyze();
        }
        analyze() {
          var e2, t2, r2, n2, i2;
          let o2 = function(e3, t3) {
            var r3, n3;
            let { basePath: i3, i18n: o3, trailingSlash: s3 } = null != (r3 = t3.nextConfig) ? r3 : {}, l3 = { pathname: e3, trailingSlash: "/" !== e3 ? e3.endsWith("/") : s3 };
            i3 && a(l3.pathname, i3) && (l3.pathname = function(e4, t4) {
              if (!a(e4, t4))
                return e4;
              let r4 = e4.slice(t4.length);
              return r4.startsWith("/") ? r4 : "/" + r4;
            }(l3.pathname, i3), l3.basePath = i3);
            let c2 = l3.pathname;
            if (l3.pathname.startsWith("/_next/data/") && l3.pathname.endsWith(".json")) {
              let e4 = l3.pathname.replace(/^\/_next\/data\//, "").replace(/\.json$/, "").split("/"), r4 = e4[0];
              l3.buildId = r4, c2 = "index" !== e4[1] ? "/" + e4.slice(1).join("/") : "/", true === t3.parseData && (l3.pathname = c2);
            }
            if (o3) {
              let e4 = t3.i18nProvider ? t3.i18nProvider.analyze(l3.pathname) : u(l3.pathname, o3.locales);
              l3.locale = e4.detectedLocale, l3.pathname = null != (n3 = e4.pathname) ? n3 : l3.pathname, !e4.detectedLocale && l3.buildId && (e4 = t3.i18nProvider ? t3.i18nProvider.analyze(c2) : u(c2, o3.locales)).detectedLocale && (l3.locale = e4.detectedLocale);
            }
            return l3;
          }(this[d].url.pathname, { nextConfig: this[d].options.nextConfig, parseData: true, i18nProvider: this[d].options.i18nProvider }), s2 = function(e3, t3) {
            let r3;
            if ((null == t3 ? void 0 : t3.host) && !Array.isArray(t3.host))
              r3 = t3.host.toString().split(":", 1)[0];
            else {
              if (!e3.hostname)
                return;
              r3 = e3.hostname;
            }
            return r3.toLowerCase();
          }(this[d].url, this[d].options.headers);
          this[d].domainLocale = this[d].options.i18nProvider ? this[d].options.i18nProvider.detectDomainLocale(s2) : function(e3, t3, r3) {
            if (e3)
              for (let o3 of (r3 && (r3 = r3.toLowerCase()), e3)) {
                var n3, i3;
                if (t3 === (null == (n3 = o3.domain) ? void 0 : n3.split(":", 1)[0].toLowerCase()) || r3 === o3.defaultLocale.toLowerCase() || (null == (i3 = o3.locales) ? void 0 : i3.some((e4) => e4.toLowerCase() === r3)))
                  return o3;
              }
          }(null == (t2 = this[d].options.nextConfig) ? void 0 : null == (e2 = t2.i18n) ? void 0 : e2.domains, s2);
          let l2 = (null == (r2 = this[d].domainLocale) ? void 0 : r2.defaultLocale) || (null == (i2 = this[d].options.nextConfig) ? void 0 : null == (n2 = i2.i18n) ? void 0 : n2.defaultLocale);
          this[d].url.pathname = o2.pathname, this[d].defaultLocale = l2, this[d].basePath = o2.basePath ?? "", this[d].buildId = o2.buildId, this[d].locale = o2.locale ?? l2, this[d].trailingSlash = o2.trailingSlash;
        }
        formatPathname() {
          var e2;
          let t2;
          return t2 = function(e3, t3, r2, n2) {
            if (!t3 || t3 === r2)
              return e3;
            let i2 = e3.toLowerCase();
            return !n2 && (a(i2, "/api") || a(i2, "/" + t3.toLowerCase())) ? e3 : o(e3, "/" + t3);
          }((e2 = { basePath: this[d].basePath, buildId: this[d].buildId, defaultLocale: this[d].options.forceLocale ? void 0 : this[d].defaultLocale, locale: this[d].locale, pathname: this[d].url.pathname, trailingSlash: this[d].trailingSlash }).pathname, e2.locale, e2.buildId ? void 0 : e2.defaultLocale, e2.ignorePrefix), (e2.buildId || !e2.trailingSlash) && (t2 = n(t2)), e2.buildId && (t2 = s(o(t2, "/_next/data/" + e2.buildId), "/" === e2.pathname ? "index.json" : ".json")), t2 = o(t2, e2.basePath), !e2.buildId && e2.trailingSlash ? t2.endsWith("/") ? t2 : s(t2, "/") : n(t2);
        }
        formatSearch() {
          return this[d].url.search;
        }
        get buildId() {
          return this[d].buildId;
        }
        set buildId(e2) {
          this[d].buildId = e2;
        }
        get locale() {
          return this[d].locale ?? "";
        }
        set locale(e2) {
          var t2, r2;
          if (!this[d].locale || !(null == (r2 = this[d].options.nextConfig) ? void 0 : null == (t2 = r2.i18n) ? void 0 : t2.locales.includes(e2)))
            throw TypeError(`The NextURL configuration includes no locale "${e2}"`);
          this[d].locale = e2;
        }
        get defaultLocale() {
          return this[d].defaultLocale;
        }
        get domainLocale() {
          return this[d].domainLocale;
        }
        get searchParams() {
          return this[d].url.searchParams;
        }
        get host() {
          return this[d].url.host;
        }
        set host(e2) {
          this[d].url.host = e2;
        }
        get hostname() {
          return this[d].url.hostname;
        }
        set hostname(e2) {
          this[d].url.hostname = e2;
        }
        get port() {
          return this[d].url.port;
        }
        set port(e2) {
          this[d].url.port = e2;
        }
        get protocol() {
          return this[d].url.protocol;
        }
        set protocol(e2) {
          this[d].url.protocol = e2;
        }
        get href() {
          let e2 = this.formatPathname(), t2 = this.formatSearch();
          return `${this.protocol}//${this.host}${e2}${t2}${this.hash}`;
        }
        set href(e2) {
          this[d].url = c(e2), this.analyze();
        }
        get origin() {
          return this[d].url.origin;
        }
        get pathname() {
          return this[d].url.pathname;
        }
        set pathname(e2) {
          this[d].url.pathname = e2;
        }
        get hash() {
          return this[d].url.hash;
        }
        set hash(e2) {
          this[d].url.hash = e2;
        }
        get search() {
          return this[d].url.search;
        }
        set search(e2) {
          this[d].url.search = e2;
        }
        get password() {
          return this[d].url.password;
        }
        set password(e2) {
          this[d].url.password = e2;
        }
        get username() {
          return this[d].url.username;
        }
        set username(e2) {
          this[d].url.username = e2;
        }
        get basePath() {
          return this[d].basePath;
        }
        set basePath(e2) {
          this[d].basePath = e2.startsWith("/") ? e2 : `/${e2}`;
        }
        toString() {
          return this.href;
        }
        toJSON() {
          return this.href;
        }
        [Symbol.for("edge-runtime.inspect.custom")]() {
          return { href: this.href, origin: this.origin, protocol: this.protocol, username: this.username, password: this.password, host: this.host, hostname: this.hostname, port: this.port, pathname: this.pathname, search: this.search, searchParams: this.searchParams, hash: this.hash };
        }
        clone() {
          return new h(String(this), this[d].options);
        }
      }
    }, 862: (e, t, r) => {
      "use strict";
      r.d(t, { n: () => n.ResponseCookies, q: () => n.RequestCookies });
      var n = r(491);
    }, 71: (e, t, r) => {
      "use strict";
      r.d(t, { I: () => u });
      var n = r(403), i = r(693), o = r(907), s = r(862);
      let a = Symbol("internal request");
      class u extends Request {
        constructor(e2, t2 = {}) {
          let r2 = "string" != typeof e2 && "url" in e2 ? e2.url : String(e2);
          (0, i.r4)(r2), e2 instanceof Request ? super(e2, t2) : super(r2, t2);
          let o2 = new n.c(r2, { headers: (0, i.lb)(this.headers), nextConfig: t2.nextConfig });
          this[a] = { cookies: new s.q(this.headers), geo: t2.geo || {}, ip: t2.ip, nextUrl: o2, url: o2.toString() };
        }
        [Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, geo: this.geo, ip: this.ip, nextUrl: this.nextUrl, url: this.url, bodyUsed: this.bodyUsed, cache: this.cache, credentials: this.credentials, destination: this.destination, headers: Object.fromEntries(this.headers), integrity: this.integrity, keepalive: this.keepalive, method: this.method, mode: this.mode, redirect: this.redirect, referrer: this.referrer, referrerPolicy: this.referrerPolicy, signal: this.signal };
        }
        get cookies() {
          return this[a].cookies;
        }
        get geo() {
          return this[a].geo;
        }
        get ip() {
          return this[a].ip;
        }
        get nextUrl() {
          return this[a].nextUrl;
        }
        get page() {
          throw new o.cR();
        }
        get ua() {
          throw new o.Y5();
        }
        get url() {
          return this[a].url;
        }
      }
    }, 574: (e, t, r) => {
      "use strict";
      r.d(t, { x: () => l });
      var n = r(403), i = r(693), o = r(862);
      let s = Symbol("internal response"), a = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
      function u(e2, t2) {
        var r2;
        if (null == e2 ? void 0 : null == (r2 = e2.request) ? void 0 : r2.headers) {
          if (!(e2.request.headers instanceof Headers))
            throw Error("request.headers must be an instance of Headers");
          let r3 = [];
          for (let [n2, i2] of e2.request.headers)
            t2.set("x-middleware-request-" + n2, i2), r3.push(n2);
          t2.set("x-middleware-override-headers", r3.join(","));
        }
      }
      class l extends Response {
        constructor(e2, t2 = {}) {
          super(e2, t2), this[s] = { cookies: new o.n(this.headers), url: t2.url ? new n.c(t2.url, { headers: (0, i.lb)(this.headers), nextConfig: t2.nextConfig }) : void 0 };
        }
        [Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, url: this.url, body: this.body, bodyUsed: this.bodyUsed, headers: Object.fromEntries(this.headers), ok: this.ok, redirected: this.redirected, status: this.status, statusText: this.statusText, type: this.type };
        }
        get cookies() {
          return this[s].cookies;
        }
        static json(e2, t2) {
          let r2 = Response.json(e2, t2);
          return new l(r2.body, r2);
        }
        static redirect(e2, t2) {
          let r2 = "number" == typeof t2 ? t2 : (null == t2 ? void 0 : t2.status) ?? 307;
          if (!a.has(r2))
            throw RangeError('Failed to execute "redirect" on "response": Invalid status code');
          let n2 = "object" == typeof t2 ? t2 : {}, o2 = new Headers(null == n2 ? void 0 : n2.headers);
          return o2.set("Location", (0, i.r4)(e2)), new l(null, { ...n2, headers: o2, status: r2 });
        }
        static rewrite(e2, t2) {
          let r2 = new Headers(null == t2 ? void 0 : t2.headers);
          return r2.set("x-middleware-rewrite", (0, i.r4)(e2)), u(t2, r2), new l(null, { ...t2, headers: r2 });
        }
        static next(e2) {
          let t2 = new Headers(null == e2 ? void 0 : e2.headers);
          return t2.set("x-middleware-next", "1"), u(e2, t2), new l(null, { ...e2, headers: t2 });
        }
      }
    }, 693: (e, t, r) => {
      "use strict";
      function n(e2) {
        let t2 = new Headers();
        for (let [r2, n2] of Object.entries(e2))
          for (let e3 of Array.isArray(n2) ? n2 : [n2])
            void 0 !== e3 && ("number" == typeof e3 && (e3 = e3.toString()), t2.append(r2, e3));
        return t2;
      }
      function i(e2) {
        let t2 = {}, r2 = [];
        if (e2)
          for (let [n2, i2] of e2.entries())
            "set-cookie" === n2.toLowerCase() ? (r2.push(...function(e3) {
              var t3, r3, n3, i3, o2, s = [], a = 0;
              function u() {
                for (; a < e3.length && /\s/.test(e3.charAt(a)); )
                  a += 1;
                return a < e3.length;
              }
              for (; a < e3.length; ) {
                for (t3 = a, o2 = false; u(); )
                  if ("," === (r3 = e3.charAt(a))) {
                    for (n3 = a, a += 1, u(), i3 = a; a < e3.length && "=" !== (r3 = e3.charAt(a)) && ";" !== r3 && "," !== r3; )
                      a += 1;
                    a < e3.length && "=" === e3.charAt(a) ? (o2 = true, a = i3, s.push(e3.substring(t3, n3)), t3 = a) : a = n3 + 1;
                  } else
                    a += 1;
                (!o2 || a >= e3.length) && s.push(e3.substring(t3, e3.length));
              }
              return s;
            }(i2)), t2[n2] = 1 === r2.length ? r2[0] : r2) : t2[n2] = i2;
        return t2;
      }
      function o(e2) {
        try {
          return String(new URL(String(e2)));
        } catch (t2) {
          throw Error(`URL is malformed "${String(e2)}". Please use only absolute URLs - https://nextjs.org/docs/messages/middleware-relative-urls`, { cause: t2 });
        }
      }
      r.d(t, { EK: () => n, lb: () => i, r4: () => o });
    }, 67: (e, t, r) => {
      "use strict";
      Object.defineProperty(t, "__esModule", { value: true }), function(e2, t2) {
        for (var r2 in t2)
          Object.defineProperty(e2, r2, { enumerable: true, get: t2[r2] });
      }(t, { getTestReqInfo: function() {
        return s;
      }, withRequest: function() {
        return o;
      } });
      let n = new (r(949)).AsyncLocalStorage();
      function i(e2, t2) {
        let r2 = t2.header(e2, "next-test-proxy-port");
        if (r2)
          return { url: t2.url(e2), proxyPort: Number(r2), testData: t2.header(e2, "next-test-data") || "" };
      }
      function o(e2, t2, r2) {
        let o2 = i(e2, t2);
        return o2 ? n.run(o2, r2) : r2();
      }
      function s(e2, t2) {
        return n.getStore() || (e2 && t2 ? i(e2, t2) : void 0);
      }
    }, 522: (e, t, r) => {
      "use strict";
      var n = r(195).Buffer;
      Object.defineProperty(t, "__esModule", { value: true }), function(e2, t2) {
        for (var r2 in t2)
          Object.defineProperty(e2, r2, { enumerable: true, get: t2[r2] });
      }(t, { handleFetch: function() {
        return a;
      }, interceptFetch: function() {
        return u;
      }, reader: function() {
        return o;
      } });
      let i = r(67), o = { url: (e2) => e2.url, header: (e2, t2) => e2.headers.get(t2) };
      async function s(e2, t2) {
        let { url: r2, method: i2, headers: o2, body: s2, cache: a2, credentials: u2, integrity: l, mode: c, redirect: d, referrer: h, referrerPolicy: p } = t2;
        return { testData: e2, api: "fetch", request: { url: r2, method: i2, headers: [...Array.from(o2), ["next-test-stack", function() {
          let e3 = (Error().stack ?? "").split("\n");
          for (let t3 = 1; t3 < e3.length; t3++)
            if (e3[t3].length > 0) {
              e3 = e3.slice(t3);
              break;
            }
          return (e3 = (e3 = (e3 = e3.filter((e4) => !e4.includes("/next/dist/"))).slice(0, 5)).map((e4) => e4.replace("webpack-internal:///(rsc)/", "").trim())).join("    ");
        }()]], body: s2 ? n.from(await t2.arrayBuffer()).toString("base64") : null, cache: a2, credentials: u2, integrity: l, mode: c, redirect: d, referrer: h, referrerPolicy: p } };
      }
      async function a(e2, t2) {
        let r2 = (0, i.getTestReqInfo)(t2, o);
        if (!r2)
          return e2(t2);
        let { testData: a2, proxyPort: u2 } = r2, l = await s(a2, t2), c = await e2(`http://localhost:${u2}`, { method: "POST", body: JSON.stringify(l), next: { internal: true } });
        if (!c.ok)
          throw Error(`Proxy request failed: ${c.status}`);
        let d = await c.json(), { api: h } = d;
        switch (h) {
          case "continue":
            return e2(t2);
          case "abort":
          case "unhandled":
            throw Error(`Proxy request aborted [${t2.method} ${t2.url}]`);
        }
        return function(e3) {
          let { status: t3, headers: r3, body: i2 } = e3.response;
          return new Response(i2 ? n.from(i2, "base64") : null, { status: t3, headers: new Headers(r3) });
        }(d);
      }
      function u(e2) {
        return r.g.fetch = function(t2, r2) {
          var n2;
          return (null == r2 ? void 0 : null == (n2 = r2.next) ? void 0 : n2.internal) ? e2(t2, r2) : a(e2, new Request(t2, r2));
        }, () => {
          r.g.fetch = e2;
        };
      }
    }, 186: (e, t, r) => {
      "use strict";
      Object.defineProperty(t, "__esModule", { value: true }), function(e2, t2) {
        for (var r2 in t2)
          Object.defineProperty(e2, r2, { enumerable: true, get: t2[r2] });
      }(t, { interceptTestApis: function() {
        return o;
      }, wrapRequestHandler: function() {
        return s;
      } });
      let n = r(67), i = r(522);
      function o() {
        return (0, i.interceptFetch)(r.g.fetch);
      }
      function s(e2) {
        return (t2, r2) => (0, n.withRequest)(t2, i.reader, () => e2(t2, r2));
      }
    }, 979: (e, t, r) => {
      "use strict";
      var n = r(999);
      Symbol.for("react.element"), Symbol.for("react.fragment"), Object.prototype.hasOwnProperty, n.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner;
    }, 973: (e, t) => {
      "use strict";
      var r = Symbol.for("react.element"), n = Symbol.for("react.portal"), i = Symbol.for("react.fragment"), o = Symbol.for("react.strict_mode"), s = Symbol.for("react.profiler"), a = Symbol.for("react.provider"), u = Symbol.for("react.context"), l = Symbol.for("react.forward_ref"), c = Symbol.for("react.suspense"), d = Symbol.for("react.memo"), h = Symbol.for("react.lazy"), p = Symbol.iterator, f = { isMounted: function() {
        return false;
      }, enqueueForceUpdate: function() {
      }, enqueueReplaceState: function() {
      }, enqueueSetState: function() {
      } }, g = Object.assign, m = {};
      function y(e2, t2, r2) {
        this.props = e2, this.context = t2, this.refs = m, this.updater = r2 || f;
      }
      function v() {
      }
      function w(e2, t2, r2) {
        this.props = e2, this.context = t2, this.refs = m, this.updater = r2 || f;
      }
      y.prototype.isReactComponent = {}, y.prototype.setState = function(e2, t2) {
        if ("object" != typeof e2 && "function" != typeof e2 && null != e2)
          throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
        this.updater.enqueueSetState(this, e2, t2, "setState");
      }, y.prototype.forceUpdate = function(e2) {
        this.updater.enqueueForceUpdate(this, e2, "forceUpdate");
      }, v.prototype = y.prototype;
      var b = w.prototype = new v();
      b.constructor = w, g(b, y.prototype), b.isPureReactComponent = true;
      var _ = Array.isArray, x = Object.prototype.hasOwnProperty, S = { current: null }, k = { key: true, ref: true, __self: true, __source: true };
      function E(e2, t2, n2) {
        var i2, o2 = {}, s2 = null, a2 = null;
        if (null != t2)
          for (i2 in void 0 !== t2.ref && (a2 = t2.ref), void 0 !== t2.key && (s2 = "" + t2.key), t2)
            x.call(t2, i2) && !k.hasOwnProperty(i2) && (o2[i2] = t2[i2]);
        var u2 = arguments.length - 2;
        if (1 === u2)
          o2.children = n2;
        else if (1 < u2) {
          for (var l2 = Array(u2), c2 = 0; c2 < u2; c2++)
            l2[c2] = arguments[c2 + 2];
          o2.children = l2;
        }
        if (e2 && e2.defaultProps)
          for (i2 in u2 = e2.defaultProps)
            void 0 === o2[i2] && (o2[i2] = u2[i2]);
        return { $$typeof: r, type: e2, key: s2, ref: a2, props: o2, _owner: S.current };
      }
      function C(e2) {
        return "object" == typeof e2 && null !== e2 && e2.$$typeof === r;
      }
      var R = /\/+/g;
      function O(e2, t2) {
        var r2, n2;
        return "object" == typeof e2 && null !== e2 && null != e2.key ? (r2 = "" + e2.key, n2 = { "=": "=0", ":": "=2" }, "$" + r2.replace(/[=:]/g, function(e3) {
          return n2[e3];
        })) : t2.toString(36);
      }
      function T(e2, t2, i2) {
        if (null == e2)
          return e2;
        var o2 = [], s2 = 0;
        return function e3(t3, i3, o3, s3, a2) {
          var u2, l2, c2, d2 = typeof t3;
          ("undefined" === d2 || "boolean" === d2) && (t3 = null);
          var h2 = false;
          if (null === t3)
            h2 = true;
          else
            switch (d2) {
              case "string":
              case "number":
                h2 = true;
                break;
              case "object":
                switch (t3.$$typeof) {
                  case r:
                  case n:
                    h2 = true;
                }
            }
          if (h2)
            return a2 = a2(h2 = t3), t3 = "" === s3 ? "." + O(h2, 0) : s3, _(a2) ? (o3 = "", null != t3 && (o3 = t3.replace(R, "$&/") + "/"), e3(a2, i3, o3, "", function(e4) {
              return e4;
            })) : null != a2 && (C(a2) && (u2 = a2, l2 = o3 + (!a2.key || h2 && h2.key === a2.key ? "" : ("" + a2.key).replace(R, "$&/") + "/") + t3, a2 = { $$typeof: r, type: u2.type, key: l2, ref: u2.ref, props: u2.props, _owner: u2._owner }), i3.push(a2)), 1;
          if (h2 = 0, s3 = "" === s3 ? "." : s3 + ":", _(t3))
            for (var f2 = 0; f2 < t3.length; f2++) {
              var g2 = s3 + O(d2 = t3[f2], f2);
              h2 += e3(d2, i3, o3, g2, a2);
            }
          else if ("function" == typeof (g2 = null === (c2 = t3) || "object" != typeof c2 ? null : "function" == typeof (c2 = p && c2[p] || c2["@@iterator"]) ? c2 : null))
            for (t3 = g2.call(t3), f2 = 0; !(d2 = t3.next()).done; )
              g2 = s3 + O(d2 = d2.value, f2++), h2 += e3(d2, i3, o3, g2, a2);
          else if ("object" === d2)
            throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === (i3 = String(t3)) ? "object with keys {" + Object.keys(t3).join(", ") + "}" : i3) + "). If you meant to render a collection of children, use an array instead.");
          return h2;
        }(e2, o2, "", "", function(e3) {
          return t2.call(i2, e3, s2++);
        }), o2;
      }
      function A(e2) {
        if (-1 === e2._status) {
          var t2 = e2._result;
          (t2 = t2()).then(function(t3) {
            (0 === e2._status || -1 === e2._status) && (e2._status = 1, e2._result = t3);
          }, function(t3) {
            (0 === e2._status || -1 === e2._status) && (e2._status = 2, e2._result = t3);
          }), -1 === e2._status && (e2._status = 0, e2._result = t2);
        }
        if (1 === e2._status)
          return e2._result.default;
        throw e2._result;
      }
      var N = { current: null }, I = { transition: null };
      function P() {
        throw Error("act(...) is not supported in production builds of React.");
      }
      t.Children = { map: T, forEach: function(e2, t2, r2) {
        T(e2, function() {
          t2.apply(this, arguments);
        }, r2);
      }, count: function(e2) {
        var t2 = 0;
        return T(e2, function() {
          t2++;
        }), t2;
      }, toArray: function(e2) {
        return T(e2, function(e3) {
          return e3;
        }) || [];
      }, only: function(e2) {
        if (!C(e2))
          throw Error("React.Children.only expected to receive a single React element child.");
        return e2;
      } }, t.Component = y, t.Fragment = i, t.Profiler = s, t.PureComponent = w, t.StrictMode = o, t.Suspense = c, t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = { ReactCurrentDispatcher: N, ReactCurrentBatchConfig: I, ReactCurrentOwner: S }, t.act = P, t.cloneElement = function(e2, t2, n2) {
        if (null == e2)
          throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + e2 + ".");
        var i2 = g({}, e2.props), o2 = e2.key, s2 = e2.ref, a2 = e2._owner;
        if (null != t2) {
          if (void 0 !== t2.ref && (s2 = t2.ref, a2 = S.current), void 0 !== t2.key && (o2 = "" + t2.key), e2.type && e2.type.defaultProps)
            var u2 = e2.type.defaultProps;
          for (l2 in t2)
            x.call(t2, l2) && !k.hasOwnProperty(l2) && (i2[l2] = void 0 === t2[l2] && void 0 !== u2 ? u2[l2] : t2[l2]);
        }
        var l2 = arguments.length - 2;
        if (1 === l2)
          i2.children = n2;
        else if (1 < l2) {
          u2 = Array(l2);
          for (var c2 = 0; c2 < l2; c2++)
            u2[c2] = arguments[c2 + 2];
          i2.children = u2;
        }
        return { $$typeof: r, type: e2.type, key: o2, ref: s2, props: i2, _owner: a2 };
      }, t.createContext = function(e2) {
        return (e2 = { $$typeof: u, _currentValue: e2, _currentValue2: e2, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null }).Provider = { $$typeof: a, _context: e2 }, e2.Consumer = e2;
      }, t.createElement = E, t.createFactory = function(e2) {
        var t2 = E.bind(null, e2);
        return t2.type = e2, t2;
      }, t.createRef = function() {
        return { current: null };
      }, t.forwardRef = function(e2) {
        return { $$typeof: l, render: e2 };
      }, t.isValidElement = C, t.lazy = function(e2) {
        return { $$typeof: h, _payload: { _status: -1, _result: e2 }, _init: A };
      }, t.memo = function(e2, t2) {
        return { $$typeof: d, type: e2, compare: void 0 === t2 ? null : t2 };
      }, t.startTransition = function(e2) {
        var t2 = I.transition;
        I.transition = {};
        try {
          e2();
        } finally {
          I.transition = t2;
        }
      }, t.unstable_act = P, t.useCallback = function(e2, t2) {
        return N.current.useCallback(e2, t2);
      }, t.useContext = function(e2) {
        return N.current.useContext(e2);
      }, t.useDebugValue = function() {
      }, t.useDeferredValue = function(e2) {
        return N.current.useDeferredValue(e2);
      }, t.useEffect = function(e2, t2) {
        return N.current.useEffect(e2, t2);
      }, t.useId = function() {
        return N.current.useId();
      }, t.useImperativeHandle = function(e2, t2, r2) {
        return N.current.useImperativeHandle(e2, t2, r2);
      }, t.useInsertionEffect = function(e2, t2) {
        return N.current.useInsertionEffect(e2, t2);
      }, t.useLayoutEffect = function(e2, t2) {
        return N.current.useLayoutEffect(e2, t2);
      }, t.useMemo = function(e2, t2) {
        return N.current.useMemo(e2, t2);
      }, t.useReducer = function(e2, t2, r2) {
        return N.current.useReducer(e2, t2, r2);
      }, t.useRef = function(e2) {
        return N.current.useRef(e2);
      }, t.useState = function(e2) {
        return N.current.useState(e2);
      }, t.useSyncExternalStore = function(e2, t2, r2) {
        return N.current.useSyncExternalStore(e2, t2, r2);
      }, t.useTransition = function() {
        return N.current.useTransition();
      }, t.version = "18.3.1";
    }, 999: (e, t, r) => {
      "use strict";
      e.exports = r(973);
    }, 74: (e, t, r) => {
      "use strict";
      r(979);
    } }, (e) => {
      var t = e(e.s = 383);
      (_ENTRIES = "undefined" == typeof _ENTRIES ? {} : _ENTRIES)["middleware_src/middleware"] = t;
    }]);
  }
});

// ../../node_modules/@opennextjs/aws/dist/core/edgeFunctionHandler.js
var edgeFunctionHandler_exports = {};
__export(edgeFunctionHandler_exports, {
  default: () => edgeFunctionHandler
});
async function edgeFunctionHandler(request) {
  const path2 = new URL(request.url).pathname;
  const routes = globalThis._ROUTES;
  const correspondingRoute = routes.find((route) => route.regex.some((r) => new RegExp(r).test(path2)));
  if (!correspondingRoute) {
    throw new Error(`No route found for ${request.url}`);
  }
  const entry = await self._ENTRIES[`middleware_${correspondingRoute.name}`];
  const result = await entry.default({
    page: correspondingRoute.page,
    request: {
      ...request,
      page: {
        name: correspondingRoute.name
      }
    }
  });
  globalThis.__openNextAls.getStore()?.pendingPromiseRunner.add(result.waitUntil);
  const response = result.response;
  return response;
}
var init_edgeFunctionHandler = __esm({
  "../../node_modules/@opennextjs/aws/dist/core/edgeFunctionHandler.js"() {
    globalThis._ENTRIES = {};
    globalThis.self = globalThis;
    globalThis._ROUTES = [{ "name": "src/middleware", "page": "/", "regex": ["^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/static|api|_next\\/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*))(.json)?[\\/#\\?]?$", "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!.*\\..*|_next).*))(.json)?[\\/#\\?]?$", "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/(\\/?index|\\/?index\\.json))?[\\/#\\?]?$", "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/(api|trpc))(.*)(.json)?[\\/#\\?]?$"] }];
    require_edge_instrumentation();
    require_prerender_manifest();
    require_edge_runtime_webpack();
    require_middleware();
  }
});

// ../../node_modules/@opennextjs/aws/dist/utils/promise.js
init_logger();
var DetachedPromise = class {
  resolve;
  reject;
  promise;
  constructor() {
    let resolve;
    let reject;
    this.promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    this.resolve = resolve;
    this.reject = reject;
  }
};
var DetachedPromiseRunner = class {
  promises = [];
  withResolvers() {
    const detachedPromise = new DetachedPromise();
    this.promises.push(detachedPromise);
    return detachedPromise;
  }
  add(promise) {
    const detachedPromise = new DetachedPromise();
    this.promises.push(detachedPromise);
    promise.then(detachedPromise.resolve, detachedPromise.reject);
  }
  async await() {
    debug(`Awaiting ${this.promises.length} detached promises`);
    const results = await Promise.allSettled(this.promises.map((p) => p.promise));
    const rejectedPromises = results.filter((r) => r.status === "rejected");
    rejectedPromises.forEach((r) => {
      error(r.reason);
    });
  }
};
async function awaitAllDetachedPromise() {
  const store = globalThis.__openNextAls.getStore();
  const promisesToAwait = store?.pendingPromiseRunner.await() ?? Promise.resolve();
  if (store?.waitUntil) {
    store.waitUntil(promisesToAwait);
    return;
  }
  await promisesToAwait;
}
function provideNextAfterProvider() {
  const NEXT_REQUEST_CONTEXT_SYMBOL = Symbol.for("@next/request-context");
  const VERCEL_REQUEST_CONTEXT_SYMBOL = Symbol.for("@vercel/request-context");
  const store = globalThis.__openNextAls.getStore();
  const waitUntil = store?.waitUntil ?? ((promise) => store?.pendingPromiseRunner.add(promise));
  const nextAfterContext = {
    get: () => ({
      waitUntil
    })
  };
  globalThis[NEXT_REQUEST_CONTEXT_SYMBOL] = nextAfterContext;
  if (process.env.EMULATE_VERCEL_REQUEST_CONTEXT) {
    globalThis[VERCEL_REQUEST_CONTEXT_SYMBOL] = nextAfterContext;
  }
}
function runWithOpenNextRequestContext({ isISRRevalidation, waitUntil }, fn) {
  return globalThis.__openNextAls.run({
    requestId: Math.random().toString(36),
    pendingPromiseRunner: new DetachedPromiseRunner(),
    isISRRevalidation,
    waitUntil
  }, async () => {
    provideNextAfterProvider();
    let result;
    try {
      result = await fn();
    } finally {
      await awaitAllDetachedPromise();
    }
    return result;
  });
}

// ../../node_modules/@opennextjs/aws/dist/adapters/middleware.js
init_logger();

// ../../node_modules/@opennextjs/aws/dist/core/createGenericHandler.js
init_logger();

// ../../node_modules/@opennextjs/aws/dist/core/resolve.js
async function resolveConverter(converter2) {
  if (typeof converter2 === "function") {
    return converter2();
  }
  const m_1 = await Promise.resolve().then(() => (init_edge(), edge_exports));
  return m_1.default;
}
async function resolveWrapper(wrapper) {
  if (typeof wrapper === "function") {
    return wrapper();
  }
  const m_1 = await Promise.resolve().then(() => (init_cloudflare_edge(), cloudflare_edge_exports));
  return m_1.default;
}
async function resolveOriginResolver(originResolver) {
  if (typeof originResolver === "function") {
    return originResolver();
  }
  const m_1 = await Promise.resolve().then(() => (init_pattern_env(), pattern_env_exports));
  return m_1.default;
}
async function resolveProxyRequest(proxyRequest) {
  if (typeof proxyRequest === "function") {
    return proxyRequest();
  }
  const m_1 = await Promise.resolve().then(() => (init_fetch(), fetch_exports));
  return m_1.default;
}

// ../../node_modules/@opennextjs/aws/dist/core/createGenericHandler.js
async function createGenericHandler(handler3) {
  const config = await import("./open-next.config.mjs").then((m) => m.default);
  globalThis.openNextConfig = config;
  const override = config[handler3.type]?.override;
  const converter2 = await resolveConverter(override?.converter);
  const { name, wrapper } = await resolveWrapper(override?.wrapper);
  debug("Using wrapper", name);
  return wrapper(handler3.handler, converter2);
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/util.js
import crypto from "node:crypto";
import { Readable as Readable2 } from "node:stream";

// ../../node_modules/@opennextjs/aws/dist/adapters/config/index.js
init_logger();
import path from "node:path";
globalThis.__dirname ??= "";
var NEXT_DIR = path.join(__dirname, ".next");
var OPEN_NEXT_DIR = path.join(__dirname, ".open-next");
debug({ NEXT_DIR, OPEN_NEXT_DIR });
var NextConfig = { "env": { "_sentryRewriteFramesDistDir": ".next", "_sentryRewriteFramesAssetPrefixPath": "", "_sentryRewritesTunnelPath": "/monitoring" }, "eslint": { "ignoreDuringBuilds": false }, "typescript": { "ignoreBuildErrors": false, "tsconfigPath": "tsconfig.json" }, "distDir": ".next", "cleanDistDir": true, "assetPrefix": "", "cacheMaxMemorySize": 52428800, "configOrigin": "next.config.mjs", "useFileSystemPublicRoutes": true, "generateEtags": true, "pageExtensions": ["tsx", "ts", "jsx", "js"], "poweredByHeader": true, "compress": true, "analyticsId": "", "images": { "deviceSizes": [640, 750, 828, 1080, 1200, 1920, 2048, 3840], "imageSizes": [16, 32, 48, 64, 96, 128, 256, 384], "path": "/_next/image", "loader": "default", "loaderFile": "", "domains": [], "disableStaticImages": false, "minimumCacheTTL": 60, "formats": ["image/webp"], "dangerouslyAllowSVG": false, "contentSecurityPolicy": "script-src 'none'; frame-src 'none'; sandbox;", "contentDispositionType": "inline", "remotePatterns": [], "unoptimized": false }, "devIndicators": { "buildActivity": true, "buildActivityPosition": "bottom-right" }, "onDemandEntries": { "maxInactiveAge": 6e4, "pagesBufferLength": 5 }, "amp": { "canonicalBase": "" }, "basePath": "", "sassOptions": {}, "trailingSlash": false, "i18n": null, "productionBrowserSourceMaps": false, "optimizeFonts": true, "excludeDefaultMomentLocales": true, "serverRuntimeConfig": {}, "publicRuntimeConfig": {}, "reactProductionProfiling": false, "reactStrictMode": null, "httpAgentOptions": { "keepAlive": true }, "outputFileTracing": true, "staticPageGenerationTimeout": 60, "swcMinify": true, "output": "standalone", "modularizeImports": { "@mui/icons-material": { "transform": "@mui/icons-material/{{member}}" }, "lodash": { "transform": "lodash/{{member}}" } }, "experimental": { "prerenderEarlyExit": false, "serverMinification": true, "serverSourceMaps": false, "linkNoTouchStart": false, "caseSensitiveRoutes": false, "clientRouterFilter": true, "clientRouterFilterRedirects": false, "fetchCacheKeyPrefix": "", "middlewarePrefetch": "flexible", "optimisticClientCache": true, "manualClientBasePath": false, "cpus": 11, "memoryBasedWorkersCount": false, "isrFlushToDisk": true, "workerThreads": false, "optimizeCss": false, "nextScriptWorkers": false, "scrollRestoration": false, "externalDir": false, "disableOptimizedLoading": false, "gzipSize": true, "craCompat": false, "esmExternals": true, "fullySpecified": false, "outputFileTracingRoot": "/home/nirma/projects/Indian_payroll_system/convex-template5-main", "swcTraceProfiling": false, "forceSwcTransforms": false, "largePageDataBytes": 128e3, "adjustFontFallbacks": false, "adjustFontFallbacksWithSizeAdjust": false, "typedRoutes": false, "instrumentationHook": true, "bundlePagesExternals": false, "parallelServerCompiles": false, "parallelServerBuildTraces": false, "ppr": false, "missingSuspenseWithCSRBailout": true, "optimizeServerReact": true, "useEarlyImport": false, "staleTimes": { "dynamic": 30, "static": 300 }, "optimizePackageImports": ["lucide-react", "date-fns", "lodash-es", "ramda", "antd", "react-bootstrap", "ahooks", "@ant-design/icons", "@headlessui/react", "@headlessui-float/react", "@heroicons/react/20/solid", "@heroicons/react/24/solid", "@heroicons/react/24/outline", "@visx/visx", "@tremor/react", "rxjs", "@mui/material", "@mui/icons-material", "recharts", "react-use", "@material-ui/core", "@material-ui/icons", "@tabler/icons-react", "mui-core", "react-icons/ai", "react-icons/bi", "react-icons/bs", "react-icons/cg", "react-icons/ci", "react-icons/di", "react-icons/fa", "react-icons/fa6", "react-icons/fc", "react-icons/fi", "react-icons/gi", "react-icons/go", "react-icons/gr", "react-icons/hi", "react-icons/hi2", "react-icons/im", "react-icons/io", "react-icons/io5", "react-icons/lia", "react-icons/lib", "react-icons/lu", "react-icons/md", "react-icons/pi", "react-icons/ri", "react-icons/rx", "react-icons/si", "react-icons/sl", "react-icons/tb", "react-icons/tfi", "react-icons/ti", "react-icons/vsc", "react-icons/wi"], "trustHostHeader": false, "isExperimentalCompile": false }, "configFileName": "next.config.mjs", "transpilePackages": ["@v1/ui", "@v1/backend", "@v1/analytics", "@v1/logger", "lucide-react", "date-fns", "lodash-es", "ramda", "antd", "react-bootstrap", "ahooks", "@ant-design/icons", "@headlessui/react", "@headlessui-float/react", "@heroicons/react/20/solid", "@heroicons/react/24/solid", "@heroicons/react/24/outline", "@visx/visx", "@tremor/react", "rxjs", "@mui/material", "@mui/icons-material", "recharts", "react-use", "@material-ui/core", "@material-ui/icons", "@tabler/icons-react", "mui-core", "react-icons/ai", "react-icons/bi", "react-icons/bs", "react-icons/cg", "react-icons/ci", "react-icons/di", "react-icons/fa", "react-icons/fa6", "react-icons/fc", "react-icons/fi", "react-icons/gi", "react-icons/go", "react-icons/gr", "react-icons/hi", "react-icons/hi2", "react-icons/im", "react-icons/io", "react-icons/io5", "react-icons/lia", "react-icons/lib", "react-icons/lu", "react-icons/md", "react-icons/pi", "react-icons/ri", "react-icons/rx", "react-icons/si", "react-icons/sl", "react-icons/tb", "react-icons/tfi", "react-icons/ti", "react-icons/vsc", "react-icons/wi"], "_originalRewrites": { "beforeFiles": [], "afterFiles": [{ "source": "/monitoring(/?)", "has": [{ "type": "query", "key": "o", "value": "(?<orgid>\\d*)" }, { "type": "query", "key": "p", "value": "(?<projectid>\\d*)" }, { "type": "query", "key": "r", "value": "(?<region>[a-z]{2})" }], "destination": "https://o:orgid.ingest.:region.sentry.io/api/:projectid/envelope/?hsts=0" }, { "source": "/monitoring(/?)", "has": [{ "type": "query", "key": "o", "value": "(?<orgid>\\d*)" }, { "type": "query", "key": "p", "value": "(?<projectid>\\d*)" }], "destination": "https://o:orgid.ingest.sentry.io/api/:projectid/envelope/?hsts=0" }, { "source": "/salary/payslips", "destination": "/salary" }, { "source": "/:locale/salary/payslips", "destination": "/:locale/salary" }, { "source": "/salary/revisions", "destination": "/salary/salary-revision" }, { "source": "/:locale/salary/revisions", "destination": "/:locale/salary/salary-revision" }], "fallback": [] } };
var BuildId = "aWQ1z1ZMaFgPZl9v-uZ46";
var RoutesManifest = { "basePath": "", "rewrites": { "beforeFiles": [], "afterFiles": [{ "source": "/monitoring(/?)", "has": [{ "type": "query", "key": "o", "value": "(?<orgid>\\d*)" }, { "type": "query", "key": "p", "value": "(?<projectid>\\d*)" }, { "type": "query", "key": "r", "value": "(?<region>[a-z]{2})" }], "destination": "https://o:orgid.ingest.:region.sentry.io/api/:projectid/envelope/?hsts=0", "regex": "^/monitoring(/?)(?:/)?$" }, { "source": "/monitoring(/?)", "has": [{ "type": "query", "key": "o", "value": "(?<orgid>\\d*)" }, { "type": "query", "key": "p", "value": "(?<projectid>\\d*)" }], "destination": "https://o:orgid.ingest.sentry.io/api/:projectid/envelope/?hsts=0", "regex": "^/monitoring(/?)(?:/)?$" }, { "source": "/salary/payslips", "destination": "/salary", "regex": "^/salary/payslips(?:/)?$" }, { "source": "/:locale/salary/payslips", "destination": "/:locale/salary", "regex": "^(?:/([^/]+?))/salary/payslips(?:/)?$" }, { "source": "/salary/revisions", "destination": "/salary/salary-revision", "regex": "^/salary/revisions(?:/)?$" }, { "source": "/:locale/salary/revisions", "destination": "/:locale/salary/salary-revision", "regex": "^(?:/([^/]+?))/salary/revisions(?:/)?$" }], "fallback": [] }, "redirects": [{ "source": "/:path+/", "destination": "/:path+", "internal": true, "statusCode": 308, "regex": "^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))/$" }], "routes": { "static": [{ "page": "/_not-found", "regex": "^/_not\\-found(?:/)?$", "routeKeys": {}, "namedRegex": "^/_not\\-found(?:/)?$" }], "dynamic": [{ "page": "/[locale]", "regex": "^/([^/]+?)(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)(?:/)?$" }, { "page": "/[locale]/admin", "regex": "^/([^/]+?)/admin(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin(?:/)?$" }, { "page": "/[locale]/admin/account-settings/features", "regex": "^/([^/]+?)/admin/account\\-settings/features(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/account\\-settings/features(?:/)?$" }, { "page": "/[locale]/admin/account-settings/invoices", "regex": "^/([^/]+?)/admin/account\\-settings/invoices(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/account\\-settings/invoices(?:/)?$" }, { "page": "/[locale]/admin/account-settings/payments", "regex": "^/([^/]+?)/admin/account\\-settings/payments(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/account\\-settings/payments(?:/)?$" }, { "page": "/[locale]/admin/account-settings/plan", "regex": "^/([^/]+?)/admin/account\\-settings/plan(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/account\\-settings/plan(?:/)?$" }, { "page": "/[locale]/admin/account-settings/tickets", "regex": "^/([^/]+?)/admin/account\\-settings/tickets(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/account\\-settings/tickets(?:/)?$" }, { "page": "/[locale]/admin/attendance/daily-view", "regex": "^/([^/]+?)/admin/attendance/daily\\-view(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/attendance/daily\\-view(?:/)?$" }, { "page": "/[locale]/admin/attendance/exceptions", "regex": "^/([^/]+?)/admin/attendance/exceptions(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/attendance/exceptions(?:/)?$" }, { "page": "/[locale]/admin/attendance/processing", "regex": "^/([^/]+?)/admin/attendance/processing(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/attendance/processing(?:/)?$" }, { "page": "/[locale]/admin/attendance/regularization", "regex": "^/([^/]+?)/admin/attendance/regularization(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/attendance/regularization(?:/)?$" }, { "page": "/[locale]/admin/attendance/shifts", "regex": "^/([^/]+?)/admin/attendance/shifts(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/attendance/shifts(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/add-employee", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/add\\-employee(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/add\\-employee(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/bulk-document-upload", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/bulk\\-document\\-upload(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/bulk\\-document\\-upload(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/bulk-photo-upload", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/bulk\\-photo\\-upload(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/bulk\\-photo\\-upload(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/bulletin-board", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/bulletin\\-board(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/bulletin\\-board(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/contract-details", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/contract\\-details(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/contract\\-details(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/data-drive", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/data\\-drive(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/data\\-drive(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/excel-import", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/excel\\-import(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/excel\\-import(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/exit-monitor", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/exit\\-monitor(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/exit\\-monitor(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/identity-verification", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/identity\\-verification(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/identity\\-verification(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/mass-communication", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/mass\\-communication(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/mass\\-communication(?:/)?$" }, { "page": "/[locale]/admin/employee/admin-ops/offboarding", "regex": "^/([^/]+?)/admin/employee/admin\\-ops/offboarding(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/admin\\-ops/offboarding(?:/)?$" }, { "page": "/[locale]/admin/employee/information/bank-pf-esi", "regex": "^/([^/]+?)/admin/employee/information/bank\\-pf\\-esi(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/bank\\-pf\\-esi(?:/)?$" }, { "page": "/[locale]/admin/employee/information/card-details", "regex": "^/([^/]+?)/admin/employee/information/card\\-details(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/card\\-details(?:/)?$" }, { "page": "/[locale]/admin/employee/information/documents", "regex": "^/([^/]+?)/admin/employee/information/documents(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/documents(?:/)?$" }, { "page": "/[locale]/admin/employee/information/passport-visa", "regex": "^/([^/]+?)/admin/employee/information/passport\\-visa(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/passport\\-visa(?:/)?$" }, { "page": "/[locale]/admin/employee/information/position-history", "regex": "^/([^/]+?)/admin/employee/information/position\\-history(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/position\\-history(?:/)?$" }, { "page": "/[locale]/admin/employee/information/previous-employment", "regex": "^/([^/]+?)/admin/employee/information/previous\\-employment(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/previous\\-employment(?:/)?$" }, { "page": "/[locale]/admin/employee/information/profile", "regex": "^/([^/]+?)/admin/employee/information/profile(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/profile(?:/)?$" }, { "page": "/[locale]/admin/employee/information/registration", "regex": "^/([^/]+?)/admin/employee/information/registration(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/registration(?:/)?$" }, { "page": "/[locale]/admin/employee/information/separation", "regex": "^/([^/]+?)/admin/employee/information/separation(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/information/separation(?:/)?$" }, { "page": "/[locale]/admin/employee/main/analytics", "regex": "^/([^/]+?)/admin/employee/main/analytics(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/main/analytics(?:/)?$" }, { "page": "/[locale]/admin/employee/main/directory", "regex": "^/([^/]+?)/admin/employee/main/directory(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/main/directory(?:/)?$" }, { "page": "/[locale]/admin/employee/main/org-chart", "regex": "^/([^/]+?)/admin/employee/main/org\\-chart(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/main/org\\-chart(?:/)?$" }, { "page": "/[locale]/admin/employee/main/overview", "regex": "^/([^/]+?)/admin/employee/main/overview(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/main/overview(?:/)?$" }, { "page": "/[locale]/admin/employee/overview", "regex": "^/([^/]+?)/admin/employee/overview(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/overview(?:/)?$" }, { "page": "/[locale]/admin/employee/setup/company-policies", "regex": "^/([^/]+?)/admin/employee/setup/company\\-policies(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/setup/company\\-policies(?:/)?$" }, { "page": "/[locale]/admin/employee/setup/filters", "regex": "^/([^/]+?)/admin/employee/setup/filters(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/setup/filters(?:/)?$" }, { "page": "/[locale]/admin/employee/setup/segments", "regex": "^/([^/]+?)/admin/employee/setup/segments(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employee/setup/segments(?:/)?$" }, { "page": "/[locale]/admin/employees", "regex": "^/([^/]+?)/admin/employees(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/employees(?:/)?$" }, { "page": "/[locale]/admin/leave/employee-leave", "regex": "^/([^/]+?)/admin/leave/employee\\-leave(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/employee\\-leave(?:/)?$" }, { "page": "/[locale]/admin/leave/employee-week-days", "regex": "^/([^/]+?)/admin/leave/employee\\-week\\-days(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/employee\\-week\\-days(?:/)?$" }, { "page": "/[locale]/admin/leave/holiday-list", "regex": "^/([^/]+?)/admin/leave/holiday\\-list(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/holiday\\-list(?:/)?$" }, { "page": "/[locale]/admin/leave/leave-calendar", "regex": "^/([^/]+?)/admin/leave/leave\\-calendar(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/leave\\-calendar(?:/)?$" }, { "page": "/[locale]/admin/leave/leave-granter", "regex": "^/([^/]+?)/admin/leave/leave\\-granter(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/leave\\-granter(?:/)?$" }, { "page": "/[locale]/admin/leave/leave-recalculator", "regex": "^/([^/]+?)/admin/leave/leave\\-recalculator(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/leave\\-recalculator(?:/)?$" }, { "page": "/[locale]/admin/leave/leave-type-reviewer", "regex": "^/([^/]+?)/admin/leave/leave\\-type\\-reviewer(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/leave\\-type\\-reviewer(?:/)?$" }, { "page": "/[locale]/admin/leave/overview", "regex": "^/([^/]+?)/admin/leave/overview(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/overview(?:/)?$" }, { "page": "/[locale]/admin/leave/team-calendar", "regex": "^/([^/]+?)/admin/leave/team\\-calendar(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/team\\-calendar(?:/)?$" }, { "page": "/[locale]/admin/leave/weekend-override", "regex": "^/([^/]+?)/admin/leave/weekend\\-override(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/weekend\\-override(?:/)?$" }, { "page": "/[locale]/admin/leave/year-end-process", "regex": "^/([^/]+?)/admin/leave/year\\-end\\-process(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/leave/year\\-end\\-process(?:/)?$" }, { "page": "/[locale]/admin/loans", "regex": "^/([^/]+?)/admin/loans(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/loans(?:/)?$" }, { "page": "/[locale]/admin/payroll", "regex": "^/([^/]+?)/admin/payroll(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll(?:/)?$" }, { "page": "/[locale]/admin/payroll/differences", "regex": "^/([^/]+?)/admin/payroll/differences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/differences(?:/)?$" }, { "page": "/[locale]/admin/payroll/final-settlement", "regex": "^/([^/]+?)/admin/payroll/final\\-settlement(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/final\\-settlement(?:/)?$" }, { "page": "/[locale]/admin/payroll/governance", "regex": "^/([^/]+?)/admin/payroll/governance(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/governance(?:/)?$" }, { "page": "/[locale]/admin/payroll/information", "regex": "^/([^/]+?)/admin/payroll/information(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/information(?:/)?$" }, { "page": "/[locale]/admin/payroll/inputs", "regex": "^/([^/]+?)/admin/payroll/inputs(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/inputs(?:/)?$" }, { "page": "/[locale]/admin/payroll/inputs/validation", "regex": "^/([^/]+?)/admin/payroll/inputs/validation(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/inputs/validation(?:/)?$" }, { "page": "/[locale]/admin/payroll/loans", "regex": "^/([^/]+?)/admin/payroll/loans(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/loans(?:/)?$" }, { "page": "/[locale]/admin/payroll/process", "regex": "^/([^/]+?)/admin/payroll/process(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/process(?:/)?$" }, { "page": "/[locale]/admin/payroll/published-info", "regex": "^/([^/]+?)/admin/payroll/published\\-info(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/published\\-info(?:/)?$" }, { "page": "/[locale]/admin/payroll/reimbursements", "regex": "^/([^/]+?)/admin/payroll/reimbursements(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/payroll/reimbursements(?:/)?$" }, { "page": "/[locale]/admin/reports", "regex": "^/([^/]+?)/admin/reports(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/reports(?:/)?$" }, { "page": "/[locale]/admin/reports/analytics", "regex": "^/([^/]+?)/admin/reports/analytics(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/reports/analytics(?:/)?$" }, { "page": "/[locale]/admin/reports/querybuilder", "regex": "^/([^/]+?)/admin/reports/querybuilder(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/reports/querybuilder(?:/)?$" }, { "page": "/[locale]/admin/reports/recent", "regex": "^/([^/]+?)/admin/reports/recent(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/reports/recent(?:/)?$" }, { "page": "/[locale]/admin/settings", "regex": "^/([^/]+?)/admin/settings(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings(?:/)?$" }, { "page": "/[locale]/admin/settings/account", "regex": "^/([^/]+?)/admin/settings/account(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/account(?:/)?$" }, { "page": "/[locale]/admin/settings/backroom", "regex": "^/([^/]+?)/admin/settings/backroom(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/backroom(?:/)?$" }, { "page": "/[locale]/admin/settings/company", "regex": "^/([^/]+?)/admin/settings/company(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/company(?:/)?$" }, { "page": "/[locale]/admin/settings/lov", "regex": "^/([^/]+?)/admin/settings/lov(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/lov(?:/)?$" }, { "page": "/[locale]/admin/settings/positions", "regex": "^/([^/]+?)/admin/settings/positions(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/positions(?:/)?$" }, { "page": "/[locale]/admin/settings/profile", "regex": "^/([^/]+?)/admin/settings/profile(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/profile(?:/)?$" }, { "page": "/[locale]/admin/settings/roles", "regex": "^/([^/]+?)/admin/settings/roles(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/roles(?:/)?$" }, { "page": "/[locale]/admin/settings/system", "regex": "^/([^/]+?)/admin/settings/system(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/system(?:/)?$" }, { "page": "/[locale]/admin/settings/users", "regex": "^/([^/]+?)/admin/settings/users(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/settings/users(?:/)?$" }, { "page": "/[locale]/admin/system-settings", "regex": "^/([^/]+?)/admin/system\\-settings(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee", "regex": "^/([^/]+?)/admin/system\\-settings/employee(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/asset-group-settings", "regex": "^/([^/]+?)/admin/system\\-settings/employee/asset\\-group\\-settings(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/asset\\-group\\-settings(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/dirconfig", "regex": "^/([^/]+?)/admin/system\\-settings/employee/dirconfig(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/dirconfig(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/emp-no-series", "regex": "^/([^/]+?)/admin/system\\-settings/employee/emp\\-no\\-series(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/emp\\-no\\-series(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/leaving-reason", "regex": "^/([^/]+?)/admin/system\\-settings/employee/leaving\\-reason(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/leaving\\-reason(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/positions", "regex": "^/([^/]+?)/admin/system\\-settings/employee/positions(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/positions(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/preferences", "regex": "^/([^/]+?)/admin/system\\-settings/employee/preferences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/preferences(?:/)?$" }, { "page": "/[locale]/admin/system-settings/employee/transitiongroup", "regex": "^/([^/]+?)/admin/system\\-settings/employee/transitiongroup(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/employee/transitiongroup(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/bank-branch", "regex": "^/([^/]+?)/admin/system\\-settings/general/bank\\-branch(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/bank\\-branch(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/company-bank", "regex": "^/([^/]+?)/admin/system\\-settings/general/company\\-bank(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/company\\-bank(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/company-info", "regex": "^/([^/]+?)/admin/system\\-settings/general/company\\-info(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/company\\-info(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/lov", "regex": "^/([^/]+?)/admin/system\\-settings/general/lov(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/lov(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/preferences", "regex": "^/([^/]+?)/admin/system\\-settings/general/preferences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/preferences(?:/)?$" }, { "page": "/[locale]/admin/system-settings/general/state", "regex": "^/([^/]+?)/admin/system\\-settings/general/state(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/general/state(?:/)?$" }, { "page": "/[locale]/admin/system-settings/income-tax/preferences", "regex": "^/([^/]+?)/admin/system\\-settings/income\\-tax/preferences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/income\\-tax/preferences(?:/)?$" }, { "page": "/[locale]/admin/system-settings/integrations", "regex": "^/([^/]+?)/admin/system\\-settings/integrations(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/integrations(?:/)?$" }, { "page": "/[locale]/admin/system-settings/leave/preferences", "regex": "^/([^/]+?)/admin/system\\-settings/leave/preferences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/leave/preferences(?:/)?$" }, { "page": "/[locale]/admin/system-settings/payroll/preferences", "regex": "^/([^/]+?)/admin/system\\-settings/payroll/preferences(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/system\\-settings/payroll/preferences(?:/)?$" }, { "page": "/[locale]/admin/user-administration/linked-employees", "regex": "^/([^/]+?)/admin/user\\-administration/linked\\-employees(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/user\\-administration/linked\\-employees(?:/)?$" }, { "page": "/[locale]/admin/user-administration/roles", "regex": "^/([^/]+?)/admin/user\\-administration/roles(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/user\\-administration/roles(?:/)?$" }, { "page": "/[locale]/admin/user-administration/users", "regex": "^/([^/]+?)/admin/user\\-administration/users(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/user\\-administration/users(?:/)?$" }, { "page": "/[locale]/admin/workflow/confirmation", "regex": "^/([^/]+?)/admin/workflow/confirmation(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/confirmation(?:/)?$" }, { "page": "/[locale]/admin/workflow/employee-onboarding", "regex": "^/([^/]+?)/admin/workflow/employee\\-onboarding(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/employee\\-onboarding(?:/)?$" }, { "page": "/[locale]/admin/workflow/help-desk", "regex": "^/([^/]+?)/admin/workflow/help\\-desk(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/help\\-desk(?:/)?$" }, { "page": "/[locale]/admin/workflow/leave", "regex": "^/([^/]+?)/admin/workflow/leave(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/leave(?:/)?$" }, { "page": "/[locale]/admin/workflow/leave-cancel", "regex": "^/([^/]+?)/admin/workflow/leave\\-cancel(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/leave\\-cancel(?:/)?$" }, { "page": "/[locale]/admin/workflow/leave-comp-off", "regex": "^/([^/]+?)/admin/workflow/leave\\-comp\\-off(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/leave\\-comp\\-off(?:/)?$" }, { "page": "/[locale]/admin/workflow/resignation", "regex": "^/([^/]+?)/admin/workflow/resignation(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/resignation(?:/)?$" }, { "page": "/[locale]/admin/workflow/rh-leave", "regex": "^/([^/]+?)/admin/workflow/rh\\-leave(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/rh\\-leave(?:/)?$" }, { "page": "/[locale]/admin/workflow/setup/delegates", "regex": "^/([^/]+?)/admin/workflow/setup/delegates(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/setup/delegates(?:/)?$" }, { "page": "/[locale]/admin/workflow/setup/levels", "regex": "^/([^/]+?)/admin/workflow/setup/levels(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/setup/levels(?:/)?$" }, { "page": "/[locale]/admin/workflow/setup/reviewer-types", "regex": "^/([^/]+?)/admin/workflow/setup/reviewer\\-types(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/admin/workflow/setup/reviewer\\-types(?:/)?$" }, { "page": "/[locale]/attendance", "regex": "^/([^/]+?)/attendance(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/attendance(?:/)?$" }, { "page": "/[locale]/compliance", "regex": "^/([^/]+?)/compliance(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/compliance(?:/)?$" }, { "page": "/[locale]/delegates", "regex": "^/([^/]+?)/delegates(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/delegates(?:/)?$" }, { "page": "/[locale]/documents", "regex": "^/([^/]+?)/documents(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents(?:/)?$" }, { "page": "/[locale]/documents/list/documents", "regex": "^/([^/]+?)/documents/list/documents(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents/list/documents(?:/)?$" }, { "page": "/[locale]/documents/list/form16", "regex": "^/([^/]+?)/documents/list/form16(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents/list/form16(?:/)?$" }, { "page": "/[locale]/documents/list/forms", "regex": "^/([^/]+?)/documents/list/forms(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents/list/forms(?:/)?$" }, { "page": "/[locale]/documents/list/payslips", "regex": "^/([^/]+?)/documents/list/payslips(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents/list/payslips(?:/)?$" }, { "page": "/[locale]/documents/list/policies", "regex": "^/([^/]+?)/documents/list/policies(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/documents/list/policies(?:/)?$" }, { "page": "/[locale]/employees", "regex": "^/([^/]+?)/employees(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/employees(?:/)?$" }, { "page": "/[locale]/engage", "regex": "^/([^/]+?)/engage(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/engage(?:/)?$" }, { "page": "/[locale]/files", "regex": "^/([^/]+?)/files(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/files(?:/)?$" }, { "page": "/[locale]/helpdesk", "regex": "^/([^/]+?)/helpdesk(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/helpdesk(?:/)?$" }, { "page": "/[locale]/jobs", "regex": "^/([^/]+?)/jobs(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/jobs(?:/)?$" }, { "page": "/[locale]/leave", "regex": "^/([^/]+?)/leave(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave(?:/)?$" }, { "page": "/[locale]/leave/apply", "regex": "^/([^/]+?)/leave/apply(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/apply(?:/)?$" }, { "page": "/[locale]/leave/balances", "regex": "^/([^/]+?)/leave/balances(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/balances(?:/)?$" }, { "page": "/[locale]/leave/calendar", "regex": "^/([^/]+?)/leave/calendar(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/calendar(?:/)?$" }, { "page": "/[locale]/leave/holiday-calendar", "regex": "^/([^/]+?)/leave/holiday\\-calendar(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/holiday\\-calendar(?:/)?$" }, { "page": "/[locale]/leave/leave-balance", "regex": "^/([^/]+?)/leave/leave\\-balance(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/leave\\-balance(?:/)?$" }, { "page": "/[locale]/leave/leave-calendar", "regex": "^/([^/]+?)/leave/leave\\-calendar(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/leave/leave\\-calendar(?:/)?$" }, { "page": "/[locale]/login", "regex": "^/([^/]+?)/login(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/login(?:/)?$" }, { "page": "/[locale]/my-portal", "regex": "^/([^/]+?)/my\\-portal(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/my\\-portal(?:/)?$" }, { "page": "/[locale]/onboarding", "regex": "^/([^/]+?)/onboarding(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/onboarding(?:/)?$" }, { "page": "/[locale]/payroll", "regex": "^/([^/]+?)/payroll(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/payroll(?:/)?$" }, { "page": "/[locale]/people", "regex": "^/([^/]+?)/people(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/people(?:/)?$" }, { "page": "/[locale]/platform", "regex": "^/([^/]+?)/platform(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/platform(?:/)?$" }, { "page": "/[locale]/reports", "regex": "^/([^/]+?)/reports(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/reports(?:/)?$" }, { "page": "/[locale]/reports/payroll-history", "regex": "^/([^/]+?)/reports/payroll\\-history(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/reports/payroll\\-history(?:/)?$" }, { "page": "/[locale]/salaries", "regex": "^/([^/]+?)/salaries(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salaries(?:/)?$" }, { "page": "/[locale]/salary", "regex": "^/([^/]+?)/salary(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary(?:/)?$" }, { "page": "/[locale]/salary/final-settlement", "regex": "^/([^/]+?)/salary/final\\-settlement(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/final\\-settlement(?:/)?$" }, { "page": "/[locale]/salary/it-declaration", "regex": "^/([^/]+?)/salary/it\\-declaration(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/it\\-declaration(?:/)?$" }, { "page": "/[locale]/salary/it-statement", "regex": "^/([^/]+?)/salary/it\\-statement(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/it\\-statement(?:/)?$" }, { "page": "/[locale]/salary/loans-and-advances", "regex": "^/([^/]+?)/salary/loans\\-and\\-advances(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/loans\\-and\\-advances(?:/)?$" }, { "page": "/[locale]/salary/payslip", "regex": "^/([^/]+?)/salary/payslip(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/payslip(?:/)?$" }, { "page": "/[locale]/salary/proof-of-investment", "regex": "^/([^/]+?)/salary/proof\\-of\\-investment(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/proof\\-of\\-investment(?:/)?$" }, { "page": "/[locale]/salary/reimbursement", "regex": "^/([^/]+?)/salary/reimbursement(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/reimbursement(?:/)?$" }, { "page": "/[locale]/salary/salary-revision", "regex": "^/([^/]+?)/salary/salary\\-revision(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/salary\\-revision(?:/)?$" }, { "page": "/[locale]/salary/ytd-reports", "regex": "^/([^/]+?)/salary/ytd\\-reports(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/salary/ytd\\-reports(?:/)?$" }, { "page": "/[locale]/settings", "regex": "^/([^/]+?)/settings(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/settings(?:/)?$" }, { "page": "/[locale]/settings/billing", "regex": "^/([^/]+?)/settings/billing(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/settings/billing(?:/)?$" }, { "page": "/[locale]/todo", "regex": "^/([^/]+?)/todo(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/todo(?:/)?$" }, { "page": "/[locale]/todo/review", "regex": "^/([^/]+?)/todo/review(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/todo/review(?:/)?$" }, { "page": "/[locale]/worklife", "regex": "^/([^/]+?)/worklife(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/worklife(?:/)?$" }, { "page": "/[locale]/worklife/feedback", "regex": "^/([^/]+?)/worklife/feedback(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/worklife/feedback(?:/)?$" }, { "page": "/[locale]/worklife/feedback/[tab]", "regex": "^/([^/]+?)/worklife/feedback/([^/]+?)(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale", "nxtPtab": "nxtPtab" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/worklife/feedback/(?<nxtPtab>[^/]+?)(?:/)?$" }, { "page": "/[locale]/worklife/kudos", "regex": "^/([^/]+?)/worklife/kudos(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/worklife/kudos(?:/)?$" }, { "page": "/[locale]/worklife/kudos/[tab]", "regex": "^/([^/]+?)/worklife/kudos/([^/]+?)(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale", "nxtPtab": "nxtPtab" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/worklife/kudos/(?<nxtPtab>[^/]+?)(?:/)?$" }, { "page": "/[locale]/[...rest]", "regex": "^/([^/]+?)/(.+?)(?:/)?$", "routeKeys": { "nxtPlocale": "nxtPlocale", "nxtPrest": "nxtPrest" }, "namedRegex": "^/(?<nxtPlocale>[^/]+?)/(?<nxtPrest>.+?)(?:/)?$" }], "data": { "static": [], "dynamic": [] } }, "locales": [] };
var ConfigHeaders = [{ "source": "/:path*", "headers": [{ "key": "X-Content-Type-Options", "value": "nosniff" }, { "key": "X-Frame-Options", "value": "SAMEORIGIN" }, { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }, { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }], "regex": "^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?(?:/)?$" }];
var PrerenderManifest = { "version": 4, "routes": {}, "dynamicRoutes": {}, "notFoundRoutes": [], "preview": { "previewModeId": "cacf9a6cbd85aa4262564e20d90c1883", "previewModeSigningKey": "7e328f32690dd5c4b808efe82a62759964b535a9024aa0dabadbd5b1a26ab45c", "previewModeEncryptionKey": "9f786f2f592b0f198b20fb3151f4875d4b107e1dc61f8f9c368d30f63f792d39" } };
var MiddlewareManifest = { "version": 3, "middleware": { "/": { "files": ["server/edge-instrumentation.js", "prerender-manifest.js", "server/edge-runtime-webpack.js", "server/src/middleware.js"], "name": "src/middleware", "page": "/", "matchers": [{ "regexp": "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/static|api|_next\\/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*))(.json)?[\\/#\\?]?$", "originalSource": "/((?!_next/static|api|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)" }, { "regexp": "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!.*\\..*|_next).*))(.json)?[\\/#\\?]?$", "originalSource": "/((?!.*\\..*|_next).*)" }, { "regexp": "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/(\\/?index|\\/?index\\.json))?[\\/#\\?]?$", "originalSource": "/" }, { "regexp": "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/(api|trpc))(.*)(.json)?[\\/#\\?]?$", "originalSource": "/(api|trpc)(.*)" }], "wasm": [], "assets": [], "environments": { "previewModeId": "cacf9a6cbd85aa4262564e20d90c1883", "previewModeSigningKey": "7e328f32690dd5c4b808efe82a62759964b535a9024aa0dabadbd5b1a26ab45c", "previewModeEncryptionKey": "9f786f2f592b0f198b20fb3151f4875d4b107e1dc61f8f9c368d30f63f792d39" } } }, "functions": {}, "sortedMiddleware": ["/"] };
var AppPathRoutesManifest = { "/_not-found/page": "/_not-found", "/api/ai-payroll-assistant/route": "/api/ai-payroll-assistant", "/[locale]/[...rest]/page": "/[locale]/[...rest]", "/[locale]/(admin)/admin/attendance/daily-view/page": "/[locale]/admin/attendance/daily-view", "/[locale]/(admin)/admin/attendance/exceptions/page": "/[locale]/admin/attendance/exceptions", "/[locale]/(admin)/admin/attendance/shifts/page": "/[locale]/admin/attendance/shifts", "/[locale]/(admin)/admin/employee/admin-ops/bulk-photo-upload/page": "/[locale]/admin/employee/admin-ops/bulk-photo-upload", "/[locale]/(admin)/admin/attendance/regularization/page": "/[locale]/admin/attendance/regularization", "/[locale]/(admin)/admin/attendance/processing/page": "/[locale]/admin/attendance/processing", "/[locale]/(admin)/admin/employee/admin-ops/bulletin-board/page": "/[locale]/admin/employee/admin-ops/bulletin-board", "/[locale]/(admin)/admin/employee/admin-ops/data-drive/page": "/[locale]/admin/employee/admin-ops/data-drive", "/[locale]/(admin)/admin/employee/admin-ops/add-employee/page": "/[locale]/admin/employee/admin-ops/add-employee", "/[locale]/(admin)/admin/employee/admin-ops/excel-import/page": "/[locale]/admin/employee/admin-ops/excel-import", "/[locale]/(admin)/admin/employee/admin-ops/identity-verification/page": "/[locale]/admin/employee/admin-ops/identity-verification", "/[locale]/(admin)/admin/employee/admin-ops/exit-monitor/page": "/[locale]/admin/employee/admin-ops/exit-monitor", "/[locale]/(admin)/admin/employee/admin-ops/mass-communication/page": "/[locale]/admin/employee/admin-ops/mass-communication", "/[locale]/(admin)/admin/employee/admin-ops/contract-details/page": "/[locale]/admin/employee/admin-ops/contract-details", "/[locale]/(admin)/admin/employee/information/card-details/page": "/[locale]/admin/employee/information/card-details", "/[locale]/(admin)/admin/employee/information/passport-visa/page": "/[locale]/admin/employee/information/passport-visa", "/[locale]/(admin)/admin/employee/admin-ops/bulk-document-upload/page": "/[locale]/admin/employee/admin-ops/bulk-document-upload", "/[locale]/(admin)/admin/employee/information/documents/page": "/[locale]/admin/employee/information/documents", "/[locale]/(admin)/admin/employee/information/position-history/page": "/[locale]/admin/employee/information/position-history", "/[locale]/(admin)/admin/employee/information/bank-pf-esi/page": "/[locale]/admin/employee/information/bank-pf-esi", "/[locale]/(admin)/admin/employee/information/registration/page": "/[locale]/admin/employee/information/registration", "/[locale]/(admin)/admin/employee/information/previous-employment/page": "/[locale]/admin/employee/information/previous-employment", "/[locale]/(admin)/admin/employee/information/profile/page": "/[locale]/admin/employee/information/profile", "/[locale]/(admin)/admin/employee/information/separation/page": "/[locale]/admin/employee/information/separation", "/[locale]/(admin)/admin/employee/admin-ops/offboarding/page": "/[locale]/admin/employee/admin-ops/offboarding", "/[locale]/(admin)/admin/employee/setup/company-policies/page": "/[locale]/admin/employee/setup/company-policies", "/[locale]/(admin)/admin/employee/main/analytics/page": "/[locale]/admin/employee/main/analytics", "/[locale]/(admin)/admin/employee/setup/filters/page": "/[locale]/admin/employee/setup/filters", "/[locale]/(admin)/admin/employee/setup/segments/page": "/[locale]/admin/employee/setup/segments", "/[locale]/(admin)/admin/employee/main/directory/page": "/[locale]/admin/employee/main/directory", "/[locale]/(admin)/admin/employee/overview/page": "/[locale]/admin/employee/overview", "/[locale]/(admin)/admin/employee/main/overview/page": "/[locale]/admin/employee/main/overview", "/[locale]/(admin)/admin/employees/page": "/[locale]/admin/employees", "/[locale]/(admin)/admin/employee/main/org-chart/page": "/[locale]/admin/employee/main/org-chart", "/[locale]/(admin)/admin/leave/leave-calendar/page": "/[locale]/admin/leave/leave-calendar", "/[locale]/(admin)/admin/leave/leave-recalculator/page": "/[locale]/admin/leave/leave-recalculator", "/[locale]/(admin)/admin/leave/employee-leave/page": "/[locale]/admin/leave/employee-leave", "/[locale]/(admin)/admin/leave/leave-type-reviewer/page": "/[locale]/admin/leave/leave-type-reviewer", "/[locale]/(admin)/admin/leave/holiday-list/page": "/[locale]/admin/leave/holiday-list", "/[locale]/(admin)/admin/leave/weekend-override/page": "/[locale]/admin/leave/weekend-override", "/[locale]/(admin)/admin/leave/overview/page": "/[locale]/admin/leave/overview", "/[locale]/(admin)/admin/leave/year-end-process/page": "/[locale]/admin/leave/year-end-process", "/[locale]/(admin)/admin/loans/page": "/[locale]/admin/loans", "/[locale]/(admin)/admin/leave/leave-granter/page": "/[locale]/admin/leave/leave-granter", "/[locale]/(admin)/admin/leave/employee-week-days/page": "/[locale]/admin/leave/employee-week-days", "/[locale]/(admin)/admin/payroll/differences/page": "/[locale]/admin/payroll/differences", "/[locale]/(admin)/admin/page": "/[locale]/admin", "/[locale]/(admin)/admin/payroll/governance/page": "/[locale]/admin/payroll/governance", "/[locale]/(admin)/admin/leave/team-calendar/page": "/[locale]/admin/leave/team-calendar", "/[locale]/(admin)/admin/payroll/inputs/page": "/[locale]/admin/payroll/inputs", "/[locale]/(admin)/admin/payroll/information/page": "/[locale]/admin/payroll/information", "/[locale]/(admin)/admin/payroll/final-settlement/page": "/[locale]/admin/payroll/final-settlement", "/[locale]/(admin)/admin/payroll/loans/page": "/[locale]/admin/payroll/loans", "/[locale]/(admin)/admin/payroll/published-info/page": "/[locale]/admin/payroll/published-info", "/[locale]/(admin)/admin/reports/page": "/[locale]/admin/reports", "/[locale]/(admin)/admin/payroll/inputs/validation/page": "/[locale]/admin/payroll/inputs/validation", "/[locale]/(admin)/admin/payroll/reimbursements/page": "/[locale]/admin/payroll/reimbursements", "/[locale]/(admin)/admin/payroll/process/page": "/[locale]/admin/payroll/process", "/[locale]/(admin)/admin/reports/analytics/page": "/[locale]/admin/reports/analytics", "/[locale]/(admin)/admin/settings/backroom/page": "/[locale]/admin/settings/backroom", "/[locale]/(admin)/admin/settings/account/page": "/[locale]/admin/settings/account", "/[locale]/(admin)/admin/reports/querybuilder/page": "/[locale]/admin/reports/querybuilder", "/[locale]/(admin)/admin/settings/lov/page": "/[locale]/admin/settings/lov", "/[locale]/(admin)/admin/settings/page": "/[locale]/admin/settings", "/[locale]/(admin)/admin/settings/company/page": "/[locale]/admin/settings/company", "/[locale]/(admin)/admin/reports/recent/page": "/[locale]/admin/reports/recent", "/[locale]/(admin)/admin/settings/system/page": "/[locale]/admin/settings/system", "/[locale]/(admin)/admin/settings/positions/page": "/[locale]/admin/settings/positions", "/[locale]/(admin)/admin/settings/users/page": "/[locale]/admin/settings/users", "/[locale]/(admin)/admin/settings/profile/page": "/[locale]/admin/settings/profile", "/[locale]/(admin)/admin/settings/roles/page": "/[locale]/admin/settings/roles", "/[locale]/(admin)/admin/workflow/leave-comp-off/page": "/[locale]/admin/workflow/leave-comp-off", "/[locale]/(admin)/admin/workflow/confirmation/page": "/[locale]/admin/workflow/confirmation", "/[locale]/(admin)/admin/workflow/help-desk/page": "/[locale]/admin/workflow/help-desk", "/[locale]/(admin)/admin/workflow/leave-cancel/page": "/[locale]/admin/workflow/leave-cancel", "/[locale]/(admin)/admin/payroll/page": "/[locale]/admin/payroll", "/[locale]/(admin)/admin/workflow/setup/delegates/page": "/[locale]/admin/workflow/setup/delegates", "/[locale]/(admin)/admin/workflow/setup/levels/page": "/[locale]/admin/workflow/setup/levels", "/[locale]/(admin)/admin/workflow/setup/reviewer-types/page": "/[locale]/admin/workflow/setup/reviewer-types", "/[locale]/(admin)/admin/workflow/leave/page": "/[locale]/admin/workflow/leave", "/[locale]/(dashboard)/attendance/page": "/[locale]/attendance", "/[locale]/(dashboard)/documents/list/forms/page": "/[locale]/documents/list/forms", "/[locale]/(admin)/admin/workflow/employee-onboarding/page": "/[locale]/admin/workflow/employee-onboarding", "/[locale]/(dashboard)/delegates/page": "/[locale]/delegates", "/[locale]/(dashboard)/documents/list/policies/page": "/[locale]/documents/list/policies", "/[locale]/(admin)/admin/workflow/rh-leave/page": "/[locale]/admin/workflow/rh-leave", "/[locale]/(admin)/admin/workflow/resignation/page": "/[locale]/admin/workflow/resignation", "/[locale]/(dashboard)/documents/page": "/[locale]/documents", "/[locale]/(dashboard)/compliance/page": "/[locale]/compliance", "/[locale]/(dashboard)/engage/page": "/[locale]/engage", "/[locale]/(dashboard)/helpdesk/page": "/[locale]/helpdesk", "/[locale]/(dashboard)/jobs/page": "/[locale]/jobs", "/[locale]/(dashboard)/documents/list/documents/page": "/[locale]/documents/list/documents", "/[locale]/(dashboard)/files/page": "/[locale]/files", "/[locale]/(dashboard)/leave/balances/page": "/[locale]/leave/balances", "/[locale]/(dashboard)/leave/leave-calendar/page": "/[locale]/leave/leave-calendar", "/[locale]/(dashboard)/documents/list/form16/page": "/[locale]/documents/list/form16", "/[locale]/(dashboard)/leave/calendar/page": "/[locale]/leave/calendar", "/[locale]/(dashboard)/leave/page": "/[locale]/leave", "/[locale]/(dashboard)/leave/holiday-calendar/page": "/[locale]/leave/holiday-calendar", "/[locale]/(dashboard)/leave/leave-balance/page": "/[locale]/leave/leave-balance", "/[locale]/(dashboard)/platform/page": "/[locale]/platform", "/[locale]/(dashboard)/my-portal/page": "/[locale]/my-portal", "/[locale]/(dashboard)/leave/apply/page": "/[locale]/leave/apply", "/[locale]/(dashboard)/page": "/[locale]", "/[locale]/(dashboard)/reports/page": "/[locale]/reports", "/[locale]/(dashboard)/salaries/page": "/[locale]/salaries", "/[locale]/(dashboard)/payroll/page": "/[locale]/payroll", "/[locale]/(dashboard)/salary/it-statement/page": "/[locale]/salary/it-statement", "/[locale]/(dashboard)/documents/list/payslips/page": "/[locale]/documents/list/payslips", "/[locale]/(dashboard)/reports/payroll-history/page": "/[locale]/reports/payroll-history", "/[locale]/(dashboard)/salary/loans-and-advances/page": "/[locale]/salary/loans-and-advances", "/[locale]/(dashboard)/salary/payslip/page": "/[locale]/salary/payslip", "/[locale]/(dashboard)/salary/final-settlement/page": "/[locale]/salary/final-settlement", "/[locale]/(dashboard)/salary/proof-of-investment/page": "/[locale]/salary/proof-of-investment", "/[locale]/(dashboard)/salary/it-declaration/page": "/[locale]/salary/it-declaration", "/[locale]/(dashboard)/employees/page": "/[locale]/employees", "/[locale]/(dashboard)/salary/salary-revision/page": "/[locale]/salary/salary-revision", "/[locale]/(dashboard)/salary/ytd-reports/page": "/[locale]/salary/ytd-reports", "/[locale]/(dashboard)/todo/review/page": "/[locale]/todo/review", "/[locale]/(dashboard)/worklife/kudos/[tab]/page": "/[locale]/worklife/kudos/[tab]", "/[locale]/(dashboard)/todo/page": "/[locale]/todo", "/[locale]/(dashboard)/worklife/feedback/[tab]/page": "/[locale]/worklife/feedback/[tab]", "/[locale]/(dashboard)/worklife/kudos/page": "/[locale]/worklife/kudos", "/[locale]/(dashboard)/worklife/page": "/[locale]/worklife", "/[locale]/(dashboard)/salary/reimbursement/page": "/[locale]/salary/reimbursement", "/[locale]/(dashboard)/salary/page": "/[locale]/salary", "/[locale]/onboarding/page": "/[locale]/onboarding", "/[locale]/(dashboard)/people/page": "/[locale]/people", "/[locale]/(dashboard)/worklife/feedback/page": "/[locale]/worklife/feedback", "/[locale]/(public)/login/page": "/[locale]/login", "/[locale]/(admin)/admin/account-settings/payments/page": "/[locale]/admin/account-settings/payments", "/[locale]/(admin)/admin/account-settings/plan/page": "/[locale]/admin/account-settings/plan", "/[locale]/(admin)/admin/account-settings/invoices/page": "/[locale]/admin/account-settings/invoices", "/[locale]/(admin)/admin/account-settings/tickets/page": "/[locale]/admin/account-settings/tickets", "/[locale]/(admin)/admin/account-settings/features/page": "/[locale]/admin/account-settings/features", "/[locale]/(admin)/admin/system-settings/employee/preferences/page": "/[locale]/admin/system-settings/employee/preferences", "/[locale]/(admin)/admin/system-settings/employee/transitiongroup/page": "/[locale]/admin/system-settings/employee/transitiongroup", "/[locale]/(admin)/admin/system-settings/employee/positions/page": "/[locale]/admin/system-settings/employee/positions", "/[locale]/(admin)/admin/system-settings/employee/emp-no-series/page": "/[locale]/admin/system-settings/employee/emp-no-series", "/[locale]/(admin)/admin/system-settings/employee/asset-group-settings/page": "/[locale]/admin/system-settings/employee/asset-group-settings", "/[locale]/(admin)/admin/system-settings/employee/leaving-reason/page": "/[locale]/admin/system-settings/employee/leaving-reason", "/[locale]/(admin)/admin/system-settings/general/company-bank/page": "/[locale]/admin/system-settings/general/company-bank", "/[locale]/(admin)/admin/system-settings/general/lov/page": "/[locale]/admin/system-settings/general/lov", "/[locale]/(admin)/admin/system-settings/general/preferences/page": "/[locale]/admin/system-settings/general/preferences", "/[locale]/(admin)/admin/system-settings/employee/dirconfig/page": "/[locale]/admin/system-settings/employee/dirconfig", "/[locale]/(admin)/admin/system-settings/income-tax/preferences/page": "/[locale]/admin/system-settings/income-tax/preferences", "/[locale]/(admin)/admin/system-settings/general/state/page": "/[locale]/admin/system-settings/general/state", "/[locale]/(admin)/admin/system-settings/employee/page": "/[locale]/admin/system-settings/employee", "/[locale]/(admin)/admin/system-settings/general/company-info/page": "/[locale]/admin/system-settings/general/company-info", "/[locale]/(admin)/admin/system-settings/general/bank-branch/page": "/[locale]/admin/system-settings/general/bank-branch", "/[locale]/(admin)/admin/system-settings/integrations/page": "/[locale]/admin/system-settings/integrations", "/[locale]/(admin)/admin/system-settings/leave/preferences/page": "/[locale]/admin/system-settings/leave/preferences", "/[locale]/(admin)/admin/system-settings/payroll/preferences/page": "/[locale]/admin/system-settings/payroll/preferences", "/[locale]/(admin)/admin/system-settings/page": "/[locale]/admin/system-settings", "/[locale]/(admin)/admin/user-administration/users/page": "/[locale]/admin/user-administration/users", "/[locale]/(admin)/admin/user-administration/linked-employees/page": "/[locale]/admin/user-administration/linked-employees", "/[locale]/(dashboard)/settings/billing/page": "/[locale]/settings/billing", "/[locale]/(admin)/admin/user-administration/roles/page": "/[locale]/admin/user-administration/roles", "/[locale]/(dashboard)/settings/page": "/[locale]/settings" };
var FunctionsConfigManifest = { "version": 1, "functions": { "/api/ai-payroll-assistant": {}, "/[locale]/login": {} } };
process.env.NEXT_BUILD_ID = BuildId;

// ../../node_modules/@opennextjs/aws/dist/http/openNextResponse.js
init_logger();
init_util();
import { Transform } from "node:stream";

// ../../node_modules/@opennextjs/aws/dist/core/routing/util.js
init_util();
init_logger();

// ../../node_modules/@opennextjs/aws/dist/core/routing/i18n/index.js
init_logger();

// ../../node_modules/@opennextjs/aws/dist/core/routing/i18n/accept-header.js
function parse(raw, preferences, options) {
  const lowers = /* @__PURE__ */ new Map();
  const header = raw.replace(/[ \t]/g, "");
  if (preferences) {
    let pos = 0;
    for (const preference of preferences) {
      const lower = preference.toLowerCase();
      lowers.set(lower, { orig: preference, pos: pos++ });
      if (options.prefixMatch) {
        const parts2 = lower.split("-");
        while (parts2.pop(), parts2.length > 0) {
          const joined = parts2.join("-");
          if (!lowers.has(joined)) {
            lowers.set(joined, { orig: preference, pos: pos++ });
          }
        }
      }
    }
  }
  const parts = header.split(",");
  const selections = [];
  const map = /* @__PURE__ */ new Set();
  for (let i = 0; i < parts.length; ++i) {
    const part = parts[i];
    if (!part) {
      continue;
    }
    const params = part.split(";");
    if (params.length > 2) {
      throw new Error(`Invalid ${options.type} header`);
    }
    const token = params[0].toLowerCase();
    if (!token) {
      throw new Error(`Invalid ${options.type} header`);
    }
    const selection = { token, pos: i, q: 1 };
    if (preferences && lowers.has(token)) {
      selection.pref = lowers.get(token).pos;
    }
    map.add(selection.token);
    if (params.length === 2) {
      const q = params[1];
      const [key, value] = q.split("=");
      if (!value || key !== "q" && key !== "Q") {
        throw new Error(`Invalid ${options.type} header`);
      }
      const score = Number.parseFloat(value);
      if (score === 0) {
        continue;
      }
      if (Number.isFinite(score) && score <= 1 && score >= 1e-3) {
        selection.q = score;
      }
    }
    selections.push(selection);
  }
  selections.sort((a, b) => {
    if (b.q !== a.q) {
      return b.q - a.q;
    }
    if (b.pref !== a.pref) {
      if (a.pref === void 0) {
        return 1;
      }
      if (b.pref === void 0) {
        return -1;
      }
      return a.pref - b.pref;
    }
    return a.pos - b.pos;
  });
  const values = selections.map((selection) => selection.token);
  if (!preferences || !preferences.length) {
    return values;
  }
  const preferred = [];
  for (const selection of values) {
    if (selection === "*") {
      for (const [preference, value] of lowers) {
        if (!map.has(preference)) {
          preferred.push(value.orig);
        }
      }
    } else {
      const lower = selection.toLowerCase();
      if (lowers.has(lower)) {
        preferred.push(lowers.get(lower).orig);
      }
    }
  }
  return preferred;
}
function acceptLanguage(header = "", preferences) {
  return parse(header, preferences, {
    type: "accept-language",
    prefixMatch: true
  })[0] || void 0;
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/i18n/index.js
function isLocalizedPath(path2) {
  return NextConfig.i18n?.locales.includes(path2.split("/")[1].toLowerCase()) ?? false;
}
function getLocaleFromCookie(cookies) {
  const i18n = NextConfig.i18n;
  const nextLocale = cookies.NEXT_LOCALE?.toLowerCase();
  return nextLocale ? i18n?.locales.find((locale) => nextLocale === locale.toLowerCase()) : void 0;
}
function detectLocale(internalEvent, i18n) {
  if (i18n.localeDetection === false) {
    return i18n.defaultLocale;
  }
  const cookiesLocale = getLocaleFromCookie(internalEvent.cookies);
  const preferredLocale = acceptLanguage(internalEvent.headers["accept-language"], i18n?.locales);
  debug({
    cookiesLocale,
    preferredLocale,
    defaultLocale: i18n.defaultLocale
  });
  return cookiesLocale ?? preferredLocale ?? i18n.defaultLocale;
}
function localizePath(internalEvent) {
  const i18n = NextConfig.i18n;
  if (!i18n) {
    return internalEvent.rawPath;
  }
  if (isLocalizedPath(internalEvent.rawPath)) {
    return internalEvent.rawPath;
  }
  const detectedLocale = detectLocale(internalEvent, i18n);
  return `/${detectedLocale}${internalEvent.rawPath}`;
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/queue.js
function generateMessageGroupId(rawPath) {
  let a = cyrb128(rawPath);
  let t = a += 1831565813;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  const randomFloat = ((t ^ t >>> 14) >>> 0) / 4294967296;
  const maxConcurrency = Number.parseInt(process.env.MAX_REVALIDATE_CONCURRENCY ?? "10");
  const randomInt = Math.floor(randomFloat * maxConcurrency);
  return `revalidate-${randomInt}`;
}
function cyrb128(str) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0, k; i < str.length; i++) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ h1 >>> 18, 597399067);
  h2 = Math.imul(h4 ^ h2 >>> 22, 2869860233);
  h3 = Math.imul(h1 ^ h3 >>> 17, 951274213);
  h4 = Math.imul(h2 ^ h4 >>> 19, 2716044179);
  h1 ^= h2 ^ h3 ^ h4, h2 ^= h1, h3 ^= h1, h4 ^= h1;
  return h1 >>> 0;
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/util.js
function isExternal(url, host) {
  if (!url)
    return false;
  const pattern = /^https?:\/\//;
  if (host) {
    return pattern.test(url) && !url.includes(host);
  }
  return pattern.test(url);
}
function convertFromQueryString(query) {
  if (query === "")
    return {};
  const queryParts = query.split("&");
  return queryParts.reduce((acc, part) => {
    const [key, value] = part.split("=");
    acc[key] = value;
    return acc;
  }, {});
}
function getUrlParts(url, isExternal2) {
  if (!isExternal2) {
    const regex2 = /\/([^?]*)\??(.*)/;
    const match3 = url.match(regex2);
    return {
      hostname: "",
      pathname: match3?.[1] ? `/${match3[1]}` : url,
      protocol: "",
      queryString: match3?.[2] ?? ""
    };
  }
  const regex = /^(https?:)\/\/?([^\/\s]+)(\/[^?]*)?(\?.*)?/;
  const match2 = url.match(regex);
  if (!match2) {
    throw new Error(`Invalid external URL: ${url}`);
  }
  return {
    protocol: match2[1] ?? "https:",
    hostname: match2[2],
    pathname: match2[3] ?? "",
    queryString: match2[4]?.slice(1) ?? ""
  };
}
function constructNextUrl(baseUrl, path2) {
  const nextBasePath = NextConfig.basePath;
  const url = new URL(`${nextBasePath}${path2}`, baseUrl);
  return url.href;
}
function convertToQueryString(query) {
  const urlQuery = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((entry) => urlQuery.append(key, decodeURIComponent(entry)));
    } else {
      urlQuery.append(key, decodeURIComponent(value));
    }
  });
  const queryString = urlQuery.toString();
  return queryString ? `?${queryString}` : "";
}
function getMiddlewareMatch(middlewareManifest2, functionsManifest) {
  if (functionsManifest?.functions?.["/_middleware"]) {
    return functionsManifest.functions["/_middleware"].matchers?.map(({ regexp }) => new RegExp(regexp)) ?? [/.*/];
  }
  const rootMiddleware = middlewareManifest2.middleware["/"];
  if (!rootMiddleware?.matchers)
    return [];
  return rootMiddleware.matchers.map(({ regexp }) => new RegExp(regexp));
}
function escapeRegex(str) {
  return str.replaceAll("(.)", "_\xB51_").replaceAll("(..)", "_\xB52_").replaceAll("(...)", "_\xB53_");
}
function unescapeRegex(str) {
  return str.replaceAll("_\xB51_", "(.)").replaceAll("_\xB52_", "(..)").replaceAll("_\xB53_", "(...)");
}
function convertBodyToReadableStream(method, body) {
  if (method === "GET" || method === "HEAD")
    return void 0;
  if (!body)
    return void 0;
  const readable = new ReadableStream({
    start(controller) {
      controller.enqueue(body);
      controller.close();
    }
  });
  return readable;
}
var CommonHeaders;
(function(CommonHeaders2) {
  CommonHeaders2["CACHE_CONTROL"] = "cache-control";
  CommonHeaders2["NEXT_CACHE"] = "x-nextjs-cache";
})(CommonHeaders || (CommonHeaders = {}));

// ../../node_modules/@opennextjs/aws/dist/core/routingHandler.js
init_logger();

// ../../node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
import { createHash } from "node:crypto";
init_stream();

// ../../node_modules/@opennextjs/aws/dist/utils/cache.js
async function hasBeenRevalidated(key, tags, cacheEntry) {
  if (globalThis.openNextConfig.dangerous?.disableTagCache) {
    return false;
  }
  const value = cacheEntry.value;
  if (!value) {
    return true;
  }
  if ("type" in cacheEntry && cacheEntry.type === "page") {
    return false;
  }
  const lastModified = cacheEntry.lastModified ?? Date.now();
  if (globalThis.tagCache.mode === "nextMode") {
    return await globalThis.tagCache.hasBeenRevalidated(tags, lastModified);
  }
  const _lastModified = await globalThis.tagCache.getLastModified(key, lastModified);
  return _lastModified === -1;
}
function getTagsFromValue(value) {
  if (!value) {
    return [];
  }
  try {
    return value.meta?.headers?.["x-next-cache-tags"]?.split(",") ?? [];
  } catch (e) {
    return [];
  }
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
init_logger();
var CACHE_ONE_YEAR = 60 * 60 * 24 * 365;
var CACHE_ONE_MONTH = 60 * 60 * 24 * 30;
async function computeCacheControl(path2, body, host, revalidate, lastModified) {
  let finalRevalidate = CACHE_ONE_YEAR;
  const existingRoute = Object.entries(PrerenderManifest.routes).find((p) => p[0] === path2)?.[1];
  if (revalidate === void 0 && existingRoute) {
    finalRevalidate = existingRoute.initialRevalidateSeconds === false ? CACHE_ONE_YEAR : existingRoute.initialRevalidateSeconds;
  } else if (revalidate !== void 0) {
    finalRevalidate = revalidate === false ? CACHE_ONE_YEAR : revalidate;
  }
  const age = Math.round((Date.now() - (lastModified ?? 0)) / 1e3);
  const hash = (str) => createHash("md5").update(str).digest("hex");
  const etag = hash(body);
  if (revalidate === 0) {
    return {
      "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate",
      "x-opennext-cache": "ERROR",
      etag
    };
  }
  if (finalRevalidate !== CACHE_ONE_YEAR) {
    const sMaxAge = Math.max(finalRevalidate - age, 1);
    debug("sMaxAge", {
      finalRevalidate,
      age,
      lastModified,
      revalidate
    });
    const isStale = sMaxAge === 1;
    if (isStale) {
      let url = NextConfig.trailingSlash ? `${path2}/` : path2;
      if (NextConfig.basePath) {
        url = `${NextConfig.basePath}${url}`;
      }
      await globalThis.queue.send({
        MessageBody: { host, url },
        MessageDeduplicationId: hash(`${path2}-${lastModified}-${etag}`),
        MessageGroupId: generateMessageGroupId(path2)
      });
    }
    return {
      "cache-control": `s-maxage=${sMaxAge}, stale-while-revalidate=${CACHE_ONE_MONTH}`,
      "x-opennext-cache": isStale ? "STALE" : "HIT",
      etag
    };
  }
  return {
    "cache-control": `s-maxage=${CACHE_ONE_YEAR}, stale-while-revalidate=${CACHE_ONE_MONTH}`,
    "x-opennext-cache": "HIT",
    etag
  };
}
async function generateResult(event, localizedPath, cachedValue, lastModified) {
  debug("Returning result from experimental cache");
  let body = "";
  let type = "application/octet-stream";
  let isDataRequest = false;
  switch (cachedValue.type) {
    case "app":
      isDataRequest = Boolean(event.headers.rsc);
      body = isDataRequest ? cachedValue.rsc : cachedValue.html;
      type = isDataRequest ? "text/x-component" : "text/html; charset=utf-8";
      break;
    case "page":
      isDataRequest = Boolean(event.query.__nextDataReq);
      body = isDataRequest ? JSON.stringify(cachedValue.json) : cachedValue.html;
      type = isDataRequest ? "application/json" : "text/html; charset=utf-8";
      break;
  }
  const cacheControl = await computeCacheControl(localizedPath, body, event.headers.host, cachedValue.revalidate, lastModified);
  return {
    type: "core",
    statusCode: 200,
    body: toReadableStream(body, false),
    isBase64Encoded: false,
    headers: {
      ...cacheControl,
      "content-type": type,
      ...cachedValue.meta?.headers
    }
  };
}
async function cacheInterceptor(event) {
  if (Boolean(event.headers["next-action"]) || Boolean(event.headers["x-prerender-revalidate"]))
    return event;
  let localizedPath = localizePath(event);
  if (NextConfig.basePath) {
    localizedPath = localizedPath.replace(NextConfig.basePath, "");
  }
  localizedPath = localizedPath.replace(/\/$/, "");
  if (localizedPath === "") {
    localizedPath = "index";
  }
  debug("Checking cache for", localizedPath, PrerenderManifest);
  const isISR = Object.keys(PrerenderManifest.routes).includes(localizedPath) || Object.values(PrerenderManifest.dynamicRoutes).some((dr) => new RegExp(dr.routeRegex).test(localizedPath));
  debug("isISR", isISR);
  if (isISR) {
    try {
      const cachedData = await globalThis.incrementalCache.get(localizedPath);
      debug("cached data in interceptor", cachedData);
      if (!cachedData?.value) {
        return event;
      }
      if (cachedData.value?.type === "app") {
        const tags = getTagsFromValue(cachedData.value);
        const _hasBeenRevalidated = await hasBeenRevalidated(localizedPath, tags, cachedData);
        if (_hasBeenRevalidated) {
          return event;
        }
      }
      const host = event.headers.host;
      switch (cachedData?.value?.type) {
        case "app":
        case "page":
          return generateResult(event, localizedPath, cachedData.value, cachedData.lastModified);
        case "redirect": {
          const cacheControl = await computeCacheControl(localizedPath, "", host, cachedData.value.revalidate, cachedData.lastModified);
          return {
            type: "core",
            statusCode: cachedData.value.meta?.status ?? 307,
            body: emptyReadableStream(),
            headers: {
              ...cachedData.value.meta?.headers ?? {},
              ...cacheControl
            },
            isBase64Encoded: false
          };
        }
        default:
          return event;
      }
    } catch (e) {
      debug("Error while fetching cache", e);
      return event;
    }
  }
  return event;
}

// ../../node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
function parse2(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path2 = "";
  var tryConsume = function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  };
  var mustConsume = function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  };
  var consumeText = function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  };
  var isSafe = function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  };
  var safePattern = function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  };
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path2 += prefix;
        prefix = "";
      }
      if (path2) {
        result.push(path2);
        path2 = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path2 += value;
      continue;
    }
    if (path2) {
      result.push(path2);
      path2 = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
function compile(str, options) {
  return tokensToFunction(parse2(str, options), options);
}
function tokensToFunction(tokens, options) {
  if (options === void 0) {
    options = {};
  }
  var reFlags = flags(options);
  var _a = options.encode, encode = _a === void 0 ? function(x) {
    return x;
  } : _a, _b = options.validate, validate = _b === void 0 ? true : _b;
  var matches = tokens.map(function(token) {
    if (typeof token === "object") {
      return new RegExp("^(?:".concat(token.pattern, ")$"), reFlags);
    }
  });
  return function(data) {
    var path2 = "";
    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];
      if (typeof token === "string") {
        path2 += token;
        continue;
      }
      var value = data ? data[token.name] : void 0;
      var optional = token.modifier === "?" || token.modifier === "*";
      var repeat = token.modifier === "*" || token.modifier === "+";
      if (Array.isArray(value)) {
        if (!repeat) {
          throw new TypeError('Expected "'.concat(token.name, '" to not repeat, but got an array'));
        }
        if (value.length === 0) {
          if (optional)
            continue;
          throw new TypeError('Expected "'.concat(token.name, '" to not be empty'));
        }
        for (var j = 0; j < value.length; j++) {
          var segment = encode(value[j], token);
          if (validate && !matches[i].test(segment)) {
            throw new TypeError('Expected all "'.concat(token.name, '" to match "').concat(token.pattern, '", but got "').concat(segment, '"'));
          }
          path2 += token.prefix + segment + token.suffix;
        }
        continue;
      }
      if (typeof value === "string" || typeof value === "number") {
        var segment = encode(String(value), token);
        if (validate && !matches[i].test(segment)) {
          throw new TypeError('Expected "'.concat(token.name, '" to match "').concat(token.pattern, '", but got "').concat(segment, '"'));
        }
        path2 += token.prefix + segment + token.suffix;
        continue;
      }
      if (optional)
        continue;
      var typeOfMessage = repeat ? "an array" : "a string";
      throw new TypeError('Expected "'.concat(token.name, '" to be ').concat(typeOfMessage));
    }
    return path2;
  };
}
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path2 = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    };
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path: path2, index, params };
  };
}
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
function regexpToRegexp(path2, keys) {
  if (!keys)
    return path2;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path2.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path2.source);
  }
  return path2;
}
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path2) {
    return pathToRegexp(path2, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
function stringToRegexp(path2, keys, options) {
  return tokensToRegexp(parse2(path2, options), keys, options);
}
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
function pathToRegexp(path2, keys, options) {
  if (path2 instanceof RegExp)
    return regexpToRegexp(path2, keys);
  if (Array.isArray(path2))
    return arrayToRegexp(path2, keys, options);
  return stringToRegexp(path2, keys, options);
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/matcher.js
init_stream();
init_logger();
var routeHasMatcher = (headers, cookies, query) => (redirect) => {
  switch (redirect.type) {
    case "header":
      return !!headers?.[redirect.key.toLowerCase()] && new RegExp(redirect.value ?? "").test(headers[redirect.key.toLowerCase()] ?? "");
    case "cookie":
      return !!cookies?.[redirect.key] && new RegExp(redirect.value ?? "").test(cookies[redirect.key] ?? "");
    case "query":
      return query[redirect.key] && Array.isArray(redirect.value) ? redirect.value.reduce((prev, current) => prev || new RegExp(current).test(query[redirect.key]), false) : new RegExp(redirect.value ?? "").test(query[redirect.key] ?? "");
    case "host":
      return headers?.host !== "" && new RegExp(redirect.value ?? "").test(headers.host);
    default:
      return false;
  }
};
function checkHas(matcher, has, inverted = false) {
  return has ? has.reduce((acc, cur) => {
    if (acc === false)
      return false;
    return inverted ? !matcher(cur) : matcher(cur);
  }, true) : true;
}
var getParamsFromSource = (source) => (value) => {
  debug("value", value);
  const _match = source(value);
  return _match ? _match.params : {};
};
var computeParamHas = (headers, cookies, query) => (has) => {
  if (!has.value)
    return {};
  const matcher = new RegExp(`^${has.value}$`);
  const fromSource = (value) => {
    const matches = value.match(matcher);
    return matches?.groups ?? {};
  };
  switch (has.type) {
    case "header":
      return fromSource(headers[has.key.toLowerCase()] ?? "");
    case "cookie":
      return fromSource(cookies[has.key] ?? "");
    case "query":
      return Array.isArray(query[has.key]) ? fromSource(query[has.key].join(",")) : fromSource(query[has.key] ?? "");
    case "host":
      return fromSource(headers.host ?? "");
  }
};
function convertMatch(match2, toDestination, destination) {
  if (!match2) {
    return destination;
  }
  const { params } = match2;
  const isUsingParams = Object.keys(params).length > 0;
  return isUsingParams ? toDestination(params) : destination;
}
function getNextConfigHeaders(event, configHeaders) {
  if (!configHeaders) {
    return {};
  }
  const matcher = routeHasMatcher(event.headers, event.cookies, event.query);
  const requestHeaders = {};
  const localizedRawPath = localizePath(event);
  for (const { headers, has, missing, regex, source, locale } of configHeaders) {
    const path2 = locale === false ? event.rawPath : localizedRawPath;
    if (new RegExp(regex).test(path2) && checkHas(matcher, has) && checkHas(matcher, missing, true)) {
      const fromSource = match(source);
      const _match = fromSource(path2);
      headers.forEach((h) => {
        try {
          const key = convertMatch(_match, compile(h.key), h.key);
          const value = convertMatch(_match, compile(h.value), h.value);
          requestHeaders[key] = value;
        } catch {
          debug(`Error matching header ${h.key} with value ${h.value}`);
          requestHeaders[h.key] = h.value;
        }
      });
    }
  }
  return requestHeaders;
}
function handleRewrites(event, rewrites) {
  const { rawPath, headers, query, cookies, url } = event;
  const localizedRawPath = localizePath(event);
  const matcher = routeHasMatcher(headers, cookies, query);
  const computeHas = computeParamHas(headers, cookies, query);
  const rewrite = rewrites.find((route) => {
    const path2 = route.locale === false ? rawPath : localizedRawPath;
    return new RegExp(route.regex).test(path2) && checkHas(matcher, route.has) && checkHas(matcher, route.missing, true);
  });
  let finalQuery = query;
  let rewrittenUrl = url;
  const isExternalRewrite = isExternal(rewrite?.destination);
  debug("isExternalRewrite", isExternalRewrite);
  if (rewrite) {
    const { pathname, protocol, hostname, queryString } = getUrlParts(rewrite.destination, isExternalRewrite);
    const pathToUse = rewrite.locale === false ? rawPath : localizedRawPath;
    const encodePlusQueryString = queryString.replaceAll("+", "%20");
    debug("urlParts", { pathname, protocol, hostname, queryString });
    const toDestinationPath = compile(escapeRegex(pathname));
    const toDestinationHost = compile(escapeRegex(hostname));
    const toDestinationQuery = compile(escapeRegex(encodePlusQueryString));
    const params = {
      // params for the source
      ...getParamsFromSource(match(escapeRegex(rewrite.source)))(pathToUse),
      // params for the has
      ...rewrite.has?.reduce((acc, cur) => {
        return Object.assign(acc, computeHas(cur));
      }, {}),
      // params for the missing
      ...rewrite.missing?.reduce((acc, cur) => {
        return Object.assign(acc, computeHas(cur));
      }, {})
    };
    const isUsingParams = Object.keys(params).length > 0;
    let rewrittenQuery = encodePlusQueryString;
    let rewrittenHost = hostname;
    let rewrittenPath = pathname;
    if (isUsingParams) {
      rewrittenPath = unescapeRegex(toDestinationPath(params));
      rewrittenHost = unescapeRegex(toDestinationHost(params));
      rewrittenQuery = unescapeRegex(toDestinationQuery(params));
    }
    rewrittenUrl = isExternalRewrite ? `${protocol}//${rewrittenHost}${rewrittenPath}` : new URL(rewrittenPath, event.url).href;
    finalQuery = {
      ...query,
      ...convertFromQueryString(rewrittenQuery)
    };
    rewrittenUrl += convertToQueryString(finalQuery);
    debug("rewrittenUrl", { rewrittenUrl, finalQuery, isUsingParams });
  }
  return {
    internalEvent: {
      ...event,
      rawPath: new URL(rewrittenUrl).pathname,
      url: rewrittenUrl
    },
    __rewrite: rewrite,
    isExternalRewrite
  };
}
function handleTrailingSlashRedirect(event) {
  const url = new URL(event.rawPath, "http://localhost");
  if (
    // Someone is trying to redirect to a different origin, let's not do that
    url.host !== "localhost" || NextConfig.skipTrailingSlashRedirect || // We should not apply trailing slash redirect to API routes
    event.rawPath.startsWith("/api/")
  ) {
    return false;
  }
  const emptyBody = emptyReadableStream();
  if (NextConfig.trailingSlash && !event.headers["x-nextjs-data"] && !event.rawPath.endsWith("/") && !event.rawPath.match(/[\w-]+\.[\w]+$/g)) {
    const headersLocation = event.url.split("?");
    return {
      type: event.type,
      statusCode: 308,
      headers: {
        Location: `${headersLocation[0]}/${headersLocation[1] ? `?${headersLocation[1]}` : ""}`
      },
      body: emptyBody,
      isBase64Encoded: false
    };
  }
  if (!NextConfig.trailingSlash && event.rawPath.endsWith("/") && event.rawPath !== "/") {
    const headersLocation = event.url.split("?");
    return {
      type: event.type,
      statusCode: 308,
      headers: {
        Location: `${headersLocation[0].replace(/\/$/, "")}${headersLocation[1] ? `?${headersLocation[1]}` : ""}`
      },
      body: emptyBody,
      isBase64Encoded: false
    };
  }
  return false;
}
function handleRedirects(event, redirects) {
  const trailingSlashRedirect = handleTrailingSlashRedirect(event);
  if (trailingSlashRedirect)
    return trailingSlashRedirect;
  const { internalEvent, __rewrite } = handleRewrites(event, redirects.filter((r) => !r.internal));
  if (__rewrite && !__rewrite.internal) {
    return {
      type: event.type,
      statusCode: __rewrite.statusCode ?? 308,
      headers: {
        Location: internalEvent.url
      },
      body: emptyReadableStream(),
      isBase64Encoded: false
    };
  }
}
function fixDataPage(internalEvent, buildId) {
  const { rawPath, query } = internalEvent;
  const dataPattern = `${NextConfig.basePath ?? ""}/_next/data/${buildId}`;
  if (rawPath.startsWith("/_next/data") && !rawPath.startsWith(dataPattern)) {
    return {
      type: internalEvent.type,
      statusCode: 404,
      body: toReadableStream("{}"),
      headers: {
        "Content-Type": "application/json"
      },
      isBase64Encoded: false
    };
  }
  if (rawPath.startsWith(dataPattern) && rawPath.endsWith(".json")) {
    const newPath = rawPath.slice(dataPattern.length, -".json".length).replace(/^\/index$/, "/");
    query.__nextDataReq = "1";
    return {
      ...internalEvent,
      rawPath: newPath,
      query,
      url: new URL(`${newPath}${convertToQueryString(query)}`, internalEvent.url).href
    };
  }
  return internalEvent;
}
function handleFallbackFalse(internalEvent, prerenderManifest) {
  const { rawPath } = internalEvent;
  const { dynamicRoutes, routes } = prerenderManifest;
  const routeFallback = Object.entries(dynamicRoutes).filter(([, { fallback }]) => fallback === false).some(([, { routeRegex }]) => {
    const routeRegexExp = new RegExp(routeRegex);
    return routeRegexExp.test(rawPath);
  });
  const locales = NextConfig.i18n?.locales;
  const routesAlreadyHaveLocale = locales?.includes(rawPath.split("/")[1]) || // If we don't use locales, we don't need to add the default locale
  locales === void 0;
  const localizedPath = routesAlreadyHaveLocale ? rawPath : `/${NextConfig.i18n?.defaultLocale}${rawPath}`;
  const isPregenerated = Object.keys(routes).includes(localizedPath);
  if (routeFallback && !isPregenerated) {
    return {
      event: {
        ...internalEvent,
        rawPath: "/404",
        url: constructNextUrl(internalEvent.url, "/404"),
        headers: {
          ...internalEvent.headers,
          "x-invoke-status": "404"
        }
      },
      isISR: false
    };
  }
  return {
    event: internalEvent,
    isISR: routeFallback || isPregenerated
  };
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/middleware.js
init_stream();
var middlewareManifest = MiddlewareManifest;
var functionsConfigManifest = FunctionsConfigManifest;
var middleMatch = getMiddlewareMatch(middlewareManifest, functionsConfigManifest);
function defaultMiddlewareLoader() {
  return Promise.resolve().then(() => (init_edgeFunctionHandler(), edgeFunctionHandler_exports));
}
async function handleMiddleware(internalEvent, middlewareLoader = defaultMiddlewareLoader) {
  const headers = internalEvent.headers;
  if (headers["x-isr"])
    return internalEvent;
  const normalizedPath = localizePath(internalEvent);
  const hasMatch = middleMatch.some((r) => r.test(normalizedPath));
  if (!hasMatch)
    return internalEvent;
  const initialUrl = new URL(normalizedPath, internalEvent.url);
  initialUrl.search = convertToQueryString(internalEvent.query);
  const url = initialUrl.href;
  const middleware = await middlewareLoader();
  const result = await middleware.default({
    // `geo` is pre Next 15.
    geo: {
      // The city name is percent-encoded.
      // See https://github.com/vercel/vercel/blob/4cb6143/packages/functions/src/headers.ts#L94C19-L94C37
      city: decodeURIComponent(headers["x-open-next-city"]),
      country: headers["x-open-next-country"],
      region: headers["x-open-next-region"],
      latitude: headers["x-open-next-latitude"],
      longitude: headers["x-open-next-longitude"]
    },
    headers,
    method: internalEvent.method || "GET",
    nextConfig: {
      basePath: NextConfig.basePath,
      i18n: NextConfig.i18n,
      trailingSlash: NextConfig.trailingSlash
    },
    url,
    body: convertBodyToReadableStream(internalEvent.method, internalEvent.body)
  });
  const statusCode = result.status;
  const responseHeaders = result.headers;
  const reqHeaders = {};
  const resHeaders = {};
  responseHeaders.delete("x-middleware-override-headers");
  const xMiddlewareKey = "x-middleware-request-";
  responseHeaders.forEach((value, key) => {
    if (key.startsWith(xMiddlewareKey)) {
      const k = key.substring(xMiddlewareKey.length);
      reqHeaders[k] = value;
    } else {
      if (key.toLowerCase() === "set-cookie") {
        resHeaders[key] = resHeaders[key] ? [...resHeaders[key], value] : [value];
      } else {
        resHeaders[key] = value;
      }
    }
  });
  if (statusCode >= 300 && statusCode < 400) {
    resHeaders.location = responseHeaders.get("location") ?? resHeaders.location;
    return {
      body: emptyReadableStream(),
      type: internalEvent.type,
      statusCode,
      headers: resHeaders,
      isBase64Encoded: false
    };
  }
  const rewriteUrl = responseHeaders.get("x-middleware-rewrite");
  let rewritten = false;
  let isExternalRewrite = false;
  let middlewareQueryString = internalEvent.query;
  let newUrl = internalEvent.url;
  if (rewriteUrl) {
    newUrl = rewriteUrl;
    rewritten = true;
    if (isExternal(newUrl, internalEvent.headers.host)) {
      isExternalRewrite = true;
    } else {
      const rewriteUrlObject = new URL(rewriteUrl);
      middlewareQueryString = middlewareQueryString.__nextDataReq ? {
        __nextDataReq: middlewareQueryString.__nextDataReq
      } : {};
      rewriteUrlObject.searchParams.forEach((v, k) => {
        middlewareQueryString[k] = v;
      });
    }
  }
  if (result.body) {
    const body = result.body;
    return {
      type: internalEvent.type,
      statusCode,
      headers: resHeaders,
      body,
      isBase64Encoded: false
    };
  }
  return {
    responseHeaders: resHeaders,
    url: newUrl,
    rawPath: new URL(newUrl).pathname,
    type: internalEvent.type,
    headers: { ...internalEvent.headers, ...reqHeaders },
    body: internalEvent.body,
    method: internalEvent.method,
    query: middlewareQueryString,
    cookies: internalEvent.cookies,
    remoteAddress: internalEvent.remoteAddress,
    isExternalRewrite
  };
}

// ../../node_modules/@opennextjs/aws/dist/core/routing/routeMatcher.js
var optionalLocalePrefixRegex = `^/(?:${RoutesManifest.locales.map((locale) => `${locale}/?`).join("|")})?`;
var optionalBasepathPrefixRegex = RoutesManifest.basePath ? `^${RoutesManifest.basePath}/?` : "^/";
var apiPrefix = `${RoutesManifest.basePath ?? ""}/api`;
var optionalPrefix = optionalLocalePrefixRegex.replace("^/", optionalBasepathPrefixRegex);
function routeMatcher(routeDefinitions) {
  const regexp = routeDefinitions.map((route) => ({
    page: route.page,
    regexp: new RegExp(route.regex.replace("^/", optionalPrefix))
  }));
  const appPathsSet = /* @__PURE__ */ new Set();
  const routePathsSet = /* @__PURE__ */ new Set();
  for (const [k, v] of Object.entries(AppPathRoutesManifest)) {
    if (k.endsWith("page")) {
      appPathsSet.add(v);
    } else if (k.endsWith("route")) {
      routePathsSet.add(v);
    }
  }
  return function matchRoute(path2) {
    const foundRoutes = regexp.filter((route) => route.regexp.test(path2));
    return foundRoutes.map((foundRoute) => {
      let routeType = "page";
      if (appPathsSet.has(foundRoute.page)) {
        routeType = "app";
      } else if (routePathsSet.has(foundRoute.page)) {
        routeType = "route";
      }
      return {
        route: foundRoute.page,
        type: routeType
      };
    });
  };
}
var staticRouteMatcher = routeMatcher(RoutesManifest.routes.static);
var dynamicRouteMatcher = routeMatcher(RoutesManifest.routes.dynamic);

// ../../node_modules/@opennextjs/aws/dist/core/routingHandler.js
var MIDDLEWARE_HEADER_PREFIX = "x-middleware-response-";
var MIDDLEWARE_HEADER_PREFIX_LEN = MIDDLEWARE_HEADER_PREFIX.length;
var INTERNAL_HEADER_PREFIX = "x-opennext-";
var INTERNAL_HEADER_INITIAL_URL = `${INTERNAL_HEADER_PREFIX}initial-url`;
var INTERNAL_HEADER_LOCALE = `${INTERNAL_HEADER_PREFIX}locale`;
var INTERNAL_HEADER_RESOLVED_ROUTES = `${INTERNAL_HEADER_PREFIX}resolved-routes`;
var geoHeaderToNextHeader = {
  "x-open-next-city": "x-vercel-ip-city",
  "x-open-next-country": "x-vercel-ip-country",
  "x-open-next-region": "x-vercel-ip-country-region",
  "x-open-next-latitude": "x-vercel-ip-latitude",
  "x-open-next-longitude": "x-vercel-ip-longitude"
};
function applyMiddlewareHeaders(eventHeaders, middlewareHeaders, setPrefix = true) {
  const keyPrefix = setPrefix ? MIDDLEWARE_HEADER_PREFIX : "";
  Object.entries(middlewareHeaders).forEach(([key, value]) => {
    if (value) {
      eventHeaders[keyPrefix + key] = Array.isArray(value) ? value.join(",") : value;
    }
  });
}
async function routingHandler(event) {
  for (const [openNextGeoName, nextGeoName] of Object.entries(geoHeaderToNextHeader)) {
    const value = event.headers[openNextGeoName];
    if (value) {
      event.headers[nextGeoName] = value;
    }
  }
  for (const key of Object.keys(event.headers)) {
    if (key.startsWith(INTERNAL_HEADER_PREFIX) || key.startsWith(MIDDLEWARE_HEADER_PREFIX)) {
      delete event.headers[key];
    }
  }
  const nextHeaders = getNextConfigHeaders(event, ConfigHeaders);
  let internalEvent = fixDataPage(event, BuildId);
  if ("statusCode" in internalEvent) {
    return internalEvent;
  }
  const redirect = handleRedirects(internalEvent, RoutesManifest.redirects);
  if (redirect) {
    debug("redirect", redirect);
    return redirect;
  }
  const eventOrResult = await handleMiddleware(internalEvent);
  const isResult = "statusCode" in eventOrResult;
  if (isResult) {
    return eventOrResult;
  }
  const middlewareResponseHeaders = eventOrResult.responseHeaders;
  let isExternalRewrite = eventOrResult.isExternalRewrite ?? false;
  internalEvent = eventOrResult;
  if (!isExternalRewrite) {
    const beforeRewrites = handleRewrites(internalEvent, RoutesManifest.rewrites.beforeFiles);
    internalEvent = beforeRewrites.internalEvent;
    isExternalRewrite = beforeRewrites.isExternalRewrite;
  }
  const foundStaticRoute = staticRouteMatcher(internalEvent.rawPath);
  const isStaticRoute = !isExternalRewrite && foundStaticRoute.length > 0;
  if (!(isStaticRoute || isExternalRewrite)) {
    const afterRewrites = handleRewrites(internalEvent, RoutesManifest.rewrites.afterFiles);
    internalEvent = afterRewrites.internalEvent;
    isExternalRewrite = afterRewrites.isExternalRewrite;
  }
  const { event: fallbackEvent, isISR } = handleFallbackFalse(internalEvent, PrerenderManifest);
  internalEvent = fallbackEvent;
  const foundDynamicRoute = dynamicRouteMatcher(internalEvent.rawPath);
  const isDynamicRoute = !isExternalRewrite && foundDynamicRoute.length > 0;
  if (!(isDynamicRoute || isStaticRoute || isExternalRewrite)) {
    const fallbackRewrites = handleRewrites(internalEvent, RoutesManifest.rewrites.fallback);
    internalEvent = fallbackRewrites.internalEvent;
    isExternalRewrite = fallbackRewrites.isExternalRewrite;
  }
  const isApiRoute = internalEvent.rawPath === apiPrefix || internalEvent.rawPath.startsWith(`${apiPrefix}/`);
  const isNextImageRoute = internalEvent.rawPath.startsWith("/_next/image");
  const isRouteFoundBeforeAllRewrites = isStaticRoute || isDynamicRoute || isExternalRewrite;
  if (!(isRouteFoundBeforeAllRewrites || isApiRoute || isNextImageRoute || // We need to check again once all rewrites have been applied
  staticRouteMatcher(internalEvent.rawPath).length > 0 || dynamicRouteMatcher(internalEvent.rawPath).length > 0)) {
    internalEvent = {
      ...internalEvent,
      rawPath: "/404",
      url: constructNextUrl(internalEvent.url, "/404"),
      headers: {
        ...internalEvent.headers,
        "x-middleware-response-cache-control": "private, no-cache, no-store, max-age=0, must-revalidate"
      }
    };
  }
  if (globalThis.openNextConfig.dangerous?.enableCacheInterception && !("statusCode" in internalEvent)) {
    debug("Cache interception enabled");
    internalEvent = await cacheInterceptor(internalEvent);
    if ("statusCode" in internalEvent) {
      applyMiddlewareHeaders(internalEvent.headers, {
        ...middlewareResponseHeaders,
        ...nextHeaders
      }, false);
      return internalEvent;
    }
  }
  applyMiddlewareHeaders(internalEvent.headers, {
    ...middlewareResponseHeaders,
    ...nextHeaders
  });
  const resolvedRoutes = [
    ...foundStaticRoute,
    ...foundDynamicRoute
  ];
  debug("resolvedRoutes", resolvedRoutes);
  return {
    internalEvent,
    isExternalRewrite,
    origin: false,
    isISR,
    resolvedRoutes,
    initialURL: event.url,
    locale: NextConfig.i18n ? detectLocale(internalEvent, NextConfig.i18n) : void 0
  };
}

// ../../node_modules/@opennextjs/aws/dist/adapters/middleware.js
globalThis.internalFetch = fetch;
globalThis.__openNextAls = new AsyncLocalStorage();
var defaultHandler = async (internalEvent, options) => {
  const originResolver = await resolveOriginResolver(globalThis.openNextConfig.middleware?.originResolver);
  const externalRequestProxy = await resolveProxyRequest(globalThis.openNextConfig.middleware?.override?.proxyExternalRequest);
  return runWithOpenNextRequestContext({
    isISRRevalidation: internalEvent.headers["x-isr"] === "1",
    waitUntil: options?.waitUntil
  }, async () => {
    const result = await routingHandler(internalEvent);
    if ("internalEvent" in result) {
      debug("Middleware intercepted event", internalEvent);
      if (!result.isExternalRewrite) {
        const origin = await originResolver.resolve(result.internalEvent.rawPath);
        return {
          type: "middleware",
          internalEvent: {
            ...result.internalEvent,
            headers: {
              ...result.internalEvent.headers,
              [INTERNAL_HEADER_INITIAL_URL]: internalEvent.url,
              [INTERNAL_HEADER_RESOLVED_ROUTES]: JSON.stringify(result.resolvedRoutes)
            }
          },
          isExternalRewrite: result.isExternalRewrite,
          origin,
          isISR: result.isISR,
          initialURL: result.initialURL,
          resolvedRoutes: result.resolvedRoutes
        };
      }
      try {
        return externalRequestProxy.proxy(result.internalEvent);
      } catch (e) {
        error("External request failed.", e);
        return {
          type: "middleware",
          internalEvent: {
            ...result.internalEvent,
            rawPath: "/500",
            url: constructNextUrl(result.internalEvent.url, "/500"),
            method: "GET"
          },
          // On error we need to rewrite to the 500 page which is an internal rewrite
          isExternalRewrite: false,
          origin: false,
          isISR: result.isISR,
          initialURL: result.internalEvent.url,
          resolvedRoutes: [{ route: "/500", type: "page" }]
        };
      }
    }
    debug("Middleware response", result);
    return result;
  });
};
var handler2 = await createGenericHandler({
  handler: defaultHandler,
  type: "middleware"
});
var middleware_default = {
  fetch: handler2
};
export {
  middleware_default as default,
  handler2 as handler
};
/*!
* cookie
* Copyright(c) 2012-2014 Roman Shtylman
* Copyright(c) 2015 Douglas Christopher Wilson
* MIT Licensed
*/
/**
* @license React
* react-jsx-runtime.production.min.js
*
* Copyright (c) Facebook, Inc. and its affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
/**
* @license React
* react.production.min.js
*
* Copyright (c) Facebook, Inc. and its affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
