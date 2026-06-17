import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';
import { Icon } from '@/components/Icon';
import { LoginForm } from '@/components/LoginForm';

export default async function LoginPage() {
  if (await isAuthed()) redirect('/');
  return (
    <div className="login">
      <div className="login-card">
        <div className="mark"><Icon name="vault" size={26} /></div>
        <h1>PassVault Business PRO</h1>
        <p className="sub">Secure company password vault. Enter the admin passcode to unlock encrypted credentials, sharing and the audit trail.</p>
        <LoginForm />
      </div>
    </div>
  );
}
