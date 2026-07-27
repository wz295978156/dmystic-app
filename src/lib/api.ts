import { getSupabase } from "./supabase";

export type LeadInsert = {
  email: string;
  source?: string;
};

export type QuizAnswerInput = {
  question_key: string;
  answer: string;
};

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
  answers: QuizAnswerInput[];
}) {
  const supabase = getSupabase();
  const anonymousId = input.anonymous_id ?? crypto.randomUUID();

  const { data: session, error: sessionError } = await supabase
    .from("quiz_sessions")
    .insert({
      anonymous_id: anonymousId,
      result_key: input.result_key ?? null,
    })
    .select("id")
    .single();

  if (sessionError) throw sessionError;

  if (input.answers.length > 0) {
    const rows = input.answers.map((a) => ({
      session_id: session.id,
      question_key: a.question_key,
      answer: a.answer,
    }));
    const { error: answersError } = await supabase.from("quiz_answers").insert(rows);
    if (answersError) throw answersError;
  }

  return { id: session.id as string, anonymous_id: anonymousId };
}