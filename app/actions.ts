'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { verifyPasscode, issueSession, clearSession } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { createEntry, updateEntry, deleteEntry, shareEntry, unshare, type EntryInput } from '@/lib/entries';
import { ackAlert, ackAllAlerts } from '@/lib/alerts';

const ACTOR = 'admin';

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'local').trim();
}

function inputFrom(f: FormData): EntryInput {
  return {
    title: String(f.get('title') || '').trim(),
    username: String(f.get('username') || '').trim(),
    url: String(f.get('url') || '').trim(),
    category: String(f.get('category') || 'General'),
    notes: String(f.get('notes') || '').trim(),
    ownerId: String(f.get('ownerId') || ''),
  };
}

export async function loginAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const pass = String(formData.get('passcode') || '');
  if (!verifyPasscode(pass)) return { error: 'Incorrect passcode. Try again.' };
  await issueSession();
  logAudit(ACTOR, 'login', { detail: 'console unlocked', ip: await clientIp() });
  redirect('/');
}

export async function logoutAction() {
  logAudit(ACTOR, 'logout', { detail: 'console locked', ip: await clientIp() });
  await clearSession();
  redirect('/login');
}

export async function createEntryAction(formData: FormData) {
  const input = inputFrom(formData);
  const secret = String(formData.get('secret') || '');
  if (!input.title || !secret) return;
  const entry = createEntry(input, secret, ACTOR, await clientIp());
  revalidatePath('/vault');
  revalidatePath('/');
  redirect(`/vault?id=${entry.id}`);
}

export async function updateEntryAction(formData: FormData) {
  const id = String(formData.get('id') || '');
  const input = inputFrom(formData);
  const secret = String(formData.get('secret') || '');
  updateEntry(id, input, secret ? secret : null, ACTOR, await clientIp());
  revalidatePath('/vault');
  revalidatePath('/');
  redirect(`/vault?id=${id}`);
}

export async function deleteEntryAction(formData: FormData) {
  const id = String(formData.get('id') || '');
  deleteEntry(id, ACTOR, await clientIp());
  revalidatePath('/vault');
  revalidatePath('/');
  redirect('/vault');
}

export async function shareAction(formData: FormData) {
  const entryId = String(formData.get('entryId') || '');
  const employeeId = String(formData.get('employeeId') || '');
  const canReveal = formData.get('canReveal') === 'on';
  if (entryId && employeeId) shareEntry(entryId, employeeId, canReveal, ACTOR, await clientIp());
  revalidatePath('/vault');
  revalidatePath('/shares');
  redirect(`/vault?id=${entryId}`);
}

export async function unshareAction(formData: FormData) {
  const grantId = String(formData.get('grantId') || '');
  const entryId = String(formData.get('entryId') || '');
  unshare(grantId, ACTOR, await clientIp());
  revalidatePath('/vault');
  revalidatePath('/shares');
  redirect(`/vault?id=${entryId}`);
}

export async function ackAlertAction(formData: FormData) {
  ackAlert(Number(formData.get('id')));
  revalidatePath('/alerts');
  revalidatePath('/');
}

export async function ackAllAction() {
  ackAllAlerts();
  revalidatePath('/alerts');
  revalidatePath('/');
}
