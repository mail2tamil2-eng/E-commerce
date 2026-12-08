import { RouterProvider } from 'react-router';
import { AppToaster } from './components/saas';
import { StoreProvider } from './domain/store';
import { router } from './routes';

export default function App() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
      <AppToaster />
    </StoreProvider>
  );
}
