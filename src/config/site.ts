import { validateLinks } from "./links.ts";
const name = "Saarthi";
const links = validateLinks({ pilotUrl: "", publicOrigin: "" });
export const site = {
  name,
  logo: name,
  ownerLoginPath: "/app/login",
  speaker: name,
  title: name + " — AI follow-up calls for Indian businesses",
  description:
    name +
    " calls people who have already made an enquiry and answers their product questions using your business’s approved FAQs.",
  ...links,
} as const;
