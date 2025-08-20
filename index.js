const { nanoid } = require("nanoid");
const fastify = require("fastify")({
  ajv: {
    customOptions: {
      strict: false, // disable strict mode
      keywords: ["example"], // allow "example" keyword
    },
  },
});
const mongoose = require("mongoose");
const URL = require("./urlShortenerSchema");
const Redis = require("ioredis");
const swagger = require("@fastify/swagger");
const swaggerUi = require("@fastify/swagger-ui");
const formBody = require("@fastify/formbody");
fastify.register(formBody);

// Database connection
mongoose.connect("mongodb://127.0.0.1/url-shortener").then(() => {
  console.log("Connected to database");
});

// Swagger setup (OpenAPI 3)
fastify.register(swagger, {
  mode: "dynamic", // <- MUST be dynamic
  openapi: {
    info: {
      title: "URL Shortener API",
      description: "API documentation for my URL shortener",
      version: "1.0.0",
    },
    servers: [{ url: "http://localhost:3000" }],
  },
});

// Swagger UI
fastify.register(swaggerUi, {
  routePrefix: "/docs",
  staticCSP: true,
});

// Redis connection
const redis = new Redis();

fastify.get(
  "/",
  {
    schema: {
      description: "Root route",
      tags: ["Health"],
      response: {
        200: {
          type: "object",
          properties: { message: { type: "string" } },
        },
      },
    },
  },
  (req, res) => {
    res.send({ message: "Hi there" });
  }
);

// Basic stylesheet served without extra deps
fastify.get("/styles.css", (req, reply) => {
  reply.type("text/css").send(`
    :root {
      --bg: #0f172a;
      --bg-soft: #111827;
      --card: #0b1220;
      --text: #e5e7eb;
      --muted: #9ca3af;
      --primary: #7c3aed;
      --primary-600: #6d28d9;
      --ring: rgba(124, 58, 237, 0.35);
      --success: #22c55e;
      --danger: #ef4444;
      --warning: #f59e0b;
      --radius: 14px;
    }

    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji";
      color: var(--text);
      background: radial-gradient(1200px 800px at 10% -10%, rgba(124,58,237,0.25), transparent 60%),
                  radial-gradient(1000px 700px at 110% 10%, rgba(34,197,94,0.18), transparent 55%),
                  linear-gradient(180deg, #0b1020, #0a0f1a 40%, #0b1220 100%);
    }

    .container {
      min-height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
    }

    .card {
      width: 100%;
      max-width: 680px;
      background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01));
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: var(--radius);
      box-shadow: 0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05);
      backdrop-filter: blur(10px);
      padding: 28px;
    }

    .header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
    }
    .logo {
      height: 36px;
      width: 36px;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: radial-gradient(circle at 30% 30%, rgba(124,58,237,0.5), rgba(124,58,237,0.12));
      border: 1px solid rgba(124,58,237,0.35);
      color: #e9d5ff;
      font-weight: 700;
    }
    .title {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.2px;
    }
    .subtitle {
      color: var(--muted);
      font-size: 14px;
      margin-bottom: 18px;
    }

    .field { margin-bottom: 16px; }
    label {
      display: block;
      font-size: 13px;
      color: var(--muted);
      margin-bottom: 8px;
    }
    input[type="text"] {
      width: 100%;
      color: var(--text);
      background: #0a0f1a;
      border: 1px solid rgba(255,255,255,0.08);
      outline: none;
      padding: 12px 14px;
      border-radius: 10px;
      transition: box-shadow 0.2s ease, border-color 0.2s ease;
    }
    input[type="text"]:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 4px var(--ring);
    }

    .row { display: flex; gap: 12px; align-items: center; }

    .btn {
      appearance: none;
      border: 0;
      color: white;
      background: linear-gradient(135deg, var(--primary), var(--primary-600));
      border-radius: 10px;
      padding: 12px 16px;
      font-weight: 600;
      letter-spacing: 0.2px;
      cursor: pointer;
      transition: transform 0.06s ease, box-shadow 0.2s ease, filter 0.2s ease;
      box-shadow: 0 8px 20px rgba(124,58,237,0.35);
      white-space: nowrap;
    }
    .btn:hover { filter: brightness(1.05); }
    .btn:active { transform: translateY(1px); }

    .btn-secondary {
      background: transparent;
      color: var(--text);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: none;
    }

    .result {
      margin-top: 10px;
      padding: 14px;
      background: rgba(34,197,94,0.08);
      border: 1px solid rgba(34,197,94,0.35);
      border-radius: 10px;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }

    .hint { color: var(--muted); font-size: 12px; margin-top: 6px; }
    a { color: #a78bfa; text-decoration: none; }
    a:hover { text-decoration: underline; }

    .footer {
      margin-top: 16px;
      color: var(--muted);
      font-size: 12px;
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
  `);
});

