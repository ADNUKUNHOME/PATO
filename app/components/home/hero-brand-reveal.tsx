
"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export default function HeroBrandReveal() {
    const container = useRef<HTMLDivElement>(null);
    const position = useRef<HTMLDivElement>(null);
    const brand = useRef<HTMLDivElement>(null);
    const halo = useRef<HTMLDivElement>(null);
    const light = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            if (
                !position.current ||
                !brand.current ||
                !halo.current ||
                !light.current
            ) return;

            const mm = gsap.matchMedia();

            mm.add(
                "(prefers-reduced-motion: no-preference)",
                () => {
                    // Initial large central composition
                    gsap.set(position.current, {
                        top: "50%",
                        scale: 2,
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

                    // 1. Large PATO brand reveal
                    timeline.to(brand.current, {
                        autoAlpha: 1,
                        y: 0,
                        duration: 1.4,
                        ease: "power3.out",
                    });

                    // 2. Let the large brand breathe
                    timeline.to({}, {
                        duration: 0.9,
                    });

                    // 3. Move and reduce the entire wordmark
                    timeline.to(
                        position.current,
                        {
                            top: "58%",
                            scale: 0.80,
                            duration: 2,
                            ease: "power3.inOut",
                        }
                    );

                    // 4. Activate architectural illumination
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

                    return () => timeline.kill();
                }
            );

            // Accessibility: show the final composition immediately
            mm.add(
                "(prefers-reduced-motion: reduce)",
                () => {
                    gsap.set(position.current, {
                        top: "58%",
                        scale: 0.80,
                    });

                    gsap.set(brand.current, {
                        autoAlpha: 1,
                        y: 0,
                    });

                    gsap.set(halo.current, {
                        autoAlpha: 1,
                        scale: 1,
                    });

                    gsap.set(light.current, {
                        autoAlpha: 1,
                    });
                }
            );

            return () => mm.revert();
        },
        { scope: container }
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
