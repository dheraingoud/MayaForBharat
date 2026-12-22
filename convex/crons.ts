// Scheduled maintenance.
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("fail stalled turns", { minutes: 1 }, internal.turns.sweep, {});
crons.daily("build one golden idea", { hourUTC: 21, minuteUTC: 30 }, internal.nightly.start, {});

export default crons;
