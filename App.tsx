import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { AtaManager } from './components/AtaManager';
import { EmpenhoManager } from './components/EmpenhoManager';
import { NotaFiscalManager } from './components/NotaFiscalManager';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'atas':
        return <AtaManager />;
      case 'empenhos':
        return <EmpenhoManager />;
      case 'notas':
        return <NotaFiscalManager />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout activePage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
};

export default App;