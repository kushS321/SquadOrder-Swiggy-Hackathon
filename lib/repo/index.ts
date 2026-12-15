import { LocalRepository } from "./LocalRepository";
import { SupabaseRepository } from "./SupabaseRepository";
import type { Repository } from "./Repository";

let singleton: Repository | null = null;

export function getRepository(): Repository {
  if (singleton) return singleton;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    singleton = new SupabaseRepository(supabaseUrl, supabaseKey);
  } else {
    singleton = new LocalRepository();
  }
  return singleton;
}
