"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { createServer } = require("../src/server");

async function withServer(fn) {
  const server = createServer({ env: "test", version: "test" });

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();

  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("health endpoint returns service status", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/healthz`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.environment, "test");
  });
});

test("tickets endpoint returns ticket data", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/tickets`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(body.tickets), true);
    assert.equal(body.tickets[0].id.startsWith("TCK-"), true);
  });
});

test("metrics endpoint exposes prometheus text format", async () => {
  await withServer(async (baseUrl) => {
    await fetch(`${baseUrl}/healthz`);

    const response = await fetch(`${baseUrl}/metrics`);
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /acme_tickets_http_requests_total/);
    assert.match(body, /acme_tickets_build_info/);
  });
});
