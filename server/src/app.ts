import express, { Express } from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { JsonRepository } from "./db/jsonRepository";
import { ReportService } from "./services/reportService";
import { seedIfEmpty } from "./seed";
import { buildApiRouter } from "./routes/api";

// Builds the Express app without starting a listener, so the same app can
// be used by `index.ts` (Docker / plain `node`, via app.listen) and by a
// Vercel serverless function (which calls this handler directly per
// request -- see /api/[...path].ts at the repo root). No module-level
// app.listen() here on purpose.
export function createApp(): Express {
  const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? "/tmp/kaambolo-data" : path.join(__dirname, "..", "data"));
  const DB_FILE = path.join(DATA_DIR, "kaambolo.json");

  const repo = new JsonRepository(DB_FILE);
  seedIfEmpty(repo);
  const reportService = new ReportService(repo);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use("/api", buildApiRouter(repo, reportService));

  // Serve the built React app when it's bundled alongside this process
  // (the Docker image, or local `npm run build` + `node dist/index.js`).
  // On Vercel, the client build is served separately as static output, and
  // Vercel only ever routes /api/* to this app, so this branch is simply
  // never reached there.
  const CLIENT_DIST = path.join(__dirname, "..", "client-dist");
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(CLIENT_DIST, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.send(
        "KaamBolo server is running, but no client build was found at " +
          CLIENT_DIST +
          ". Run `npm run build` in /client first, or use `docker compose up --build`."
      );
    });
  }

  console.log(`LLM mode: ${reportService.llmAvailable() ? "enabled" : "offline (no LLM_API_KEY set)"}`);
  return app;
}
