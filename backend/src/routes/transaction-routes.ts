import { Router } from "express";
import { getTransactionById, getTransactions, patchTransaction, postTransaction, removeTransaction } from "../controllers/transaction-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route transaksi; semuanya wajib login.
export const transactionRoutes = Router();
transactionRoutes.use(authRequired);
transactionRoutes.get("/", getTransactions);
transactionRoutes.post("/", postTransaction);
transactionRoutes.get("/:id", getTransactionById);
transactionRoutes.patch("/:id", patchTransaction);
transactionRoutes.delete("/:id", removeTransaction);
