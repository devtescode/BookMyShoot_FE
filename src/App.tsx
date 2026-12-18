import { RouterProvider } from '@tanstack/react-router';
import { router } from '@/router';
import { useAuthSession } from '@/hooks/useAuthSession';

export default function App() {
  useAuthSession();
  return <RouterProvider router={router} />;
}
