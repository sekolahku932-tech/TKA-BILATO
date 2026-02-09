
import React, { useState } from 'react';
import { Calendar, Plus, Users, Clock, Book, Trash2, Edit3, X, Hourglass, AlertTriangle, ShieldCheck, Info } from 'lucide-react';
import { TestSession, Student, Subject, QuestionPackage } from '../types';

interface ScheduleManagementProps {
  sessions: TestSession[];
  students: Student[];
  packages: QuestionPackage[];
  schoolId: string;
  onAdd: (session: TestSession) => Promise<void>;
  onUpdate: (session: TestSession) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const ScheduleManagement: React.FC<ScheduleManagementProps> = ({ sessions, students, packages, schoolId, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const initialFormData = {
    subject: Subject.BAHASA_INDONESIA,
    packageId: '',
    date: '',
    time: '',
    endTime: '',
    duration: 60,
    sessionNumber: 1,
    selectedStudentIds: [] as string[]
  };

  const [formData, setFormData] = useState(initialFormData);

  const handleOpenAdd = () => {
    setFormData(initialFormData);
    setEditingSessionId(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (session: TestSession) => {
    setFormData({
      subject: session.subject,
      packageId: session.packageId,
      date: session.date,
      time: session.time,
      endTime: session.endTime || '',
      duration: session.duration || 60,
      sessionNumber: session.sessionNumber,
      selectedStudentIds: session.studentIds || []
    });
    setEditingSessionId(session.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.packageId) {
      alert("Pilih paket soal terlebih dahulu.");
      return;
    }

    const sessionData: TestSession = {
      id: editingSessionId || Date.now().toString(),
      subject: formData.subject,
      packageId: formData.packageId,
      date: formData.date,
      time: formData.time,
      endTime: formData.endTime,
      duration: formData.duration,
      sessionNumber: formData.sessionNumber,
      studentIds: formData.selectedStudentIds,
      schoolId: schoolId
    };

    try {
      if (editingSessionId) {
        await onUpdate(sessionData);
      } else {
        await onAdd(sessionData);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving session:", err);
      alert("Gagal menyimpan jadwal.");
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmId) {
      setIsDeleting(true);
      try {
        await onDelete(deleteConfirmId);
        setDeleteConfirmId(null);
      } catch (err) {
        console.error("Error deleting session:", err);
        alert("Gagal menghapus jadwal.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const toggleStudent = (id: string) => {
    setFormData(prev => ({
      ...prev,
      selectedStudentIds: prev.selectedStudentIds.includes(id)
        ? prev.selectedStudentIds.filter(sid => sid !== id)
        : [...prev.selectedStudentIds, id]
    }));
  };

  const toggleAllStudents = () => {
    if (formData.selectedStudentIds.length === students.length) {
      setFormData(prev => ({ ...prev, selectedStudentIds: [] }));
    } else {
      setFormData(prev => ({ ...prev, selectedStudentIds: students.map(s => s.id) }));
    }
  };

  // Fix: Added component implementation and default export
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Jadwal Try Out</h3>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Atur Sesi dan Waktu Pengerjaan</p>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-indigo-100"
        >
          <Plus size={18} />
          Tambah Jadwal
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sessions.map((session) => (
          <div key={session.id} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 group hover:border-indigo-200 transition-all">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl shadow-inner group-hover:bg-indigo-600 group-hover:text-white transition-all">
                <Calendar size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-black text-lg text-slate-800 uppercase tracking-tight">{session.subject}</h4>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[8px] font-black rounded border border-slate-200 uppercase">SESI {session.sessionNumber}</span>
                </div>
                <div className="flex items-center gap-4 mt-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <Clock size={12} /> {session.date} • {session.time} WIB
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <Users size={12} /> {session.studentIds?.length || 0} Siswa
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button 
                onClick={() => handleOpenEdit(session)}
                className="flex-1 md:flex-none p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
              >
                <Edit3 size={20} />
              </button>
              <button 
                onClick={() => setDeleteConfirmId(session.id)}
                className="flex-1 md:flex-none p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        ))}
        {sessions.length === 0 && (
          <div className="bg-white py-20 rounded-[3rem] border-2 border-dashed border-slate-200 text-center">
            <Calendar size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="text-slate-400 font-bold italic">Belum ada jadwal yang diatur.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in duration-200 flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">{editingSessionId ? 'Edit Jadwal Ujian' : 'Tambah Jadwal Ujian'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-2 hover:bg-slate-200 rounded-full transition-all"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Mata Pelajaran</label>
                    <select 
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                      value={formData.subject}
                      onChange={(e) => setFormData({...formData, subject: e.target.value as Subject})}
                    >
                      <option value={Subject.BAHASA_INDONESIA}>Bahasa Indonesia</option>
                      <option value={Subject.MATEMATIKA}>Matematika</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Paket Soal</label>
                    <select 
                      required
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                      value={formData.packageId}
                      onChange={(e) => setFormData({...formData, packageId: e.target.value})}
                    >
                      <option value="">-- Pilih Paket Soal --</option>
                      {packages.filter(p => p.subject === formData.subject).map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Tanggal</label>
                      <input 
                        type="date"
                        required
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                        value={formData.date}
                        onChange={(e) => setFormData({...formData, date: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">No. Sesi</label>
                      <input 
                        type="number"
                        required
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                        value={formData.sessionNumber}
                        onChange={(e) => setFormData({...formData, sessionNumber: parseInt(e.target.value) || 1})}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Mulai (WIB)</label>
                      <input 
                        type="time"
                        required
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                        value={formData.time}
                        onChange={(e) => setFormData({...formData, time: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Selesai (WIB)</label>
                      <input 
                        type="time"
                        required
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold"
                        value={formData.endTime}
                        onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
                    <Info size={18} className="text-amber-600 shrink-0" />
                    <p className="text-[10px] font-bold text-amber-700 italic leading-relaxed">Pastikan waktu selesai cukup untuk durasi ujian yang diinginkan.</p>
                  </div>
                </div>

                <div className="space-y-1.5 flex flex-col">
                  <div className="flex justify-between items-center mb-1 px-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pilih Peserta ({formData.selectedStudentIds.length}/{students.length})</label>
                    <button 
                      type="button" 
                      onClick={toggleAllStudents}
                      className="text-[9px] font-black text-indigo-600 uppercase tracking-widest hover:underline"
                    >
                      {formData.selectedStudentIds.length === students.length ? 'Batal Semua' : 'Pilih Semua'}
                    </button>
                  </div>
                  <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl overflow-y-auto custom-scrollbar p-4 space-y-2 min-h-[300px]">
                    {students.map(student => (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => toggleStudent(student.id)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${formData.selectedStudentIds.includes(student.id) ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100' : 'bg-white text-slate-600 border-slate-100 hover:border-indigo-200'}`}
                      >
                        <span className="text-xs font-bold">{student.name}</span>
                        <span className={`text-[9px] font-mono ${formData.selectedStudentIds.includes(student.id) ? 'text-indigo-100' : 'text-slate-400'}`}>{student.nisn}</span>
                      </button>
                    ))}
                    {students.length === 0 && (
                      <p className="text-[10px] text-slate-400 italic text-center py-10">Belum ada data siswa. Silakan tambah siswa terlebih dahulu.</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="pt-4 flex gap-4">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                >
                  Batalkan
                </button>
                <button 
                  type="submit"
                  className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  Simpan Jadwal Ujian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Hapus Jadwal?</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed">
              Tindakan ini akan menghapus jadwal pengerjaan. Data progress siswa yang sudah ada mungkin akan hilang.
            </p>
            <div className="flex gap-3 pt-4">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
              >
                Batal
              </button>
              <button 
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-200 disabled:opacity-50"
              >
                {isDeleting ? 'MENGHAPUS...' : 'YA, HAPUS'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleManagement;
