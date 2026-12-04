"use client";

import Tilt from "react-parallax-tilt";

import "./imagery-card.css";

type ImageryCardProps = {
  image: string;
  heading: string;
  subheading?: string;
};

export default function ImageryCard({
  image,
  heading,
  subheading,
}: ImageryCardProps) {
  return (
    <Tilt perspective={400}>
      <div className="imagery-card">
        <img src={image} alt={heading} className="imagery-card__image" />
        <div className="imagery-card__overlay" aria-hidden="true" />
        <h2 className="imagery-card__heading">{heading}</h2>
        {subheading && <p className="imagery-card__subheading">{subheading}</p>}
      </div>
    </Tilt>
  );
}
