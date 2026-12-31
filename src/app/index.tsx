import { Redirect } from 'expo-router';

import { useApp } from '@/features/auth/AppContext';

export default function EntryRedirect() {
  const { currentUser, isHydrating } = useApp();

  if (isHydrating) {
    return null;
  }

  if (!currentUser) {
    return <Redirect href="/login" />;
  }

  if (currentUser.role === 'admin' || currentUser.apiRole === 'superadmin') {
    return <Redirect href="/admin" />;
  }

  return <Redirect href="/employee" />;
}
