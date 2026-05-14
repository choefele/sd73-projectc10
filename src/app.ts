import express from "express";
import swaggerUi from "swagger-ui-express";

import { categoriesRouter } from "./categories/routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { openApiDocument } from "./openapi.js";
import { ordersRouter } from "./orders/routes.js";
import { productsRouter } from "./products/routes.js";
import { usersRouter } from "./users/routes.js";

export const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/openapi.json", (_req, res) => {
  res.json(openApiDocument);
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use("/users", usersRouter);
app.use("/categories", categoriesRouter);
app.use("/products", productsRouter);
app.use("/orders", ordersRouter);

app.use(errorHandler);
