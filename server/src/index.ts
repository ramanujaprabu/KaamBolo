import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { JsonRepository } from "./db/jsonRepository";
import { ReportService } from "./services/reportService";
import { seedIfEmpty } from "./seed";
import { buildApiRouter } from "./routes/api";

const PORT = parseInt(process.env.PORT || "3000", 10);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "kaambolo.json");

const repo = new JsonRepository(DB_FILE);
seedIfEmpty(repo);
const reportService = new ReportService(repo);

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api", buildApiRouter(repo, reportService));

// Serve the built React app. In the Docker image this is populated by the
// client build stage; in local dev, run the Vite dev server separately.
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

app.listen(PORT, () => {
  console.log(`KaamBolo server listening on port ${PORT}`);
  console.log(`LLM mode: ${reportService.llmAvailable() ? "enabled" : "offline (no LLM_API_KEY set)"}`);
});
