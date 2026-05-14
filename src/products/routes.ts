import { Router } from "express";

import { validateBody } from "../middleware/validateBody.js";
import * as products from "./controllers.js";
import { productInputSchema } from "./schemas.js";

export const productsRouter = Router();

productsRouter.get("/", products.listProducts);
productsRouter.post("/", validateBody(productInputSchema), products.createProduct);
productsRouter.get("/:id", products.getProduct);
productsRouter.put("/:id", validateBody(productInputSchema), products.updateProduct);
productsRouter.delete("/:id", products.deleteProduct);
