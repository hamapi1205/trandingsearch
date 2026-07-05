import { isSupabaseConfigured } from './config.mjs';
import * as localStore from './localStore.mjs';
import * as supabaseStore from './supabaseStore.mjs';

function activeStore() {
  return isSupabaseConfigured() ? supabaseStore : localStore;
}

export function storageMode() {
  return isSupabaseConfigured() ? 'supabase' : 'local-json';
}

export async function upsertTrend(input) {
  return activeStore().upsertTrend(input);
}

export async function listTrends(limit) {
  return activeStore().listTrends(limit);
}

export async function getTrend(id) {
  return activeStore().getTrend(id);
}

export async function saveAnalysis(input) {
  return activeStore().saveAnalysis(input);
}

export async function listAnalyses(trendId = null) {
  return activeStore().listAnalyses(trendId);
}

export async function getAnalysis(id) {
  return activeStore().getAnalysis(id);
}

export async function savePackage(input) {
  return activeStore().savePackage(input);
}

export async function listPackages(limit) {
  return activeStore().listPackages(limit);
}
