import { Redirect } from 'expo-router';

import { useApp } from '@/features/auth/AppContext';

export default function EntryRedirect() {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <Redirect href="/login" />;
  }

  if (currentUser.role === 'admin') {
    return <Redirect href="/admin" />;
  }

  return <Redirect href="/employee" />;
}
