import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { isAuthed } from '@/lib/auth';
import { revealSecret } from '@/lib/entries';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!(await isAuthed())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { id } = (await req.json()) as { id?: string };
  if (!id) return NextResponse.json({ error: 'missing id' }, { status: 400 });

  const h = await headers();
  const ip = (h.get('x-forwarded-for')?.split(',')[0] || 'local').trim();
  const secret = revealSecret(id, 'admin', ip);
  if (secret === null) return NextResponse.json({ error: 'not found' }, { status: 404 });

  return NextResponse.json({ secret });
}
