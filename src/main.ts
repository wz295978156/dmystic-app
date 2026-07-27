import { createQuizSession, insertLead, startQuizFromHome } from "./lib/api";
import { isSupabaseConfigured } from "./lib/supabase";

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message || String(err);
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const o = err as { message?: unknown; code?: unknown; details?: unknown; hint?: unknown };
    const parts = [
      o.message != null ? String(o.message) : "",
      o.code != null ? `code=${String(o.code)}` : "",
      o.details != null ? String(o.details) : "",
      o.hint != null ? String(o.hint) : "",
    ].filter(Boolean);
    if (parts.length) return parts.join(" | ");
    try {
      return JSON.stringify(err);
    } catch {
      /* fall through */
    }
  }
  return "Unknown error";
}

function showToast(message: string, kind: "ok" | "err" = "ok") {
  const el = document.createElement("div");
  el.textContent = message;
  el.style.cssText = [
    "position:fixed",
    "left:50%",
    "bottom:24px",
    "transform:translateX(-50%)",
    "z-index:10001",
    "max-width:min(420px,calc(100vw - 32px))",
    "padding:12px 16px",
    "border-radius:12px",
    "font:600 13px/1.4 Inter,system-ui,sans-serif",
    "box-shadow:0 10px 30px rgba(0,0,0,.4)",
    kind === "ok"
      ? "background:#fdc700;color:#111"
      : "background:#3b1020;color:#fff;border:1px solid #c84c0d",
  ].join(";");
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5200);
}

function mountLeadModal() {
  const wrap = document.createElement("div");
  wrap.id = "jr-lead-modal";
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="jr-backdrop" data-close></div>
    <div class="jr-dialog" role="dialog" aria-modal="true" aria-labelledby="jr-lead-title">
      <button type="button" class="jr-close" data-close aria-label="Close">×</button>
      <h2 id="jr-lead-title">Start your free quiz</h2>
      <p class="jr-sub">Enter your email to save progress and get your workout personality.</p>
      <form id="jr-lead-form">
        <label>
          Email
          <input id="jr-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email" />
        </label>
        <button id="jr-submit" type="submit">CONTINUE</button>
      </form>
      <p id="jr-form-msg" class="jr-msg" hidden></p>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `
    #jr-lead-modal[hidden]{display:none!important}
    #jr-lead-modal{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:16px}
    #jr-lead-modal .jr-backdrop{position:absolute;inset:0;background:rgba(5,5,31,.72);backdrop-filter:blur(6px)}
    #jr-lead-modal .jr-dialog{position:relative;width:min(420px,100%);background:linear-gradient(180deg,#1a093a,#111324);border:1px solid #43456e;border-radius:16px;padding:28px 22px 22px;color:#fff;font-family:Inter,system-ui,sans-serif}
    #jr-lead-modal .jr-close{position:absolute;right:10px;top:8px;width:32px;height:32px;border:0;background:transparent;color:#aaa;font-size:24px;cursor:pointer}
    #jr-lead-modal h2{margin:0 0 8px;font-size:22px;font-weight:800}
    #jr-lead-modal .jr-sub{margin:0 0 18px;color:rgba(255,255,255,.65);font-size:14px;line-height:1.45}
    #jr-lead-modal label{display:block;font-size:12px;color:rgba(255,255,255,.7);margin-bottom:14px}
    #jr-lead-modal input{display:block;width:100%;margin-top:6px;padding:12px 14px;border-radius:12px;border:1px solid #43456e;background:#0a0b1a;color:#fff;font-size:15px}
    #jr-lead-modal #jr-submit{width:100%;padding:14px;border:0;border-radius:12px;background:linear-gradient(90deg,#fb8b07,#f8c302);color:#0a0a06;font-weight:800;font-size:15px;cursor:pointer}
    #jr-lead-modal #jr-submit:disabled{opacity:.6;cursor:wait}
    #jr-lead-modal .jr-msg{margin:12px 0 0;font-size:12px;line-height:1.4;word-break:break-word}
    #jr-lead-modal .jr-msg.ok{color:#fdc700}
    #jr-lead-modal .jr-msg.err{color:#ff8a8a}
  `;
  document.head.appendChild(style);
  document.body.appendChild(wrap);

  const form = wrap.querySelector("#jr-lead-form") as HTMLFormElement;
  const emailInput = wrap.querySelector("#jr-email") as HTMLInputElement;
  const submitBtn = wrap.querySelector("#jr-submit") as HTMLButtonElement;
  const msg = wrap.querySelector("#jr-form-msg") as HTMLElement;

  const close = () => {
    wrap.hidden = true;
  };
  wrap.querySelectorAll("[data-close]").forEach((n) => n.addEventListener("click", close));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "SAVING...";
    try {
      if (!isSupabaseConfigured()) {
        throw new Error(
          "Backend not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel, then Redeploy.",
        );
      }
      const result = await startQuizFromHome(emailInput.value);
      msg.hidden = false;
      msg.className = "jr-msg ok";
      msg.textContent = `Saved! session=${result.sessionId.slice(0, 8)}… Check Supabase Table Editor.`;
      showToast("Saved to Supabase. Check Table Editor.");
      setTimeout(close, 1600);
    } catch (err) {
      const text = formatError(err);
      msg.hidden = false;
      msg.className = "jr-msg err";
      msg.textContent = text;
      showToast(text, "err");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "CONTINUE";
    }
  });

  return {
    open() {
      if (!isSupabaseConfigured()) {
        showToast(
          "Supabase env missing. Set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY on Vercel and redeploy.",
          "err",
        );
      }
      const saved = localStorage.getItem("jr_lead_email");
      if (saved) emailInput.value = saved;
      msg.hidden = true;
      wrap.hidden = false;
      emailInput.focus();
    },
  };
}

