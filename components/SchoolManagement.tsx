
import React, { useState } from 'react';
import { Plus, Trash2, School, Key, X, Calendar, Edit3, Database, Info } from 'lucide-react';
import { School as SchoolType, FirebaseConfig } from '../types';

interface SchoolManagementProps {
  schools: SchoolType[];
  onAdd: (school: SchoolType) => Promise<void>;
  onUpdate: (school: SchoolType) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const SchoolManagement: React.FC<SchoolManagementProps> = ({ schools, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'BASIC' | 'FIREBASE'>('BASIC');
  const [editingSchool, setEditingSchool] = useState<SchoolType | null>(null);
  
  const initialForm = {
    name: '',
    code: '',
    firebase: {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: ''
    }
  };
  
  const [formData, setFormData] = useState(initialForm);

  const handleOpenAdd = () => {
    setEditingSchool(null);
    setFormData(initialForm);
    setActiveTab('BASIC');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (school: SchoolType) => {
    setEditingSchool(school);
    setFormData({
      name: school.name,
      code: school.code,
      firebase: school.firebaseConfig || initialForm.firebase
    });
    setActiveTab('BASIC');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const isConfigComplete = Object.values(formData.firebase).every(v => v !== '');
    const config = isConfigComplete ? formData.firebase : undefined;

    if (editingSchool) {
      await onUpdate({
        ...editingSchool,
        name: formData.name,
        code: formData.code.toUpperCase().trim(),
        firebaseConfig: config
      });
    } else {
      await onAdd({
        id: Date.now().toString(),
        name: formData.name,
        code: formData.code.toUpperCase().trim(),
        isActive: true,
        createdAt: Date.now(),
        firebaseConfig: config
      });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl"><School size={24} /></div>
            <div>
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Manajemen Lembaga</h3>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Otoritas Pusat • Multi-Database Control</p>
            </div>
          </div>
          <button onClick={handleOpenAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-indigo-100">
            Daftar Sekolah Baru
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
              <tr>
                <th className="px-8 py-5">Nama Sekolah</th>
                <th className="px-8 py-5">Database</th>
                <th className="px-8 py-5">Kode Akses</th>
                <th className="px-8 py-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schools.map((school) => (
                <tr key={school.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-5">
                    <p className="font-bold text-slate-800">{school.name}</p>
                    <p className="text-[10px] text-slate-400 font-medium">Terdaftar: {new Date(school.createdAt).toLocaleDateString()}</p>
                  </td>
                  <td className="px-8 py-5">
                    {school.firebaseConfig ? (
                      <span className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 text-[10px] font-black uppercase">
                        <Database size={12} /> External Project
                      </span>
                    ) : (
                      <span className="text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100 text-[10px] font-black uppercase">
                        Internal (Shared)
                      </span>
                    )}
                  </td>
                  <td className="px-8 py-5">
                    <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100 uppercase tracking-widest">{school.code}</span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleOpenEdit(school)} className="p-2.5 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"><Edit3 size={18} /></button>
                      <button onClick={() => confirm(`Hapus ${school.name}?`) && onDelete(school.id)} className="p-2.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">{editingSchool ? 'Edit Sekolah' : 'Tambah Sekolah'}</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Pengaturan Identitas & Database</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-2 hover:bg-slate-200 rounded-full transition-all"><X size={24} /></button>
            </div>

            <div className="flex border-b border-slate-100">
               <button onClick={() => setActiveTab('BASIC')} className={`flex-1 py-4 text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'BASIC' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-400'}`}>Informasi Umum</button>
               <button onClick={() => setActiveTab('FIREBASE')} className={`flex-1 py-4 text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'FIREBASE' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-400'}`}>Konfigurasi Firebase</button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {activeTab === 'BASIC' ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Lembaga</label>
                    <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-bold" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Kode Akses Unik</label>
                    <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono font-bold uppercase" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value})} />
                  </div>
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 text-amber-700">
                    <Info size={18} className="shrink-0" />
                    <p className="text-[10px] font-bold leading-relaxed italic">Catatan: Kode akses ini akan digunakan siswa dan admin sekolah saat login.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-[11px] text-slate-500 font-medium mb-4">Lengkapi data di bawah ini jika sekolah menggunakan project Firebase mandiri. Kosongkan jika ingin menggunakan database pusat.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">API Key</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.apiKey} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, apiKey: e.target.value}})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Auth Domain</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.authDomain} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, authDomain: e.target.value}})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Project ID</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.projectId} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, projectId: e.target.value}})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Storage Bucket</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.storageBucket} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, storageBucket: e.target.value}})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Messaging Sender ID</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.messagingSenderId} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, messagingSenderId: e.target.value}})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">App ID</label>
                      <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono" value={formData.firebase.appId} onChange={(e) => setFormData({...formData, firebase: {...formData.firebase, appId: e.target.value}})} />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                 <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all">Batal</button>
                 <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all">Simpan Data Sekolah</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolManagement;
