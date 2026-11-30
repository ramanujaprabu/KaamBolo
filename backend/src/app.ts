import express, { Express } from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { JsonRepository } from "./db/jsonRepository";
import { ReportService } from "./services/reportService";
import { seedIfEmpty } from "./seed";
import { buildApiRouter } from "./routes/api";

// Builds the Express app without starting a listener -- `index.ts` is the
// only thing that calls app.listen(), so this same app construction is
// reusable (currently just by index.ts, but kept separate on purpose: it's
// the one thing both a Docker image and a bare `node` process need, without
// duplicating the route/pipeline wiring).
export function createApp(): Express {
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
  const DB_FILE = path.join(DATA_DIR, "kaambolo.json");

  const repo = new JsonRepository(DB_FILE);
  seedIfEmpty(repo);
  const reportService = new ReportService(repo);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use("/api", buildApiRouter(repo, reportService));

  // Serve the built frontend when it's bundled alongside this process (the
  // Docker image copies frontend/dist here as client-dist). When the
  // backend is deployed on its own (e.g. Render, in the split-deployment
  // setup -- see README), there's no bundled frontend and this just shows
  // a plain status message; the real frontend lives on its own deployment.
  const CLIENT_DIST = path.join(__dirname, "..", "client-dist");
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(CLIENT_DIST, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.send("KaamBolo API is running. The frontend is deployed separately -- see README.");
    });
  }

  console.log(`LLM mode: ${reportService.llmAvailable() ? "enabled" : "offline (no LLM_API_KEY set)"}`);
  return app;
}
