// Scheduled maintenance.
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("fail stalled turns", { minutes: 1 }, internal.turns.sweep, {});

export default crons;
