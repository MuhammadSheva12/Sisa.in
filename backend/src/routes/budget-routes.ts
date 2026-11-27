import { Router } from "express";
import { getBudgets, putBudget, removeBudget } from "../controllers/budget-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route anggaran bulanan; semuanya wajib login.
export const budgetRoutes = Router();
budgetRoutes.use(authRequired);
budgetRoutes.get("/", getBudgets);
budgetRoutes.put("/", putBudget);
budgetRoutes.delete("/:id", removeBudget);
