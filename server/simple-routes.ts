import type { Express } from "express";
import { createServer, type Server } from "http";
import authRouter, { initializeEmailTransporter } from "./routes/mysql-auth";
import documentsRouter from "./routes/documents";
import changeRequestsRouter from "./routes/change-requests";
import adminStatsRouter from "./routes/admin-stats";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Initialize email transporter
  try {
    initializeEmailTransporter();
  } catch (error) {
    console.error('Failed to initialize email transporter:', error);
  }

  // Mount auth routes
  app.use('/api/auth', authRouter);

  // Mount document routes
  app.use('/api/documents', documentsRouter);

  // Mount change request routes
  app.use('/api/change-requests', changeRequestsRouter);

  // Mount admin routes
  app.use('/api/admin', adminStatsRouter);

  const httpServer = createServer(app);
  return httpServer;
}
