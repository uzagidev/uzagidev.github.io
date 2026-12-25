import { useState, type FormEvent } from "react";
import Phrases from "./Phrases";
import { orderCourier } from "./courier";
import Panel from "./Panel";
import { FORM_KEY, siteName, type Content } from "./content";

const ENDPOINT = "https://api.web3forms.com/submit";

type Status = "idle" | "sending" | "sent" | "invalid" | "failed" | "unavailable";

export default function ContactForm({ t }: { t: Content["contact"] }) {
  const [status, setStatus] = useState<Status>("idle");

  const clearStatus = () => {
    if (status !== "sending") setStatus("idle");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem("email") as HTMLInputElement;
    if (!input.value.trim() || !input.checkValidity()) {
      setStatus("invalid");
      input.focus();
      return;
    }
    const button = form.querySelector("button")!;
    if (!FORM_KEY) {
      if (import.meta.env.DEV) {
        orderCourier({ type: "hold", from: button.getBoundingClientRect() });
        orderCourier({ type: "launch" });
      }
      setStatus("unavailable");
      return;
    }
    setStatus("sending");
    orderCourier({ type: "hold", from: button.getBoundingClientRect() });
    try {
      const data = new FormData(form);
      data.append("access_key", FORM_KEY);
      data.append("subject", `${siteName}: ${input.value} muốn liên hệ`);
      const response = await fetch(ENDPOINT, {
        method: "POST",
        body: data,
        referrerPolicy: "strict-origin",
        credentials: "omit",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      form.reset();
      orderCourier({ type: "launch" });
      setStatus("sent");
    } catch {
      orderCourier({ type: "cancel" });
      setStatus("failed");
    }
  }

  return (
    <>
      <div className="notice" data-status={status}>
        <p className="lead">
          <Phrases>{t.text}</Phrases>
        </p>
        <p id="form-status" role="status">
          {status !== "idle" && status !== "sending" && <Phrases>{t[status]}</Phrases>}
        </p>
      </div>
      <form className="contact-form" onSubmit={submit} noValidate>
        <Panel status={status} lamps={3}>
          <div className="field">
            <label htmlFor="email">{t.label}</label>
            <input
              id="email"
              name="email"
              type="email"
              maxLength={254}
              autoComplete="email"
              required
              placeholder={t.placeholder}
              aria-invalid={status === "invalid"}
              aria-describedby="form-status"
              onChange={clearStatus}
            />
          </div>
          <div className="field">
            <label htmlFor="message">{t.messageLabel}</label>
            <textarea
              id="message"
              name="message"
              rows={2}
              maxLength={2000}
              placeholder={t.messagePlaceholder}
              onChange={clearStatus}
            />
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? t.sending : t.send}
            </button>
          </div>
        </Panel>
        <input type="checkbox" name="botcheck" tabIndex={-1} aria-hidden="true" hidden />
      </form>
    </>
  );
}
