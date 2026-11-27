import { Router } from "express";
import { getSummary } from "../controllers/dashboard-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route ringkasan dasbor; wajib login.
export const dashboardRoutes = Router();
dashboardRoutes.use(authRequired);
dashboardRoutes.get("/summary", getSummary);
