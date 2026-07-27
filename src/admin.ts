import { isSupabaseConfigured } from "./lib/supabase";
import {
  assertAdmin,
  deleteLead,
  deleteSession,
  fetchAnswers,
  fetchLeads,
  fetchSessions,
  getSession,
  signIn,
  signOut,
  type AnswerRow,
  type LeadRow,
  type SessionRow,
} from "./lib/adminApi";

function $(id: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

function fmtTime(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function shortId(id: string) {
  return id.slice(0, 8) + "…";
}

const viewLogin = $("view-login");
const viewApp = $("view-app");
const loginForm = $("login-form") as HTMLFormElement;
const loginError = $("login-error");
const appError = $("app-error");
const adminEmail = $("admin-email");

let leads: LeadRow[] = [];
let sessions: SessionRow[] = [];
let answers: AnswerRow[] = [];

function showLogin() {
  viewLogin.hidden = false;
  viewApp.hidden = true;
}

function showApp(email: string) {
  viewLogin.hidden = true;
  viewApp.hidden = false;
  adminEmail.textContent = email ? ` · ${email}` : "";
}

function setAppError(text: string | null) {
  if (!text) {
    appError.hidden = true;
    appError.textContent = "";
    return;
  }
  appError.hidden = false;
  appError.textContent = text;
}

function renderLeads() {
  const tbody = $("tbody-leads");
  $("stat-leads").textContent = String(leads.length);
  if (!leads.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty">No leads yet</td></tr>`;
    return;
  }
  tbody.innerHTML = leads
    .map(
      (row) => `
      <tr>
        <td>${escapeHtml(row.email)}</td>
        <td>${escapeHtml(row.source ?? "")}</td>
        <td>${escapeHtml(fmtTime(row.created_at))}</td>
        <td><button type="button" class="danger-btn" data-del-lead="${row.id}">Delete</button></td>
      </tr>`,
    )
    .join("");
}

function renderSessions() {
  const tbody = $("tbody-sessions");
  $("stat-sessions").textContent = String(sessions.length);
  if (!sessions.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty">No sessions yet</td></tr>`;
    return;
  }
  tbody.innerHTML = sessions
    .map(
      (row) => `
      <tr>
        <td class="mono" title="${escapeHtml(row.id)}">${escapeHtml(shortId(row.id))}</td>
        <td class="mono">${escapeHtml(row.anonymous_id ? shortId(row.anonymous_id) : "")}</td>
        <td>${escapeHtml(row.result_key ?? "")}</td>
        <td>${escapeHtml(fmtTime(row.created_at))}</td>
        <td><button type="button" class="danger-btn" data-del-session="${row.id}">Delete</button></td>
      </tr>`,
    )
    .join("");
}

function renderAnswers() {
  const tbody = $("tbody-answers");
  $("stat-answers").textContent = String(answers.length);
  if (!answers.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty">No answers yet</td></tr>`;
    return;
  }
  tbody.innerHTML = answers
    .map(
      (row) => `
      <tr>
        <td class="mono" title="${escapeHtml(row.session_id)}">${escapeHtml(shortId(row.session_id))}</td>
        <td>${escapeHtml(row.question_key)}</td>
        <td>${escapeHtml(row.answer)}</td>
        <td>${escapeHtml(fmtTime(row.created_at))}</td>
      </tr>`,
    )
    .join("");
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function loadData() {
  setAppError(null);
  leads = await fetchLeads();
  sessions = await fetchSessions();
  answers = await fetchAnswers();
  renderLeads();
  renderSessions();
  renderAnswers();
}

async function bootAuthenticated() {
  const admin = await assertAdmin();
  showApp(admin.email ?? "");
  await loadData();
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  const email = (document.getElementById("login-email") as HTMLInputElement).value.trim();
  const password = (document.getElementById("login-password") as HTMLInputElement).value;
  try {
    if (!isSupabaseConfigured()) {
      throw new Error("Supabase env missing. Set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.");
    }
    await signIn(email, password);
    await bootAuthenticated();
  } catch (err) {
    loginError.hidden = false;
    loginError.textContent = formatError(err);
  }
});

$("btn-logout").addEventListener("click", async () => {
  await signOut();
  showLogin();
});

$("btn-refresh").addEventListener("click", async () => {
  try {
    await loadData();
  } catch (err) {
    setAppError(formatError(err));
  }
});

document.querySelectorAll<HTMLButtonElement>(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll<HTMLElement>(".table-wrap").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tab;
    });
  });
});

document.addEventListener("click", async (e) => {
  const t = e.target as HTMLElement;
  const leadId = t.getAttribute("data-del-lead");
  const sessionId = t.getAttribute("data-del-session");
  try {
    if (leadId) {
      if (!confirm("Delete this lead?")) return;
      await deleteLead(leadId);
      await loadData();
    }
    if (sessionId) {
      if (!confirm("Delete this session and its answers?")) return;
      await deleteSession(sessionId);
      await loadData();
    }
  } catch (err) {
    setAppError(formatError(err));
  }
});

(async () => {
  if (!isSupabaseConfigured()) {
    showLogin();
    loginError.hidden = false;
    loginError.textContent = "Supabase env missing on this build.";
    return;
  }
  try {
    const session = await getSession();
    if (session) {
      await bootAuthenticated();
    } else {
      showLogin();
    }
  } catch (err) {
    showLogin();
    loginError.hidden = false;
    loginError.textContent = formatError(err);
  }
})();