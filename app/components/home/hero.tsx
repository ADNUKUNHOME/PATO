
import Image from "next/image";
import livingAtelier from "@/app/assets/living-atelier.webp";

import HeroBrandReveal from "./hero-brand-reveal";
import "./hero.css";

export default function Hero() {
    return (
        <section
            className="pato-hero"
            aria-label="PATO fashion experience"
        >
            <div
                className="pato-hero__background"
                aria-hidden="true"
            >
                <Image
                    src={livingAtelier}
                    alt=""
                    fill
                    preload
                    placeholder="blur"
                    sizes="100vw"
                    className="pato-hero__background-image"
                />
            </div>

            {/* Atmospheric lighting */}
            <div
                className="pato-hero__atmosphere"
                aria-hidden="true"
            />

            {/* Cinematic shadows */}
            <div
                className="pato-hero__foreground"
                aria-hidden="true"
            />

            {/* Fine texture */}
            <div
                className="pato-hero__texture"
                aria-hidden="true"
            />

            {/* Brand animation */}
            <div className="pato-hero__content">
                <HeroBrandReveal />
            </div>
        </section>
    );
}
