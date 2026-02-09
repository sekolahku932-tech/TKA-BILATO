
import React, { useState } from 'react';
import { Calendar, Search, Filter, Clock, MapPin, ListTodo, School as SchoolIcon, ChevronRight, Activity } from 'lucide-react';
import { TestSession, School } from '../types';

interface NationalScheduleViewProps {
  sessions: TestSession[];
  schools: School[];
}

const NationalScheduleView: React.FC<NationalScheduleViewProps> = ({ sessions = [], schools = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UPCOMING' | 'ACTIVE' | 'ENDED'>('ALL');

  const getSchoolName = (schoolId: string) => {
    if (!schoolId) return 'Tanpa Identitas';
    const school = schools.find(s => s.id === schoolId);
    return school ? school.name : `SEKOLAH (ID: ${schoolId.slice(-4).toUpperCase()})`;
  };

  const getSafeDateTime = (dateStr: string, timeStr: string) => {
    if (!dateStr) return NaN;
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      const [hours, minutes] = (timeStr || '00:00').split(':').map(Number);
      return new Date(year, month - 1, day, hours, minutes, 0).getTime();
    } catch (e) {
      return NaN;
    }
  };

  const getStatus = (session: TestSession) => {
    const now = Date.now();
    const start = getSafeDateTime(session.date, session.time);
    const end = getSafeDateTime(session.date, session.endTime || '23:59');

    if (isNaN(start)) return 'UPCOMING';
    if (now < start) return 'UPCOMING';
    if (now >= start && now < end) return 'ACTIVE';
    return 'ENDED';
  };

  const filteredSessions = (sessions || []).filter(session => {
    const schoolName = (getSchoolName(session.schoolId) || '').toLowerCase();
    const subject = (session.subject || '').toLowerCase();
    const term = searchTerm.toLowerCase();
    
    const matchesSearch = schoolName.includes(term) || subject.includes(term);
    
    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && getStatus(session) === statusFilter;
  });

  const sortedSessions = [...filteredSessions].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari sekolah atau mata pelajaran..." 
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 w-full md:w-auto overflow-x-auto">
          {(['ALL', 'UPCOMING', 'ACTIVE', 'ENDED'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                statusFilter === status 
                ? 'bg-white text-indigo-600 shadow-md' 
                : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {status === 'ALL' ? 'Semua' : status === 'UPCOMING' ? 'Akan Datang' : status === 'ACTIVE' ? 'Aktif' : 'Berakhir'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
              <tr>
                <th className="px-8 py-5">Lembaga / Sekolah</th>
                <th className="px-6 py-5">Mata Pelajaran</th>
                <th className="px-6 py-5">Waktu Pelaksanaan</th>
                <th className="px-6 py-5 text-center">Peserta</th>
                <th className="px-8 py-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sortedSessions.length > 0 ? sortedSessions.map((session) => {
                const status = getStatus(session);
                const schoolName = getSchoolName(session.schoolId);
                return (
                  <tr key={session.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-lg border border-indigo-100 shadow-sm group-hover:scale-105 transition-transform">
                          {schoolName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-[11px] uppercase leading-tight">{schoolName}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-1">
                            <MapPin size={10} /> ID: {session.schoolId ? session.schoolId.slice(-4).toUpperCase() : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-700 text-sm uppercase tracking-tight">{session.subject}</span>
                        <span className="text-[10px] text-slate-400 font-medium italic mt-0.5">Sesi {session.sessionNumber}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                          <Calendar size={14} className="text-slate-400" />
                          {session.date}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                          <Clock size={14} className="text-indigo-400" />
                          {session.time} - {session.endTime || 'Selesai'} WIB
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className="inline-flex px-3 py-1.5 bg-white border border-slate-100 text-slate-600 text-[10px] font-black rounded-xl group-hover:border-indigo-200 transition-colors">
                        {session.studentIds?.length || 0} SISWA
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      {status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded-lg border border-emerald-100 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          SEDANG BERJALAN
                        </span>
                      ) : status === 'UPCOMING' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 text-[9px] font-black rounded-lg border border-amber-100">
                          <Clock size={12} />
                          AKAN DATANG
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-400 text-[9px] font-black rounded-lg border border-slate-200">
                          BERAKHIR
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="max-w-xs mx-auto space-y-4">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                        <ListTodo size={40} />
                      </div>
                      <div>
                        <p className="text-slate-800 font-black text-lg uppercase tracking-tight">Tidak Ada Data</p>
                        <p className="text-slate-400 font-bold italic text-sm mt-1">
                          Belum ada sesi ujian yang ditemukan.
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NationalScheduleView;
