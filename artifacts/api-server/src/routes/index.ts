import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import profilesRouter from "./profiles";
import analysesRouter from "./analyses";
import alertsRouter from "./alerts";
import companionRouter from "./companion";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(profilesRouter);
router.use(analysesRouter);
router.use(alertsRouter);
router.use(companionRouter);
router.use(insightsRouter);

export default router;
