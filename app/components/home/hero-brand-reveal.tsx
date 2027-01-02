
"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

type HeroBrandRevealProps = {
    isReady: boolean;
};

export default function HeroBrandReveal({
    isReady,
}: HeroBrandRevealProps) {
    const container = useRef<HTMLDivElement>(null);
    const position = useRef<HTMLDivElement>(null);
    const brand = useRef<HTMLDivElement>(null);
    const halo = useRef<HTMLDivElement>(null);
    const light = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            if (
                !isReady ||
                !position.current ||
                !brand.current ||
                !halo.current ||
                !light.current
            ) {
                return;
            }

            const mm = gsap.matchMedia();

            const prepareAnimation = (
                initialScale: number,
                finalTop: string
            ) => {
                gsap.set(position.current, {
                    top: "50%",
                    scale: initialScale,
                });

                gsap.set(brand.current, {
                    autoAlpha: 0,
                    y: 24,
                });

                gsap.set(halo.current, {
                    autoAlpha: 0,
                    scale: 0.75,
                });

                gsap.set(light.current, {
                    autoAlpha: 0,
                });

                const timeline = gsap.timeline();

                // 1. Reveal the PATO wordmark
                timeline.to(brand.current, {
                    autoAlpha: 1,
                    y: 0,
                    duration: 1.4,
                    ease: "power3.out",
                });

                // 2. Let the brand breathe
                timeline.to({}, {
                    duration: 0.9,
                });

                // 3. Move the wordmark into its final position
                timeline.to(position.current, {
                    top: finalTop,
                    scale: 0.80,
                    duration: 2,
                    ease: "power3.inOut",
                });

                // 4. Activate the brand illumination
                timeline.to(
                    light.current,
                    {
                        autoAlpha: 1,
                        duration: 1.4,
                        ease: "sine.out",
                    },
                    "-=1.1"
                );

                timeline.to(
                    halo.current,
                    {
                        autoAlpha: 1,
                        scale: 1,
                        duration: 1.5,
                        ease: "power2.out",
                    },
                    "<"
                );

                return timeline;
            };

            // DESKTOP: introduce the brand, then remove it.
            mm.add(
                "(prefers-reduced-motion: no-preference) and (min-width: 641px)",
                () => {
                    const timeline = prepareAnimation(2, "55.5%");

                    timeline.to({}, {
                        duration: 1.2,
                    });

                    // Fade the brand quickly while it is still moving.
                    timeline.to(
                        brand.current,
                        {
                            autoAlpha: 0,
                            duration: 0.35,
                            ease: "power2.in",
                        },
                        "-=1.7"
                    );

                    // Fade the illumination after the brand begins disappearing.
                    timeline.to(
                        [halo.current, light.current],
                        {
                            autoAlpha: 0,
                            duration: 2.2,
                            ease: "power2.inOut",
                        }
                    );

                    return () => timeline.kill();
                }
            );

            // MOBILE: introduce the brand and keep it visible.
            mm.add(
                "(prefers-reduced-motion: no-preference) and (max-width: 640px)",
                () => {
                    const timeline = prepareAnimation(1.35, "54%");

                    return () => timeline.kill();
                }
            );

            // Reduced motion: show the final mobile brand immediately.
            mm.add(
                "(prefers-reduced-motion: reduce)",
                () => {
                    const isMobile = window.matchMedia(
                        "(max-width: 640px)"
                    ).matches;

                    gsap.set(position.current, {
                        top: isMobile ? "54%" : "55.5%",
                        scale: 0.80,
                    });

                    gsap.set(brand.current, {
                        autoAlpha: isMobile ? 1 : 0,
                        y: 0,
                    });

                    gsap.set(halo.current, {
                        autoAlpha: isMobile ? 1 : 0,
                        scale: 1,
                    });

                    gsap.set(light.current, {
                        autoAlpha: isMobile ? 1 : 0,
                    });
                }
            );

            return () => mm.revert();
        },
        {
            scope: container,
            dependencies: [isReady],
            revertOnUpdate: true,
        }
    );

    return (
        <div
            ref={container}
            className="pato-hero__brand-layer"
        >
            <div
                ref={position}
                className="pato-hero__brand-position"
            >
                <div
                    ref={light}
                    className="pato-hero__brand-light"
                    aria-hidden="true"
                />

                <div
                    ref={halo}
                    className="pato-hero__brand-halo"
                    aria-hidden="true"
                />

                <div
                    ref={brand}
                    className="pato-hero__brand"
                >
                    <h2
                        className="pato-hero__wordmark"
                        aria-label="PATO dot com"
                    >
                        <span className="pato-hero__wordmark-main">
                            PATO
                        </span>

                        <span className="pato-hero__wordmark-suffix">
                            .COM
                        </span>
                    </h2>
                </div>
            </div>
        </div>
    );
}
