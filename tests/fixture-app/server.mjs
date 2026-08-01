import http from "node:http";

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 4173);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function page(title, body, script = "") {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
  <body>
    <nav aria-label="Main navigation">
      <a href="/">Home</a>
      <a href="/login">Login</a>
      <a href="/search">Search</a>
      <a href="/table">Table</a>
    </nav>
    <main>${body}</main>
    ${script ? `<script>${script}</script>` : ""}
  </body>
</html>`;
}

function sendHtml(response, status, body) {
  response.writeHead(status, { "content-type": "text/html; charset=utf-8" });
  response.end(body);
}

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? `${host}:${port}`}`);

  if (url.pathname === "/health") {
    sendJson(response, 200, { status: "ok" });
    return;
  }
  if (url.pathname === "/api/items") {
    sendJson(response, 200, [{ id: 1, name: "Alpha" }, { id: 2, name: "Beta" }]);
    return;
  }
  if (url.pathname === "/api/search") {
    sendJson(response, 200, { query: url.searchParams.get("q") ?? "", results: ["Alpha"] });
    return;
  }

  if (url.pathname === "/") {
    sendHtml(response, 200, page("Fixture QA App", `
      <h1>Fixture QA App</h1>
      <p>A deterministic app used to verify Playwright Scout.</p>
      <form action="/search" method="get">
        <label for="site-search">Search</label>
        <input id="site-search" name="q" type="search" placeholder="Search items">
        <button type="submit">Search</button>
      </form>
      <button type="button" aria-label="Open help">Open help</button>
      <dialog open aria-label="Help dialog"><p>Use the navigation to inspect the fixture pages.</p></dialog>
      <p id="api-status">Loading items…</p>
    `, `
      setTimeout(() => {
        fetch("/api/items").then((response) => response.json()).then((items) => {
          document.querySelector("#api-status").textContent = items.length + " items loaded";
        });
      }, 1_000);
    `));
    return;
  }

  if (url.pathname === "/login") {
    sendHtml(response, 200, page("Login", `
      <h1>Login</h1>
      <form action="/login" method="post">
        <label for="username">Username</label>
        <input id="username" name="username" type="text" autocomplete="username">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password">
        <button type="submit">Sign in</button>
      </form>
    `));
    return;
  }

  if (url.pathname === "/search") {
    const query = url.searchParams.get("q") ?? "";
    sendHtml(response, 200, page("Search results", `
      <h1>Search results</h1>
      <p>Results for <strong>${escapeHtml(query)}</strong></p>
      <form action="/search" method="get">
        <label for="result-search">Search</label>
        <input id="result-search" name="q" type="search" value="${escapeHtml(query)}">
        <button type="submit">Search</button>
      </form>
    `, `
      fetch("/api/search?q=" + encodeURIComponent(${JSON.stringify(query)}));
    `));
    return;
  }

  if (url.pathname === "/table") {
    sendHtml(response, 200, page("Items table", `
      <h1>Items table</h1>
      <table>
        <caption>Items</caption>
        <thead><tr><th>Name</th><th>Action</th></tr></thead>
        <tbody><tr><td>Alpha</td><td><button type="button">View</button></td></tr></tbody>
      </table>
    `));
    return;
  }

  sendHtml(response, 404, page("Not found", "<h1>Not found</h1>"));
});

server.listen(port, host, () => {
  console.log(`FIXTURE_SERVER_READY http://${host}:${port}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
