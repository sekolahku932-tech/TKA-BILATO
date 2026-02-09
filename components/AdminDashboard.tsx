
import React, { useState } from 'react';
import { Users, BookText, CalendarCheck, BarChart3, School, Database, Clock, Filter, ListTodo } from 'lucide-react';
import { Student, TestSession, QuestionPackage, School as SchoolType } from '../types';

interface DashboardProps {
  students?: Student[];
  sessions?: TestSession[];
  packages?: QuestionPackage[];
  schools?: SchoolType[];
  masterPackages?: QuestionPackage[];
  isSuperAdmin?: boolean;
  currentSchoolName?: string;
}

const AdminDashboard: React.FC<DashboardProps> = ({ 
  students = [], 
  sessions = [], 
  packages = [], 
  schools = [], 
  masterPackages = [],
  isSuperAdmin = false,
  currentSchoolName = 'Sekolah Pelaksana'
}) => {
  const [schoolFilter, setSchoolFilter] = useState<string>('ALL');

  const totalNationalStudents = sessions.reduce((acc, curr) => acc + (curr.studentIds?.length || 0), 0);

  const stats = isSuperAdmin ? [
    { label: 'Sekolah', value: schools.length, icon: School, color: 'text-amber-600', bg: 'bg-amber-100' },
    { label: 'Pusat Soal', value: masterPackages.length, icon: Database, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'Peserta', value: totalNationalStudents, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-100' },
    { label: 'Jadwal', value: sessions.length, icon: CalendarCheck, color: 'text-purple-600', bg: 'bg-purple-100' },
  ] : [
    { label: 'Total Siswa', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Sesi Aktif', value: sessions.length, icon: CalendarCheck, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'Paket Soal', value: packages.length, icon: BookText, color: 'text-amber-600', bg: 'bg-amber-100' },
    { label: 'Rerata Skor', value: '78.5', icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];

  const getSchoolName = (schoolId: string) => {
    if (isSuperAdmin) {
      return schools.find(s => s.id === schoolId)?.name || 'Sekolah Tidak Terdaftar';
    }
    return currentSchoolName;
  };

  const filteredSessions = schoolFilter === 'ALL' 
    ? sessions 
    : sessions.filter(s => s.schoolId === schoolFilter);

  return (
    <div className="space-y-6 lg:space-y-8 animate-in fade-in duration-700 px-1 md:px-0">
      {/* Welcome Banner */}
      <div className={`p-6 lg:p-8 rounded-3xl lg:rounded-[2.5rem] text-white relative overflow-hidden shadow-xl ${isSuperAdmin ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950' : 'bg-gradient-to-r from-indigo-600 to-indigo-500'}`}>
        <div className="relative z-10">
          <h2 className="text-xl lg:text-3xl font-black tracking-tight mb-2">
            {isSuperAdmin ? 'Administrator Pusat' : 'Admin Otoritas'}
          </h2>
          <p className="text-white/80 font-medium text-xs lg:text-sm max-w-lg leading-relaxed">
            {isSuperAdmin 
              ? 'Panel kendali pusat untuk memantau pengerjaan ujian nasional Hub.' 
              : 'Pantau aktivitas pengerjaan, evaluasi hasil, dan kelola instrumen lembaga Anda.'}
          </p>
        </div>
        <div className="absolute top-0 right-0 p-10 opacity-10 -rotate-12 translate-x-1/4 -translate-y-1/4 hidden sm:block">
          {isSuperAdmin ? <Database size={200} /> : <School size={200} />}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-4 lg:p-6 rounded-2xl lg:rounded-3xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3 lg:gap-4">
            <div className={`p-3 lg:p-4 rounded-xl lg:rounded-2xl shrink-0 ${stat.bg} ${stat.color}`}>
              <stat.icon size={20} className="lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate">{stat.label}</p>
              <h4 className="text-lg lg:text-2xl font-black text-slate-800 leading-none">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="bg-white p-5 lg:p-8 rounded-[1.5rem] lg:rounded-[2.5rem] shadow-sm border border-slate-200 lg:col-span-2">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 lg:mb-8">
            <div>
              <h3 className="text-base lg:text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <CalendarCheck size={20} className="text-indigo-500" />
                Daftar Jadwal
              </h3>
            </div>
            
            {isSuperAdmin && (
              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100 w-full md:w-auto overflow-hidden">
                <Filter size={14} className="text-slate-400 ml-1 shrink-0" />
                <select 
                  className="bg-transparent text-[10px] font-black text-slate-600 outline-none w-full"
                  value={schoolFilter}
                  onChange={(e) => setSchoolFilter(e.target.value)}
                >
                  <option value="ALL">SEMUA SEKOLAH</option>
                  {schools.map(school => (
                    <option key={school.id} value={school.id}>{school.name.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-left min-w-[500px]">
              <thead className="text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <tr>
                  <th className="pb-3 px-2">Lembaga</th>
                  <th className="pb-3 px-2">Mapel & Waktu</th>
                  <th className="pb-3 px-2 text-center">Peserta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredSessions.length > 0 ? (
                  filteredSessions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((session) => (
                    <tr key={session.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs shrink-0">
                            {getSchoolName(session.schoolId).charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 text-xs truncate max-w-[120px]">{getSchoolName(session.schoolId)}</p>
                            <p className="text-[8px] font-black text-slate-400 uppercase">Sesi {session.sessionNumber}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-2">
                        <div>
                          <p className="font-bold text-slate-700 text-xs">{session.subject}</p>
                          <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-medium">
                            <Clock size={10} />
                            <span>{session.date}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-2 text-center">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-black rounded border border-slate-200">
                          {session.studentIds?.length || 0} SISWA
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="text-center py-12 text-slate-400 italic text-xs font-medium">Tidak ada jadwal ditemukan.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-5 lg:p-8 rounded-[1.5rem] lg:rounded-[2.5rem] shadow-sm border border-slate-200">
          <h3 className="text-base lg:text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2 mb-6">
            {isSuperAdmin ? <School size={20} className="text-amber-500" /> : <Users size={20} className="text-blue-500" />}
            {isSuperAdmin ? 'Sekolah Terdaftar' : 'Siswa Baru'}
          </h3>

          <div className="space-y-3">
            {isSuperAdmin ? (
              schools.slice(-5).reverse().map((school) => (
                <div key={school.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border border-slate-200 text-slate-400 font-bold shrink-0">
                      {school.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-xs truncate">{school.name}</p>
                      <p className="text-[8px] font-mono text-indigo-600 uppercase">ID: {school.code}</p>
                    </div>
                  </div>
                  <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${school.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                </div>
              ))
            ) : (
              students.slice(-5).reverse().map((student) => (
                <div key={student.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-600 shrink-0">
                    {student.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 text-xs truncate">{student.name}</p>
                    <p className="text-[8px] font-mono text-slate-400">NISN: {student.nisn}</p>
                  </div>
                </div>
              ))
            )}
            {(isSuperAdmin ? schools : students).length === 0 && (
              <p className="text-slate-300 italic text-center py-6 text-xs">Kosong.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
