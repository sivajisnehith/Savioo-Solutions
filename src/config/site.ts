import { validateLinks } from "./links.ts";
const name = "Savioo Solutions";
const email = "vaani.snehith@gmail.com";
const mail = (subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;
export const site = {
  name,
  title: name + " · AI voice agents",
  description:
    "Savioo phones the people who enquired with your business, talks in everyday Telugu and answers from the information you approve.",
  pilot: mail("Book a Savioo pilot"),
  pricing: mail("Savioo pricing enquiry"),
  /** Where "Log in" goes under `npm run dev`: the app served by the same dev server. */
  localAppUrl: "/app",
  ...validateLinks({ appUrl: "https://voice.savioo.in/app", publicOrigin: "" }),
} as const;
