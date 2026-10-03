import type { Board } from '../domain/model';
import { parseBoard } from '../domain/persistence';
import { supabase } from './supabase';

export interface CloudBoard {
  board: Board;
  updatedAt: string;
}

function client() {
  if (!supabase) throw new Error('Online accounts are not configured yet.');
  return supabase;
}

export async function readCloudBoard(): Promise<CloudBoard | null> {
  const { data, error } = await client().from('account_boards').select('board, updated_at').maybeSingle();
  if (error) throw new Error('Could not check your online board. Try again when your connection is stable.');
  if (!data) return null;
  try {
    const board = parseBoard(JSON.stringify(data.board));
    return { board, updatedAt: data.updated_at };
  } catch {
    throw new Error('Your online board could not be read safely. It has not been changed.');
  }
}

export async function writeCloudBoard(board: Board): Promise<CloudBoard> {
  const { data: auth, error: authError } = await client().auth.getUser();
  if (authError || !auth.user) throw new Error('Sign in again before saving this board online.');
  const serialized = JSON.stringify(board);
  if (new TextEncoder().encode(serialized).byteLength > 5_000_000) {
    throw new Error('This board is too large for online saving. Download a backup and reduce its contents.');
  }
  const { data, error } = await client()
    .from('account_boards')
    .upsert({ owner_id: auth.user.id, board })
    .select('board, updated_at')
    .single();
  if (error) throw new Error('Online save failed. Your browser copy is still available.');
  return { board: parseBoard(JSON.stringify(data.board)), updatedAt: data.updated_at };
}
