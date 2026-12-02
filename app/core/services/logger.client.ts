import pino from "pino";
import { config } from "~/core/config/config";

export const logger = pino({
  level: config().LOG_LEVEL,
  browser: { asObject: true },
});