function wireCtaButtons(openModal: () => void) {
  document.querySelectorAll<HTMLButtonElement>(".m-cta, .w-cta").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openModal();
    });
  });
}

function mountDevPanel() {
  const root = document.createElement("div");
  root.id = "supabase-smoke";
  root.innerHTML = `
    <details style="
      position:fixed;right:12px;bottom:12px;z-index:9999;
      max-width:min(320px,calc(100vw - 24px));
      background:rgba(10,10,30,.92);color:#fff;
      border:1px solid rgba(253,199,0,.45);border-radius:12px;
      padding:10px 12px;font:12px/1.4 Inter,system-ui,sans-serif;
      box-shadow:0 8px 24px rgba(0,0,0,.35);
    ">
      <summary style="cursor:pointer;font-weight:600;color:#fdc700">Backend test</summary>
      <p id="sb-status" style="margin:8px 0;opacity:.85"></p>
      <label style="display:block;margin-bottom:6px">
        Email
        <input id="sb-email" type="email" placeholder="you@example.com"
          style="width:100%;margin-top:4px;padding:8px;border-radius:8px;border:1px solid #333;background:#111;color:#fff" />
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button id="sb-lead" type="button" style="flex:1;padding:8px;border-radius:8px;background:#fdc700;color:#111;font-weight:700;border:0;cursor:pointer">leads</button>
        <button id="sb-quiz" type="button" style="flex:1;padding:8px;border-radius:8px;background:#43456e;color:#fff;font-weight:600;border:0;cursor:pointer">quiz</button>
      </div>
      <pre id="sb-log" style="margin:8px 0 0;white-space:pre-wrap;word-break:break-word;opacity:.9"></pre>
    </details>
  `;
  document.body.appendChild(root);

  const status = root.querySelector("#sb-status") as HTMLElement;
  const log = root.querySelector("#sb-log") as HTMLElement;
  const emailInput = root.querySelector("#sb-email") as HTMLInputElement;

  status.textContent = isSupabaseConfigured()
    ? "Connected. Prefer the yellow CTA → email modal for the real flow."
    : "Not configured: set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY";

  root.querySelector("#sb-lead")?.addEventListener("click", async () => {
    log.textContent = "Writing leads...";
    try {
      const email = emailInput.value.trim() || `test+${Date.now()}@example.com`;
      await insertLead({ email, source: "smoke-test" });
      log.textContent = `OK leads <- ${email}`;
      showToast("leads insert OK");
    } catch (e) {
      const text = formatError(e);
      log.textContent = `FAIL\n${text}`;
      showToast(text, "err");
    }
  });

  root.querySelector("#sb-quiz")?.addEventListener("click", async () => {
    log.textContent = "Writing quiz...";
    try {
      const session = await createQuizSession({
        result_key: "smoke",
        answers: [
          { question_key: "ob1", answer: "netflix" },
          { question_key: "ob2", answer: "5min" },
        ],
      });
      log.textContent = `OK session ${session.id}`;
      showToast("quiz insert OK");
    } catch (e) {
      const text = formatError(e);
      log.textContent = `FAIL\n${text}`;
      showToast(text, "err");
    }
  });
}

const modal = mountLeadModal();
wireCtaButtons(() => modal.open());
mountDevPanel();