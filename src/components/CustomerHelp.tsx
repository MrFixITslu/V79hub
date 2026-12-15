import { useEffect, useRef, useState } from "react";
import { CircleHelp, X } from "lucide-react";

type Article = { id: string; app: string; title: string; route: string; before: string; steps: string[]; check: string; note: string };
type Answer = { answer: string; articles: Article[]; app?: string; suggestions?: { label: string; articleId?: string; app?: string }[] };
type Turn = { question: string; answer: Answer };

export function CustomerHelp() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    return () => { request.current?.abort(); };
  }, [open]);
  const close = () => {
    request.current?.abort(); request.current = null;
    setOpen(false); setQuestion(""); setTurns([]); setError(""); setBusy(false);
    dialog.current?.close(); trigger.current?.focus();
  };
  async function ask(message: string, articleId?: string, app?: string) {
    const text = message.trim();
    if (!text || text.length > 1200 || request.current) return;
    const controller = new AbortController();
    request.current = controller; setBusy(true); setError("");
    try {
      const prior = turns.at(-1)?.answer;
      const previous = prior?.articles?.[0];
      const response = await fetch("/api/help/chat", {
        method: "POST", credentials: "same-origin", cache: "no-store", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: turns.slice(-6).map(t => t.question),
          ...(articleId || previous?.id ? { articleId: articleId || previous?.id } : {}),
          ...(app || previous?.app ? { app: app || previous?.app } : {}) })
      });
      if (!response.ok) throw Error("Help is temporarily unavailable. Try again.");
      const answer = await response.json() as Answer;
      if (typeof answer.answer !== "string" || !Array.isArray(answer.articles)) throw Error("Help response unavailable.");
      if (controller.signal.aborted || request.current !== controller) return;
      setTurns(current => [...current, { question: text, answer }].slice(-12));
      setQuestion("");
    } catch {
      if (!controller.signal.aborted && request.current === controller) setError("Help is unavailable. Keep your question and try again.");
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }
  return <>
    <button ref={trigger} type="button" onClick={() => setOpen(true)}
      aria-label="Customer app help" title="Customer app help"
      className="flex h-9 items-center gap-2 rounded-xl border border-[#1a3854] bg-[#091728] px-2.5 text-slate-300 hover:text-[#55c7ff]">
      <CircleHelp className="h-4 w-4" /><span className="hidden xl:inline text-xs">Help</span>
    </button>
    {open && <dialog ref={dialog} onCancel={event => { event.preventDefault(); close(); }}
      aria-labelledby="customer-help-title"
      className="m-auto w-[min(94vw,38rem)] max-h-[85vh] rounded-2xl border border-slate-300 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/60">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex justify-between items-center">
          <h2 id="customer-help-title" className="text-lg font-semibold">Ask V79 app help</h2>
          <button type="button" aria-label="Close help" onClick={close} className="p-2"><X size={20}/></button>
        </div>
        <p className="text-sm text-slate-700">Ask how to use Hub or an app. This guide cannot read private records, confirm live account balances or perform actions. Do not enter passwords, codes or customer information.</p>
        <div className="space-y-4 max-h-[45vh] overflow-y-auto" role="log" aria-live="polite" aria-relevant="additions">
          {turns.map((turn, index) => <div key={index} className="space-y-2 rounded-lg border border-slate-200 p-3 text-sm">
            <p className="font-semibold break-words">{turn.question}</p>
            <p className="whitespace-pre-wrap">{turn.answer.answer}</p>
            {turn.answer.articles.map(a => <section key={a.id} className="space-y-2">
              <h3 className="font-semibold">{a.title}</h3>
              <p>{a.route}</p><p>{a.before}</p>
              <ol className="list-decimal space-y-1 pl-5">{a.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
              <p><strong>Check:</strong> {a.check}</p><p>{a.note}</p>
            </section>)}
            {index === turns.length - 1 && turn.answer.suggestions?.map((s, i) => <button type="button" key={i} disabled={busy}
              onClick={() => void ask(s.label, s.articleId, s.app)} className="mr-2 mb-1 rounded-lg border border-slate-300 px-2 py-1 text-left">{s.label}</button>)}
          </div>)}
        </div>
        <form onSubmit={event => { event.preventDefault(); void ask(question); }} className="space-y-2">
          <label htmlFor="customer-help-question" className="block text-sm font-medium">Your question</label>
          <textarea id="customer-help-question" value={question} onChange={event => setQuestion(event.target.value)}
            maxLength={1200} rows={3} autoFocus className="w-full rounded-lg border border-slate-400 p-2 text-sm" />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy || !question.trim()} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Finding guidance…" : "Ask help"}</button>
        </form>
      </div>
    </dialog>}
  </>;
}