fastify.get("/create", (req, reply) => {
  reply.type("text/html").send(`
    <html>
      <head>
        <title>Create Short URL</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <div class="container">
          <div class="card">
            <div class="header">
              <div class="logo">↧</div>
              <div class="title">URL Shortener</div>
            </div>
            <div class="subtitle">Paste a long URL and get a short link you can share.</div>
            <form method="POST" action="/shortURL">
              <div class="field">
                <label for="longURL">Long URL</label>
                <input type="text" id="longURL" name="longURL" placeholder="https://example.com/very/long/link" required />
                <div class="hint">Supports any valid URI. Example: https://google.com</div>
              </div>
              <div class="row">
                <button type="submit" class="btn">Shorten URL</button>
                <a class="btn btn-secondary" href="/docs" title="API documentation">Open API Docs</a>
              </div>
            </form>
            <div class="footer">
              <div>Powered by Fastify, Mongoose and Redis</div>
              <div>Docs at <a href="/docs">/docs</a></div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `);
});

// Schemas
const validateLongURL = {
  schema: {
    description: "Create a short URL",
    tags: ["URL Shortener"],
    body: {
      type: "object",
      required: ["longURL"],
      properties: {
        longURL: { type: "string", format: "uri" },
      },
      examples: [{ longURL: "https://google.com" }],
    },
    response: {
      200: {
        type: "object",
        properties: {
          shortCode: { type: "string" },
        },
        examples: [{ shortCode: "http://localhost:3000/abcd" }],
      },
    },
  },
};

const getShortURLSchema = {
  schema: {
    description: "Redirect to long URL from short code",
    tags: ["URL Shortener"],
    params: {
      type: "object",
      properties: {
        shortURL: { type: "string", example: "abcd" },
      },
      required: ["shortURL"],
    },
    response: {
      302: {
        description: "Redirects to original long URL",
        type: "null",
      },
      404: {
        description: "URL not found",
        type: "string",
      },
    },
  },
};

// Routes
fastify.post("/shortURL", validateLongURL, async (req, res) => {
  const { longURL } = req.body;

  if (!longURL) {
    return res.status(400).send("longURL is required");
  }

  const findExistingUrl = await URL.findOne({ longURL });
  let shortURL = null;
  if (!findExistingUrl) {
    shortURL = nanoid(4);
    await URL.create({ shortURL, longURL });
  } else {
    shortURL = findExistingUrl.shortURL;
  }

  if (
    req.headers["content-type"]?.includes("application/x-www-form-urlencoded")
  ) {
    return res.type("text/html").send(`
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="stylesheet" href="/styles.css" />
          <title>Short URL created</title>
        </head>
        <body>
          <div class="container">
            <div class="card">
              <div class="header">
                <div class="logo">✓</div>
                <div class="title">Your short link is ready</div>
              </div>
              <div class="result">
                <div class="mono"><a href="http://localhost:3000/${shortURL}">http://localhost:3000/${shortURL}</a></div>
              </div>
              <div class="row" style="margin-top:12px;">
                <button class="btn" onclick="copy()">Copy link</button>
                <a class="btn btn-secondary" href="/create">Create another</a>
              </div>
              <div class="footer">
                <div>Tip: Bookmark this page or copy the link above.</div>
              </div>
            </div>
          </div>
          <script>
            function copy(){
              const url = 'http://localhost:3000/${shortURL}';
              navigator.clipboard?.writeText(url).then(() => {
                alert('Copied to clipboard');
              }).catch(() => {
                prompt('Copy the URL:', url);
              });
            }
          </script>
        </body>
      </html>
    `);
  }

  // Otherwise return JSON
  res.send({ shortCode: `http://localhost:3000/${shortURL}` });
});

fastify.get("/:shortURL", getShortURLSchema, async (req, res) => {
  const { shortURL } = req.params;

  let longURL = await redis.get(shortURL);
  if (!longURL) {
    const url = await URL.findOne({ shortURL });
    if (!url) {
      return res.status(404).send("Not found");
    }
    longURL = url.longURL;
    await redis.set(shortURL, longURL, "EX", 36000);
  }
  res.redirect(longURL);
});

// Start server
fastify.listen({ port: 3000 }, (err, address) => {
  if (err) throw err;
  console.log(`Server running at ${address}`);
});
