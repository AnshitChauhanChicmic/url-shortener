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

fastify.get("/create", (req, reply) => {
  reply.type("text/html").send(`
    <html>
      <head>
        <title>Create Short URL</title>
      </head>
      <body style="font-family: sans-serif; max-width: 600px; margin: 40px auto;">
        <h2>URL Shortener</h2>
        <form method="POST" action="/shortURL">
          <label for="longURL">Enter Long URL:</label><br/><br/>
          <input type="text" id="longURL" name="longURL" style="width: 100%; padding: 8px;" required />
          <br/><br/>
          <button type="submit" style="padding: 8px 16px;">Shorten</button>
        </form>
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
        <body style="font-family: sans-serif;">
          <h3>Short URL created:</h3>
          <a href="http://localhost:3000/${shortURL}">http://localhost:3000/${shortURL}</a>
          <br/><br/>
          <a href="/create">Create another</a>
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
