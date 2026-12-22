"use client";
// The people who joined an app: let them in, remove them, or ask first.
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLanguage } from "./language";

export function AppMembers({ appId, act }: { appId: Id<"apps">; act: (work: Promise<unknown>) => Promise<unknown> }) {
  const { t } = useLanguage();
  const data = useQuery(api.members.list, { appId });
  const setStatus = useMutation(api.members.setStatus);
  const setAskFirst = useMutation(api.members.setAskFirst);
  if (!data) return null;

  const order = { waiting: 0, active: 1, removed: 2 };
  const members = [...data.members].sort((a, b) => order[a.status] - order[b.status]);

  return (
    <section className="grid gap-4 rounded-[2rem] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{t.members.title} <span className="text-sm font-normal text-muted">({members.filter((member) => member.status === "active").length})</span></h2>
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={data.askFirst} onChange={(event) => void act(setAskFirst({ appId, askFirst: event.target.checked }))} className="size-4 accent-accent" />
          {t.members.askFirst}
        </label>
      </div>
      {members.length === 0 && <p className="text-sm text-muted">{t.members.none}</p>}
      <ul className="divide-y divide-line">
        {members.map((member) => (
          <li key={member._id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <div className="min-w-40 flex-1">
              <p className={`font-medium break-words ${member.status === "removed" ? "text-muted line-through" : ""}`}>{member.name}</p>
              {member.email && <p className="break-all text-xs text-muted">{member.email}</p>}
            </div>
            {member.status !== "active" && (
              <button type="button" onClick={() => void act(setStatus({ memberId: member._id, status: "active" }))} className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98]">{t.members.letIn}</button>
            )}
            {member.status !== "removed" && (
              <button type="button" onClick={() => (member.status === "waiting" || confirm(`${t.members.confirmRemove} ${member.name}`)) && void act(setStatus({ memberId: member._id, status: "removed" }))} className="px-2 py-2 text-xs text-muted hover:text-accent">
                {member.status === "waiting" ? t.members.refuse : t.members.remove}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
