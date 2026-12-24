import { useState, type FormEvent } from "react";
import { FORM_KEY, siteName, type Content } from "./content";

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
    if (!FORM_KEY) {
      setStatus("unavailable");
      return;
    }
    setStatus("sending");
    try {
      const data = new FormData(form);
      data.append("access_key", FORM_KEY);
      data.append("subject", `${siteName}: ${input.value} muốn liên hệ`);
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="email">{t.label}</label>
        <input
          id="email"
          name="email"
          type="email"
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
        <textarea id="message" name="message" rows={2} maxLength={2000} placeholder={t.messagePlaceholder} onChange={clearStatus} />
        <button type="submit" disabled={status === "sending"}>
          {status === "sending" ? t.sending : t.send}
        </button>
      </div>
      {/* Bẫy bot: người thật không thấy ô này */}
      <input type="checkbox" name="botcheck" tabIndex={-1} aria-hidden="true" hidden />
      <p id="form-status" role="status" data-status={status}>
        {status !== "idle" && status !== "sending" && t[status]}
      </p>
    </form>
  );
}
