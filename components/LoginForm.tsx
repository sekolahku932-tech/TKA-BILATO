
import React, { useState, useEffect } from 'react';
import { UserRole, School as SchoolType, AppSettings } from '../types';
import { 
  ShieldCheck, ArrowRight, Lock, User, School, 
  Database, GraduationCap, Eye, EyeOff, Info, 
  ShieldAlert, CheckCircle, X, Shield, AlertTriangle 
} from 'lucide-react';
import { db, getSchoolFirestore } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, doc } from 'firebase/firestore';

interface LoginFormProps {
  onLogin: (role: UserRole, user: any, schoolId: string | null, schoolDb?: any) => void;
  settings: AppSettings;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin, settings }) => {
  const [activeTab, setActiveTab] = useState<UserRole>('STUDENT');
  const [schoolCode, setSchoolCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSystemEmpty, setIsSystemEmpty] = useState(false);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  useEffect(() => {
    const checkAdmins = async () => {
      try {
        const snap = await getDocs(collection(db, 'system_admins'));
        if (snap.empty) setIsSystemEmpty(true);
      } catch (e) {
        console.warn("Central DB Check Failed");
      }
    };
    checkAdmins();
  }, []);

  const handleInitialize = async () => {
    if (!username || !password) {
      setError('Lengkapi kredensial administrator.');
      return;
    }
    setIsVerifying(true);
    try {
      const adminId = Date.now().toString();
      const adminData = { id: adminId, username, password, name: 'Main Administrator', createdAt: Date.now() };
      await setDoc(doc(db, 'system_admins', adminId), adminData);
      onLogin('SUPER_ADMIN', adminData, null);
    } catch (err) {
      setError('Gagal inisialisasi pusat.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsVerifying(true);

    try {
      const formattedCode = schoolCode.trim().toUpperCase();

      if (formattedCode === 'MAIN' && activeTab === 'ADMIN') {
        const qSuper = query(collection(db, 'system_admins'), where('username', '==', username), where('password', '==', password));
        const superSnap = await getDocs(qSuper);
        if (!superSnap.empty) {
          onLogin('SUPER_ADMIN', { ...superSnap.docs[0].data(), id: superSnap.docs[0].id }, null);
          return;
        }

        const qMonitor = query(collection(db, 'system_monitors'), where('username', '==', username), where('password', '==', password));
        const monitorSnap = await getDocs(qMonitor);
        if (!monitorSnap.empty) {
          onLogin('MONITOR', { ...monitorSnap.docs[0].data(), id: monitorSnap.docs[0].id }, null);
          return;
        }

        setError(isSystemEmpty ? 'Sistem kosong. Klik tombol Inisialisasi.' : 'Kredensial salah.');
        setIsVerifying(false);
        return;
      }

      const qSchool = query(collection(db, 'schools'), where('code', '==', formattedCode));
      const schoolSnap = await getDocs(qSchool);

      if (schoolSnap.empty) {
        setError('Kode Akses tidak terdaftar.');
        setIsVerifying(false);
        return;
      }

      const schoolDoc = schoolSnap.docs[0];
      const schoolData = schoolDoc.data() as SchoolType;
      const schoolId = schoolDoc.id; 
      
      const targetDb = getSchoolFirestore(schoolData.firebaseConfig, schoolId);

      const userCol = activeTab === 'ADMIN' ? 'admin_users' : 'students';
      const qUser = query(collection(targetDb, userCol), where('username', '==', username), where('password', '==', password));
      const userSnap = await getDocs(qUser);

      if (userSnap.empty) {
        setError(`Kredensial tidak ditemukan pada portal ${schoolData.name}.`);
        setIsVerifying(false);
        return;
      }

      const userDoc = userSnap.docs[0];
      const userData = userDoc.data();
      
      onLogin(activeTab, { 
        ...userData, 
        id: userDoc.id, 
        schoolId: schoolId 
      }, schoolId, targetDb);

    } catch (err) {
      console.error(err);
      setError('Koneksi portal gagal. Periksa parameter akses.');
    } finally {
      setIsVerifying(false);
    }
  };

  const isMainMode = schoolCode.trim().toUpperCase() === 'MAIN' && activeTab === 'ADMIN';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 relative overflow-hidden">
      {/* Background Decorative */}
      <div className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-200 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-100 rounded-full blur-[120px]"></div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full z-10 space-y-4">
        
        {/* Banner Peringatan untuk Melewati Layar Merah (Sangat Penting) */}
        <div className="w-full max-w-md bg-amber-50 border-2 border-amber-200 p-4 rounded-3xl flex items-start gap-3 shadow-sm animate-pulse">
           <AlertTriangle size={24} className="text-amber-600 shrink-0" />
           <div>
             <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest leading-none mb-1">PANDUAN AKSES TRY OUT</p>
             <p className="text-[9px] font-bold text-amber-700 leading-tight">
               Jika muncul layar merah "Situs Berbahaya", klik <b>"Detail"</b> lalu klik <b>"Buka situs tidak aman ini"</b> untuk langsung masuk. Kami sedang memproses penghapusan peringatan ini ke pihak Google.
             </p>
           </div>
        </div>

        {/* Verification Badge */}
        <div className="flex items-center gap-2 px-5 py-2.5 bg-white border border-emerald-200 rounded-2xl shadow-sm">
           <CheckCircle size={16} className="text-emerald-500" />
           <div className="flex flex-col">
             <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none">Portal Terverifikasi</span>
             <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Bilato Hub Integrated Assessment System</span>
           </div>
        </div>

        <div className="w-full max-w-md bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-10 overflow-hidden relative">
          <div className="text-center mb-8">
            <div className={`w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center shadow-xl rotate-3 transition-all duration-500 overflow-hidden bg-gradient-to-br ${isMainMode ? 'from-amber-500 to-amber-700' : 'from-indigo-600 to-indigo-800'}`}>
              {settings.logoUrl ? (
                <img 
                  src={settings.logoUrl} 
                  alt="Logo Instansi" 
                  className="w-full h-full object-cover -rotate-3 scale-110"
                />
              ) : (
                <GraduationCap size={40} className="text-white -rotate-3" />
              )}
            </div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tighter uppercase leading-none mb-2">
              {isMainMode ? 'Akses Master' : 'TRY OUT TKA'}
            </h2>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Wilayah Kec. Bilato • Layanan Publik</p>
          </div>

          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8 border border-slate-200">
            <button
              onClick={() => setActiveTab('STUDENT')}
              className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all ${activeTab === 'STUDENT' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
            >
              SISWA
            </button>
            <button
              onClick={() => setActiveTab('ADMIN')}
              className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all ${activeTab === 'ADMIN' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
            >
              ADMIN
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Identitas Lembaga</label>
                {activeTab === 'ADMIN' && (
                  <span className="text-[8px] font-bold text-amber-600 flex items-center gap-1 uppercase tracking-tighter">
                    <Info size={10} /> Gunakan "MAIN" untuk Pusat
                  </span>
                )}
              </div>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"><School size={18} /></div>
                <input
                  required
                  placeholder={activeTab === 'ADMIN' ? "ID Akses Portal" : "Kode Sekolah/NPSN"}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800 placeholder-slate-300 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold uppercase tracking-widest"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Pengguna (Username)</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"><User size={18} /></div>
                <input
                  required
                  placeholder="Masukkan username..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Kata Sandi (Password)</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"><Lock size={18} /></div>
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-[11px] font-bold text-rose-600 text-center flex items-center justify-center gap-2 animate-pulse"><ShieldAlert size={14} /> {error}</div>}

            {isSystemEmpty && isMainMode ? (
              <button
                onClick={handleInitialize}
                type="button"
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-amber-600/20 transition-all flex items-center justify-center gap-2 uppercase text-xs tracking-widest"
              >
                <Database size={18} /> Inisialisasi Sistem Baru
              </button>
            ) : (
              <button
                disabled={isVerifying}
                type="submit"
                className={`w-full py-5 rounded-2xl text-white font-black shadow-xl transition-all flex items-center justify-center gap-3 active:scale-95 uppercase text-xs tracking-widest ${isMainMode ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'}`}
              >
                {isVerifying ? 'MEMVERIFIKASI...' : 'MASUK KE PORTAL'}
                {!isVerifying && <ArrowRight size={18} />}
              </button>
            )}
          </form>

          <div className="mt-8 pt-8 border-t border-slate-100 flex justify-center gap-6">
             <button 
               onClick={() => setShowPrivacyInfo(true)}
               className="text-[9px] font-black text-slate-300 hover:text-indigo-500 uppercase tracking-widest transition-colors"
             >
               Keamanan & Privasi
             </button>
             <button className="text-[9px] font-black text-slate-300 hover:text-indigo-500 uppercase tracking-widest transition-colors">Pusat Bantuan</button>
          </div>
        </div>
        
        <div className="text-center space-y-2 opacity-60">
           <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.4em]">Integrated Hub System • V1.1.0-SECURED</p>
           <p className="text-slate-400 text-[8px] font-bold italic">Sistem Resmi Dinas Pendidikan / Wilayah Kec. Bilato - Kab. Gorontalo</p>
        </div>
      </div>

      {showPrivacyInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
             <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl"><ShieldCheck size={24} /></div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight uppercase">Deklarasi Keamanan</h3>
                </div>
                <button onClick={() => setShowPrivacyInfo(false)} className="text-slate-400 p-2 hover:bg-slate-200 rounded-full transition-all">
                  <X size={24} />
                </button>
             </div>
             <div className="p-8 space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                   <p className="text-xs font-bold text-emerald-800 leading-relaxed italic">
                     "Situs ini adalah infrastruktur digital pendidikan internal resmi yang digunakan untuk pelaksanaan evaluasi akademik (TKA) siswa di wilayah Kecamatan Bilato."
                   </p>
                </div>
                <div className="space-y-4 text-slate-600 text-[11px] leading-relaxed font-medium">
                   <p>1. <strong>Tujuan:</strong> Digunakan khusus sebagai portal login siswa dan administrator pendidikan untuk pengerjaan soal asesmen.</p>
                   <p>2. <strong>Keamanan Data:</strong> Kami tidak mengumpulkan data pembayaran, informasi kartu kredit, atau informasi sensitif pribadi di luar data akademik sekolah.</p>
                   <p>3. <strong>Otoritas:</strong> Seluruh konten dikelola oleh Koordinator Wilayah Pendidikan Bilato di bawah naungan Dinas Pendidikan setempat.</p>
                   <p>4. <strong>Layanan Publik:</strong> Situs ini bersifat non-komersial dan gratis untuk seluruh sekolah yang terdaftar dalam sistem Hub.</p>
                </div>
                <button 
                  onClick={() => setShowPrivacyInfo(false)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest mt-4"
                >
                  SAYA MENGERTI
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginForm;
