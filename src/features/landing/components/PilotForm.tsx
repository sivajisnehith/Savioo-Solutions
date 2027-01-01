import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { site } from "../../../config/site.ts";

const categories = [
  "Education and training",
  "Real estate",
  "Healthcare",
  "Home services",
  "Shop or online store",
  "Travel and hospitality",
  "Finance and insurance",
  "Something else",
];
const volumes = ["Under 100", "100 to 500", "500 to 2,000", "Over 2,000"];
const notBlank = ".*\\S.*";

interface FieldProps {
  readonly name: string;
  readonly label: string;
  readonly optional?: boolean;
  readonly wide?: boolean;
  readonly children: ReactNode;
}

function Field({ name, label, optional, wide, children }: FieldProps) {
  return (
    <div className={wide ? "pilot-field wide" : "pilot-field"}>
      <label htmlFor={"pilot-" + name}>
        {label} {optional && <small>(optional)</small>}
      </label>
      {children}
    </div>
  );
}

function TextField({
  name,
  label,
  optional,
  ...input
}: Omit<FieldProps, "children"> & ComponentProps<"input">) {
  return (
    <Field name={name} label={label} optional={optional ?? false}>
      <input
        id={"pilot-" + name}
        name={name}
        required={!optional}
        maxLength={120}
        {...input}
      />
    </Field>
  );
}

function ChoiceField({
  name,
  label,
  optional,
  wide,
  choices,
}: Omit<FieldProps, "children"> & { readonly choices: readonly string[] }) {
  return (
    <Field
      name={name}
      label={label}
      optional={optional ?? false}
      wide={wide ?? false}
    >
      <select
        id={"pilot-" + name}
        name={name}
        required={!optional}
        defaultValue=""
      >
        <option value="">Choose one</option>
        {choices.map((choice) => (
          <option key={choice}>{choice}</option>
        ))}
      </select>
    </Field>
  );
}

// Names match the admin app’s business fields, ready for the onboarding API.
function RequiredFields() {
  return (
    <>
      <TextField
        name="display_name"
        label="Business name"
        autoComplete="organization"
        pattern={notBlank}
        title="Enter your business name."
      />
      <ChoiceField
        name="category"
        label="Type of business"
        choices={categories}
      />
      <TextField
        name="contact_name"
        label="Your name"
        autoComplete="name"
        pattern={notBlank}
        title="Enter your name."
      />
      <TextField
        name="phone"
        label="Mobile number"
        type="tel"
        autoComplete="tel"
        placeholder="98765 43210"
        maxLength={20}
      />
    </>
  );
}

function OptionalFields() {
  return (
    <>
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        optional
      />
      <TextField
        name="website_url"
        label="Website"
        inputMode="url"
        autoComplete="url"
        optional
      />
      <ChoiceField
        name="monthly_enquiries"
        label="Enquiries a month"
        choices={volumes}
        optional
        wide
      />
      <Field
        name="note"
        label="What do people usually ask about?"
        optional
        wide
      >
        <textarea id="pilot-note" name="note" rows={3} maxLength={600} />
      </Field>
    </>
  );
}

/** Floats over the page. Links marked data-pilot open it. */
export function PilotForm() {
  return (
    <dialog className="pilot-dialog" aria-labelledby="pilot-form-title">
      <header>
        <div>
          <h2 id="pilot-form-title" tabIndex={-1}>
            Book a Pilot
          </h2>
          <p>Tell us about your business. We start with one type of enquiry.</p>
        </div>
        <button type="button" className="pilot-close" aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </header>
      <form>
        <div className="pilot-fields">
          <RequiredFields />
          <OptionalFields />
        </div>
        <label className="pilot-consent">
          <input type="checkbox" name="consent" required />
          <span>Savioo may call or email me about this pilot.</span>
        </label>
        <div className="pilot-send">
          <button type="submit">Send request</button>
          <p>This opens your email app with the details filled in.</p>
        </div>
        <p role="status" className="pilot-status" />
        <p className="pilot-help" hidden>
          Nothing opened? Write to <a href={site.pilot}>{site.email}</a>.
        </p>
      </form>
    </dialog>
  );
}
