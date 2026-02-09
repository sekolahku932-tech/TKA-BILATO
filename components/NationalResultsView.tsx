
import React, { useState, useEffect, useMemo } from 'react';
import { FileSpreadsheet, Search, Filter, Download, User, School as SchoolIcon, Clock, ChevronRight, Activity, Trophy, BarChart3, Users, BookOpen, Eye, X, Check, XCircle, CheckCircle2, AlertCircle, FileText, Printer, Loader2, ShieldCheck, Trash2, AlertTriangle } from 'lucide-react';
import { TestSession, StudentProgress, School, Subject, QuestionType, Question, QuestionPackage } from '../types';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, where, deleteDoc, doc } from 'firebase/firestore';

interface NationalResultsViewProps {
  sessions: TestSession[];
  schools: School[];
}

const NationalResultsView: React.FC<NationalResultsViewProps> = ({ sessions = [], schools = [] }) => {
  const [viewMode, setViewMode] = useState<'STUDENTS' | 'SCHOOLS'>('STUDENTS');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('ALL');
  const [results, setResults] = useState<StudentProgress[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingDetail, setViewingDetail] = useState<StudentProgress | null>(null);
  
  // State untuk fitur hapus
  const [deleteResultId, setDeleteResultId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [allPackages, setAllPackages] = useState<QuestionPackage[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);

  useEffect(() => {
    setIsLoadingPackages(true);
    const unsubPackages = onSnapshot(collection(db, 'master_packages'), (snap) => {
      setAllPackages(snap.docs.map(doc => ({ ...doc.data() as QuestionPackage, id: doc.id })));
      setIsLoadingPackages(false);
    }, (err) => {
      console.error("Fetch Packages Error:", err);
      setIsLoadingPackages(false);
    });
    return () => unsubPackages();
  }, []);

  const availableSessions = useMemo(() => 
    sessions.filter(s => {
      const matchSchool = selectedSchoolId === 'ALL' || s.schoolId === selectedSchoolId;
      const matchSubject = selectedSubject === 'ALL' || s.subject === selectedSubject;
      return matchSchool && matchSubject;
    }),
    [selectedSchoolId, selectedSubject, sessions]
  );

  useEffect(() => {
    const q = query(collection(db, 'test_progress'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => doc.data() as StudentProgress);
      setResults(data);
    }, (error) => {
      console.error("Firestore Registry Listen Error:", error);
    });
    return () => unsubscribe();
  }, []);

  // Mengurutkan sekolah berdasarkan nama secara alfabetis
  const sortedSchools = useMemo(() => {
    return [...schools].sort((a, b) => a.name.localeCompare(b.name));
  }, [schools]);

  const activePackageForDetail = useMemo(() => {
    if (!viewingDetail) return null;
    const session = sessions.find(s => s.id === viewingDetail.sessionId);
    
    return allPackages.find(p => 
      p.id === session?.packageId || 
      p.id === viewingDetail.packageName || 
      p.name === viewingDetail.packageName ||
      (p.id === session?.packageId.replace('import_', '').split('_')[0])
    );
  }, [viewingDetail, allPackages, sessions]);

  const getSubject = (res: StudentProgress) => {
    if (res.subject) return res.subject;
    const session = (sessions || []).find(s => s.id === res.sessionId);
    return session ? session.subject : 'N/A';
  };

  const getSchoolNameById = (schoolId?: string, sessionId?: string) => {
    let finalId = schoolId;
    if (!finalId && sessionId) {
      finalId = sessions.find(s => s.id === sessionId)?.schoolId;
    }
    if (!finalId) return 'TANPA IDENTITAS';
    const school = (schools || []).find(sch => sch.id === finalId);
    return school ? school.name : `SEKOLAH (ID: ${finalId.slice(-4).toUpperCase()})`;
  };

  const calculateScore = (earned: number, max: number) => {
    if (!max || max === 0) return "0.00";
    return ((earned / max) * 100).toFixed(2);
  };

  const calculateQuestionPoints = (q: Question, userAnswer: any) => {
    if (userAnswer === undefined || userAnswer === null) return 0;
    
    if (q.type === QuestionType.MCSA) {
      return userAnswer === q.correctAnswer ? 1 : 0;
    }
    
    if (q.type === QuestionType.MCMA) {
      const u = (userAnswer as number[]) || [];
      const c = (q.correctAnswer as number[]) || [];
      const isCorrect = u.length === c.length && u.every(val => c.includes(val));
      return isCorrect ? 2 : 0;
    }

    const u = (userAnswer as number[]) || [];
    const c = (q.correctAnswer as number[]) || [];
    let correctCount = 0;
    u.forEach((val, i) => { if (val === c[i]) correctCount++; });
    return Math.min(3, correctCount);
  };

  const getStudentPoints = (res: StudentProgress) => {
    const currentPkg = allPackages.find(p => 
      p.id === sessions.find(s => s.id === res.sessionId)?.packageId || 
      p.name === res.packageName
    );

    if (currentPkg && res.answers) {
      let earned = 0;
      let max = 0;
      currentPkg.questions.forEach(q => {
        earned += calculateQuestionPoints(q, res.answers[q.id]);
        if (q.type === QuestionType.MCSA) max += 1;
        else if (q.type === QuestionType.MCMA) max += 2;
        else max += 3;
      });
      return { earned, max };
    }
    return { earned: res.earnedPoints || 0, max: res.maxPoints || res.totalQuestions || 1 };
  };

  const schoolStats = useMemo(() => {
    const statsMap: Record<string, { totalScore: number; count: number; finished: number; active: number }> = {};
    
    results.forEach(res => {
      let sId = res.schoolId;
      if (!sId) {
         sId = sessions.find(s => s.id === res.sessionId)?.schoolId;
      }
      
      if (!sId) return; 

      const currentSub = getSubject(res);
      const matchSubject = selectedSubject === 'ALL' || currentSub === selectedSubject;
      if (!matchSubject) return;
      
      if (!statsMap[sId]) {
        statsMap[sId] = { totalScore: 0, count: 0, finished: 0, active: 0 };
      }
      
      const { earned, max } = getStudentPoints(res);
      const numericScore = max > 0 ? (earned / max) * 100 : 0;
      statsMap[sId].totalScore += numericScore;
      statsMap[sId].count += 1;
      if (res.status === 'FINISHED') statsMap[sId].finished += 1;
      else statsMap[sId].active += 1;
    });

    return schools.map(sch => {
      const stat = statsMap[sch.id] || { totalScore: 0, count: 0, finished: 0, active: 0 };
      return {
        schoolId: sch.id,
        name: sch.name,
        averageScore: stat.count > 0 ? (stat.totalScore / stat.count).toFixed(2) : "0.00",
        totalStudents: stat.count,
        finishedCount: stat.finished,
        activeCount: stat.active
      };
    }).sort((a, b) => Number(b.averageScore) - Number(a.averageScore));
  }, [results, schools, selectedSubject, sessions, allPackages]);

  const filteredResults = results.filter(r => {
    let rSchoolId = r.schoolId;
    if (!rSchoolId) rSchoolId = sessions.find(s => s.id === r.sessionId)?.schoolId;

    if (selectedSchoolId !== 'ALL' && rSchoolId !== selectedSchoolId) return false;
    if (selectedSubject !== 'ALL' && getSubject(r) !== selectedSubject) return false;
    if (selectedSessionId !== 'ALL' && r.sessionId !== selectedSessionId) return false;

    const name = (r.studentName || '').toLowerCase();
    const nisn = (r.nisn || '').toLowerCase();
    const schoolName = getSchoolNameById(rSchoolId, r.sessionId).toLowerCase();
    const term = searchTerm.toLowerCase();
    return name.includes(term) || nisn.includes(term) || schoolName.includes(term);
  });

  const handleDeleteResult = async () => {
    if (!deleteResultId) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'test_progress', deleteResultId));
      setDeleteResultId(null);
    } catch (error) {
      console.error("Delete Result Error:", error);
      alert("Gagal menghapus hasil. Pastikan koneksi internet stabil.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePrintStudentList = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rows = filteredResults.sort((a,b) => (b.lastActive || 0) - (a.lastActive || 0)).map((res, idx) => {
      const { earned, max } = getStudentPoints(res);
      const score = calculateScore(earned, max);
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${res.studentName.toUpperCase()}</td>
          <td style="text-align:center;">${res.nisn}</td>
          <td>${getSchoolNameById(res.schoolId, res.sessionId)}</td>
          <td style="text-align:center;">${res.status === 'FINISHED' ? 'Selesai' : 'Aktif'}</td>
          <td style="text-align:center;">${earned}/${max}</td>
          <td style="text-align:center; font-weight:bold;">${score}</td>
        </tr>
      `;
    }).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Daftar Nilai TKA Bilato</title>
          <style>
            @page { size: A4; margin: 1.5cm; }
            body { font-family: 'Inter', sans-serif; font-size: 9pt; color: #333; }
            .header { text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #000; padding: 6px; text-align: left; }
            th { background: #f0f0f0; font-weight: bold; text-transform: uppercase; font-size: 8pt; text-align: center; }
            .footer { margin-top: 30px; text-align: right; font-size: 8pt; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 style="margin:0; font-size:14pt;">DAFTAR HASIL TES KEMAMPUAN AKADEMIK</h1>
            <h2 style="margin:5px 0; font-size:11pt;">KECAMATAN BILATO - HUB TERINTEGRASI</h2>
            <p style="margin:0; font-size:9pt;">Filter: ${selectedSubject} | Sekolah: ${selectedSchoolId === 'ALL' ? 'Semua' : getSchoolNameById(selectedSchoolId)}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th width="30">No</th>
                <th>Nama Peserta</th>
                <th width="80">NISN</th>
                <th>Asal Sekolah</th>
                <th width="60">Status</th>
                <th width="50">Poin</th>
                <th width="40">Skor</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="footer">Dicetak pada: ${new Date().toLocaleString('id-ID')}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex bg-slate-200/50 p-1.5 rounded-[1.5rem] border border-slate-200 w-fit">
        <button 
          onClick={() => setViewMode('STUDENTS')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'STUDENTS' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Users size={14} /> Detail Per Siswa
        </button>
        <button 
          onClick={() => setViewMode('SCHOOLS')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'SCHOOLS' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Trophy size={14} /> Rekapitulasi Sekolah
        </button>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Filter Lembaga/Sekolah</label>
            <div className="relative">
              <SchoolIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 appearance-none transition-all"
                value={selectedSchoolId}
                onChange={(e) => {
                  setSelectedSchoolId(e.target.value);
                  setSelectedSessionId('ALL');
                }}
              >
                <option value="ALL">SEMUA SEKOLAH</option>
                {sortedSchools.map(sch => (
                  <option key={sch.id} value={sch.id}>{sch.name.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Filter Mata Pelajaran</label>
            <div className="relative">
              <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 appearance-none transition-all"
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setSelectedSessionId('ALL');
                }}
              >
                <option value="ALL">SEMUA MATA PELAJARAN</option>
                {Object.values(Subject).map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Filter Sesi Ujian</label>
            <div className="relative">
              <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 appearance-none transition-all"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
              >
                <option value="ALL">SEMUA SESI AKTIF</option>
                {availableSessions.map(s => (
                  <option key={s.id} value={s.id}>{s.subject} - Sesi {s.sessionNumber} ({s.date})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pencarian Cepat</label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Nama, NISN, atau Sekolah..." 
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold text-sm transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'STUDENTS' ? (
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
               <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg">
                 <FileSpreadsheet size={20} />
               </div>
               <div>
                 <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Data Hasil TKA Terintegrasi (Bilato Hub)</h3>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total {filteredResults.length} Rekaman Nilai Ditemukan</p>
               </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handlePrintStudentList}
                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-600 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all hover:bg-slate-50"
              >
                <Printer size={16} /> Cetak Daftar Nilai
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <tr>
                  <th className="px-8 py-5">Peserta</th>
                  <th className="px-6 py-5 text-center">Status</th>
                  <th className="px-6 py-5 text-center">Poin Didapat</th>
                  <th className="px-6 py-5 text-center">Poin Maks</th>
                  <th className="px-6 py-5 text-center">Skor (0-100)</th>
                  <th className="px-8 py-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredResults.length > 0 ? filteredResults.sort((a,b) => (b.lastActive || 0) - (a.lastActive || 0)).map((res) => {
                  const schoolName = getSchoolNameById(res.schoolId, res.sessionId);
                  const { earned: displayPoints, max: displayMax } = getStudentPoints(res);
                  const finalScore = calculateScore(displayPoints, displayMax);

                  return (
                  <tr key={res.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center font-black text-sm">
                          {res.studentName?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-sm leading-tight uppercase">{res.studentName}</p>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5 uppercase leading-relaxed">
                            NISN: {res.nisn} <br/>
                            <span className="text-indigo-600/70 font-black">{schoolName}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-black border uppercase ${
                        res.status === 'FINISHED' 
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                          : 'bg-indigo-50 text-indigo-600 border-indigo-100 animate-pulse'
                      }`}>
                        {res.status === 'FINISHED' ? 'SELESAI' : 'AKTIF'}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-center font-black text-emerald-600 text-base">
                      {displayPoints}
                    </td>
                    <td className="px-6 py-5 text-center font-bold text-slate-400">
                      {displayMax}
                    </td>
                    <td className="px-6 py-5 text-center">
                      <div className="inline-block px-5 py-1.5 rounded-xl bg-slate-900 text-white font-black text-sm shadow-lg min-w-[75px]">
                        {finalScore}
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setViewingDetail(res)}
                          className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                          title="Lihat Detail Jawaban"
                        >
                          <Eye size={18} />
                        </button>
                        <button 
                          onClick={() => setDeleteResultId(res.id)}
                          className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                          title="Hapus Hasil"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )}) : (
                  <tr>
                    <td colSpan={6} className="px-8 py-24 text-center">
                      <div className="max-w-xs mx-auto space-y-4 opacity-30">
                        <Activity size={40} className="mx-auto" />
                        <p className="text-slate-800 font-black text-lg uppercase tracking-tight">Data Tidak Ditemukan</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-emerald-600 text-white rounded-2xl shadow-xl shadow-emerald-100">
                  <Trophy size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight leading-tight">
                    Peringkat Kinerja Sekolah {selectedSubject !== 'ALL' ? `(${selectedSubject})` : '(BILATO)'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Berdasarkan Akumulasi Skor Rerata Terintegrasi Hub</p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-center w-24">Rank</th>
                    <th className="px-6 py-5">Nama Lembaga / Sekolah</th>
                    <th className="px-6 py-5 text-center">Peserta</th>
                    <th className="px-6 py-5 text-center">Progres Hub</th>
                    <th className="px-8 py-5 text-right">Rerata Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {schoolStats.map((stat, idx) => (
                    <tr key={stat.schoolId} className={`hover:bg-slate-50/80 transition-all group ${idx < 3 ? 'bg-emerald-50/20' : ''}`}>
                      <td className="px-8 py-5 text-center">
                        <div className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center font-black text-sm ${
                          idx === 0 ? 'bg-amber-400 text-amber-900 shadow-lg shadow-amber-200' :
                          idx === 1 ? 'bg-slate-300 text-slate-800' :
                          idx === 2 ? 'bg-orange-300 text-orange-900' :
                          'bg-slate-100 text-slate-400'
                        }`}>
                          #{idx + 1}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                             <SchoolIcon size={20} className="text-slate-400 group-hover:text-emerald-600 transition-colors" />
                          </div>
                          <div>
                            <p className="font-black text-slate-800 text-sm uppercase tracking-tight">{stat.name}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">ID: {stat.schoolId.slice(-4).toUpperCase()}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg text-[10px] font-black text-slate-600 border border-slate-200">
                          <Users size={12} />
                          {stat.totalStudents} SISWA
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                             <div 
                                className="h-full bg-emerald-500 transition-all duration-1000" 
                                style={{ width: `${stat.totalStudents > 0 ? (stat.finishedCount / stat.totalStudents) * 100 : 0}%` }}
                             ></div>
                          </div>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{stat.finishedCount} Selesai • {stat.activeCount} Aktif</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex flex-col items-end">
                           <div className="px-6 py-2 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl shadow-slate-200 group-hover:bg-emerald-600 transition-colors">
                             {stat.averageScore}
                           </div>
                           {idx < 3 && <span className="text-[8px] font-black text-emerald-600 uppercase mt-1 tracking-widest">TOP PERFORMANCE</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteResultId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[300] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Hapus Hasil TKA?</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed">
              Tindakan ini akan menghapus data pengerjaan siswa secara permanen dari server pusat. Siswa mungkin perlu mengerjakan ulang jika sesi masih aktif.
            </p>
            <div className="flex gap-3 pt-4">
              <button 
                onClick={() => setDeleteResultId(null)}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
              >
                Batal
              </button>
              <button 
                onClick={handleDeleteResult}
                disabled={isDeleting}
                className="flex-1 px-4 py-3 bg-rose-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? <Loader2 size={14} className="animate-spin" /> : 'YA, HAPUS'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingDetail && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center z-[150] p-4 md:p-8 animate-in fade-in duration-200">
          <div className="bg-white rounded-[3rem] w-full max-w-5xl h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-100">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-tight uppercase">{viewingDetail.studentName}</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                    NISN: {viewingDetail.nisn} • {activePackageForDetail?.name || viewingDetail.packageName || 'Paket Soal Lokal'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white px-6 py-2 rounded-2xl border border-slate-200 text-center shadow-sm">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Skor Akhir</p>
                   <p className="text-xl font-black text-indigo-600">
                     {calculateScore(getStudentPoints(viewingDetail).earned, getStudentPoints(viewingDetail).max)}
                   </p>
                </div>
                <button 
                  onClick={() => setViewingDetail(null)}
                  className="p-3 bg-white hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-all border border-slate-200"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30 custom-scrollbar">
              {isLoadingPackages ? (
                <div className="flex flex-col items-center justify-center h-64 space-y-4">
                  <Loader2 className="animate-spin text-indigo-600" size={40} />
                  <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Sinkronisasi Database Pusat...</p>
                </div>
              ) : activePackageForDetail ? (
                <div className="space-y-6">
                  {activePackageForDetail.questions
                    .sort((a, b) => (a.kisiKisi?.nomorSoal || 0) - (b.kisiKisi?.nomorSoal || 0))
                    .map((q, idx) => {
                    const userAnswer = viewingDetail.answers ? viewingDetail.answers[q.id] : undefined;
                    const earned = calculateQuestionPoints(q, userAnswer);
                    let max = 1;
                    if (q.type === QuestionType.MCMA) max = 2;
                    else if (![QuestionType.MCSA, QuestionType.MCMA].includes(q.type)) max = 3;

                    const isBinary = [QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH].includes(q.type);
                    
                    return (
                      <div key={q.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden group hover:border-indigo-300 transition-all">
                        <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-xs">
                                {q.kisiKisi?.nomorSoal || idx + 1}
                              </span>
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{q.type}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-black text-slate-400 uppercase">Poin: {earned} / {max}</span>
                              {userAnswer === undefined ? (
                                <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-400 text-[9px] font-black rounded-lg border border-slate-200">
                                  <AlertCircle size={12} /> KOSONG
                                </span>
                              ) : earned === max ? (
                                <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded-lg border border-emerald-100">
                                  <CheckCircle2 size={12} /> SEMPURNA
                                </span>
                              ) : earned > 0 ? (
                                <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 text-[9px] font-black rounded-lg border border-amber-100">
                                  <AlertCircle size={12} /> SEBAGIAN
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-600 text-[9px] font-black rounded-lg border border-rose-100">
                                  <XCircle size={12} /> SALAH
                                </span>
                              )}
                            </div>
                        </div>
                        
                        <div className="p-6 space-y-4">
                            <p className="text-slate-800 font-bold text-base leading-snug">{q.text}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                              {isBinary ? (
                                <div className="col-span-2 overflow-hidden rounded-xl border border-slate-200">
                                    <table className="w-full text-xs">
                                      <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400">
                                          <tr>
                                            <th className="px-4 py-2 text-left">Pernyataan</th>
                                            <th className="px-4 py-2 text-center">Jawaban Siswa</th>
                                            <th className="px-4 py-2 text-center">Kunci</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                          {q.options.map((opt, oIdx) => {
                                            const uVal = (userAnswer as number[])?.[oIdx];
                                            const cVal = (q.correctAnswer as number[])?.[oIdx];
                                            return (
                                              <tr key={oIdx}>
                                                <td className="px-4 py-2.5 font-medium text-slate-600">{oIdx + 1}. {opt}</td>
                                                <td className="px-4 py-2.5 text-center">
                                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${uVal === 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                                                      {uVal === 0 ? 'H1' : (uVal === 1 ? 'H2' : '-')}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-center">
                                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[8px] font-black uppercase">
                                                      {cVal === 0 ? 'H1' : 'H2'}
                                                    </span>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                      </tbody>
                                    </table>
                                </div>
                              ) : (
                                q.options.map((opt, oIdx) => {
                                    const isSelected = q.type === QuestionType.MCMA 
                                      ? ((userAnswer as number[]) || []).includes(oIdx)
                                      : userAnswer === oIdx;
                                    const isKey = q.type === QuestionType.MCMA
                                      ? ((q.correctAnswer as number[]) || []).includes(oIdx)
                                      : q.correctAnswer === oIdx;

                                    return (
                                      <div key={oIdx} className={`p-4 rounded-2xl border-2 flex items-center gap-3 transition-all ${
                                        isSelected && isKey ? 'border-emerald-500 bg-emerald-50/30' :
                                        isSelected && !isKey ? 'border-rose-300 bg-rose-50/30' :
                                        !isSelected && isKey ? 'border-emerald-200 bg-emerald-50/10' :
                                        'border-slate-50 bg-white'
                                      }`}>
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                                          isKey ? 'bg-emerald-600 text-white' : 
                                          isSelected ? 'bg-rose-500 text-white' : 
                                          'bg-slate-100 text-slate-400'
                                        }`}>
                                            {String.fromCharCode(65 + oIdx)}
                                        </div>
                                        <div className="flex-1 text-sm font-medium text-slate-600">{opt}</div>
                                        {isSelected && isKey && <Check size={16} className="text-emerald-600 shrink-0" />}
                                        {isSelected && !isKey && <X size={16} className="text-rose-600 shrink-0" />}
                                      </div>
                                    );
                                })
                              )}
                            </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[2.5rem] border border-slate-200">
                  <AlertCircle size={64} className="text-amber-400 mb-6" />
                  <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">Rincian Pertanyaan Tidak Tersedia</h4>
                  <p className="text-slate-500 text-center max-w-md mt-2 font-medium px-6">
                    Materi soal ini disimpan di server lokal sekolah dan tidak diunggah ke repositori pusat. Anda hanya dapat melihat data statistik jawaban.
                  </p>
                  
                  <div className="mt-8 w-full max-w-2xl px-6">
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Log Jawaban Siswa (Kunci Teknis):</p>
                      <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                        {Object.entries(viewingDetail.answers || {}).map(([qId, val], idx) => (
                          <div key={qId} className="p-2 bg-white rounded-lg border border-slate-200 text-center">
                            <span className="block text-[8px] font-black text-slate-300">{idx+1}</span>
                            <span className="text-xs font-bold text-indigo-600">
                              {Array.isArray(val) ? (val as number[]).length : String.fromCharCode(65 + (val as number))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
               <div className="flex items-center gap-3 text-slate-400">
                  <ShieldCheck size={18} />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">Otoritas Pusat • Audit Terintegrasi Bilato Hub</p>
               </div>
               <button 
                  onClick={() => setViewingDetail(null)}
                  className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all active:scale-95"
                >
                  Tutup Rincian
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NationalResultsView;
