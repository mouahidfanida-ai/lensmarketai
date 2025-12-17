import React from 'react';
import { StoreProvider, useStore } from './store';
import { UserRole } from './types';
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/AdminDashboard';
import { PhotographerPortal } from './pages/PhotographerPortal';
import { Marketplace } from './pages/Marketplace';

const Main: React.FC = () => {
  const { currentUser } = useStore();

  if (!currentUser) {
    return <Login />;
  }

  switch (currentUser.role) {
    case UserRole.ADMIN:
      return <AdminDashboard />;
    case UserRole.PHOTOGRAPHER:
      return <PhotographerPortal />;
    case UserRole.CUSTOMER:
      return <Marketplace />;
    default:
      return <Login />;
  }
};

const App: React.FC = () => {
  return (
    <StoreProvider>
      <Main />
    </StoreProvider>
  );
};

export default App;
