import type { ProxyOptions } from "vite";

const GATEWAY = "https://gateway.megriva.com";

/** Shared by dev and preview. The gateway is a server-side target only. */
export function createGatewayProxy(
  target = GATEWAY,
): Record<string, ProxyOptions> {
  const upstream = new URL(target);
  return {
    "/gobbler/": {
      target: upstream.origin,
      changeOrigin: true,
      secure: true,
      ws: true,
      // Preserve all Orval and SignalR paths, query strings and request bodies.
      followRedirects: false,
      configure(proxy) {
        proxy.on("proxyRes", (response) => {
          response.headers["cache-control"] = "no-store";
          const location = response.headers.location;
          if (!location || !String(response.statusCode).startsWith("3")) return;

          // Keep canonical redirects to the same API behind the proxy. Do not
          // rewrite external redirects or unrelated paths, or follow them here.
          try {
            const next = new URL(location, upstream);
            if (
              next.origin === upstream.origin &&
              next.pathname.startsWith("/gobbler/")
            ) {
              response.headers.location =
                next.pathname + next.search + next.hash;
            }
          } catch {
            // Preserve an invalid upstream Location for normal HTTP handling.
          }
        });
      },
    },
  };
}
