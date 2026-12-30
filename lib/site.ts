export const site = {
  name: "White Shadow",
  domain: "whiteshadow.store",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://whiteshadow.store",
  description:
    "Clear, practical guides to AI tools, software and smarter digital work.",
  tagline: "Work smarter. Choose better tools.",
};

export const navigation = [
  { href: "/", label: "Home" },
  { href: "/guides", label: "Guides" },
  { href: "/about", label: "About" },
];
