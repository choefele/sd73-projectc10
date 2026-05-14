import { Router } from "express";

import { validateBody } from "../middleware/validateBody.js";
import * as users from "./controllers.js";
import { userInputSchema } from "./schemas.js";

export const usersRouter = Router();

usersRouter.get("/", users.listUsers);
usersRouter.post("/", validateBody(userInputSchema), users.createUser);
usersRouter.get("/:id", users.getUser);
usersRouter.put("/:id", validateBody(userInputSchema), users.updateUser);
usersRouter.delete("/:id", users.deleteUser);
