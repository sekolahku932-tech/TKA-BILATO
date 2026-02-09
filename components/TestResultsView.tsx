
import React, { useState, useEffect, useMemo } from 'react';
import { FileSpreadsheet, Search, Filter, Download, User, CheckCircle2, XCircle, Clock, Eye, X, Check, AlertCircle, FileText, AlignLeft } from 'lucide-react';
import { TestSession, StudentProgress, Subject, QuestionPackage, QuestionType, Question } from '../types';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';

interface TestResultsViewProps {
  sessions: TestSession[];
  packages: QuestionPackage[];
}

const TestResultsView: React.FC<TestResultsViewProps> = ({ sessions = [], packages = [] }) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [results, setResults] = useState<StudentProgress[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingDetail, setViewingDetail] = useState<StudentProgress | null>(null);

  useEffect(() => {
    if (selectedSessionId) {
      const q = query(collection(db, 'test_progress'), where('sessionId', '==', selectedSessionId));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => doc.data() as StudentProgress);
        setResults(data);
      });
      return () => unsubscribe();
    }
  }, [selectedSessionId]);

  const filteredResults = results.filter(r => 
    (r.studentName || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
    (r.nisn || '').includes(searchTerm)
  );

  const calculateQuestionPoints = (q: Question, userAnswer: any) => {
    if (userAnswer === undefined) return 0;

    if (q.type === QuestionType.MCSA) {
      return userAnswer === q.correctAnswer ? 1 : 0;
    }

    if (q.type === QuestionType.MCMA) {
      const u = (userAnswer as number[]) || [];
      const c = (q.correctAnswer as number[]) || [];
      const isCorrect = u.length === c.length && u.every(val => c.includes(val));
      return isCorrect ? 2 : 0;
    }

    if ([QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH].includes(q.type)) {
      const u = (userAnswer as number[]) || [];
      const c = (q.correctAnswer as number[]) || [];
      let correctCount = 0;
      u.forEach((val, i) => { if (val === c[i]) correctCount++; });
      // Tipe Kategori: 1 poin per pernyataan benar, maks 3
      return Math.min(3, correctCount);
    }

    return 0;
  };

  const getPointsInfo = (res: StudentProgress, pkg: QuestionPackage) => {
    let earnedPoints = 0;
    let maxPossiblePoints = 0;

    pkg.questions.forEach((q) => {
      const userAnswer = res.answers ? res.answers[q.id] : undefined;
      earnedPoints += calculateQuestionPoints(q, userAnswer);

      if (q.type === QuestionType.MCSA) maxPossiblePoints += 1;
      else if (q.type === QuestionType.MCMA) maxPossiblePoints += 2;
      else maxPossiblePoints += 3;
    });

    return { earned: earnedPoints, max: maxPossiblePoints };
  };

  const getActivePackage = useMemo(() => {
    const session = sessions.find(s => s.id === selectedSessionId);
    return packages.find(p => p.id === session?.packageId);
  }, [selectedSessionId, sessions, packages]);

  const calculateScore = (earned: number, max: number) => {
    if (max === 0) return "0.00";
    return ((earned / max) * 100).toFixed(2);
  };

  const formatStimulus = (text?: string) => {
    if (!text) return null;
    let cleaned = text.replace(/\[JUDUL\]/gi, '').replace(/\[ISI BACAAN\]/gi, '').trim();
    const lines = cleaned.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return null;
    const title = lines[0];
    const content = lines.slice(1).join('\n');
    return (
      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl mb-3">
        <h5 className="font-black text-center text-sm uppercase mb-2 border-b border-slate-200 pb-1">{title}</h5>
        <p className="text-xs text-slate-600 leading-relaxed text-justify whitespace-pre-wrap">{content}</p>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Filter size={20} />
          </div>
          <select 
            className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500 w-full"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
          >
            <option value="">-- Pilih Sesi Ujian --</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id}>{s.subject} - Sesi {s.sessionNumber} ({s.date})</option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari NISN atau Nama..." 
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95 whitespace-nowrap">
          <Download size={18} /> Export Excel
        </button>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <tr>
              <th className="px-8 py-5">Peserta</th>
              <th className="px-6 py-5">Status</th>
              <th className="px-6 py-5 text-center">Poin Didapat</th>
              <th className="px-6 py-5 text-center">Poin Maks</th>
              <th className="px-6 py-5 text-center">Skor (0-100)</th>
              <th className="px-8 py-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredResults.length > 0 ? filteredResults.map((res) => {
              const pkg = getActivePackage;
              const points = pkg ? getPointsInfo(res, pkg) : { earned: 0, max: 0 };
              
              return (
                <tr key={res.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                        {res.studentName?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{res.studentName}</p>
                        <p className="text-[10px] font-mono text-slate-400">NISN: {res.nisn}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black border uppercase tracking-wider ${
                      res.status === 'FINISHED' 
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                        : 'bg-amber-50 text-amber-600 border-amber-100'
                    }`}>
                      {res.status === 'FINISHED' ? 'SELESAI' : 'MENGERJAKAN'}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-center font-bold text-emerald-600">
                    {points.earned}
                  </td>
                  <td className="px-6 py-5 text-center font-bold text-slate-400">
                    {points.max}
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className="inline-block px-4 py-1.5 rounded-xl bg-slate-900 text-white font-black text-sm shadow-lg shadow-slate-200 min-w-[70px]">
                      {calculateScore(points.earned, points.max)}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => setViewingDetail(res)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      title="Lihat Rincian Jawaban"
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={6} className="px-8 py-20 text-center">
                  <div className="max-w-xs mx-auto space-y-3">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                      <FileSpreadsheet size={32} />
                    </div>
                    <p className="text-slate-400 font-bold italic text-sm">
                      {selectedSessionId ? 'Tidak ada data hasil untuk sesi ini.' : 'Silakan pilih sesi untuk menampilkan hasil.'}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewingDetail && getActivePackage && (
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
                    NISN: {viewingDetail.nisn} • {getActivePackage.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white px-6 py-2 rounded-2xl border border-slate-200 text-center shadow-sm">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Skor Akhir</p>
                   <p className="text-xl font-black text-indigo-600">{calculateScore(getPointsInfo(viewingDetail, getActivePackage).earned, getPointsInfo(viewingDetail, getActivePackage).max)}</p>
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
              <div className="space-y-6">
                {getActivePackage.questions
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
            </div>

            <div className="p-8 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
               <div className="flex items-center gap-3 text-slate-400">
                  <AlertCircle size={18} />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">Data poin otomatis disesuaikan berdasarkan regulasi terbaru.</p>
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

export default TestResultsView;
