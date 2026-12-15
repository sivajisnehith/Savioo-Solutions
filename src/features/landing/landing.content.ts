import { site } from "../../config/site.ts";
import { BookOpenCheck, PhoneOutgoing, MessagesSquare } from "lucide-react";
export const steps = [
  [
    BookOpenCheck,
    "Share your approved FAQs",
    "Choose the questions customers ask most and the exact details your team wants to share.",
  ],
  [
    PhoneOutgoing,
    "Follow up on an enquiry",
    "Choose someone who asked about a product and expects a call. " +
      site.name +
      " introduces itself as an AI assistant.",
  ],
  [
    MessagesSquare,
    "Answer common questions",
    site.name +
      " uses your approved answers to explain details like a product’s size or what delivery includes.",
  ],
] as const;

export const questions = [
  [
    "Who would receive a call?",
    "Only people who have already enquired with your business and expect a follow-up call. The pilot excludes cold calling.",
  ],
  [
    "What would we need to prepare?",
    "Start with one type of enquiry, a few approved questions and answers, and a clear list of topics that need a person’s help.",
  ],
  [
    "What if the FAQ doesn’t cover a question?",
    "Agree with the pilot team on how to handle gaps before testing. Include unfamiliar questions in the review to check whether the agent avoids guessing.",
  ],
  [
    "Is the sample a real customer call?",
    "It’s a fictional conversation written to show how an approved answer could sound. No customer recording is used.",
  ],
] as const;
