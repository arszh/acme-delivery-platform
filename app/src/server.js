"use strict";

const http = require("node:http");
const { randomUUID } = require("node:crypto");

const tickets = [
  {
    id: "TCK-1001",
    title: "Prepare stage release checklist",
    status: "open",
    priority: "high"
  },
  {
    id: "TCK-1002",
    title: "Review customer webhook retries",
    status: "in_progress",
    priority: "medium"
  },
  {
    id: "TCK-1003",
    title: "Archive resolved support export",
    status: "resolved",
    priority: "low"
  }
];

function createMetrics() {
  return {
    startedAt: Date.now(),
    requests: new Map()
  };
}

function metricKey(method, path, statusCode) {
  return JSON.stringify({ method, path, statusCode: String(statusCode) });
}

function routeLabel(pathname) {
  if (/^\/tickets\/[^/]+$/.test(pathname)) {
    return "/tickets/:id";
  }

  return pathname;
}

function incrementRequest(metrics, method, pathname, statusCode) {
  const key = metricKey(method, routeLabel(pathname), statusCode);
  metrics.requests.set(key, (metrics.requests.get(key) || 0) + 1);
}

function sendJson(res, statusCode, body) {
  const payload = Buffer.from(`${JSON.stringify(body)}\n`);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "content-length": payload.length
  });
  res.end(payload);
}

function sendText(res, statusCode, body, contentType = "text/plain; charset=utf-8") {
  const payload = Buffer.from(body);
  res.writeHead(statusCode, {
    "content-type": contentType,
    "content-length": payload.length
  });
  res.end(payload);
}

function renderMetrics(metrics, serviceName, environment, version) {
  const lines = [
    "# HELP acme_tickets_http_requests_total Total HTTP requests handled by the service.",
    "# TYPE acme_tickets_http_requests_total counter"
  ];

  for (const [key, count] of metrics.requests.entries()) {
    const label = JSON.parse(key);
    lines.push(
      `acme_tickets_http_requests_total{method="${label.method}",path="${label.path}",status="${label.statusCode}"} ${count}`
    );
  }

  lines.push("# HELP acme_tickets_process_uptime_seconds Process uptime in seconds.");
  lines.push("# TYPE acme_tickets_process_uptime_seconds gauge");
  lines.push(`acme_tickets_process_uptime_seconds ${Math.floor((Date.now() - metrics.startedAt) / 1000)}`);
  lines.push("# HELP acme_tickets_build_info Build and runtime metadata.");
  lines.push("# TYPE acme_tickets_build_info gauge");
  lines.push(
    `acme_tickets_build_info{service="${serviceName}",environment="${environment}",version="${version}"} 1`
  );

  return `${lines.join("\n")}\n`;
}

function createServer(options = {}) {
  const environment = options.env || process.env.ACME_ENV || "local";
  const serviceName = options.serviceName || process.env.SERVICE_NAME || "acme-tickets";
  const version = options.version || process.env.APP_VERSION || "local";
  const metrics = createMetrics();

  return http.createServer((req, res) => {
    const requestId = req.headers["x-request-id"] || randomUUID();
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const method = req.method || "GET";

    res.setHeader("x-request-id", requestId);

    if (method === "GET" && url.pathname === "/healthz") {
      incrementRequest(metrics, method, url.pathname, 200);
      sendJson(res, 200, { status: "ok", service: serviceName, environment });
      return;
    }

    if (method === "GET" && url.pathname === "/readyz") {
      incrementRequest(metrics, method, url.pathname, 200);
      sendJson(res, 200, { ready: true, service: serviceName });
      return;
    }

    if (method === "GET" && url.pathname === "/metrics") {
      incrementRequest(metrics, method, url.pathname, 200);
      sendText(res, 200, renderMetrics(metrics, serviceName, environment, version), "text/plain; version=0.0.4");
      return;
    }

    if (method === "GET" && url.pathname === "/") {
      incrementRequest(metrics, method, url.pathname, 200);
      sendJson(res, 200, {
        service: serviceName,
        environment,
        version,
        links: ["/healthz", "/readyz", "/tickets", "/metrics"]
      });
      return;
    }

    if (method === "GET" && url.pathname === "/tickets") {
      incrementRequest(metrics, method, url.pathname, 200);
      sendJson(res, 200, { tickets });
      return;
    }

    if (method === "GET" && /^\/tickets\/[^/]+$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split("/")[2]);
      const ticket = tickets.find((item) => item.id === id);
      const statusCode = ticket ? 200 : 404;
      incrementRequest(metrics, method, url.pathname, statusCode);
      sendJson(res, statusCode, ticket || { error: "ticket_not_found", id });
      return;
    }

    incrementRequest(metrics, method, url.pathname, 404);
    sendJson(res, 404, { error: "not_found" });
  });
}

function start() {
  const port = Number.parseInt(process.env.PORT || "8080", 10);
  const host = process.env.HOST || "0.0.0.0";
  const server = createServer();

  server.listen(port, host, () => {
    console.log(JSON.stringify({ level: "info", message: "server_started", host, port }));
  });

  function shutdown(signal) {
    console.log(JSON.stringify({ level: "info", message: "shutdown_requested", signal }));
    server.close(() => {
      console.log(JSON.stringify({ level: "info", message: "server_stopped" }));
      process.exit(0);
    });
  }

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

if (require.main === module) {
  start();
}

module.exports = { createServer };
