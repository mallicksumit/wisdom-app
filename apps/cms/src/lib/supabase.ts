"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Editors sign in with their own Supabase account; row level security
 * (profiles.is_editor) decides what they can change. The service-role key is
 * never used in the CMS.
 */
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;
