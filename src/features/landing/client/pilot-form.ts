import { all, find } from "./dom.ts";
import { indianMobile, readRequest, sendRequest } from "./pilot-request.ts";

function checkPhone(phone: HTMLInputElement) {
  const wrong = phone.value !== "" && !indianMobile(phone.value);
  phone.setCustomValidity(
    wrong ? "Enter a 10-digit Indian mobile number, such as 98765 43210." : "",
  );
}

export function enablePilotForm(pause: () => void) {
  const dialog = document.querySelector("dialog.pilot-dialog");
  const form = dialog?.querySelector("form");
  const phone = form?.elements.namedItem("phone");
  if (!(dialog instanceof HTMLDialogElement) || !form) return;
  if (!(phone instanceof HTMLInputElement)) return;
  const status = find(".pilot-status", dialog);
  const help = find(".pilot-help", dialog);

  for (const link of all("a[data-pilot]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      pause();
      status.textContent = "";
      help.hidden = true;
      dialog.showModal();
      find("h2", dialog).focus();
    });
  }
  find(".pilot-close", dialog).addEventListener("click", () => dialog.close());
  // A press that starts on the backdrop closes it. What was typed stays.
  dialog.addEventListener("pointerdown", (event) => {
    if (event.target === dialog) dialog.close();
  });
  phone.addEventListener("input", () => checkPhone(phone));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendRequest(readRequest(new FormData(form)));
    status.textContent =
      "Your email app should open now. Press Send there to finish.";
    help.hidden = false;
    dialog.scrollTo(0, dialog.scrollHeight);
  });
}
