"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Box,
  Film,
  Gamepad2,
  Server,
  Star,
  Store,
} from "lucide-react";

import MovingStars from "./MovingStars";
import { UpcomingGames } from "@/components/UpcomingGames";
import { projects } from "@/lib/projects";
import website from "@/content/website.json";

const projectIcons: Record<string, typeof Box> = {
  "iam-store-play": Store,
  "forgotten-flame": Film,
  "developer-console": Server,
};

const showcaseCards = projects.flatMap((project, index) => {
  const isGame = project.category === "2D GAME" || project.category === "3D GAME";

  if (isGame && projects.findIndex((item) => item.category === project.category) !== index) {
    return [];
  }

  return [{
    ...project,
    title: isGame ? project.category.replace("GAME", "GAMES") : project.title,
    category: isGame ? "GAME COLLECTION" : project.category,
    games: isGame ? projects.filter((item) => item.category === project.category) : [],
    Icon: isGame
      ? (project.category === "2D GAME" ? Gamepad2 : Box)
      : (projectIcons[project.slug] ?? Box),
  }];
});

export default function IAMAnimatedWebsite() {
  return (
    <main className="relative min-h-screen bg-black text-white overflow-x-hidden">
      <MovingStars />

      {/* NAVBAR */}
      <nav className="fixed left-0 top-0 z-50 w-full border-b border-cyan-500/20 bg-black/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/images/iam_logo.png"
              alt="IAM Animated Logo"
              width={45}
              height={45}
              className="rounded-full shadow-[0_0_25px_rgba(0,255,255,0.7)]"
            />

            <h1 className="text-3xl font-black tracking-tight">
              IAM ANIMATED
              <span className="text-cyan-400">™</span>
            </h1>
          </div>

          <div className="hidden gap-4 md:flex lg:gap-8">
            <a href="#home" className="hover:text-cyan-400">
              Home
            </a>

            <a href="#projects" className="hover:text-cyan-400">
              Projects
            </a>

            <a href="#wishlist" className="hover:text-cyan-400">
              Wishlist
            </a>

            <a href="#gallery" className="hover:text-cyan-400">
              Gallery
            </a>

            <a href="#about" className="hover:text-cyan-400">
              About
            </a>

            <a href="#store" className="hover:text-cyan-400">
              Store
            </a>

            <a
              href="#contact"
              className="rounded-xl bg-cyan-500 px-5 py-2 font-bold text-black transition hover:bg-cyan-400"
            >
              Contact
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section
        id="home"
        className="relative flex min-h-screen items-center justify-center px-6 py-24 text-center"
      >
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-8 flex justify-center">
            <Image
              src="/images/iam_logo.png"
              alt="IAM Animated"
              width={160}
              height={160}
              className="rounded-full shadow-[0_0_80px_rgba(0,255,255,0.6)]"
            />
          </div>

          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-6 py-3 text-cyan-300">
            <Star className="h-4 w-4" />
            Innovation • Ambition • Manifestation
          </div>

          <h1 className="mb-8 text-5xl font-black tracking-tight md:text-7xl">
            IAM ANIMATED
            <span className="text-cyan-400">™</span>
          </h1>

          <p className="mx-auto mb-12 max-w-3xl text-2xl text-slate-300">
            {website.heroDescription}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link
              href="#gallery"
              className="rounded-2xl bg-cyan-500 px-10 py-5 text-xl font-bold text-black shadow-[0_0_30px_rgba(0,255,255,0.5)] transition hover:scale-105 hover:bg-cyan-400"
            >
              Explore Projects 🚀
            </Link>

            <Link
              href="#wishlist"
              className="rounded-2xl border border-cyan-500/40 px-10 py-5 text-xl font-bold text-cyan-300 transition hover:bg-cyan-500 hover:text-black"
            >
              Upcoming Games
            </Link>

            <a
              href="mailto:kinglordian1@gmail.com"
              className="rounded-2xl border border-cyan-500/40 px-10 py-5 text-xl transition hover:bg-cyan-500 hover:text-black"
            >
              Contact IAM ANIMATED™ ✉️
            </a>

            <a
              href="https://wa.me/27766530553"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-green-500 px-10 py-5 text-xl font-bold text-black transition hover:scale-105 hover:bg-green-400"
            >
              WhatsApp IAM ANIMATED™
            </a>

          </div>
        </div>
      </section>

      <UpcomingGames />

      {/* PROJECTS */}
      <section id="projects" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-20 text-center">
            <p className="mb-4 text-lg font-bold tracking-[0.3em] text-cyan-400">
              PROJECT SHOWCASE
            </p>

            <h2 className="text-4xl md:text-5xl font-black">
              Built Under IAM ANIMATED™
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {showcaseCards.map((project) => {
              const Icon = project.Icon;
              return (
                <div key={project.slug} className="rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-cyan-500/10 to-blue-900/10 p-8">
                  <Icon className="mb-6 h-12 w-12 text-cyan-400" />
                  <p className="mb-3 text-sm font-bold tracking-[0.25em] text-cyan-300">{project.category}</p>
                  <h3 className="mb-4 text-3xl font-black">{project.title}</h3>
                  {project.games.length > 0 && (
                    <ol className="list-decimal space-y-4 pl-6 text-slate-300">
                      {project.games.map((game) => (
                        <li key={game.slug} className="pl-1">
                          <Link
                            href={`/projects/${game.slug}`}
                            className="font-bold transition hover:text-cyan-300 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
                          >
                            {game.title}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-20 text-center">
            <p className="mb-4 text-lg font-bold tracking-[0.3em] text-cyan-400">
              PROJECT GALLERY
            </p>

            <h2 className="mb-6 text-4xl md:text-6xl font-black">
              Explore the IAM ANIMATED Universe
            </h2>

            <p className="mx-auto max-w-4xl text-2xl text-slate-300">
              Open a project to explore its story, media, and future updates.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.slug}
                className="flex flex-col rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-cyan-500/10 to-blue-900/10 p-8"
              >
                <Image
                  src="/images/iam_logo.png"
                  alt="IAM ANIMATED logo"
                  width={72}
                  height={72}
                  className="mb-6 rounded-2xl shadow-[0_0_25px_rgba(0,255,255,0.35)]"
                />
                <p className="mb-3 text-sm font-bold tracking-[0.25em] text-cyan-300">
                  {project.category}
                </p>
                <h3 className="mb-4 text-3xl font-black">{project.title}</h3>
                <p className="mb-8 flex-1 text-slate-300">{project.description}</p>
                <Link
                  href={`/projects/${project.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-2xl bg-cyan-500 px-6 py-3 font-bold text-black transition hover:bg-cyan-400"
                >
                  View {project.title}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="px-6 py-24">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-10 text-4xl md:text-6xl font-black">{website.aboutTitle}</h2>

          <p className="text-2xl leading-relaxed text-slate-300">
            {website.aboutDescription}
          </p>
        </div>
      </section>

      {/* STORE */}
      <section id="store" className="px-6 py-24">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-10 text-4xl md:text-6xl font-black">{website.storeTitle}</h2>

          <p className="mb-10 text-2xl text-slate-300">
            {website.storeDescription}
          </p>

          <button className="rounded-2xl bg-cyan-500 px-10 py-5 text-2xl font-bold text-black transition hover:bg-cyan-400">
            Store Coming Soon
          </button>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="px-6 py-24">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-10 text-4xl md:text-6xl font-black">CONTACT</h2>

          <div className="flex flex-wrap justify-center gap-6">
            <a
              href="mailto:kinglordian1@gmail.com"
              className="rounded-2xl border border-cyan-500/30 px-8 py-5 text-xl transition hover:bg-cyan-500 hover:text-black"
            >
              Email: kinglordian1@gmail.com
            </a>

            <a
              href="https://wa.me/27766530553"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-green-500 px-8 py-5 text-xl font-bold text-black transition hover:bg-green-400"
            >
              WhatsApp: +27 76 653 0553
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-cyan-500/20 px-6 py-10 text-center text-slate-400">
        <p className="text-xl font-bold text-white">
          IAM ANIMATED™
        </p>

        <p className="mt-2">
          Games • Animation • Digital Products • Future Technology
        </p>

        <p className="mt-4 text-sm">
          © 2026 IAM ANIMATED™. All rights reserved.
        </p>
      </footer>
    </main>
  );
}


