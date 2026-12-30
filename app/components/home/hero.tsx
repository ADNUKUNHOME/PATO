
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
            />

            <div
                className="pato-hero__atmosphere"
                aria-hidden="true"
            />

            <div
                className="pato-hero__foreground"
                aria-hidden="true"
            />

            <div
                className="pato-hero__texture"
                aria-hidden="true"
            />

            <div className="pato-hero__content">
                <HeroBrandReveal />
            </div>
        </section>
    );
}
