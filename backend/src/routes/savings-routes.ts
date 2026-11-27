import { Router } from "express";
import { getSavingsGoals, patchSavingsGoal, postSavingsContribution, postSavingsGoal, removeSavingsContribution, removeSavingsGoal } from "../controllers/savings-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route target tabungan dan setorannya; semuanya wajib login.
export const savingsRoutes = Router();
savingsRoutes.use(authRequired);
savingsRoutes.get("/", getSavingsGoals);
savingsRoutes.post("/", postSavingsGoal);
savingsRoutes.patch("/:goalId", patchSavingsGoal);
savingsRoutes.delete("/:goalId", removeSavingsGoal);
savingsRoutes.post("/:goalId/contributions", postSavingsContribution);
savingsRoutes.delete("/:goalId/contributions/:contributionId", removeSavingsContribution);
