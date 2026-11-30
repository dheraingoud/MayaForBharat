// Clerk sign-in screen.
import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <SignIn />
    </main>
  );
}
