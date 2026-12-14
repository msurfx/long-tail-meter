import { cache } from "react";
import { getDashboard } from "./data";

/** One dashboard build per request, shared by every component that asks for it. */
export const getDashboardCached = cache(getDashboard);
