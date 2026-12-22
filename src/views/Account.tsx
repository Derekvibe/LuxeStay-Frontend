'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { ApiRequestError, api, json, setAccessToken } from '@/lib/api';

const strong = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

const Account = () => {
  const { user, updateProfile, logout } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [changing, setChanging] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await updateProfile({ name: name.trim(), phone: phone.trim() || null });
    setSaving(false);
    toast(r.ok ? { title: 'Profile saved' } : { title: 'Could not save', description: r.error, variant: 'destructive' });
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) return toast({ title: 'Passwords don’t match', variant: 'destructive' });
    if (!strong(next)) return toast({ title: 'Choose a stronger password', description: 'At least 8 characters with a letter and a number.', variant: 'destructive' });
    setChanging(true);
    try {
      // The server signs out every device and starts a fresh session for this one.
      const session = await api<{ accessToken: string }>('/api/auth/change-password', {
        method: 'POST',
        ...json({ currentPassword: current, newPassword: next }),
      });
      setAccessToken(session.accessToken);
      toast({ title: 'Password changed', description: 'Please sign in again on your other devices.' });
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      toast({ title: 'Could not change password', description: err instanceof ApiRequestError ? err.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setChanging(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Your account" title="Account" description={user?.email} />
      <section className="container mx-auto grid max-w-4xl gap-8 px-4 py-10 md:grid-cols-2">
        <form onSubmit={saveProfile} className="space-y-4 rounded-xl border bg-card p-6">
          <h2 className="text-xl font-semibold">Profile</h2>
          <div className="space-y-2"><Label htmlFor="name">Full name</Label><Input id="name" autoComplete="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="phone">Phone</Label><Input id="phone" type="tel" autoComplete="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} placeholder="So the front desk can reach you" /></div>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </form>

        <form onSubmit={changePassword} className="space-y-4 rounded-xl border bg-card p-6">
          <h2 className="text-xl font-semibold">Password</h2>
          <div className="space-y-2"><Label htmlFor="current">Current password</Label><Input id="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="new">New password</Label><Input id="new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="confirm">Confirm new password</Label><Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></div>
          <Button type="submit" variant="outline" disabled={changing}>{changing ? 'Updating…' : 'Change password'}</Button>
        </form>

        <div className="md:col-span-2">
          <Button variant="ghost" onClick={logout}>Sign out</Button>
        </div>
      </section>
    </>
  );
};

export default Account;
