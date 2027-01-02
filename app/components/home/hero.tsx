
"use client";

import { useCallback, useState } from "react";
import { getImageProps } from "next/image";

import illuminatedAtelier from "@/app/assets/living-atelier-lit.webp";
import mobileAtelier from "@/app/assets/living-atelier-mobile.webp";

import HeroBrandReveal from "./hero-brand-reveal";
import "./hero.css";

export default function Hero() {
    const [imageReady, setImageReady] = useState(false);

    const handleImageLoad = useCallback(
        async (image: HTMLImageElement) => {
            try {
                await image.decode();
            } catch {
                // The image may already be decoded.
            }

            setImageReady(true);
        },
        []
    );

    const { props: desktopImageProps } = getImageProps({
        src: illuminatedAtelier,
        alt: "",
        sizes: "100vw",
        quality: 90,
    });

    const { props: mobileImageProps } = getImageProps({
        src: mobileAtelier,
        alt: "",
        sizes: "100vw",
        quality: 90,
    });

    return (
        <section
            className="pato-hero"
            aria-label="PATO fashion experience"
        >
            {/* Responsive showroom background */}
            <div
                className="pato-hero__background"
                aria-hidden="true"
            >
                <picture className="pato-hero__picture">
                    <source
                        media="(max-width: 640px)"
                        srcSet={mobileImageProps.srcSet}
                        sizes="100vw"
                    />

                    <img
                        {...desktopImageProps}
                        alt=""
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                        className="pato-hero__background-image"
                        onLoad={(event) => {
                            void handleImageLoad(
                                event.currentTarget
                            );
                        }}
                    />
                </picture>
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

            {/* Brand introduction */}
            <div className="pato-hero__content">
                <HeroBrandReveal isReady={imageReady} />
            </div>
        </section>
    );
}
