import { getSupabase } from "./supabase";

export type LeadInsert = {
  email: string;
  source?: string;
};

export type QuizAnswerInput = {
  question_key: string;
  answer: string;
};

function getAnonymousId(): string {
  const key = "jr_anonymous_id";
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

export async function insertLead(payload: LeadInsert) {
  const supabase = getSupabase();
  const { error } = await supabase.from("leads").insert({
    email: payload.email.trim().toLowerCase(),
    source: payload.source ?? "web",
  });
  if (error) throw error;
  return { ok: true as const };
}

export async function createQuizSession(input: {
  anonymous_id?: string;
  result_key?: string;
  answers?: QuizAnswerInput[];
}) {
  const supabase = getSupabase();
  const anonymousId = input.anonymous_id ?? getAnonymousId();
  const answers = input.answers ?? [];

  const { data: session, error: sessionError } = await supabase
    .from("quiz_sessions")
    .insert({
      anonymous_id: anonymousId,
      result_key: input.result_key ?? null,
    })
    .select("id")
    .single();

  if (sessionError) throw sessionError;

  if (answers.length > 0) {
    const rows = answers.map((a) => ({
      session_id: session.id,
      question_key: a.question_key,
      answer: a.answer,
    }));
    const { error: answersError } = await supabase.from("quiz_answers").insert(rows);
    if (answersError) throw answersError;
  }

  return { id: session.id as string, anonymous_id: anonymousId };
}

/** Homepage CTA: save email lead + start a quiz session */
export async function startQuizFromHome(email: string) {
  const trimmed = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new Error("Please enter a valid email address.");
  }

  await insertLead({ email: trimmed, source: "home-cta" });

  const session = await createQuizSession({
    result_key: "started",
    answers: [{ question_key: "entry", answer: "take_free_quiz" }],
  });

  localStorage.setItem("jr_lead_email", trimmed);
  localStorage.setItem("jr_last_session_id", session.id);

  return { email: trimmed, sessionId: session.id, anonymousId: session.anonymous_id };
}