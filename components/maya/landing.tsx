"use client";
// The landing screen: composes hero and sections and starts a build.
import { useAction, useConvexAuth, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { Hero } from "./hero";
import { Navigation } from "./navigation";
import { ClosingCta, Features, Footer } from "./sections";
import { ShaderBackground } from "./shader-background";

const UNSENT = "maya-unsent-idea";

export function Landing() {
  const router = useRouter();
  const create = useMutation(api.builder.createFromIdea);
  const { isAuthenticated } = useConvexAuth();
  const [problem, setProblem] = useState("");
  const speech = useAction(api.speech.transcribe);

  const refused = (error: { data?: string; message: string }, idea?: string) => {
    const reason = error.data ?? error.message;
    if (!reason.includes("Sign in to continue")) return setProblem(reason);
    if (idea) sessionStorage.setItem(UNSENT, idea);
    router.push("/sign-in");
  };

  const send = (idea: string) =>
    void create({ idea }).then((appId) => router.push(`/build/${appId}`)).catch((error) => refused(error, idea));

  const start = (idea: string) => {
    setProblem("");
    send(idea);
  };

  useEffect(() => {
    const idea = isAuthenticated && sessionStorage.getItem(UNSENT);
    if (!idea) return;
    sessionStorage.removeItem(UNSENT);
    send(idea);
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  const transcribe = (audio: string) =>
    speech({ audio }).catch((error: Error) => {
      refused(error);
      throw error;
    });

  return (
    <>
      <ShaderBackground />
      <Navigation />
      <main>
        {problem && <p role="alert" className="mx-auto mt-4 w-fit rounded-xl border border-line bg-surface px-4 py-2 text-sm text-accent">{problem}</p>}
        <Hero onBuild={start} transcribe={transcribe} />
        <Features />
        <ClosingCta onStart={() => scrollTo({ top: 0, behavior: "smooth" })} />
      </main>
      <Footer />
    </>
  );
}
