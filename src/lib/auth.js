import { supabase } from './supabase.js';

export async function login(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Email atau password salah.');
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.reload();
}
