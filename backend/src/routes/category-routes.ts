import { Router } from "express";
import { getCategories, patchCategory, postCategory, removeCategory } from "../controllers/category-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route kategori; semuanya wajib login.
export const categoryRoutes = Router();
categoryRoutes.use(authRequired);
categoryRoutes.get("/", getCategories);
categoryRoutes.post("/", postCategory);
categoryRoutes.patch("/:id", patchCategory);
categoryRoutes.delete("/:id", removeCategory);
