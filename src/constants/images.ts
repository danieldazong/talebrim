// Centralized local image imports — AGENTS.md § Image Rule.
//
// Posters are Storage URLs held in the database and do NOT belong here: they
// resolve through `lib/posters.ts`'s `posterUrl()` against `reader_config()`'s
// `poster_cdn_domain`, rendered with expo-image at 2:3, always with a
// placeholder.

// NOTE: the directory on disk is `assets/Image/` (capital I, singular).
import logo from "@/assets/Image/logo.png";
import onboardingBanner from "@/assets/Image/covers/Onboarding-banner.png";

export const images = {
  /** The current mark, until the designer's (D34). */
  logo,
  /** The three-cover collage across the top of the age check and sign-in. */
  onboardingBanner,
} as const;

// STILL MISSING — required before the screens that need them are built.
// Deliberately not declared: a key pointing at a nonexistent file is a Metro
// resolution error at import time, not a soft failure. These come from the
// dashboard or a designer — AGENTS.md § Image Generation Rules forbids
// generating them.
//   cover-placeholder.png — a series with no poster renders `Cover`'s flat
//   `surface` box until one is supplied
