import { Router } from "express";

import { validateBody } from "../middleware/validateBody.js";
import * as categories from "./controllers.js";
import { categoryInputSchema } from "./schemas.js";

export const categoriesRouter = Router();

categoriesRouter.get("/", categories.listCategories);
categoriesRouter.post("/", validateBody(categoryInputSchema), categories.createCategory);
categoriesRouter.get("/:id", categories.getCategory);
categoriesRouter.put("/:id", validateBody(categoryInputSchema), categories.updateCategory);
categoriesRouter.delete("/:id", categories.deleteCategory);
