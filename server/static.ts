import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // Known SPA routes that should serve index.html with 200
  const knownRoutes = new Set(["/"]);

  // For unmatched paths: serve index.html but return 404 so search engines
  // do not index invalid URLs as soft-404s. Known SPA routes keep 200.
  app.use("/{*path}", (req, res) => {
    const status = knownRoutes.has(req.path) ? 200 : 404;
    res.status(status).sendFile(path.resolve(distPath, "index.html"));
  });
}
