import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Wallet, 
  Receipt, 
  Settings, 
  LogOut, 
  Menu
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activePage, onNavigate }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'atas', label: 'Gestão de Atas', icon: FileText },
    { id: 'empenhos', label: 'Empenhos', icon: Wallet },
    { id: 'notas', label: 'Notas Fiscais', icon: Receipt },
  ];

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-[#1e293b] text-white transition-all duration-300 flex flex-col shadow-xl z-20`}
      >
        <div className="h-16 flex items-center justify-center border-b border-gray-700">
          {sidebarOpen ? (
            <div className="flex items-center gap-2">
               <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center">
                 <div className="w-2 h-2 bg-white rounded-full"></div>
               </div>
               <span className="font-bold text-lg tracking-tight">Contratos.gov</span>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center">
               <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
          )}
        </div>

        <nav className="flex-1 py-6">
          <ul className="space-y-2 px-3">
            {menuItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-4 px-3 py-3 rounded-lg transition-colors ${
                    activePage === item.id 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <item.icon size={22} />
                  {sidebarOpen && <span className="font-medium text-sm">{item.label}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-700">
          <button className="flex items-center gap-4 text-gray-400 hover:text-white transition-colors w-full px-3 py-2">
            <Settings size={22} />
            {sidebarOpen && <span className="text-sm">Configurações</span>}
          </button>
           <button className="flex items-center gap-4 text-gray-400 hover:text-red-400 transition-colors w-full px-3 py-2 mt-2">
            <LogOut size={22} />
            {sidebarOpen && <span className="text-sm">Sair</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6 z-10">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
          >
            <Menu size={24} />
          </button>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800">Administrador</p>
              <p className="text-xs text-gray-500">Setor de Compras</p>
            </div>
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-bold">
              AD
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 bg-[#f3f4f6]">
          {children}
        </main>
      </div>
    </div>
  );
};