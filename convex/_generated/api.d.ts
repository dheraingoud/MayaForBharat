/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as alerts from "../alerts.js";
import type * as apps from "../apps.js";
import type * as builder from "../builder.js";
import type * as checks from "../checks.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as llm_keys from "../llm/keys.js";
import type * as llm_models from "../llm/models.js";
import type * as llm_nim from "../llm/nim.js";
import type * as members from "../members.js";
import type * as model_access from "../model/access.js";
import type * as model_auth from "../model/auth.js";
import type * as model_day from "../model/day.js";
import type * as model_delete from "../model/delete.js";
import type * as model_fields from "../model/fields.js";
import type * as model_files from "../model/files.js";
import type * as model_launch from "../model/launch.js";
import type * as model_plan from "../model/plan.js";
import type * as model_records from "../model/records.js";
import type * as model_recover from "../model/recover.js";
import type * as model_slug from "../model/slug.js";
import type * as model_usage from "../model/usage.js";
import type * as nightly from "../nightly.js";
import type * as photos from "../photos.js";
import type * as pipeline_agent from "../pipeline/agent.js";
import type * as pipeline_autofix from "../pipeline/autofix.js";
import type * as pipeline_brief from "../pipeline/brief.js";
import type * as pipeline_complete from "../pipeline/complete.js";
import type * as pipeline_critic from "../pipeline/critic.js";
import type * as pipeline_ideas from "../pipeline/ideas.js";
import type * as pipeline_imports from "../pipeline/imports.js";
import type * as pipeline_loop from "../pipeline/loop.js";
import type * as pipeline_packages from "../pipeline/packages.js";
import type * as pipeline_pages from "../pipeline/pages.js";
import type * as pipeline_policy from "../pipeline/policy.js";
import type * as pipeline_prompts from "../pipeline/prompts.js";
import type * as pipeline_suspense from "../pipeline/suspense.js";
import type * as pipeline_typecheck from "../pipeline/typecheck.js";
import type * as pipeline_workspace from "../pipeline/workspace.js";
import type * as problems from "../problems.js";
import type * as publish from "../publish.js";
import type * as push from "../push.js";
import type * as records from "../records.js";
import type * as review from "../review.js";
import type * as run from "../run.js";
import type * as speech from "../speech.js";
import type * as turns from "../turns.js";
import type * as usage from "../usage.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  apps: typeof apps;
  builder: typeof builder;
  checks: typeof checks;
  crons: typeof crons;
  http: typeof http;
  "llm/keys": typeof llm_keys;
  "llm/models": typeof llm_models;
  "llm/nim": typeof llm_nim;
  members: typeof members;
  "model/access": typeof model_access;
  "model/auth": typeof model_auth;
  "model/day": typeof model_day;
  "model/delete": typeof model_delete;
  "model/fields": typeof model_fields;
  "model/files": typeof model_files;
  "model/launch": typeof model_launch;
  "model/plan": typeof model_plan;
  "model/records": typeof model_records;
  "model/recover": typeof model_recover;
  "model/slug": typeof model_slug;
  "model/usage": typeof model_usage;
  nightly: typeof nightly;
  photos: typeof photos;
  "pipeline/agent": typeof pipeline_agent;
  "pipeline/autofix": typeof pipeline_autofix;
  "pipeline/brief": typeof pipeline_brief;
  "pipeline/complete": typeof pipeline_complete;
  "pipeline/critic": typeof pipeline_critic;
  "pipeline/ideas": typeof pipeline_ideas;
  "pipeline/imports": typeof pipeline_imports;
  "pipeline/loop": typeof pipeline_loop;
  "pipeline/packages": typeof pipeline_packages;
  "pipeline/pages": typeof pipeline_pages;
  "pipeline/policy": typeof pipeline_policy;
  "pipeline/prompts": typeof pipeline_prompts;
  "pipeline/suspense": typeof pipeline_suspense;
  "pipeline/typecheck": typeof pipeline_typecheck;
  "pipeline/workspace": typeof pipeline_workspace;
  problems: typeof problems;
  publish: typeof publish;
  push: typeof push;
  records: typeof records;
  review: typeof review;
  run: typeof run;
  speech: typeof speech;
  turns: typeof turns;
  usage: typeof usage;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
