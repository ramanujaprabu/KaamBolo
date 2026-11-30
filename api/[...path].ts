// Vercel serverless entrypoint. Vercel's filesystem router sends every
// request under /api/* to this file (the [...path] catch-all); everything
// else is served as static files from client/dist per vercel.json. An
// Express app is itself a valid (req, res) handler, so it can be exported
// directly -- no adapter needed.
import { createApp } from "../server/src/app";

const app = createApp();

export default app;
