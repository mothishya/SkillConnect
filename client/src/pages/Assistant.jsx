import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, Compass, FileQuestion, Lightbulb, ListChecks, Map, Sparkles, Wand2 } from "lucide-react";
import { aiService } from "../services";
import { errorMessage } from "../api";
import { Spinner } from "../components/States";

const MODES = [
  ["roadmap", Map, "Roadmap", "Step-by-step plan", "I want to become job-ready in React in 3 months, studying 6 hours a week."],
  ["explain", Lightbulb, "Explain", "Understand a concept", "Explain database normalization (1NF, 2NF, 3NF) with an example."],
  ["questions", FileQuestion, "Practice", "Questions + answers", "Python list comprehensions and dictionaries."],
  ["projects", Wand2, "Project ideas", "Portfolio builders", "Beginner-to-intermediate projects using Node.js and MongoDB."],
  ["resources", Compass, "Resources", "Where to learn", "Free resources to learn UI/UX design fundamentals."],
  ["improve", ListChecks, "Improve plan", "Review my plan", "Week 1: HTML. Week 2: CSS. Week 3: React. Week 4: build an e-commerce site."],
];

export default function Assistant() {
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState("roadmap");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    aiService.status().then(setStatus).catch(() => setStatus({ available: false }));
  }, []);

  const current = MODES.find((m) => m[0] === mode);
  const ask = async (e) => {
    e.preventDefault();
    if (prompt.trim().length < 3) return setError("Tell the assistant a bit more.");
    setBusy(true);
    setError("");
    try {
      const r = await aiService.ask(mode, prompt.trim());
      setHistory((h) => [{ id: Date.now(), mode: current[2], prompt: prompt.trim(), answer: r.answer }, ...h].slice(0, 10));
      setStatus((s) => ({ ...s, remaining: r.remaining }));
      setPrompt("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>AI learning assistant</h1><p>Roadmaps, explanations, practice and project ideas — powered by Gemini.</p></div>
        {status?.available && <span className="badge badge-teal">{status.remaining} of {status.dailyLimit} requests left today</span>}
      </div>
      {status && !status.available && (
        <div className="alert alert-warning mb-3"><Bot aria-hidden="true" /><span>The AI assistant isn't configured on this server yet (no Gemini API key). Everything else in SkillConnect works normally, and smart matches use the built-in ranking.</span></div>
      )}
      <form className="card card-pad mb-3" onSubmit={ask}>
        <div className="mode-grid mb-2" role="radiogroup" aria-label="What do you need?">
          {MODES.map(([key, Icon, title, sub]) => (
            <button type="button" key={key} role="radio" aria-checked={mode === key} className={`mode ${mode === key ? "active" : ""}`} onClick={() => setMode(key)}>
              <Icon aria-hidden="true" /><strong>{title}</strong><span>{sub}</span>
            </button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="ai-prompt">Your request</label>
          <textarea id="ai-prompt" className="textarea" maxLength={2000} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={current[4]} disabled={status && !status.available} />
          <span className="field-hint">{prompt.length}/2000 · Answers are AI-generated — double-check important facts.</span>
        </div>
        {error && <div className="alert alert-error mb-2">{error}</div>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-ghost" onClick={() => setPrompt(current[4])} disabled={status && !status.available}>Use example</button>
          <button className="btn btn-primary" disabled={busy || (status && !status.available)}>{busy ? <><Spinner small /> Thinking…</> : <><Sparkles /> Ask assistant</>}</button>
        </div>
      </form>
      {history.map((h) => (
        <article key={h.id} className="card mb-3">
          <div className="card-head"><div><span className="badge badge-purple">{h.mode}</span> <span className="small muted">{h.prompt}</span></div></div>
          <div className="card-body markdown"><ReactMarkdown>{h.answer}</ReactMarkdown></div>
        </article>
      ))}
    </>
  );
}
