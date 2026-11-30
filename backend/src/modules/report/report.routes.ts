import { Router } from "express";
import * as controller from "./report.controller";

const router = Router();

router.get("/monthly", controller.monthly);
router.get("/yearly", controller.yearly);

export default router;
