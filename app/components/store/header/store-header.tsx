
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
    ArrowUpRight,
    Menu,
    Search,
    ShoppingBag,
    UserRound,
} from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { useCart } from "../cart/cart-provider";

const navigation = [
    {
        number: "01",
        label: "MEN",
        href: "/collections/men",
    },
    {
        number: "02",
        label: "WOMEN",
        href: "/collections/women",
    },
    {
        number: "03",
        label: "NEW ARRIVALS",
        href: "/collections/new-arrivals",
    },
    {
        number: "04",
        label: "ALL COLLECTIONS",
        href: "/collections/all",
    },
];

export default function StoreHeader() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [isHeaderVisible, setIsHeaderVisible] = useState(false);
    const [isHeroVisible, setIsHeroVisible] = useState(true);

    const lastScrollY = useRef(0);
    const { itemCount } = useCart();

    useEffect(() => {
        const handleScroll = () => {
            // This interaction is desktop-only.
            if (!window.matchMedia("(min-width: 768px)").matches) {
                return;
            }

            const currentScrollY = window.scrollY;
            const difference = currentScrollY - lastScrollY.current;

            if (currentScrollY <= 12) {
                setIsHeaderVisible(true);
            } else if (difference > 6 && currentScrollY > 120) {
                // Scrolling down: hide the header.
                setIsHeaderVisible(false);
            } else if (difference < -6) {
                // Scrolling up: reveal the header.
                setIsHeaderVisible(true);
            }

            lastScrollY.current = currentScrollY;
        };

        lastScrollY.current = window.scrollY;

        window.addEventListener("scroll", handleScroll, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    useEffect(() => {
        const hero = document.querySelector(".pato-hero");

        if (!hero) {
            setIsHeroVisible(false);
            setIsHeaderVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                const visible = entry.isIntersecting;

                setIsHeroVisible(visible);

                if (visible) {
                    setIsHeaderVisible(false);
                } else {
                    setIsHeaderVisible(true);
                }
            },
            {
                threshold: 0,
            }
        );

        observer.observe(hero);

        return () => observer.disconnect();
    }, []);

    const { data: session, isPending } = authClient.useSession();

    const role = session?.user.role;

    const accountHref = !session
        ? "/sign-in"
        : role === "admin" || role === "super_admin"
            ? "/admin"
            : "/account";

    const handleAccountClick = (
        event: React.MouseEvent<HTMLAnchorElement>
    ) => {
        if (isPending) {
            event.preventDefault();
        }
    };

    return (
        <header
            className={`fixed top-0 left-0 z-50 w-full bg-pato-forest text-pato-ivory transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${isHeroVisible
                ? "-translate-y-full"
                : isHeaderVisible
                    ? "translate-y-0"
                    : "md:-translate-y-full"
                }`}
        >
            {/* Editorial announcement strip */}
            <div className="hidden border-b border-pato-ivory/15 md:block">
                <div className="mx-auto flex h-6 max-w-[1600px] items-center justify-between px-8 text-[9px] font-medium tracking-[0.2em] text-pato-ivory/65 lg:px-12">
                    <span>EVERYDAY WEAR. A DIFFERENT PERSPECTIVE.</span>
                    <span>INDEPENDENT FASHION / PATO.COM</span>
                    <span>EST. 2026</span>
                </div>
            </div>

            {/* Main masthead */}
            <div className="mx-auto max-w-[1600px] px-5 md:px-8 lg:px-12">
                <div className="relative flex h-18 items-center justify-between md:h-17">
                    {/* Mobile menu */}
                    <div className="flex items-center md:hidden">
                        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
                            <DialogTrigger
                                type="button"
                                aria-label="Open navigation menu"
                                className="flex size-10 items-center justify-center rounded-full border border-pato-ivory/25 transition-colors hover:bg-pato-ivory/10"
                            >
                                <Menu size={19} strokeWidth={1.5} />
                            </DialogTrigger>

                            <DialogContent
                                showCloseButton
                                className="left-0 top-0 h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-pato-forest p-0 text-pato-ivory data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left sm:max-w-none"
                            >
                                <div className="flex min-h-full flex-col px-6 pb-8 pt-8">
                                    <div className="mb-12 flex items-center justify-between pr-10">
                                        <span className="font-editorial text-3xl tracking-[-0.06em]">
                                            PATO<span className="text-pato-olive">.COM</span>
                                        </span>
                                        <span className="text-[9px] tracking-[0.2em] text-pato-ivory/50">
                                            EXPLORE
                                        </span>
                                    </div>

                                    <DialogTitle className="mb-3 text-[10px] font-medium tracking-[0.25em] text-pato-olive">
                                        THE COLLECTIONS
                                    </DialogTitle>

                                    <DialogDescription className="mb-8 max-w-65 text-sm leading-6 text-pato-ivory/55">
                                        Find your everyday. Explore the PATO collection.
                                    </DialogDescription>

                                    <nav aria-label="Mobile navigation">
                                        <div className="border-t border-pato-ivory/20">
                                            {navigation.map((item) => (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    onClick={() => setMenuOpen(false)}
                                                    className="group flex min-h-19 items-center justify-between border-b border-pato-ivory/20 py-4 transition-colors hover:text-pato-olive"
                                                >
                                                    <span className="flex items-center gap-5">
                                                        <span className="text-[10px] tracking-wider text-pato-olive">
                                                            {item.number}
                                                        </span>
                                                        <span className="font-editorial text-3xl tracking-[-0.035em]">
                                                            {item.label}
                                                        </span>
                                                    </span>
                                                    <ArrowUpRight
                                                        size={19}
                                                        strokeWidth={1.4}
                                                        className="text-pato-olive transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                                                    />
                                                </Link>
                                            ))}
                                        </div>
                                    </nav>

                                    <div className="mt-auto flex items-center justify-between border-t border-pato-ivory/20 pt-6">
                                        <Link
                                            href="/"
                                            onClick={() => setMenuOpen(false)}
                                            className="text-[10px] tracking-[0.18em] text-pato-ivory/65 hover:text-pato-ivory"
                                        >
                                            BACK TO HOME
                                        </Link>
                                        <span className="text-[9px] tracking-[0.15em] text-pato-ivory/40">
                                            PATO.COM © 2026
                                        </span>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>

                    {/* Desktop left identity */}
                    <div className="hidden w-1/3 items-center md:flex">
                        <span className="text-[9px] font-medium tracking-[0.2em] text-pato-ivory/55">
                            EVERYDAY FASHION
                            <span className="mt-1 block text-pato-olive">
                                A DIFFERENT PERSPECTIVE
                            </span>
                        </span>
                    </div>

                    {/* Brand wordmark */}
                    <Link
                        href="/"
                        aria-label="PATO home"
                        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap"
                    >
                        <span className="font-editorial text-[34px] leading-none tracking-[-0.075em] md:text-[42px]">
                            PATO<span className="text-pato-olive">.COM</span>
                        </span>
                    </Link>

                    {/* Desktop actions */}
                    <div className="hidden w-1/3 items-center justify-end gap-7 md:flex">
                        <span
                            aria-label="Search coming soon"
                            title="Search coming soon"
                            className="flex cursor-not-allowed items-center gap-2 text-[10px] tracking-[0.14em] text-pato-ivory/45"
                        >
                            <Search size={15} strokeWidth={1.5} />
                            SEARCH
                        </span>

                        <Link
                            href={accountHref}
                            onClick={handleAccountClick}
                            aria-label="Your account"
                            className="flex items-center gap-2 text-[10px] tracking-[0.14em] transition-colors hover:text-pato-olive"
                        >
                            <UserRound size={15} strokeWidth={1.5} />
                            ACCOUNT
                        </Link>

                        <Link
                            href="/cart"
                            aria-label={`Shopping bag, ${itemCount} items`}
                            className="flex items-center gap-2 text-[10px] tracking-[0.14em] transition-colors hover:text-pato-olive"
                        >
                            <ShoppingBag size={16} strokeWidth={1.5} />
                            BAG
                            <span className="text-pato-olive tabular-nums">
                                ({itemCount})
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-2 md:hidden">
                        <Link
                            href="/cart"
                            aria-label={`Shopping bag, ${itemCount} items`}
                            className="relative flex size-10 items-center justify-center rounded-full border border-pato-ivory/25 transition-colors hover:bg-pato-ivory/10"
                        >
                            <ShoppingBag size={18} strokeWidth={1.5} />

                            {itemCount > 0 && (
                                <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-pato-olive px-1 text-[9px] font-medium leading-4 text-pato-forest">
                                    {itemCount > 99 ? "99+" : itemCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href={accountHref}
                            onClick={handleAccountClick}
                            aria-label="Your account"
                            className="flex size-10 items-center justify-center rounded-full border border-pato-ivory/25 transition-colors hover:bg-pato-ivory/10"
                        >
                            <UserRound size={18} strokeWidth={1.5} />
                        </Link>
                    </div>
                </div>

                {/* Desktop navigation */}
                <nav
                    aria-label="Main navigation"
                    className="hidden h-9.5 items-center justify-center border-t border-pato-ivory/20 md:flex"
                >
                    <div className="flex h-full items-center gap-10 lg:gap-14">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="group relative flex h-full items-center text-[10px] font-medium tracking-[0.17em] text-pato-ivory/75 transition-colors hover:text-pato-ivory"
                            >
                                {item.label}
                                <span className="absolute bottom-0 left-0 h-px w-0 bg-pato-olive transition-all duration-300 group-hover:w-full" />
                            </Link>
                        ))}
                    </div>
                </nav>
            </div>
        </header>
    );
}
