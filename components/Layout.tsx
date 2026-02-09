import React, { useState } from 'react';
import { LogOut, User, LayoutDashboard, GraduationCap, Calendar, BookOpen, Settings, Activity, BarChart3, FileSpreadsheet, Users2, School, ShieldCheck, Eye, Menu, X as CloseIcon } from 'lucide-react';
import { UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  role: UserRole | null;
  onLogout: () => void;
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  userName?: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  group?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, role, onLogout, activeMenu, setActiveMenu, userName }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const superAdminItems: MenuItem[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'SISTEM' },
    { id: 'schools', label: 'Daftar Sekolah', icon: School, group: 'SISTEM' },
    { id: 'monitors', label: 'User Pemantau', icon: ShieldCheck, group: 'SISTEM' },
    { id: 'central_schedule', label: 'Jadwal TKA Bilato', icon: Calendar, group: 'MONITORING' },
    { id: 'central_results', label: 'HASIL TKA Bilato', icon: FileSpreadsheet, group: 'MONITORING' },
    { id: 'bank', label: 'Bank Soal Pusat', icon: BookOpen, group: 'KONTEN' },
  ];

  const adminMenuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'UTAMA' },
    { id: 'activity', label: 'Monitoring', icon: Activity, group: 'UTAMA' },
    { id: 'students', label: 'Data Siswa', icon: GraduationCap, group: 'DATA MASTER' },
    { id: 'bank', label: 'Bank Soal', icon: BookOpen, group: 'DATA MASTER' },
    { id: 'schedule', label: 'Jadwal Try Out', icon: Calendar, group: 'PELAKSANAAN' },
    { id: 'results_tka', label: 'Hasil TKA', icon: FileSpreadsheet, group: 'LAPORAN' },
    { id: 'item_analysis', label: 'Analisis Soal', icon: BarChart3, group: 'LAPORAN' },
    { id: 'admin_users', label: 'Manajemen User', icon: Users2, group: 'SISTEM' },
    { id: 'settings', label: 'Pengaturan', icon: Settings, group: 'SISTEM' },
  ];

  const monitorMenuItems: MenuItem[] = [
    { id: 'central_schedule', label: 'Jadwal TKA Bilato', icon: Calendar, group: 'MONITORING' },
    { id: 'central_results', label: 'HASIL TKA Bilato', icon: FileSpreadsheet, group: 'MONITORING' },
    { id: 'bank', label: 'Kisi-Kisi Instrumen', icon: Eye, group: 'DATA MASTER' },
  ];

  const studentMenuItems: MenuItem[] = [
    { id: 'tests', label: 'Ujian Saya', icon: BookOpen },
    { id: 'results', label: 'Hasil Ujian', icon: GraduationCap },
  ];

  let menuItems: MenuItem[] = [];
  let groups: (string | null)[] = [];

  if (role === 'SUPER_ADMIN') {
    menuItems = superAdminItems;
    groups = ['SISTEM', 'MONITORING', 'KONTEN'];
  } else if (role === 'ADMIN') {
    menuItems = adminMenuItems;
    groups = ['UTAMA', 'DATA MASTER', 'PELAKSANAAN', 'LAPORAN', 'SISTEM'];
  } else if (role === 'MONITOR') {
    menuItems = monitorMenuItems;
    groups = ['MONITORING', 'DATA MASTER'];
  } else {
    menuItems = studentMenuItems;
    groups = [null];
  }

  const handleMenuClick = (id: string) => {
    setActiveMenu(id);
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed lg:static inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col shadow-2xl z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out`}>
        <div className="p-6 border-b border-slate-800/50 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-black tracking-tighter flex items-center gap-2 text-indigo-400">
              <GraduationCap size={28} />
              TRYOUT-TKA
            </h1>
            <p className="text-[10px] font-black text-slate-500 mt-1 uppercase tracking-widest">
              {role === 'SUPER_ADMIN' ? 'Central Management' : role === 'MONITOR' ? 'Monitor Hub' : 'TRY OUT TKA'}
            </p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-slate-400 hover:text-white">
            <CloseIcon size={24} />
          </button>
        </div>

        <nav className="flex-1 mt-4 overflow-y-auto custom-scrollbar px-3 space-y-6">
          {groups.map((group) => (
            <div key={group || 'default'} className="space-y-1">
              {group && (
                <p className="px-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">{group}</p>
              )}
              {menuItems
                .filter((item) => !group || item.group === group)
                .map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all duration-200 ${
                    activeMenu === item.id
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 translate-x-1'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <item.icon size={18} className={activeMenu === item.id ? 'text-white' : 'text-slate-500'} />
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
              role === 'SUPER_ADMIN' || role === 'MONITOR' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
            }`}>
              <User size={20} />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate text-slate-200">{userName || (role === 'SUPER_ADMIN' ? 'Super Admin' : role === 'MONITOR' ? 'Pemantau' : 'Admin')}</p>
              <p className={`text-[9px] font-black uppercase tracking-widest ${role === 'SUPER_ADMIN' || role === 'MONITOR' ? 'text-amber-500' : 'text-slate-500'}`}>{role}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#f8fafc]">
        <header className="sticky top-0 z-30 bg-[#f8fafc]/80 backdrop-blur-md px-6 lg:px-10 py-4 lg:py-6 flex justify-between items-center border-b border-slate-200 lg:border-none">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 bg-white border border-slate-200 rounded-xl text-slate-600 shadow-sm"
            >
              <Menu size={20} />
            </button>
            <div>
              <h2 className="text-lg lg:text-2xl font-black text-slate-800 tracking-tight uppercase truncate max-w-[200px] md:max-w-none">
                {menuItems.find(i => i.id === activeMenu)?.label || 'Dashboard'}
              </h2>
              <p className="text-[10px] lg:text-xs font-medium text-slate-400 mt-0.5">
                Panel Kendali • {role === 'SUPER_ADMIN' || role === 'MONITOR' ? 'Pusat' : 'Lembaga'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Hari Ini</p>
              <p className="text-xs font-bold text-slate-700">
                {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
              </p>
            </div>
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-400 shrink-0">
              <Calendar size={18} />
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto px-4 lg:px-10 pb-10 custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;