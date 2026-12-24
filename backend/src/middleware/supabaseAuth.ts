import type { NextFunction, Request, Response } from 'express';
import { verifySupabaseToken } from '../lib/supabase.js';

export interface SupabaseAuthUser {
  id: string;
  email?: string;
}

export async function requireSupabaseAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  const user = await verifySupabaseToken(token);
  if (!user) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }

  const verified: SupabaseAuthUser = { id: user.id, email: user.email };
  res.locals.supabaseUser = verified;
  // Also on the request, so guards that only receive `req` can read it.
  (req as Request & { supabaseUser?: SupabaseAuthUser }).supabaseUser = verified;
  next();
}

export function getSupabaseUser(res: Response): SupabaseAuthUser {
  return res.locals.supabaseUser as SupabaseAuthUser;
}
