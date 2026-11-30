"use client";
// Records speech, stops on silence, and hands the transcript back.
import { Loader2, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { encodeWav, silenceDetector, toBase64 } from "@/lib/voice/wav";
import { useLanguage } from "./language";

export type Transcribe = (audio: string) => Promise<string>;

async function toWav(blob: Blob) {
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    return toBase64(encodeWav(audio.getChannelData(0), audio.sampleRate));
  } finally {
    await context.close();
  }
}

async function record(onStop: (blob: Blob) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const frame = new Float32Array(analyser.fftSize);
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const finished = silenceDetector();
  const started = Date.now();

  const stop = () => recorder.state !== "inactive" && recorder.stop();
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(frame);
    if (finished(frame, Date.now() - started)) stop();
  }, 100);

  recorder.ondataavailable = (event) => chunks.push(event.data);
  recorder.onstop = () => {
    clearInterval(timer);
    stream.getTracks().forEach((track) => track.stop());
    void context.close();
    onStop(new Blob(chunks, { type: recorder.mimeType }));
  };
  recorder.start();
  return stop;
}

export function MicButton({ transcribe, onText, size = "lg" }: { transcribe: Transcribe; onText: (text: string) => void; size?: "lg" | "sm" }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"idle" | "recording" | "working">("idle");
  const [problem, setProblem] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const discard = useRef(false);

  useEffect(() => {
    discard.current = false;
    return () => {
      discard.current = true;
      stop.current?.();
    };
  }, []);

  const finish = async (blob: Blob) => {
    if (discard.current) return;
    setStatus("working");
    try {
      const text = await transcribe(await toWav(blob));
      if (text) onText(text);
      else setProblem(t.voice.nothing);
    } catch {
      setProblem(t.voice.failed);
    }
    setStatus("idle");
  };

  const toggle = async () => {
    if (status === "recording") return stop.current?.();
    setProblem("");
    try {
      stop.current = await record(finish);
      setStatus("recording");
    } catch {
      setProblem(t.voice.blocked);
    }
  };

  const label = status === "recording" ? t.voice.stop : t.voice.start;
  const Icon = status === "working" ? Loader2 : status === "recording" ? Square : Mic;

  return (
    <div className="relative flex flex-col items-center">
      <button type="button" onClick={() => void toggle()} disabled={status === "working"} aria-label={label} title={label} aria-pressed={status === "recording"}
        className={`flex shrink-0 items-center justify-center rounded-full bg-accent/10 transition active:scale-95 ${
          status === "recording" ? "bg-accent text-white" : "bg-accent/10 text-accent hover:bg-accent/15"
        } ${size === "lg" ? "size-16" : "size-9"}`}>
        <Icon className={`${size === "lg" ? "size-6" : "size-4"} ${status === "working" ? "animate-spin" : ""}`} strokeWidth={1.8} />
      </button>
      {status === "recording" && size === "lg" && <p className="mt-2 text-xs font-medium text-accent">{t.voice.listening}</p>}
      {problem && <p role="alert" className={`text-xs text-accent ${size === "lg" ? "mt-2" : "absolute bottom-full right-0 mb-1 w-40 rounded-2xl bg-surface p-3 shadow-xl"}`}>{problem}</p>}
    </div>
  );
}
