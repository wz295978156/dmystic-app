import { getSupabase } from "./supabase";

export type LeadRow = {
  id: string;
  email: string;
  source: string | null;
  created_at: string;
};

export type SessionRow = {
  id: string;
  anonymous_id: string | null;
  result_key: string | null;
  created_at: string;
};

export type AnswerRow = {
  id: string;
  session_id: string;
  question_key: string;
  answer: string;
  created_at: string;
};

function toError(err: unknown, fallback: string): Error {
  if (err instanceof Error) return err;
  if (err && typeof err === "object" && "message" in err) {
    return new Error(String((err as { message: unknown }).message));
  }
  return new Error(fallback);
}

export async function signIn(email: string, password: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toError(error, "Sign in failed");
  return data;
}

export async function signOut() {
  const supabase = getSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw toError(error, "Sign out failed");
}

export async function getSession() {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw toError(error, "Failed to get session");
  return data.session;
}

export async function assertAdmin() {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw toError(userError, "Failed to get user");
  const user = userData.user;
  if (!user) throw new Error("Not signed in");

  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id,email")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw toError(error, "Failed to verify admin");
  if (!data) throw new Error("This account is not in admin_users. Ask an owner to grant access.");
  return data;
}

export async function fetchLeads(): Promise<LeadRow[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("leads")
    .select("id,email,source,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw toError(error, "Failed to load leads");
  return (data ?? []) as LeadRow[];
}

export async function fetchSessions(): Promise<SessionRow[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("quiz_sessions")
    .select("id,anonymous_id,result_key,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw toError(error, "Failed to load sessions");
  return (data ?? []) as SessionRow[];
}

export async function fetchAnswers(): Promise<AnswerRow[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("quiz_answers")
    .select("id,session_id,question_key,answer,created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw toError(error, "Failed to load answers");
  return (data ?? []) as AnswerRow[];
}

export async function deleteLead(id: string) {
  const supabase = getSupabase();
  const { error } = await supabase.from("leads").delete().eq("id", id);
  if (error) throw toError(error, "Failed to delete lead");
}

export async function deleteSession(id: string) {
  const supabase = getSupabase();
  const { error } = await supabase.from("quiz_sessions").delete().eq("id", id);
  if (error) throw toError(error, "Failed to delete session");
}