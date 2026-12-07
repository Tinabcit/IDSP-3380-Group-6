/*
 * The Tu-Do team, shared by the landing page and the About page.
 * Each entry is the props for one ImageryCard. Headshots live in /public.
 */

/** One person on the team, shaped like ImageryCard's props. */
export type TeamMember = {
  image: string;
  heading: string;
  subheading: string;
};

export const TEAM: readonly TeamMember[] = [
  { image: "/Phill_Headshot.png", heading: "Phill", subheading: "Product Designer" },
  { image: "/Renzo_Headshot.png", heading: "Renzo", subheading: "Product Designer" },
  { image: "/John_Headshot.png", heading: "John", subheading: "Product Designer" },
  { image: "/Ria_Headshot.png", heading: "Ria", subheading: "Developer" },
  { image: "/Shervin_Headshot.png", heading: "Shervin", subheading: "Developer" },
  { image: "/Tina_Headshot.png", heading: "Tina", subheading: "Developer" },
];
