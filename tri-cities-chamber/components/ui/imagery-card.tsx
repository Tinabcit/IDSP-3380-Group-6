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
    <Tilt perspective={1000}>
      <article className="imagery-card">
        <img src={image} alt="" className="imagery-card__image" />
        <div className="imagery-card__overlay" aria-hidden="true" />
        <h3 className="imagery-card__heading">{heading}</h3>
        {subheading && <p className="imagery-card__subheading">{subheading}</p>}
      </article>
    </Tilt>
  );
}
