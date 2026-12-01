import { redirect } from 'next/navigation';

export default function LegacySignUpLoginRedirect() {
  redirect('/login');
}
