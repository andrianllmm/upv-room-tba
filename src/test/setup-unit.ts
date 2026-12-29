import { mock } from "bun:test";
import * as uplbConfig from "./uplb-campus.config";

mock.module("../campus.config.ts", () => ({ ...uplbConfig }));
