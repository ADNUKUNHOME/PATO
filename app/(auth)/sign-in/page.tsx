
import type { Metadata } from "next";
import Link from "next/link";
import {
    ArrowUpRight,
    MoveDownRight,
} from "lucide-react";

import SignInForm from "@/app/components/auth/sign-in-form";
import { Suspense } from "react";
import AuthRedirectGuard from "@/app/components/auth/auth-redirect-guard";


export const metadata: Metadata = {
    title: "Sign In",
    description:
        "Return to your PATO space. Discover everyday fashion from a different perspective.",
    robots: {
        index: false,
        follow: false,
    },
};

export default async function SignInPage() {

    return (
        <>
            <Suspense fallback={null}>
                <AuthRedirectGuard />
            </Suspense>

            <main className="relative min-h-dvh overflow-hidden bg-(--pato-auth-background) font-brand text-pato-forest">

                {/* Editorial masthead */}
                <header className="relative z-20 flex items-start justify-between px-6 py-7 sm:px-10 sm:py-9 lg:px-16 xl:px-24">
                    <Link
                        href="/"
                        aria-label="PATO homepage"
                        className="group inline-flex flex-col"
                    >
                        <span className="font-editorial text-[3.4rem] font-semibold leading-[0.78] tracking-[-0.09em] sm:text-[4rem]">
                            PATO<span className="text-[#68734B]">.</span>
                        </span>

                        <span className="mt-2 pl-1 text-[9px] font-bold tracking-[0.42em] text-pato-forest/55">
                            COM
                        </span>
                    </Link>

                    <div className="flex flex-col items-end gap-3">
                        <span className="hidden text-right text-[9px] font-bold leading-5 tracking-[0.18em] text-pato-forest/45 sm:block">
                            EST. IN EVERYDAY
                            <br />
                            DESIGNED DIFFERENTLY
                        </span>

                        <Link
                            href="/"
                            className="group inline-flex items-center gap-2 text-[9px] font-bold tracking-[0.15em] text-pato-forest/65 transition-colors hover:text-pato-forest"
                        >
                            BACK TO STORE

                            <ArrowUpRight
                                size={14}
                                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            />
                        </Link>
                    </div>
                </header>

                {/* Main editorial composition */}
                <section className="relative mx-auto grid w-full max-w-[1600px] grid-cols-1 px-6 pb-10 sm:px-10 lg:min-h-[calc(100dvh-125px)] lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:px-16 lg:pb-16 xl:px-24">

                    {/* Decorative editorial background */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[38%] top-[8%] hidden size-[min(38vw,540px)] rounded-full border border-pato-forest/8 lg:block"
                    >
                        <div className="absolute inset-[14%] rounded-full border border-pato-forest/[0.07]" />
                        <div className="absolute inset-[29%] rounded-full border border-[#68734B]/15" />
                        <div className="absolute inset-[44%] rounded-full border border-pato-forest/6" />
                    </div>

                    {/* Left editorial statement */}
                    <div className="relative z-10 flex flex-col justify-center pb-12 pt-10 lg:min-h-162.5 lg:pb-20 lg:pt-10">

                        <div className="mb-8 flex items-center gap-3">
                            <span className="h-px w-9 bg-[#68734B]" />

                            <span className="text-[9px] font-bold tracking-[0.25em] text-[#77745F]">
                                GOOD TO HAVE YOU BACK
                            </span>
                        </div>

                        <div className="relative">
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -left-3 -top-24 select-none font-editorial text-[clamp(10rem,24vw,21rem)] font-semibold leading-none tracking-[-0.12em] text-pato-forest/[0.035] lg:-left-8 lg:-top-36"
                            >
                                02
                            </span>

                            <h1 className="relative font-editorial text-[clamp(4.8rem,10vw,9.5rem)] font-normal leading-[0.79] tracking-[-0.075em]">
                                Your
                                <br />
                                world.
                                <br />
                                <span className="italic text-[#68734B]">
                                    Again.
                                </span>
                            </h1>
                        </div>

                        <p className="mt-9 max-w-77.5 text-xs leading-7 text-[#77745F] sm:text-sm">
                            Your space. Your choices. Your perspective.
                            Pick up where your everyday style left off.
                        </p>

                        <div className="mt-12 hidden items-center gap-4 lg:flex">
                            <span className="grid size-10 place-items-center rounded-full border border-pato-forest/20">
                                <MoveDownRight
                                    size={15}
                                    className="text-[#68734B]"
                                />
                            </span>

                            <span className="text-[9px] font-bold tracking-[0.18em] text-pato-forest/45">
                                THE EVERYDAY CONTINUES
                            </span>
                        </div>

                        {/* Vertical editorial marker */}
                        <div className="absolute bottom-12 right-12 hidden h-40 w-px bg-pato-forest/10 lg:block">
                            <span className="absolute -right-3 bottom-0 font-editorial text-sm italic text-[#68734B]">
                                02
                            </span>
                        </div>
                    </div>

                    {/* Sign-in access environment */}
                    <div className="relative z-10 lg:pl-10 xl:pl-16">
                        <div className="relative overflow-hidden bg-pato-forest px-6 py-9 text-pato-ivory sm:px-10 sm:py-12 lg:px-12 lg:py-14 xl:px-16">

                            {/* Panel artwork */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-28 -top-28 size-72 rounded-full border border-pato-ivory/9"
                            >
                                <div className="absolute inset-[20%] rounded-full border border-pato-ivory/[0.07]" />
                                <div className="absolute inset-[40%] rounded-full border border-pato-olive/20" />
                            </div>

                            <div className="relative z-10">

                                {/* Panel identity */}
                                <div className="mb-12 flex items-center justify-between border-b border-pato-ivory/15 pb-5">
                                    <div>
                                        <p className="text-[9px] font-bold tracking-[0.2em] text-pato-olive">
                                            YOUR PERSONAL SPACE
                                        </p>

                                        <p className="mt-2 font-editorial text-2xl italic text-pato-ivory/75">
                                            Welcome back.
                                        </p>
                                    </div>

                                    <span className="font-editorial text-2xl italic text-pato-olive">
                                        002
                                    </span>
                                </div>

                                {/* Form introduction */}
                                <div className="mb-10">
                                    <p className="mb-4 text-[9px] font-bold tracking-[0.2em] text-pato-olive">
                                        ACCOUNT ACCESS / 002
                                    </p>

                                    <h2 className="font-editorial text-[clamp(2.8rem,5vw,4.5rem)] font-normal leading-[0.9] tracking-[-0.055em]">
                                        Come on
                                        <br />
                                        <span className="italic text-pato-olive">
                                            in.
                                        </span>
                                    </h2>

                                    <p className="mt-5 max-w-75 text-xs leading-6 text-pato-ivory/55">
                                        Sign in to continue your PATO experience.
                                    </p>
                                </div>

                                <SignInForm />

                                {/* Panel signature */}
                                <div className="mt-12 flex items-center justify-between border-t border-pato-ivory/15 pt-5">
                                    <span className="text-[8px] font-bold tracking-[0.18em] text-pato-ivory/35">
                                        PATO / THE RETURN
                                    </span>

                                    <span className="font-editorial text-lg italic text-pato-olive">
                                        Be different.
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Offset editorial caption */}
                        <div className="flex items-center justify-between px-1 pt-5">
                            <span className="text-[8px] font-bold tracking-[0.16em] text-pato-forest/45">
                                A DIFFERENT PERSPECTIVE
                            </span>

                            <span className="font-editorial text-sm italic text-[#68734B]">
                                Everyday, your way.
                            </span>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="relative z-10 mx-6 flex items-center justify-between border-t border-pato-forest/15 py-5 sm:mx-10 lg:mx-16 xl:mx-24">
                    <span className="text-[9px] tracking-[0.14em] text-[#77745F]">
                        © PATO.COM
                    </span>

                    <span className="hidden font-editorial text-lg italic text-[#68734B] sm:block">
                        Wear your own perspective.
                    </span>

                    <Link
                        href="/sign-up"
                        className="text-[9px] font-bold tracking-[0.14em] text-pato-forest/65 underline underline-offset-4 transition-colors hover:text-pato-forest"
                    >
                        JOIN PATO
                    </Link>
                </footer>
            </main>
        </>
    );
}