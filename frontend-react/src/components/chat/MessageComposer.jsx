import { useState } from "react";
import Button from "../common/Button";

export default function MessageComposer({ sending, onSend }) {
  const [content, setContent] = useState("");
  const remaining = content.length;
  async function submit() {
    if (!content.trim() || sending) return;
    if (await onSend(content)) setContent("");
  }
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }
  return <form className="border-t border-line bg-surface p-3" onSubmit={(event) => { event.preventDefault(); submit(); }}><label className="sr-only" htmlFor="message-content">Votre message</label><textarea id="message-content" value={content} onChange={(event) => setContent(event.target.value)} onKeyDown={handleKeyDown} maxLength={2000} rows={2} placeholder="Écrivez votre message…" className="w-full resize-none rounded-lg border border-line bg-canvas px-3 py-2 text-ink outline-none focus:border-brand-mid focus:ring-4 focus:ring-brand-soft" /><div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs text-ink-muted">{remaining >= 1800 ? `${remaining} / 2000` : ""}</span><Button type="submit" className="px-4 py-2" disabled={!content.trim()} loading={sending}>Envoyer</Button></div></form>;
}
