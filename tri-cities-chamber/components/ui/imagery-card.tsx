"use client";

import Tilt from "react-parallax-tilt";

import "./imagery-card.css";

type ImageryCardProps = {
  image: string;
  heading: string;
  subheading?: string;
};

/** A tilting card with a full-bleed image, a heading and an optional subheading. */
export default function ImageryCard({
  image,
  heading,
  subheading,
}: ImageryCardProps) {
  return (
    <Tilt perspective={400}>
      <article className="imagery-card">
        {/* Empty alt: the heading below already names the person, so screen readers don't read it twice. */}
        <img src={image} alt="" className="imagery-card__image" />
        <div className="imagery-card__overlay" aria-hidden="true" />
        <h3 className="imagery-card__heading">{heading}</h3>
        {subheading && <p className="imagery-card__subheading">{subheading}</p>}
      </article>
    </Tilt>
  );
}
