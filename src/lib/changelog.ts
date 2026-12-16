import { authConfigured } from "@/lib/supabase";

/**
 * The public changelog. Newest first. Add an entry whenever something visible ships.
 * tag: "new" for something you can now see or do, "improved" for changes to something that existed, "fixed" for bugs.
 */
export type Change = { tag: "new" | "improved" | "fixed"; text: string };
export type Release = { date: string; iso: string; title: string; summary: string; changes: Change[]; needsAccounts?: true };

const ALL: Release[] = [
  {
    date: "16 December 2026",
    iso: "2026-12-16",
    title: "Easier to read, easier to start",
    summary: "The first accessibility foundations for MIMO Easy, free on every plan.",
    changes: [
      { tag: "new", text: "Text size: choose Standard, Large or Larger. It changes the website, your account and the chat, and follows your account to other devices." },
      { tag: "new", text: "An Accessibility page with the text size control, a plain-language guide to asking MIMO for help, and staying-safe tips." },
      { tag: "new", text: "In the chat: everyday starters, like explaining a letter or checking whether a message looks like a scam, and a short guide for people new to AI." },
      { tag: "improved", text: "With bigger text, the menu switches to its compact form sooner so nothing gets squeezed. Also small fixes found by automated accessibility checks." },
    ],
  },
  {
    date: "15 December 2026",
    iso: "2026-12-15",
    title: "MIMO for Good is open for applications",
    summary: "Organisations can now apply to MIMO for Good. MIMO Grants opens later.",
    changes: [
      { tag: "new", text: "MIMO for Good is accepting applications. Every application is read by a person, and applying doesn't guarantee support. Who can apply, and how we choose, is in the MIMO Impact guidelines." },
      { tag: "improved", text: "MIMO Grants isn't open yet. Its application form is ready and will open later; we'll announce it here." },
    ],
  },
  {
    date: "15 December 2026",
    iso: "2026-12-15",
    title: "MIMO Impact: the application system",
    summary: "The way to apply to MIMO for Good and MIMO Grants is built. Applications open when each programme is ready.",
    changes: [
      { tag: "new", text: "Application forms for MIMO for Good and MIMO Grants, in short steps with a check-your-answers step before you submit. Each application gets a reference number." },
      { tag: "new", text: "My applications, in your account: follow your application's status, answer our questions, or withdraw it, which deletes it." },
      { tag: "new", text: "Published guidelines: who can apply, how applications are reviewed and chosen, and how application data is used and kept." },
      { tag: "improved", text: "The Privacy Policy now covers MIMO Impact applications." },
    ],
  },
  {
    date: "15 December 2026",
    iso: "2026-12-15",
    title: "Introducing MIMO Impact",
    summary: "A new initiative to give back through technology, starting with two small programmes. Neither is open yet.",
    changes: [
      { tag: "new", text: "The MIMO Impact page: MIMO for Good, for complimentary MIMO Plus or Pro for selected organisations, and MIMO Grants, for promising ideas. We'll announce here when either opens." },
    ],
  },
  {
    date: "15 December 2026",
    iso: "2026-12-15",
    title: "MIMO Developers, on the roadmap",
    summary: "A first look at the platform we want to build for developers. It isn't available yet, and won't be at launch.",
    changes: [
      { tag: "new", text: "The MIMO Developers page: what we're planning (an API, docs, a playground, SDKs and more), how we think about access and pricing, and where it sits on the roadmap." },
    ],
  },
  {
    date: "15 December 2026",
    iso: "2026-12-15",
    title: "A bigger, clearer FAQ",
    summary: "New answers about the AI models behind MIMO, what we're aiming for, sensitive topics and your privacy.",
    changes: [
      { tag: "improved", text: "The FAQ is grouped into topics, with labels that show what's in testing, in development or a long-term goal." },
      { tag: "fixed", text: "The Privacy Policy now says exactly what deleting a conversation removes: its messages and files. Its usage records, which never contain what was said, stay until you delete your account." },
    ],
  },
  {
    date: "14 December 2026",
    iso: "2026-12-14",
    title: "MIMO Business, in development",
    summary: "The pricing page now shows what we're building for teams and organisations.",
    changes: [
      { tag: "new", text: "MIMO Business on the pricing page: team workspaces, shared billing, business agents and more. It's in development, with custom pricing, and you can tell us what your team needs." },
    ],
  },
  {
    date: "13 December 2026",
    iso: "2026-12-13",
    title: "MIMO Chat, in private testing",
    needsAccounts: true,
    summary: "The first real version of MIMO Chat is open to a small group of testers, with everyone else to follow.",
    changes: [
      { tag: "new", text: "Chat with MIMO: streamed answers, in English or Nederlands, with tidy formatting and code you can copy." },
      { tag: "new", text: "Conversations are saved to your account and follow you to every device. Rename or delete any of them." },
      { tag: "new", text: "Attach images, PDFs and text files. They're stored privately, and deleting a chat deletes its files." },
      { tag: "new", text: "MIMO can check today's date and time in your time zone, and every answer shows what it did to get there." },
      { tag: "new", text: "Your dashboard shows your recent conversations and this month's real usage." },
      { tag: "improved", text: "Deleting your account now also deletes your chats and files." },
    ],
  },
  {
    date: "13 December 2026",
    iso: "2026-12-13",
    title: "Free MIMO accounts",
    needsAccounts: true,
    summary: "Create your free account now, pick your crew member, and be ready the moment the chat opens.",
    changes: [
      { tag: "new", text: "Sign up with your email (or Google, where available). No card, no trial, just MIMO Free." },
      { tag: "new", text: "Email confirmation, password reset and a secure password change that checks it's really you." },
      { tag: "new", text: "Your dashboard: an overview, your profile and crew member, your plan, security and settings, on any device." },
      { tag: "new", text: "Settings that follow you: reduce motion and mascot eye-tracking are saved to your account. Download your data any time." },
      { tag: "new", text: "Delete your account yourself, any time, with a clear list of what goes and what stays." },
      { tag: "improved", text: "Updated Privacy Policy, Cookie Policy and Terms to cover accounts." },
    ],
  },
  {
    date: "13 December 2026",
    iso: "2026-12-13",
    title: "Plans, Labs and MIMO Life",
    summary: "See what MIMO Free, Plus and Pro will include, peek into MIMO Labs, and meet the world behind the brand.",
    changes: [
      { tag: "new", text: "Pricing page with MIMO Free, MIMO Plus and MIMO Pro, and the principle behind them." },
      { tag: "new", text: "MIMO Labs page: the experimental space that's free on every plan." },
      { tag: "new", text: "MIMO Life page: our ambitions, our culture and how far we've come." },
      { tag: "improved", text: "The extended family now shows up across the site, not just on the home page." },
      { tag: "improved", text: "A calmer header, without the scroll progress bar." },
    ],
  },
  {
    date: "13 December 2026",
    iso: "2026-12-13",
    title: "A proper home for MIMO",
    summary: "New pages to get to know us, a clear privacy story, and a site that moves as nicely as the crew does.",
    changes: [
      { tag: "new", text: "About page: our mission, who builds MIMO and how we work." },
      { tag: "new", text: "Contact & support page with answers to common questions and a way to reach us." },
      { tag: "new", text: "This changelog, so you can follow along as MIMO takes shape." },
      { tag: "new", text: "Privacy Policy, Terms of Service and Cookie Policy, written in plain language." },
      { tag: "new", text: "Cookie settings. Spoiler: we don't use tracking cookies." },
      { tag: "improved", text: "Smooth scroll animations and page transitions across the site." },
      { tag: "improved", text: "Cleaner, flatter buttons." },
      { tag: "improved", text: "Better layouts on phones and small tablets." },
    ],
  },
  {
    date: "12 December 2026",
    iso: "2026-12-12",
    title: "Our first ad",
    summary: "A short brand spot starring the crew, in vertical and widescreen versions.",
    changes: [
      { tag: "new", text: "A 23-second brand video, made with the same mascots and type you see on this site." },
      { tag: "new", text: "Widescreen cut, plus a version with a voice-over." },
    ],
  },
  {
    date: "12 December 2026",
    iso: "2026-12-12",
    title: "MIMO is online",
    summary: "The website went live, with automatic updates whenever we ship.",
    changes: [
      { tag: "new", text: "The site is published on GitHub Pages." },
      { tag: "new", text: "Every change we make is built and deployed automatically." },
    ],
  },
  {
    date: "12 December 2026",
    iso: "2026-12-12",
    title: "Meet the crew",
    summary: "Mimo got friends: five characters, one for every mood, plus an extended family.",
    changes: [
      { tag: "new", text: "Mimo, Pebble, Flick, Moon and Boot, each with their own personality." },
      { tag: "new", text: "Moods (hello, happy, thinking, surprised), blinking and eyes that follow your pointer." },
      { tag: "new", text: "Nine more characters in the extended family. Boop them." },
      { tag: "improved", text: "The crew now appears throughout the site, from the hero to the footer." },
    ],
  },
  {
    date: "12 December 2026",
    iso: "2026-12-12",
    title: "A brighter MIMO",
    summary: "A full visual redesign around lavender, purple and electric lime.",
    changes: [
      { tag: "new", text: "New colours and typography, with playful shapes throughout." },
      { tag: "new", text: "We explored fourteen different creature designs before choosing the crew." },
    ],
  },
  {
    date: "12 December 2026",
    iso: "2026-12-12",
    title: "Hello, world",
    summary: "The very first version of the MIMO website.",
    changes: [{ tag: "new", text: "Landing page introducing MIMO: a free AI assistant with a little personality." }],
  },
];

/** Releases that depend on accounts only show once the build is connected to Supabase. */
export const CHANGELOG = ALL.filter((r) => !r.needsAccounts || authConfigured);
