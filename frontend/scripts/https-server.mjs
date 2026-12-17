// Container entrypoint (see Dockerfile): serves the app over HTTPS without nginx.
//
// Next only serves TLS under `next dev` (startServer rejects a certificate in production), so this
// runs the standalone server.js on 127.0.0.1:3000 and puts a small TLS proxy in front of it on PORT.
// The certificate is mounted from the server (compose: ./certs:/certs), never baked into the image.
// With no certificate mounted it falls back to plain HTTP on PORT, as before.

import fs from "node:fs";
import http from "node:http";
import https from "node:https";

const publicPort = Number.parseInt(process.env.PORT ?? "", 10) || 3400;
const publicHost = process.env.HOSTNAME || "0.0.0.0";
const certFile = process.env.TLS_CERT_FILE || "/certs/office-asset.crt";
const keyFile = process.env.TLS_KEY_FILE || "/certs/office-asset.key";
const internalPort = 3000;

if (!fs.existsSync(certFile) || !fs.existsSync(keyFile)) {
  console.warn(`[https] ${certFile} or ${keyFile} not found: serving plain HTTP on port ${publicPort}.`);
  await import("./server.js");
} else {
  // server.js reads PORT and HOSTNAME when it is required, so Next only listens inside the container.
  process.env.PORT = String(internalPort);
  process.env.HOSTNAME = "127.0.0.1";
  await import("./server.js");

  const tls = { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) };

  https
    .createServer(tls, (req, res) => {
      const forwardedFor = [req.headers["x-forwarded-for"], req.socket.remoteAddress].filter(Boolean).join(", ");
      const upstream = http.request(
        {
          host: "127.0.0.1",
          port: internalPort,
          method: req.method,
          path: req.url,
          headers: {
            ...req.headers,
            "x-forwarded-proto": "https",
            "x-forwarded-host": req.headers.host ?? "",
            "x-forwarded-for": forwardedFor,
          },
        },
        (upstreamRes) => {
          res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.statusMessage, upstreamRes.headers);
          upstreamRes.pipe(res);
        },
      );

      upstream.on("error", (error) => {
        console.error(`[https] ${req.method} ${req.url} failed: ${error.message}`);
        if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
        res.end("Bad gateway");
      });
      // The browser went away mid-response: stop the work behind it too.
      res.on("close", () => {
        if (!res.writableFinished) upstream.destroy();
      });

      req.pipe(upstream);
    })
    .listen(publicPort, publicHost, () => {
      console.log(`[https] Listening on https://${publicHost}:${publicPort} (certificate ${certFile})`);
    });
}
