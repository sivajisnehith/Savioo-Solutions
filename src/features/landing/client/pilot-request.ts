import { site } from "../../../config/site.ts";

const labels = {
  display_name: "Business name",
  category: "Type of business",
  contact_name: "Name",
  phone: "Mobile number",
  email: "Email",
  website_url: "Website",
  monthly_enquiries: "Enquiries a month",
  note: "What people ask about",
} as const;
type Field = keyof typeof labels;
export type PilotRequest = Readonly<Record<Field, string | null>>;

/** An Indian mobile as +91 and ten digits, or null when it is not one. */
export function indianMobile(text: string): string | null {
  if (/[^\d\s()+-]/.test(text)) return null;
  const digits = text.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? "+91" + digits : null;
}

export function readRequest(data: FormData): PilotRequest {
  const text = (name: Field) => {
    const value = data.get(name);
    return (typeof value === "string" && value.trim()) || null;
  };
  return {
    display_name: text("display_name"),
    category: text("category"),
    contact_name: text("contact_name"),
    phone: indianMobile(text("phone") ?? ""),
    email: text("email"),
    website_url: text("website_url"),
    monthly_enquiries: text("monthly_enquiries"),
    note: text("note"),
  };
}

export function requestEmail(request: PilotRequest): string {
  const lines = Object.entries(labels).flatMap(([name, label]) => {
    const value = request[name as Field];
    return value ? [`${label}: ${value}`] : [];
  });
  return `${site.pilot}&body=${encodeURIComponent(lines.join("\r\n"))}`;
}

/** Hands the request to the visitor’s email app. Replace this with the onboarding API call. */
export function sendRequest(request: PilotRequest) {
  location.assign(requestEmail(request));
}
