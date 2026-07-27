import { createQuizSession, insertLead } from "./lib/api";
import { isSupabaseConfigured } from "./lib/supabase";

function mountSupabaseSmokeTest() {
  const root = document.createElement("div");
  root.id = "supabase-smoke";
  root.innerHTML = `
    <details style="
      position: fixed; right: 12px; bottom: 12px; z-index: 9999;
      max-width: min(320px, calc(100vw - 24px));
      background: rgba(10,10,30,.92); color: #fff;
      border: 1px solid rgba(253,199,0,.45); border-radius: 12px;
      padding: 10px 12px; font: 12px/1.4 Inter, system-ui, sans-serif;
      box-shadow: 0 8px 24px rgba(0,0,0,.35);
    ">
      <summary style="cursor:pointer;font-weight:600;color:#fdc700">Supabase test</summary>
      <p id="sb-status" style="margin:8px 0;opacity:.85"></p>
      <label style="display:block;margin-bottom:6px">
        Email
        <input id="sb-email" type="email" placeholder="you@example.com"
          style="width:100%;margin-top:4px;padding:8px;border-radius:8px;border:1px solid #333;background:#111;color:#fff" />
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button id="sb-lead" type="button" style="flex:1;padding:8px;border-radius:8px;background:#fdc700;color:#111;font-weight:700;border:0;cursor:pointer">Write leads</button>
        <button id="sb-quiz" type="button" style="flex:1;padding:8px;border-radius:8px;background:#43456e;color:#fff;font-weight:600;border:0;cursor:pointer">Write quiz</button>
      </div>
      <pre id="sb-log" style="margin:8px 0 0;white-space:pre-wrap;word-break:break-word;opacity:.9"></pre>
    </details>
  `;
  document.body.appendChild(root);

  const status = root.querySelector("#sb-status") as HTMLElement;
  const log = root.querySelector("#sb-log") as HTMLElement;
  const emailInput = root.querySelector("#sb-email") as HTMLInputElement;

  if (!isSupabaseConfigured()) {
    status.textContent = "Not configured: copy .env.example to .env and set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY";
    return;
  }
  status.textContent = "Configured. Run supabase/migrations/001_init.sql in SQL Editor first.";

  root.querySelector("#sb-lead")?.addEventListener("click", async () => {
    log.textContent = "Writing leads...";
    try {
      const email = emailInput.value.trim() || `test+${Date.now()}@example.com`;
      await insertLead({ email, source: "smoke-test" });
      log.textContent = `OK leads <- ${email}\nCheck Supabase Table Editor -> leads`;
    } catch (e) {
      log.textContent = `FAIL leads\n${e instanceof Error ? e.message : String(e)}`;
    }
  });

  root.querySelector("#sb-quiz")?.addEventListener("click", async () => {
    log.textContent = "Writing quiz_sessions + quiz_answers...";
    try {
      const session = await createQuizSession({
        result_key: "smoke",
        answers: [
          { question_key: "ob1", answer: "netflix" },
          { question_key: "ob2", answer: "5min" },
        ],
      });
      log.textContent = `OK session ${session.id}\nCheck Table Editor -> quiz_sessions / quiz_answers`;
    } catch (e) {
      log.textContent = `FAIL quiz\n${e instanceof Error ? e.message : String(e)}`;
    }
  });
}

mountSupabaseSmokeTest();