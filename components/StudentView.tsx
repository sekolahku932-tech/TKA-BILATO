
import React, { useState, useEffect, useMemo } from 'react';
import { Play, ClipboardCheck, Clock, BookOpen, AlertCircle, CheckCircle2, Square, CheckSquare, ListChecks, User, UserCheck, ShieldAlert, AlertTriangle, LogOut, Timer, AlignLeft, Info, X, Check, RotateCcw, Trophy, FileCheck } from 'lucide-react';
import { TestSession, QuestionPackage, Student, Subject, QuestionType, Question, StudentProgress } from '../types';
import { db } from '../lib/firebase';
import { doc, setDoc, getDoc, onSnapshot, collection, query, where } from 'firebase/firestore';

interface StudentViewProps {
  student: Student;
  sessions: TestSession[];
  packages: QuestionPackage[];
  schoolName: string;
  onLogout: () => void;
}

const StudentView: React.FC<StudentViewProps> = ({ student, sessions, packages, schoolName, onLogout }) => {
  const [activeTest, setActiveTest] = useState<TestSession | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | number[]>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [isIdentityConfirmed, setIsIdentityConfirmed] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);
  const [timeRemainingStr, setTimeRemainingStr] = useState<string>('00:00:00');
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [showFinishModal, setShowFinishModal] = useState(false);
  
  const [allProgress, setAllProgress] = useState<Record<string, StudentProgress>>({});

  useEffect(() => {
    const q = query(collection(db, 'test_progress'), where('studentId', '==', student.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const progressMap: Record<string, StudentProgress> = {};
      snapshot.forEach(doc => {
        const data = doc.data() as StudentProgress;
        progressMap[data.sessionId] = data;
      });
      setAllProgress(progressMap);
    });
    return () => unsubscribe();
  }, [student.id]);

  const studentSessions = sessions.filter(s => {
    if (!s.studentIds || !Array.isArray(s.studentIds)) return false;
    return s.studentIds.includes(student.id) || s.studentIds.includes(student.nisn);
  });

  const activePackageData = useMemo(() => {
    if (!activeTest) return null;
    const pkg = packages.find(p => p.id === activeTest.packageId);
    if (!pkg) return null;
    const sortedQuestions = [...pkg.questions].sort((a, b) => 
      (a.kisiKisi?.nomorSoal || 0) - (b.kisiKisi?.nomorSoal || 0)
    );
    return { ...pkg, questions: sortedQuestions };
  }, [activeTest, packages]);

  const calculateCurrentPoints = () => {
    if (!activePackageData) return { earned: 0, max: 0 };
    let earned = 0;
    let max = 0;

    activePackageData.questions.forEach(q => {
      const u = answers[q.id];
      const c = q.correctAnswer;

      if (q.type === QuestionType.MCSA) {
        max += 1;
        if (u !== undefined && u === c) earned += 1;
      } else if (q.type === QuestionType.MCMA) {
        max += 2;
        if (u !== undefined) {
          const userArr = (u as number[]) || [];
          const correctArr = (c as number[]) || [];
          const isCorrect = userArr.length === correctArr.length && userArr.every(val => correctArr.includes(val));
          if (isCorrect) earned += 2;
        }
      } else {
        max += 3;
        if (u !== undefined) {
          const userArr = (u as number[]) || [];
          const correctArr = (c as number[]) || [];
          let correctCount = 0;
          userArr.forEach((val, i) => { 
            if (val === correctArr[i]) correctCount++; 
          });
          earned += Math.min(3, correctCount);
        }
      }
    });
    return { earned, max };
  };

  useEffect(() => {
    if (activeTest && activePackageData && !isFinished) {
      const syncProgress = async () => {
        try {
          const progressRef = doc(db, 'test_progress', `${activeTest.id}_${student.id}`);
          const finalSchoolId = student.schoolId || activeTest.schoolId;
          const { earned, max } = calculateCurrentPoints();

          await setDoc(progressRef, {
            id: `${activeTest.id}_${student.id}`,
            sessionId: activeTest.id,
            studentId: student.id,
            studentName: student.name,
            nisn: student.nisn,
            schoolId: finalSchoolId,
            subject: activeTest.subject,
            packageName: activePackageData.name,
            lastActive: Date.now(),
            currentQuestionIndex,
            totalQuestions: activePackageData.questions.length,
            answeredCount: Object.keys(answers).length,
            earnedPoints: earned,
            maxPoints: max,
            status: 'WORKING',
            answers: answers 
          }, { merge: true });
        } catch (e) {
          console.error("Sync error", e);
        }
      };
      syncProgress();
    }
  }, [currentQuestionIndex, answers]);

  useEffect(() => {
    const clock = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(clock);
  }, []);

  const getSafeDateTime = (dateStr: string, timeStr: string) => {
    if (!dateStr) return NaN;
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      const [hours, minutes] = (timeStr || '00:00').split(':').map(Number);
      return new Date(year, month - 1, day, hours, minutes, 0).getTime();
    } catch (e) { return NaN; }
  };

  useEffect(() => {
    let timer: any;
    if (activeTest && testStartTime && !isFinished) {
      timer = setInterval(() => {
        const now = Date.now();
        const durationMs = (activeTest.duration || 60) * 60 * 1000;
        const endTimeByDuration = testStartTime + durationMs;
        const absoluteEndTime = getSafeDateTime(activeTest.date, activeTest.endTime || '23:59');
        const targetEndTime = Math.min(endTimeByDuration, absoluteEndTime);
        const diff = targetEndTime - now;

        if (diff <= 0 && targetEndTime > 0) {
          clearInterval(timer);
          setIsTimeUp(true);
          handleFinishTest();
        } else if (targetEndTime > 0) {
          const mDiff = diff > 0 ? diff : 0;
          const h = Math.floor(mDiff / (1000 * 60 * 60));
          const m = Math.floor((mDiff % (1000 * 60 * 60)) / (1000 * 60));
          const s = Math.floor((mDiff % (1000 * 60)) / 1000);
          setTimeRemainingStr(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
        }
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeTest, testStartTime, isFinished]);

  const startTest = async (session: TestSession) => {
    const pkg = packages.find(p => p.id === session.packageId);
    if (!pkg) { alert('Maaf, paket soal belum tersedia.'); return; }

    const existingProgress = allProgress[session.id];
    
    if (existingProgress?.status === 'FINISHED') {
      alert("Anda sudah menyelesaikan ujian ini. Hasil hanya dapat dilihat oleh Panitia/Admin.");
      return;
    }

    if (existingProgress?.status === 'WORKING') {
      setActiveTest(session);
      setAnswers(existingProgress.answers || {});
      setCurrentQuestionIndex(existingProgress.currentQuestionIndex || 0);
      setTestStartTime(existingProgress.lastActive || Date.now());
    } else {
      setActiveTest(session);
      setTestStartTime(Date.now());
      setCurrentQuestionIndex(0);
      setAnswers({});
    }

    setIsFinished(false);
    setIsTimeUp(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getSessionStatus = (session: TestSession) => {
    const now = currentTime;
    const start = getSafeDateTime(session.date, session.time);
    const end = getSafeDateTime(session.date, session.endTime || '23:59');
    
    if (isNaN(start)) return 'ACTIVE'; 
    if (now < start) return 'UPCOMING';
    if (isNaN(end) || (now >= start && now < end)) return 'ACTIVE';
    return 'ENDED';
  };

  const handleSelectOption = (qId: string, qType: QuestionType, optionIndex: number, subIndex?: number) => {
    if (isFinished) return; 

    if (qType === QuestionType.MCMA) {
      const current = (answers[qId] as number[]) || [];
      if (current.includes(optionIndex)) {
        setAnswers(prev => ({ ...prev, [qId]: current.filter(i => i !== optionIndex) }));
      } else {
        setAnswers(prev => ({ ...prev, [qId]: [...current, optionIndex] }));
      }
    } else if ([QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH].includes(qType)) {
      const current = (answers[qId] as number[]) || [];
      const newAns = [...current];
      if (subIndex !== undefined) {
        newAns[subIndex] = optionIndex;
        setAnswers(prev => ({ ...prev, [qId]: newAns }));
      }
    } else {
      setAnswers(prev => ({ ...prev, [qId]: optionIndex }));
    }
  };

  const handleFinishTest = async () => {
    if (!activeTest || !activePackageData) return;
    setIsFinished(true);
    setShowFinishModal(false);
    try {
      const progressRef = doc(db, 'test_progress', `${activeTest.id}_${student.id}`);
      const finalSchoolId = student.schoolId || activeTest.schoolId;
      const { earned, max } = calculateCurrentPoints();

      await setDoc(progressRef, {
        id: `${activeTest.id}_${student.id}`,
        sessionId: activeTest.id,
        studentId: student.id,
        studentName: student.name,
        nisn: student.nisn,
        schoolId: finalSchoolId,
        subject: activeTest.subject,
        packageName: activePackageData.name,
        status: 'FINISHED',
        lastActive: Date.now(),
        answeredCount: Object.keys(answers).length,
        totalQuestions: activePackageData.questions.length,
        earnedPoints: earned,
        maxPoints: max,
        answers: answers 
      });
    } catch (e) { console.error("Submit error", e); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getCleanedStimulus = (text?: string) => {
    if (!text) return { title: '', body: '' };
    let cleaned = text.replace(/\[JUDUL\]/gi, '').replace(/\[ISI BACAAN\]/gi, '').trim();
    const lines = cleaned.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return { title: '', body: '' };
    return { title: lines[0], body: lines.slice(1).join('\n') };
  };

  const getBinaryLabels = (type: QuestionType) => {
    switch (type) {
      case QuestionType.TRUE_FALSE: return { h1: "BENAR", h2: "SALAH" };
      case QuestionType.AGREE_DISAGREE: return { h1: "SETUJU", h2: "TIDAK SETUJU" };
      case QuestionType.YES_NO: return { h1: "YA", h2: "TIDAK" };
      case QuestionType.MATCH_UNMATCH: return { h1: "SESUAI", h2: "TIDAK SESUAI" };
      default: return { h1: "B", h2: "S" };
    }
  };

  if (!isIdentityConfirmed) {
    return (
      <div className="max-w-2xl mx-auto py-6 lg:py-12 animate-in fade-in zoom-in duration-500 px-4">
        <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-indigo-600 p-8 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md"><UserCheck size={32} /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Konfirmasi Identitas</h3>
          </div>
          <div className="p-6 lg:p-8 space-y-5">
            <div className="space-y-3">
              <div className="flex flex-col gap-1 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Nama Lengkap Peserta</span>
                <span className="text-lg font-bold text-slate-800">{student.name}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">NISN</span>
                  <span className="text-base font-bold text-slate-800 font-mono">{student.nisn}</span>
                </div>
                <div className="flex flex-col gap-1 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Jenis Kelamin</span>
                  <span className="text-sm font-bold text-slate-700 uppercase">{student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
                </div>
              </div>
            </div>
            <button onClick={() => setIsIdentityConfirmed(true)} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl shadow-xl transition-all uppercase text-sm">YA, DATA SAYA BENAR</button>
            <button onClick={onLogout} className="w-full py-2 text-slate-400 hover:text-red-500 font-bold text-[10px] uppercase tracking-widest transition-colors flex items-center justify-center gap-2"><LogOut size={12} /> KELUAR</button>
          </div>
        </div>
      </div>
    );
  }

  if (activeTest && activePackageData) {
    const pkg = activePackageData;
    const sortedQuestions = pkg.questions;
    const currentQuestion = sortedQuestions[currentQuestionIndex];
    const isBinary = [QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH].includes(currentQuestion.type);
    const { title: stimTitle, body: stimBody } = getCleanedStimulus(currentQuestion.stimulus);

    if (isFinished) {
      return (
        <div className="max-w-2xl mx-auto py-12 text-center space-y-8 animate-in fade-in zoom-in duration-300 px-4">
          <div className="p-8 lg:p-10 bg-white rounded-[2rem] shadow-xl border border-slate-100">
            {isTimeUp && <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-bold animate-bounce flex items-center justify-center gap-2 text-sm"><Clock size={16} /> WAKTU HABIS!</div>}
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6"><FileCheck size={40} /></div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">Jawaban Terkirim!</h3>
            <p className="text-slate-500 font-medium mb-10 max-w-sm mx-auto leading-relaxed">
               Jawaban Anda telah berhasil disimpan di server pusat. Anda tidak diperkenankan mengulang sesi ini.
            </p>
            <button onClick={() => { setActiveTest(null); setIsFinished(false); }} className="w-full md:w-auto px-10 py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center gap-3 mx-auto uppercase text-xs tracking-widest">
              <RotateCcw size={18} /> Kembali ke Jadwal
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-[1100px] mx-auto flex flex-col h-full min-h-screen pb-20 px-3 lg:px-0">
        <div className="sticky top-0 z-40 bg-slate-50/95 backdrop-blur-md pt-3 pb-2 -mx-3 px-3 lg:mx-0 lg:px-0">
          <div className="bg-white px-4 md:px-10 py-3 rounded-2xl shadow-md border border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-4">
            <div className="w-full lg:w-auto space-y-0.5 text-center lg:text-left">
              <h3 className="font-black text-slate-800 text-base md:text-xl uppercase tracking-tight truncate max-w-[280px] md:max-w-none">{pkg.name}</h3>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">No: <span className="text-indigo-600 font-bold">{currentQuestionIndex + 1}</span> / {sortedQuestions.length}</p>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border bg-indigo-50 border-indigo-100 text-[9px] font-black text-indigo-700 uppercase tracking-widest"><Timer size={12}/> {timeRemainingStr}</div>
              </div>
            </div>
            <div className="w-full lg:w-auto overflow-x-auto no-scrollbar pb-1">
              <div className="flex gap-2 min-w-max px-1">
                {sortedQuestions.map((q, idx) => {
                  const ans = answers[q.id];
                  const isAns = ans !== undefined && (Array.isArray(ans) ? ans.length > 0 : true);
                  const isActive = idx === currentQuestionIndex;

                  return (
                    <button 
                      key={idx} 
                      onClick={() => { setCurrentQuestionIndex(idx); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                      className={`w-8 h-8 rounded-lg text-[10px] font-black border-2 transition-all flex items-center justify-center shrink-0 ${
                        isActive 
                          ? 'border-indigo-600 bg-white text-indigo-600 scale-110 shadow-lg ring-4 ring-indigo-500/10' 
                          : isAns 
                            ? 'bg-emerald-600 text-white border-emerald-600' 
                            : 'bg-slate-100 text-slate-400 border-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 mt-4">
          <div className="bg-white px-4 md:px-10 py-6 lg:py-8 rounded-[1.5rem] lg:rounded-[2rem] shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 lg:w-9 lg:h-9 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-black text-xs lg:text-sm shadow-md">{currentQuestionIndex + 1}</div>
              <div className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[9px] font-black uppercase border border-indigo-100 tracking-widest">Materi Soal</div>
            </div>
            
            <div className="space-y-6">
              {currentQuestion.imageUrl && currentQuestion.imagePosition === 'above' && (
                <div className="flex justify-center bg-slate-50 p-4 rounded-xl border border-slate-100 overflow-hidden">
                  <img src={currentQuestion.imageUrl} alt="Stimulus" className="max-h-[300px] lg:max-h-[400px] w-full object-contain rounded-lg" />
                </div>
              )}

              {stimBody ? (
                <div className="bg-slate-50/50 border border-slate-200 rounded-2xl lg:rounded-[2rem] p-5 lg:p-12 shadow-inner">
                  {stimTitle && <h4 className="text-center font-black text-lg md:text-2xl text-slate-800 uppercase mb-6 leading-tight border-b-2 border-indigo-100 pb-4">{stimTitle}</h4>}
                  <div className="text-slate-700 leading-relaxed text-sm md:text-lg text-justify whitespace-pre-wrap font-medium">
                    {stimBody}
                  </div>
                </div>
              ) : !currentQuestion.imageUrl ? (
                <div className="py-12 lg:py-20 text-center border-2 border-dashed border-slate-100 rounded-2xl">
                  <p className="text-slate-400 font-bold italic text-xs">Pertanyaan tanpa teks stimulus.</p>
                </div>
              ) : null}

              {currentQuestion.imageUrl && currentQuestion.imagePosition === 'below' && (
                <div className="flex justify-center bg-slate-50 p-4 rounded-xl border border-slate-100 overflow-hidden">
                  <img src={currentQuestion.imageUrl} alt="Stimulus" className="max-h-[300px] lg:max-h-[400px] w-full object-contain rounded-lg" />
                </div>
              )}
            </div>
          </div>

          <div className="bg-white px-4 md:px-10 py-6 lg:py-10 rounded-[1.5rem] lg:rounded-[2rem] shadow-sm border border-slate-200 flex flex-col">
            <div className="mb-6 lg:mb-10 pb-6 border-b border-slate-50">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] block mb-2">PERTANYAAN:</span>
              <p className="text-lg md:text-2xl font-black text-slate-800 leading-snug">{currentQuestion.text}</p>
            </div>

            <div className="w-full">
              {isBinary ? (
                <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm w-full">
                  <div className="hidden md:flex bg-indigo-600 p-4 justify-between text-[11px] font-black text-white uppercase tracking-widest px-10">
                    <span className="flex-1">PERNYATAAN</span>
                    <div className="flex gap-20 pr-16">
                      <span className="w-24 text-center">{getBinaryLabels(currentQuestion.type).h1}</span>
                      <span className="w-24 text-center">{getBinaryLabels(currentQuestion.type).h2}</span>
                    </div>
                  </div>
                  
                  <div className="divide-y divide-slate-50">
                    {currentQuestion.options.map((opt, idx) => {
                      const currentAnswers = (answers[currentQuestion.id] as number[]) || [];
                      const labels = getBinaryLabels(currentQuestion.type);
                      
                      return (
                        <div key={idx} className="p-4 lg:p-6 flex flex-col md:flex-row md:items-center gap-4 hover:bg-slate-50 transition-all">
                          <div className="flex-1">
                            <p className="font-bold text-slate-700 text-sm md:text-lg">
                              <span className="md:hidden text-[9px] text-indigo-500 font-black block mb-1 uppercase">{idx + 1}. PERNYATAAN</span>
                              {opt}
                            </p>
                          </div>
                          
                          <div className="flex gap-3 md:gap-20">
                            <button 
                              onClick={() => handleSelectOption(currentQuestion.id, currentQuestion.type, 0, idx)}
                              className={`flex-1 md:w-24 h-12 md:h-14 rounded-xl md:rounded-full border-2 flex items-center justify-center gap-2 transition-all font-black text-[10px] md:text-sm uppercase ${
                                currentAnswers[idx] === 0 
                                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-lg' 
                                  : 'border-slate-100 text-slate-400 bg-slate-50'
                              }`}
                            >
                              {labels.h1}
                              {currentAnswers[idx] === 0 && <Check size={14} />}
                            </button>
                            
                            <button 
                              onClick={() => handleSelectOption(currentQuestion.id, currentQuestion.type, 1, idx)}
                              className={`flex-1 md:w-24 h-12 md:h-14 rounded-xl md:rounded-full border-2 flex items-center justify-center gap-2 transition-all font-black text-[10px] md:text-sm uppercase ${
                                currentAnswers[idx] === 1 
                                  ? 'border-rose-500 bg-rose-500 text-white shadow-lg' 
                                  : 'border-slate-100 text-slate-400 bg-slate-50'
                              }`}
                            >
                              {labels.h2}
                              {currentAnswers[idx] === 1 && <X size={14} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
                  {currentQuestion.options.map((option, idx) => {
                    const u = answers[currentQuestion.id];
                    const isSelected = Array.isArray(u) ? u.includes(idx) : u === idx;
                    return (
                      <button key={idx} onClick={() => handleSelectOption(currentQuestion.id, currentQuestion.type, idx)} className={`w-full text-left p-4 lg:p-6 rounded-xl lg:rounded-2xl border-2 transition-all flex items-start gap-4 ${isSelected ? 'border-indigo-600 bg-indigo-50/40 shadow-md' : 'border-slate-100 bg-white'}`}>
                        <div className={`w-9 h-9 lg:w-11 lg:h-11 rounded-lg lg:rounded-xl flex items-center justify-center shrink-0 font-black text-base lg:text-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{String.fromCharCode(65 + idx)}</div>
                        <span className={`text-base lg:text-xl pt-1 flex-1 leading-tight ${isSelected ? 'text-indigo-900 font-black' : 'text-slate-700 font-medium'}`}>{option}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-slate-100 flex justify-between items-center bg-white gap-3">
              <button 
                disabled={currentQuestionIndex === 0} 
                onClick={() => { setCurrentQuestionIndex(prev => prev - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                className="flex-1 lg:flex-none px-6 lg:px-10 py-4 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs border-2 border-slate-200 text-slate-500 uppercase tracking-widest disabled:opacity-30 transition-all"
              >
                Kembali
              </button>
              {currentQuestionIndex === sortedQuestions.length - 1 ? (
                <button 
                  onClick={() => setShowFinishModal(true)} 
                  className="flex-[2] lg:flex-none px-6 lg:px-14 py-4 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs bg-emerald-600 text-white uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-2"
                >
                  <ClipboardCheck size={18} className="hidden sm:block" /> Selesai
                </button>
              ) : (
                <button 
                  onClick={() => { setCurrentQuestionIndex(prev => prev + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                  className="flex-[2] lg:flex-none px-6 lg:px-14 py-4 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs bg-indigo-600 text-white uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                >
                  Lanjut <Check size={18} className="hidden sm:block" />
                </button>
              )}
            </div>
          </div>
        </div>

        {showFinishModal && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center z-[200] p-4">
            <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl p-8 lg:p-10 space-y-6 lg:space-y-8 animate-in zoom-in duration-200">
              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4"><ClipboardCheck size={32} /></div>
                <h3 className="text-xl lg:text-2xl font-black text-slate-800 uppercase tracking-tight">Kirim Jawaban?</h3>
                <p className="text-slate-500 text-sm lg:text-base mt-2">Pastikan semua nomor telah terisi dengan benar sebelum mengakhiri sesi.</p>
              </div>
              <div className="flex flex-col gap-3">
                <button onClick={handleFinishTest} className="w-full py-4 bg-emerald-600 text-white font-black rounded-xl shadow-lg uppercase text-[10px] lg:text-xs tracking-widest">YA, SELESAIKAN UJIAN</button>
                <button onClick={() => setShowFinishModal(false)} className="w-full py-4 border-2 border-slate-100 text-slate-400 font-black rounded-xl uppercase text-[10px] lg:text-xs tracking-widest">KEMBALI KE SOAL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 lg:space-y-8 py-4 lg:py-6 px-3 md:px-0">
      <div className="bg-indigo-600 p-6 lg:p-12 rounded-[2rem] lg:rounded-[3rem] text-white relative shadow-2xl overflow-hidden">
        <h2 className="text-2xl lg:text-5xl font-black tracking-tighter leading-tight relative z-10">Halo, {student.name.split(' ')[0]}!</h2>
        <p className="text-indigo-100 text-sm lg:text-xl max-w-xl leading-relaxed mt-2 lg:mt-4 relative z-10 font-medium">Lembaga: {schoolName}</p>
        <div className="absolute top-0 right-0 p-10 opacity-10 -rotate-12 translate-x-1/4 -translate-y-1/4"><BookOpen size={250} /></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-lg lg:text-2xl font-black text-slate-800 flex items-center gap-3 uppercase tracking-tight"><Clock size={24} className="text-indigo-600" /> Daftar Ujian Tersedia</h3>
          <div className="space-y-4">
            {studentSessions.map((session) => {
              const status = getSessionStatus(session);
              const progress = allProgress[session.id];
              const isFinished = progress?.status === 'FINISHED';
              const isWorking = progress?.status === 'WORKING';

              return (
                <div key={session.id} className="bg-white p-5 lg:p-10 rounded-[1.5rem] lg:rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 group hover:border-indigo-100 transition-all">
                  <div className="text-center md:text-left flex-1">
                    <div className="flex flex-col sm:flex-row items-center gap-3 mb-2 justify-center md:justify-start">
                      <h4 className="font-black text-lg lg:text-3xl text-slate-800 tracking-tighter transition-colors">{session.subject}</h4>
                      <div className="flex gap-1.5">
                        {isFinished && <span className="bg-emerald-100 text-emerald-700 text-[8px] font-black px-2 py-0.5 rounded-lg border border-emerald-200 uppercase tracking-widest">Selesai</span>}
                        {isWorking && <span className="bg-amber-100 text-amber-700 text-[8px] font-black px-2 py-0.5 rounded-lg border border-amber-100 uppercase animate-pulse tracking-widest">Berjalan</span>}
                      </div>
                    </div>
                    <p className="text-slate-400 font-bold text-xs lg:text-lg">{session.date} • {session.time} WIB</p>
                  </div>
                  
                  <button 
                    onClick={() => startTest(session)} 
                    disabled={status !== 'ACTIVE' && !isFinished} 
                    className={`w-full md:w-auto px-10 py-4 lg:py-6 font-black rounded-xl lg:rounded-3xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 text-[10px] lg:text-xs tracking-widest ${
                      isFinished 
                        ? 'bg-slate-50 text-slate-300 border border-slate-100 shadow-none cursor-default' 
                        : status === 'ACTIVE' 
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
                          : 'bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-100 shadow-none'
                    }`}
                  >
                    {isFinished ? (
                      <><CheckCircle2 size={16} /> SUDAH DIKERJAKAN</>
                    ) : isWorking ? (
                      <><Play size={16} /> LANJUTKAN</>
                    ) : status === 'UPCOMING' ? (
                      'BELUM DIMULAI'
                    ) : status === 'ENDED' ? (
                      'TELAH BERAKHIR'
                    ) : (
                      <><Play size={16} /> MULAI SEKARANG</>
                    )}
                  </button>
                </div>
              );
            })}
            {studentSessions.length === 0 && (
              <div className="bg-white p-12 lg:p-20 rounded-2xl lg:rounded-[3rem] border-2 border-dashed border-slate-100 text-center text-slate-300">
                <AlertCircle className="mx-auto mb-4 opacity-20" size={48} />
                <p className="font-black text-sm uppercase tracking-tighter">Tidak ada jadwal aktif saat ini.</p>
              </div>
            )}
          </div>
        </div>
        
        <div className="space-y-6">
          <div className="bg-white p-6 lg:p-10 rounded-2xl lg:rounded-[3rem] border border-slate-100 shadow-sm">
             <h4 className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-6 border-b border-indigo-50 pb-3 flex items-center gap-2"><ShieldAlert size={14} className="text-indigo-600" /> Panduan</h4>
             <ul className="space-y-4">
                <li className="flex gap-3 text-xs font-bold text-slate-500 leading-snug">
                   <div className="w-5 h-5 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-black text-[9px]">1</div>
                   Gunakan browser terbaru (Chrome disarankan).
                </li>
                <li className="flex gap-3 text-xs font-bold text-slate-500 leading-snug">
                   <div className="w-5 h-5 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-black text-[9px]">2</div>
                   Sistem menyimpan jawaban secara real-time.
                </li>
                <li className="flex gap-3 text-xs font-bold text-slate-500 leading-snug">
                   <div className="w-5 h-5 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-black text-[9px]">3</div>
                   Hanya tekan tombol "Selesai" jika sudah yakin.
                </li>
             </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentView;
