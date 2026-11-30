"use client";
// Toolbar above the live app: versions, address bar, device switch and point-to-edit.
import { ArrowUpRight, ChevronLeft, ChevronRight, Monitor, MousePointerClick, RotateCw, Smartphone } from "lucide-react";
import type { PreviewRoute } from "@/lib/preview/messages";
import { useLanguage } from "../maya/language";

type Props = {
  route: PreviewRoute | null;
  phone: boolean;
  pointing: boolean;
  running: boolean;
  versions: { _id: string; note: string }[];
  liveUrl: string;
  onNavigate: (to: string) => void;
  onReload: () => void;
  onPhone: () => void;
  onPoint: () => void;
  onRestore: (versionId: string) => void;
};

const TOOL = "grid size-7 shrink-0 place-items-center rounded-full text-muted transition hover:bg-canvas hover:text-ink disabled:opacity-40";

export function PreviewToolbar({ route, phone, pointing, running, versions, liveUrl, onNavigate, onReload, onPhone, onPoint, onRestore }: Props) {
  const { t } = useLanguage();

  return (
    <div className="flex h-11 shrink-0 items-center gap-2 px-2">
      <select aria-label={t.builder.versions} value="" disabled={running || versions.length < 2}
        onChange={(event) => onRestore(event.target.value)}
        className="w-28 shrink-0 truncate rounded-full bg-transparent px-2 py-1 text-xs font-medium max-sm:hidden">
        <option value="">{t.builder.latest}</option>
        {versions.slice(1).map((version) => (
          <option key={version._id} value={version._id}>{t.builder.restore}: {version.note.slice(0, 40)}</option>
        ))}
      </select>

      <div className="mx-auto flex h-8 min-w-0 max-w-lg flex-1 items-center gap-0.5 rounded-full bg-canvas px-1">
        <button type="button" aria-label={t.builder.back} onClick={() => onNavigate("-1")} className={`${TOOL} max-sm:hidden`}><ChevronLeft className="size-4" /></button>
        <button type="button" aria-label={t.builder.forward} onClick={() => onNavigate("1")} className={`${TOOL} max-sm:hidden`}><ChevronRight className="size-4" /></button>
        <button type="button" onClick={onPhone} aria-label={phone ? t.builder.desktop : t.builder.phone} aria-pressed={phone} className={TOOL}>
          {phone ? <Monitor className="size-4" /> : <Smartphone className="size-4" />}
        </button>
        <select aria-label={t.builder.pagesLabel} value={route?.path ?? "/"} onChange={(event) => onNavigate(event.target.value)}
          className="min-w-0 flex-1 truncate bg-transparent px-2 font-mono text-xs">
          {(route?.routes ?? [{ path: "/", label: "/" }]).map((entry) => <option key={entry.path} value={entry.path}>{entry.path}</option>)}
        </select>
        {liveUrl && <a href={liveUrl} target="_blank" rel="noreferrer" aria-label={t.publish.open} className={TOOL}><ArrowUpRight className="size-4" /></a>}
        <button type="button" onClick={onReload} aria-label={t.builder.reload} className={TOOL}><RotateCw className="size-3.5" /></button>
      </div>

      <button type="button" disabled={running} onClick={onPoint} aria-pressed={pointing} title={t.builder.point}
        className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition hover:bg-canvas disabled:opacity-40 ${pointing ? "text-accent" : "text-muted"}`}>
        <MousePointerClick className="size-4" />
        <span className="max-lg:sr-only">{t.builder.point}</span>
      </button>
    </div>
  );
}
