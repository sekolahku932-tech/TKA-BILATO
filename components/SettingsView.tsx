
import React from 'react';
import { Settings, Save, School, Award, CalendarDays, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdate: (settings: AppSettings) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdate }) => {
  const [formData, setFormData] = React.useState(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
    alert('Pengaturan berhasil disimpan!');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
            <Settings size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Konfigurasi Aplikasi</h3>
            <p className="text-sm text-slate-500">Sesuaikan identitas lembaga, logo, dan periode ujian.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                <School size={14} /> Nama Sekolah / Instansi
              </label>
              <input
                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-bold"
                value={formData.schoolName}
                onChange={(e) => setFormData({...formData, schoolName: e.target.value})}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                <ImageIcon size={14} /> URL Logo Instansi (Opsional)
              </label>
              <div className="relative">
                <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  placeholder="https://link-gambar-logo.png"
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-mono text-[11px]"
                  value={formData.logoUrl || ''}
                  onChange={(e) => setFormData({...formData, logoUrl: e.target.value})}
                />
              </div>
              <p className="text-[10px] text-slate-400 italic px-1 mt-1">Kosongkan untuk menggunakan ikon default (Topi Toga).</p>
            </div>
            
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                <Award size={14} /> Judul Ujian Utama
              </label>
              <input
                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-bold"
                value={formData.examTitle}
                onChange={(e) => setFormData({...formData, examTitle: e.target.value})}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                <CalendarDays size={14} /> Tahun Akademik
              </label>
              <input
                placeholder="Contoh: 2024/2025"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-bold"
                value={formData.academicYear}
                onChange={(e) => setFormData({...formData, academicYear: e.target.value})}
              />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95"
            >
              <Save size={20} />
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>

      <div className="bg-slate-900 text-slate-400 p-6 rounded-3xl text-sm border border-slate-800">
        <p className="font-bold text-white mb-2 uppercase tracking-widest text-[10px]">Informasi Sistem</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="opacity-60 text-[10px]">Versi Aplikasi</p>
            <p className="text-slate-200 font-bold">1.0.5-kustom</p>
          </div>
          <div>
            <p className="opacity-60 text-[10px]">Status Database</p>
            <p className="text-emerald-400 font-bold">Terhubung</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
