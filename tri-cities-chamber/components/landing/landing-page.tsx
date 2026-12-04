import { Suspense } from "react";
import { TudoLogo } from "@/components/app-shell/tudo-logo";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";

import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { ThemeMenu } from "./theme-menu";
import { HideOnScrollHeader } from "./hide-on-scroll-header";
import { ContractStory } from "./story/contract-story";
import { LandingSections } from "./sections/landing-sections";

/**
 * Signs the user out and returns them to the landing page.
 */
async function googleSignOut() {
  "use server";

  await signOut({
    redirectTo: "/",
  });
}

/**
 * Displays Login and Sign Up buttons for visitors.
 * Displays Go to App and Sign Out for signed-in users.
 */
async function AuthButtons() {
  await connection();

  const session = await auth();

  if (session) {
    return (
      <>
        <Button
          render={<Link href="/home" />}
          nativeButton={false}
          variant="secondary"
          size="sm"
        >
          Go to app
        </Button>

        <form action={googleSignOut}>
          <Button
            type="submit"
            size="sm"
            className="bg-landing-login text-[hsl(var(--landing-login-foreground))] hover:bg-landing-login/90"
          >
            Sign out
          </Button>
        </form>
      </>
    );
  }

  return (
    <>
      <Button
        render={<Link href="/signup" />}
        nativeButton={false}
        variant="secondary"
        size="sm"
      >
        Sign Up
      </Button>

      <Button
        render={<Link href="/login" />}
        nativeButton={false}
        size="sm"
        className="bg-landing-login text-[hsl(var(--landing-login-foreground))] hover:bg-landing-login/90"
      >
        Login
      </Button>
    </>
  );
}

/**
 * Sends signed-in users to Home.
 * Sends visitors to the Sign Up page.
 */
async function StartNowButton() {
  await connection();

  const session = await auth();

  const destination = session ? "/home" : "/signup";

  return (
    <Button
      render={<Link href={destination} />}
      nativeButton={false}
      size="lg"
      className="gap-2 bg-landing-cta px-6 text-base text-[hsl(var(--landing-cta-foreground))] hover:bg-landing-cta/90"
    >
      Start now
      <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Button>
  );
}

/**
 * The Start now button, with a disabled copy while the session loads.
 */
function StartNow() {
  return (
    <Suspense
      fallback={
        <Button
          disabled
          size="lg"
          className="gap-2 bg-landing-cta px-6 text-base text-[hsl(var(--landing-cta-foreground))]"
        >
          Start now
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      }
    >
      <StartNowButton />
    </Suspense>
  );
}

/**
 * Main Tu-Do landing page: the header, the scroll story hero, then the sections below it.
 */
export function LandingPage() {
  return (
    <div className="lp-theme flex min-h-dvh flex-col bg-background text-foreground">
      {/* Header: sticks to the top, hides on scroll down, returns on scroll up */}
      <HideOnScrollHeader className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold"
          aria-label="Tu-Do home"
        >
          <TudoLogo priority alt="Tu-Do logo" className="h-10" />

          <span>Tu-Do</span>
        </Link>

        {/* Authentication and Theme */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/about"
            className="text-sm font-semibold underline-offset-4 hover:underline"
          >
            About
          </Link>

          <Suspense fallback={null}>
            <AuthButtons />
          </Suspense>

          <ThemeMenu />
        </div>
      </HideOnScrollHeader>

      <main className="flex-1">
        {/* Hero: scroll-driven contract story (components/landing/story) */}
        <ContractStory cta={<StartNow />} />

        {/* Problem, demo, steps, testimonial, team, closing CTA, FAQs (BEM styles) */}
        <LandingSections cta={<StartNow />} />
      </main>
    </div>
  );
}
