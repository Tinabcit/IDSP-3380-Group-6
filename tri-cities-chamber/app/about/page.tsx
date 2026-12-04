import type { Metadata } from "next";

import { AboutPage } from "@/components/about/about-page";

export const metadata: Metadata = {
  title: "About Tu-Do",
};

/** Page at "/about": what Tu-Do is, the Tri-Cities, and our client. */
export default function About() {
  return <AboutPage />;
}
