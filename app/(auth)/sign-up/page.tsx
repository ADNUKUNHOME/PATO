
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import SignUpForm from "@/app/components/auth/sign-up-form";
import { Suspense } from "react";
import AuthRedirectGuard from "@/app/components/auth/auth-redirect-guard";

export const metadata: Metadata = {
    title: "Create Your Account",
    description:
        "Create your PATO account and discover everyday fashion from a different perspective.",
    robots: {
        index: false,
        follow: false,
    },
};

export default async function SignUpPage() {

    return (
        <>
            <Suspense fallback={null}>
                <AuthRedirectGuard />
            </Suspense>

            <main className="grid min-h-dvh grid-cols-1 font-brand lg:grid-cols-[0.92fr_1.08fr]">

                {/* Editorial brand environment */}
                <section
                    className="
          relative flex min-h-87.5 flex-col
          overflow-hidden bg-pato-forest
          px-6 py-7 text-pato-ivory
          sm:px-10 sm:py-9
          lg:min-h-dvh lg:px-14 lg:py-10
          xl:px-20
        "
                >
                    {/* Background artwork */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-44 top-[16%] aspect-square w-[min(90vw,680px)] rounded-full border border-pato-ivory/10"
                    >
                        <div className="absolute inset-[12%] rounded-full border border-pato-ivory/9" />
                        <div className="absolute inset-[25%] rounded-full border border-pato-olive/25" />
                        <div className="absolute inset-[38%] rounded-full border border-pato-ivory/8" />

                        <div className="absolute left-1/2 top-0 h-full w-px bg-pato-ivory/6" />
                        <div className="absolute left-0 top-1/2 h-px w-full bg-pato-ivory/6" />
                    </div>

                    {/* Oversized background typography */}
                    <div
                        aria-hidden="true"
                        className="
            pointer-events-none absolute
            -bottom-16 -left-5 select-none
            font-editorial text-[clamp(18rem,37vw,35rem)]
            font-semibold leading-[0.7]
            tracking-[-0.11em] text-pato-ivory/[0.035]
          "
                    >
                        P
                    </div>

                    {/* Brand header */}
                    <div className="relative z-10 flex items-start justify-between">
                        <Link
                            href="/"
                            aria-label="PATO homepage"
                            className="group inline-flex flex-col"
                        >
                            <span className="font-editorial text-[3.6rem] font-semibold leading-[0.78] tracking-[-0.09em] sm:text-[4.4rem]">
                                PATO<span className="text-pato-olive">.</span>
                            </span>

                            <span className="mt-2 pl-1 text-[9px] font-semibold tracking-[0.42em] text-pato-ivory/60">
                                COM
                            </span>
                        </Link>

                        <span className="hidden text-right text-[9px] font-semibold tracking-[0.22em] text-pato-olive sm:block">
                            EST. IN EVERYDAY
                            <br />
                            DESIGNED DIFFERENTLY
                        </span>
                    </div>

                    {/* Editorial message */}
                    <div className="relative z-10 my-auto max-w-xl pb-6 pt-16 sm:pt-20 lg:pb-12 lg:pt-28">
                        <div className="mb-8 flex items-center gap-3">
                            <span className="h-px w-9 bg-pato-olive" />

                            <span className="text-[9px] font-semibold tracking-[0.25em] text-pato-olive">
                                A DIFFERENT PERSPECTIVE
                            </span>
                        </div>

                        <h1 className="font-editorial text-[clamp(4.5rem,8vw,8.5rem)] font-normal leading-[0.79] tracking-[-0.065em]">
                            Beyond
                            <br />
                            the
                            <br />
                            <span className="italic text-pato-olive">
                                everyday.
                            </span>
                        </h1>

                        <p className="mt-9 max-w-82.5 text-xs leading-7 text-pato-ivory/65 sm:text-sm">
                            Style is personal. Your everyday should be too.
                            Discover a different perspective with PATO.
                        </p>
                    </div>

                    {/* Brand signature */}
                    <div className="relative z-10 flex items-end justify-between border-t border-pato-ivory/15 pt-5">
                        <div>
                            <p className="text-[9px] font-semibold tracking-[0.2em] text-pato-olive">
                                PATO / 001
                            </p>

                            <p className="mt-2 text-[9px] tracking-[0.12em] text-pato-ivory/45">
                                EVERYDAY FASHION.
                                A DIFFERENT PERSPECTIVE.
                            </p>
                        </div>

                        <span className="font-editorial text-3xl italic text-pato-ivory/40">
                            Be different.
                        </span>
                    </div>
                </section>

                {/* Registration environment */}
                <section className="relative flex min-h-162.5 flex-col bg-(--pato-auth-background) px-6 py-7 sm:px-10 sm:py-9 lg:min-h-dvh lg:px-14 lg:py-10 xl:px-24">

                    {/* Navigation */}
                    <div className="flex items-center justify-end">
                        <Link
                            href="/"
                            className="
              group inline-flex items-center gap-2
              text-[10px] font-bold tracking-[0.14em]
              text-pato-forest/65 transition-colors
              hover:text-pato-forest
            "
                        >
                            BACK TO STORE

                            <ArrowUpRight
                                size={15}
                                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            />
                        </Link>
                    </div>

                    {/* Form content */}
                    <div className="my-auto w-full max-w-137.5 py-16 lg:py-20">
                        <div className="mb-9">
                            <div className="mb-5 flex items-center gap-3">
                                <span className="h-px w-7 bg-pato-olive" />

                                <span className="text-[9px] font-bold tracking-[0.2em] text-[#77745F]">
                                    YOUR SPACE. YOUR PERSPECTIVE.
                                </span>
                            </div>

                            <h2 className="font-editorial text-[clamp(3.5rem,6vw,5.5rem)] font-normal leading-[0.92] tracking-[-0.055em] text-pato-forest">
                                Make yourself
                                <br />
                                <span className="italic text-[#68734B]">
                                    at home.
                                </span>
                            </h2>

                            <p className="mt-5 max-w-92.5 text-xs leading-6 text-[#77745F] sm:text-sm">
                                A little less ordinary. A little more you.
                                Create your PATO account and make it yours.
                            </p>
                        </div>

                        <div className="mb-8 flex items-center justify-between border-y border-pato-forest/15 py-3">
                            <span className="text-[9px] font-bold tracking-[0.18em] text-pato-forest/70">
                                ACCOUNT REGISTRATION
                            </span>

                            <span className="font-editorial text-xl italic text-[#68734B]">
                                No. 001
                            </span>
                        </div>

                        <SignUpForm />

                        <p className="mt-9 text-center text-[9px] leading-5 tracking-[0.08em] text-[#77745F]/80">
                            YOUR DETAILS ARE USED TO CREATE AND MANAGE
                            YOUR PATO ACCOUNT.
                        </p>
                    </div>

                    {/* Bottom signature */}
                    <div className="flex items-center justify-between border-t border-pato-forest/15 pt-5">
                        <span className="text-[9px] tracking-[0.14em] text-[#77745F]">
                            © PATO.COM
                        </span>

                        <span className="font-editorial text-lg italic text-[#68734B]">
                            Wear your own perspective.
                        </span>
                    </div>
                </section>
            </main>
        </>
    );
}