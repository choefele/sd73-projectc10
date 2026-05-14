import { Router } from "express";

import { validateBody } from "../middleware/validateBody.js";
import * as orders from "./controllers.js";
import { orderInputSchema } from "./schemas.js";

export const ordersRouter = Router();

ordersRouter.get("/", orders.listOrders);
ordersRouter.post("/", validateBody(orderInputSchema), orders.createOrder);
ordersRouter.get("/:id", orders.getOrder);
ordersRouter.put("/:id", validateBody(orderInputSchema), orders.updateOrder);
ordersRouter.delete("/:id", orders.deleteOrder);
