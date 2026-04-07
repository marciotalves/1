import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Proxy to fetch ActivityPub objects
  app.get("/api/v1/fediverse/resolve", async (req, res) => {
    const url = req.query.url as string;
    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }
    try {
      const fetch = (await import('node-fetch')).default;
      const response = await fetch(url, {
        headers: {
          'Accept': 'application/activity+json, application/ld+json'
        }
      });
      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch from remote server" });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Fediverse resolve error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // API Routes for the Flutter app (Egito)
  app.get("/api/v1/instance", (req, res) => {
    res.json({
      name: "Agito",
      version: "1.0.0-agito",
      description: "A Misskey-inspired social network",
      uri: process.env.APP_URL || "http://localhost:3000"
    });
  });

  app.get("/api/v1/notes/local-timeline", (req, res) => {
    // Mock data for now, will connect to Firebase later
    res.json([
      {
        id: "1",
        createdAt: new Date().toISOString(),
        user: { name: "marciotalves", username: "marcio" },
        text: "Welcome to Agito. A new decentralized experience inspired by Misskey. Built with precision."
      }
    ]);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
