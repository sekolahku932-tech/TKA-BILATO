
import React, { useState, useEffect } from 'react';
import { Plus, Trash2, User, Key, X, Shield, Lock, Eye, EyeOff, AlertTriangle, ShieldCheck, Edit3 } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

interface MonitorUser {
  id: string;
  name: string;
  username: string;
  password: string;
  createdAt: number;
}

const MonitorManagement: React.FC = () => {
  const [monitors, setMonitors] = useState<MonitorUser[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMonitorId, setEditingMonitorId] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: ''
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'system_monitors'), (snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ ...doc.data() as MonitorUser, id: doc.id })));
    });
    return unsub;
  }, []);

  const togglePassword = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenAdd = () => {
    setEditingMonitorId(null);
    setFormData({ name: '', username: '', password: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: MonitorUser) => {
    setEditingMonitorId(user.id);
    setFormData({
      name: user.name,
      username: user.username,
      password: user.password
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMonitorId) {
        // Mode Edit
        const monitorRef = doc(db, 'system_monitors', editingMonitorId);
        await updateDoc(monitorRef, {
          name: formData.name,
          username: formData.username,
          password: formData.password
        });
      } else {
        // Mode Tambah
        const id = Date.now().toString();
        await setDoc(doc(db, 'system_monitors', id), {
          ...formData,
          createdAt: Date.now()
        });
      }
      setFormData({ name: '', username: '', password: '' });
      setIsModalOpen(false);
      setEditingMonitorId(null);
    } catch (error) {
      console.error("Error saving monitor:", error);
      alert("Gagal menyimpan data pemantau.");
    }
  };

  const confirmDelete = async () => {
    if (deleteUserId) {
      await deleteDoc(doc(db, 'system_monitors', deleteUserId));
      setDeleteUserId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500 text-white rounded-2xl">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">User Pemantau Pusat</h3>
              <p className="text-sm text-slate-500">Akses monitoring read-only untuk pengawas nasional.</p>
            </div>
          </div>
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95"
          >
            <Plus size={18} />
            Tambah Pemantau
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
              <tr>
                <th className="px-8 py-5">Nama Pemantau</th>
                <th className="px-8 py-5">Username</th>
                <th className="px-8 py-5">Password</th>
                <th className="px-8 py-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monitors.length > 0 ? monitors.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-amber-50 group-hover:text-amber-600 transition-all">
                        <User size={20} />
                      </div>
                      <p className="font-bold text-slate-800">{user.name}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className="font-mono font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100">{user.username}</span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3 text-slate-500 font-mono text-sm">
                      <span className="font-bold">{showPasswords[user.id] ? user.password : '••••••••'}</span>
                      <button onClick={() => togglePassword(user.id)} className="text-slate-300 hover:text-indigo-600 transition-colors">
                        {showPasswords[user.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="p-2.5 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                        title="Edit Data"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button
                        onClick={() => setDeleteUserId(user.id)}
                        className="p-2.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        title="Hapus"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="px-8 py-16 text-center">
                    <div className="flex flex-col items-center gap-2 opacity-30">
                      <ShieldCheck size={48} />
                      <p className="italic font-bold">Belum ada akun pemantau.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deleteUserId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-800">Hapus Pemantau?</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed">
              Akses monitoring untuk akun ini akan dicabut secara permanen.
            </p>
            <div className="flex gap-3 pt-4">
              <button onClick={() => setDeleteUserId(null)} className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all">Batal</button>
              <button onClick={confirmDelete} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-200">Ya, Hapus</button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                {editingMonitorId ? 'Edit Akun Pemantau' : 'Akun Pemantau Baru'}
              </h3>
              <button onClick={() => { setIsModalOpen(false); setEditingMonitorId(null); }} className="text-slate-400 p-2 hover:bg-slate-200 rounded-full transition-all">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-8 space-y-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Lengkap</label>
                <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-bold" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Username Login</label>
                <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-mono font-bold" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Password</label>
                <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-bold" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => { setIsModalOpen(false); setEditingMonitorId(null); }} className="flex-1 px-6 py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all">Batal</button>
                <button type="submit" className="flex-1 px-6 py-4 bg-amber-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-amber-700 shadow-xl shadow-amber-100 transition-all active:scale-95">
                  {editingMonitorId ? 'Update Data' : 'Simpan User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonitorManagement;
