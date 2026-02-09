
import React, { useState, useEffect } from 'react';
import { 
  Plus, BookOpen, ChevronRight, FileText, Trash2, Edit3, X, 
  Image as ImageIcon, Sparkles, Loader2, Database, Layout, 
  AlignLeft, ChevronLeft, Save, Target, BookMarked, Tags, FileType,
  Wand2, BrainCircuit, Link as LinkIcon, FileSearch, Info, Copy,
  ClipboardList, Printer, AlertTriangle, Lock, Timer, CalendarClock,
  PackageCheck
} from 'lucide-react';
import { QuestionPackage, Subject, Question, QuestionType, KisiKisi, AppSettings, TestSession, UserRole } from '../types';
import { GoogleGenAI, Type } from "@google/genai";

interface QuestionBankProps {
  packages: QuestionPackage[];
  masterPackages: QuestionPackage[];
  sessions: TestSession[];
  settings: AppSettings;
  role: UserRole;
  onAddPackage: (pkg: QuestionPackage) => Promise<void>;
  onDeletePackage: (id: string) => Promise<void>;
  onAddQuestion: (packageId: string, question: Question) => Promise<void>;
  onUpdateQuestion: (packageId: string, question: Question) => Promise<void>;
  onDeleteQuestion: (packageId: string, questionId: string) => Promise<void>;
}

const QuestionBank: React.FC<QuestionBankProps> = ({ 
  packages, 
  masterPackages,
  sessions,
  settings,
  role,
  onAddPackage, 
  onDeletePackage, 
  onAddQuestion, 
  onUpdateQuestion,
  onDeleteQuestion 
}) => {
  const [activeSource, setActiveSource] = useState<'LOCAL' | 'MASTER'>(role === 'SUPER_ADMIN' || role === 'MONITOR' ? 'MASTER' : 'LOCAL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState<string | null>(null);

  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isGeneratingStimulusAI, setIsGeneratingStimulusAI] = useState(false);
  const [isGeneratingQuestionAI, setIsGeneratingQuestionAI] = useState(false);
  const [viewingKisiKisi, setViewingKisiKisi] = useState<KisiKisi | null>(null);
  const [isViewingFullKisiKisi, setIsViewingFullKisiKisi] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());

  const [deletePackageId, setDeletePackageId] = useState<string | null>(null);
  const [deleteQuestionId, setDeleteQuestionId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (role === 'SUPER_ADMIN' || role === 'MONITOR') setActiveSource('MASTER');
  }, [role]);

  const [packageForm, setPackageForm] = useState({
    name: '',
    subject: Subject.BAHASA_INDONESIA
  });

  const [questionForm, setQuestionForm] = useState<Partial<Question>>({
    text: '',
    type: QuestionType.MCSA,
    options: ['', '', '', '', ''],
    correctAnswer: 0,
    stimulus: '',
    imagePosition: 'above',
    kisiKisi: {
      kompetensi: '',
      subKompetensi: '',
      jenisTeks: 'Teks Deskripsi',
      indikatorSoal: '',
      bentukSoal: QuestionType.MCSA,
      jenisSoal: 'TUNGGAL',
      nomorSoal: 1,
      elemen: '',
      subElemen: '',
      levelKognitif: 'L1',
      konteks: 'Saintifik'
    }
  });

  const displayPackages = activeSource === 'LOCAL' ? packages : masterPackages;
  const activePackage = [...packages, ...masterPackages].find(p => p.id === editingPackageId);
  const isMath = activePackage?.subject === Subject.MATEMATIKA;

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

  const getLockInfo = (pkg: QuestionPackage) => {
    if (role === 'SUPER_ADMIN' || role === 'MONITOR') return { locked: false, message: 'Akses Pusat Terbuka', type: 'OPEN' };
    
    const isFromMaster = pkg.isMaster || !!pkg.originalId;
    const session = sessions.find(s => s.packageId === pkg.id);
    
    if (!session) {
      return { 
        locked: true, 
        message: isFromMaster ? 'Siap Dijadwalkan' : 'Belum Dijadwalkan', 
        type: 'READY' 
      };
    }

    const startTime = getSafeDateTime(session.date, session.time);
    const isLocked = currentTime < startTime;
    
    if (isLocked) {
      const dateLabel = new Date(startTime).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      return { locked: true, message: `Buka: ${dateLabel}, ${session.time} WIB`, type: 'LOCKED' };
    }

    return { locked: false, message: 'Segel Terbuka', type: 'OPEN' };
  };

  const isBinaryType = (type: QuestionType) => 
    [QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH].includes(type);

  const getBinaryLabels = (type: QuestionType) => {
    switch (type) {
      case QuestionType.TRUE_FALSE: return { h1: "BENAR", h2: "SALAH" };
      case QuestionType.AGREE_DISAGREE: return { h1: "SETUJU", h2: "TS" };
      case QuestionType.YES_NO: return { h1: "YA", h2: "TIDAK" };
      case QuestionType.MATCH_UNMATCH: return { h1: "SESUAI", h2: "TIDAK SESUAI" };
      default: return { h1: "B", h2: "S" };
    }
  };

  const formatCorrectAnswer = (q: Question) => {
    if (q.type === QuestionType.MCSA) {
      return String.fromCharCode(65 + (q.correctAnswer as number));
    }
    if (q.type === QuestionType.MCMA) {
      const answers = (q.correctAnswer as number[]) || [];
      return answers.map(idx => String.fromCharCode(65 + idx)).join(', ');
    }
    if (isBinaryType(q.type)) {
      const labels = getBinaryLabels(q.type);
      const answers = (q.correctAnswer as number[]) || [];
      return answers.map((val, i) => `${i + 1}:${val === 0 ? labels.h1 : labels.h2}`).join('|');
    }
    return '-';
  };

  const getCleanedStimulus = (text?: string) => {
    if (!text) return { title: '', body: '' };
    let cleaned = text.replace(/\[JUDUL\]/gi, '').replace(/\[ISI BACAAN\]/gi, '').trim();
    const lines = cleaned.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return { title: '', body: '' };
    return { title: lines[0], body: lines.slice(1).join('\n') };
  };

  const handlePrint = () => {
    if (!activePackage) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Pastikan pop-up diizinkan untuk mencetak dokumen.");
      return;
    }

    const rows = [...activePackage.questions]
      .sort((a, b) => (a.kisiKisi?.nomorSoal || 0) - (b.kisiKisi?.nomorSoal || 0))
      .map((q, idx) => {
        const { title, body } = getCleanedStimulus(q.stimulus);
        const binary = isBinaryType(q.type);
        const labels = binary ? getBinaryLabels(q.type) : null;
        const answers = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
        
        if (isMath) {
          return `
          <tr>
            <td>${q.kisiKisi?.elemen || '-'}</td>
            <td>${q.kisiKisi?.subElemen || '-'}</td>
            <td>${q.kisiKisi?.kompetensi || '-'}</td>
            <td style="text-align: center;">${q.kisiKisi?.levelKognitif || '-'}</td>
            <td>${q.kisiKisi?.konteks || '-'}</td>
            <td>${q.kisiKisi?.indikatorSoal || '-'}</td>
            <td>${q.kisiKisi?.bentukSoal || q.type || '-'}</td>
            <td style="text-align: center;">${q.kisiKisi?.nomorSoal || idx + 1}</td>
            <td style="padding: 0;">
              <div style="padding: 8px;">
                ${q.imageUrl && q.imagePosition === 'above' ? `<div style="margin-bottom: 8px; text-align: center;"><img src="${q.imageUrl}" style="max-height: 150px; max-width: 100%;"></div>` : ''}
                ${title ? `<div style="font-weight: bold; text-align: center; margin-bottom: 4px;">${title}</div>` : ''}
                ${body ? `<div style="font-size: 8pt; margin-bottom: 8px;">${body}</div>` : ''}
                ${q.imageUrl && q.imagePosition === 'below' ? `<div style="margin-top: 8px; text-align: center;"><img src="${q.imageUrl}" style="max-height: 150px; max-width: 100%;"></div>` : ''}
                <div style="font-weight: bold; margin-bottom: 8px;">${q.text}</div>
                ${binary && labels ? '' : `<div style="padding-left: 10px;">${q.options.map((opt, i) => `<div>${String.fromCharCode(65+i)}. ${opt}</div>`).join('')}</div>`}
              </div>
              ${binary && labels ? `
                <table style="width: 100%; border-collapse: collapse; border:none;">
                  <tr style="background:#eee;"><th style="border:1px solid #000; font-size:7pt;">Pernyataan</th><th style="border:1px solid #000; width:30px;">${labels.h1}</th><th style="border:1px solid #000; width:30px;">${labels.h2}</th></tr>
                  ${q.options.map((opt, i) => `<tr><td style="border:1px solid #000; font-size:7pt; padding:2px 4px;">${i+1}. ${opt}</td><td style="border:1px solid #000; text-align:center;">${answers[i] === 0 ? '•' : ''}</td><td style="border:1px solid #000; text-align:center;">${answers[i] === 1 ? '•' : ''}</td></tr>`).join('')}
                </table>
              ` : ''}
            </td>
            <td style="text-align: center; font-weight: bold;">${formatCorrectAnswer(q)}</td>
          </tr>
          `;
        }

        return `
        <tr>
          <td style="text-align: center;">${q.kisiKisi?.nomorSoal || idx + 1}</td>
          <td>${q.kisiKisi?.kompetensi || '-'}</td>
          <td>${q.kisiKisi?.subKompetensi || '-'}</td>
          <td>${q.kisiKisi?.indikatorSoal || '-'}</td>
          <td>${q.kisiKisi?.jenisTeks || '-'}</td>
          <td>${q.kisiKisi?.bentukSoal || q.type || '-'}</td>
          <td>${q.kisiKisi?.jenisSoal || 'TUNGGAL'}</td>
          <td style="padding: 0;">
            <div style="padding: 8px;">
              ${q.imageUrl && q.imagePosition === 'above' ? `<div style="margin-bottom: 12px; text-align: center;"><img src="${q.imageUrl}" style="max-height: 180px; max-width: 100%; border: 1px solid #eee; padding: 4px; border-radius: 4px;"></div>` : ''}
              ${title ? `<div style="margin-bottom: 12px; padding: 10px; background-color: #f8fafc; border: 1px solid #000; border-radius: 4px;"><div style="font-weight: 900; text-align: center; text-transform: uppercase; font-size: 11pt; margin-bottom: 8px; line-height: 1.2;">${title}</div><div style="font-size: 8.5pt; text-align: justify; line-height: 1.4; color: #000;">${body}</div></div>` : ''}
              ${q.imageUrl && q.imagePosition === 'below' ? `<div style="margin-bottom: 12px; text-align: center;"><img src="${q.imageUrl}" style="max-height: 180px; max-width: 100%; border: 1px solid #eee; padding: 4px; border-radius: 4px;"></div>` : ''}
              <div style="font-weight: 800; font-size: 9pt; margin-bottom: 10px; color: #000;">${q.text}</div>
            </div>
            ${binary && labels ? `
              <table style="width: 100%; border-collapse: collapse; border-left: none; border-right: none; border-bottom: none; table-layout: auto;">
                <thead><tr style="background-color: #fff;"><th style="border: 1px solid #000; border-left: none; padding: 5px; text-align: center; font-size: 8pt; text-transform: uppercase;" width="75%">PERNYATAAN</th><th style="border: 1px solid #000; padding: 5px; text-align: center; width: 45px;">${labels.h1}</th><th style="border: 1px solid #000; border-right: none; padding: 5px; text-align: center; width: 45px;">${labels.h2}</th></tr></thead>
                <tbody>${q.options.map((opt, i) => `<tr><td style="border: 1px solid #000; border-left: none; padding: 6px; font-size: 8pt;">${i + 1}. ${opt}</td><td style="border: 1px solid #000; padding: 6px; text-align: center; font-size: 14pt; line-height: 0;">${answers[i] === 0 ? '•' : ''}</td><td style="border: 1px solid #000; border-right: none; padding: 6px; text-align: center; font-size: 14pt; line-height: 0;">${answers[i] === 1 ? '•' : ''}</td></tr>`).join('')}</tbody>
              </table>
            ` : `<div style="padding: 0 8px 8px 8px;">${q.options.map((opt, i) => `<div style="margin-bottom: 4px; font-size: 8.5pt;"><span style="font-weight: bold;">${String.fromCharCode(65 + i)}.</span> ${opt}</div>`).join('')}</div>`}
          </td>
          <td style="text-align: center; font-weight: bold; background-color: #f9f9f9; vertical-align: middle;">${formatCorrectAnswer(q)}</td>
        </tr>
      `}).join('');

    const headers = isMath 
      ? `<tr><th>Elemen</th><th>Sub-elemen</th><th>Kompetensi</th><th>Lvl Kognitif</th><th>Konteks</th><th>Indikator</th><th>Tipe Soal</th><th>No</th><th>STIMULUS, BUTIR SOAL & OPSI</th><th>Kunci</th></tr>`
      : `<tr><th class="no-col">No</th><th style="width: 100px;">Kompetensi</th><th style="width: 110px;">Sub Kompetensi</th><th style="width: 140px;">Indikator</th><th class="meta-col">Jenis Teks</th><th class="meta-col">Bentuk Soal</th><th class="meta-col">Jenis Soal</th><th style="width: 500px;">Stimulus, Butir Soal & Opsi Jawaban</th><th class="kunci-col">Kunci</th></tr>`;

    printWindow.document.write(`
      <html>
        <head>
          <title>Kisi-Kisi - ${activePackage.name}</title>
          <style>
            @page { size: landscape; margin: 1cm; }
            body { font-family: 'Times New Roman', Times, serif; font-size: 8.5pt; margin: 0; padding: 20px; line-height: 1.3; color: #000; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            h1 { text-align: center; font-size: 14pt; margin: 0; text-transform: uppercase; font-weight: bold; }
            h2 { text-align: center; font-size: 11pt; margin: 5px 0; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; table-layout: fixed; }
            th, td { border: 1px solid #000; padding: 6px; text-align: left; vertical-align: top; word-wrap: break-word; }
            th { background-color: #f2f2f2; font-weight: bold; text-transform: uppercase; font-size: 8pt; text-align: center; }
            .no-col { width: 25px; } .kunci-col { width: 60px; } .meta-col { width: 85px; }
          </style>
        </head>
        <body>
          <div class="header"><h1>MATRIKS KISI-KISI PAKET SOAL</h1><h2>${settings.schoolName} - ${activePackage.name}</h2><div style="font-size: 10pt; font-weight: bold;">Mata Pelajaran: ${activePackage.subject} | Tahun Pelajaran: ${settings.academicYear}</div></div>
          <table><thead>${headers}</thead><tbody>${rows}</tbody></table>
          <div style="margin-top: 20px; font-size: 7pt; text-align: right;">Dicetak otomatis oleh System Assessment Hub pada ${new Date().toLocaleString('id-ID')}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 1000);
  };

  const handleCopyPreviousStimulus = () => {
    if (!activePackage) return;
    const currentNo = questionForm.kisiKisi?.nomorSoal || 1;
    const prevNo = currentNo - 1;
    if (prevNo < 1) {
      alert("Tidak ada nomor sebelumnya.");
      return;
    }
    const prevQuestion = activePackage.questions.find(q => q.kisiKisi?.nomorSoal === prevNo);
    if (prevQuestion) {
      setQuestionForm(prev => ({
        ...prev,
        stimulus: prevQuestion.stimulus || '',
        imageUrl: prevQuestion.imageUrl || '',
        imagePosition: prevQuestion.imagePosition || 'above'
      }));
    } else {
      alert(`Butir soal nomor ${prevNo} tidak ditemukan dalam paket ini.`);
    }
  };

  const handleGenerateAIIndicator = async () => {
    const { kompetensi, subKompetensi, jenisTeks } = questionForm.kisiKisi || {};
    if (!kompetensi) {
      alert("Harap isi Kompetensi terlebih dahulu agar AI dapat bekerja.");
      return;
    }
    setIsGeneratingAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Sebagai pakar kurikulum ${activePackage?.subject} untuk Sekolah Dasar (SD), buatkan SATU kalimat "Indikator Soal" yang spesifik, operasional, dan terukur untuk level KELAS 6 SD berdasarkan data berikut:
      Kompetensi: ${kompetensi}
      ${activePackage?.subject === Subject.BAHASA_INDONESIA ? `Jenis Teks: ${jenisTeks}` : `Elemen: ${questionForm.kisiKisi?.elemen}`}
      Gunakan format standar penulisan indikator yang tepat. Berikan HANYA teks indikatornya saja tanpa penjelasan.`;
      const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: prompt });
      const result = response.text?.trim();
      if (result) {
        setQuestionForm(prev => ({ ...prev, kisiKisi: { ...prev.kisiKisi!, indikatorSoal: result } }));
      }
    } catch (error) {
      console.error("AI Generation Error:", error);
      alert("Gagal menghubungi asisten AI.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleGenerateStimulusAI = async () => {
    const { jenisTeks } = questionForm.kisiKisi || {};
    setIsGeneratingStimulusAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = isMath 
        ? `Buatkan sebuah stimulus cerita matematika pendek untuk level kelas 6 SD. Sertakan data angka yang logis. Berikan output dalam format [JUDUL]\n[ISI]`
        : `Buatkan sebuah teks bacaan lengkap dengan Judul untuk anak kelas 6 SD. Jenis Teks: ${jenisTeks}. Panjang Teks: 150-200 kata. Format: [JUDUL]\n[Isi Bacaan]`;
      const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: prompt });
      const result = response.text?.trim();
      if (result) {
        setQuestionForm(prev => ({ ...prev, stimulus: result }));
      }
    } catch (error) {
      console.error("AI Stimulus Generation Error:", error);
      alert("Gagal membuat bacaan otomatis.");
    } finally {
      setIsGeneratingStimulusAI(false);
    }
  };

  const handleGenerateQuestionAI = async () => {
    const { stimulus, kisiKisi } = questionForm;
    if (!stimulus || !kisiKisi?.indikatorSoal) {
      alert("Harap isi Stimulus dan Indikator Soal terlebih dahulu.");
      return;
    }

    const isMCMA = kisiKisi.bentukSoal === QuestionType.MCMA;
    const formsRequiringThreeOptions = [QuestionType.TRUE_FALSE, QuestionType.AGREE_DISAGREE, QuestionType.YES_NO, QuestionType.MATCH_UNMATCH];
    const isPGKCategory = formsRequiringThreeOptions.includes(kisiKisi.bentukSoal as QuestionType);

    setIsGeneratingQuestionAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      let specialInstructions = "";
      if (isMCMA) {
        specialInstructions = `1. Opsi Jawaban (options) HARUS berjumlah 5 item. 2. Kunci Jawaban (correctAnswer) HARUS terdiri atas TEPAT 2 (DUA) indeks pilihan yang benar.`;
      } else if (isPGKCategory) {
        specialInstructions = `1. Opsi Jawaban (Pernyataan) HARUS berjumlah 3 item. 2. Kunci Jawaban (correctAnswer) HARUS terdiri atas TEPAT 2 pernyataan yang BENAR/YA/SETUJU/SESUAI (indeks 0) dan 1 pernyataan yang SALAH/TIDAK (indeks 1).`;
      }

      const prompt = `Buatkan sebuah soal ${activePackage?.subject} level kelas 6 SD berdasarkan data berikut: Stimulus: ${stimulus} Indikator Soal: ${kisiKisi.indikatorSoal} Bentuk Soal: ${kisiKisi.bentukSoal} ${specialInstructions}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questionText: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.ARRAY, items: { type: Type.INTEGER } }
            },
            required: ["questionText", "options", "correctAnswer"]
          }
        }
      });

      const data = JSON.parse(response.text);
      let finalCorrectAnswer: number | number[] = 0;
      if (kisiKisi.bentukSoal === QuestionType.MCSA) finalCorrectAnswer = data.correctAnswer[0] || 0;
      else finalCorrectAnswer = data.correctAnswer;

      setQuestionForm(prev => ({ ...prev, text: data.questionText, options: data.options, correctAnswer: finalCorrectAnswer }));
    } catch (error) {
      console.error("AI Question Generation Error:", error);
      alert("Gagal membuat pertanyaan otomatis.");
    } finally {
      setIsGeneratingQuestionAI(false);
    }
  };

  const handleImport = async (pkg: QuestionPackage) => {
    setIsImporting(pkg.id);
    try {
      const newPkg: QuestionPackage = {
        ...pkg,
        id: `import_${pkg.id}_${Date.now()}`,
        name: `[Pusat] ${pkg.name}`,
        isMaster: false,
        originalId: pkg.id
      };
      await onAddPackage(newPkg);
      setActiveSource('LOCAL');
      alert('Paket soal berhasil di-import!');
    } catch (err) {
      alert('Gagal meng-import soal.');
    } finally {
      setIsImporting(null);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const newPkg: QuestionPackage = {
      id: Date.now().toString(),
      name: packageForm.name,
      subject: packageForm.subject,
      questions: [],
      isMaster: activeSource === 'MASTER'
    };
    await onAddPackage(newPkg);
    setPackageForm({ name: '', subject: Subject.BAHASA_INDONESIA });
    setIsModalOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setQuestionForm(prev => ({ ...prev, imageUrl: reader.result as string })); };
      reader.readAsDataURL(file);
    }
  };

  const handleTypeChange = (newType: QuestionType) => {
    setQuestionForm(prev => ({
      ...prev,
      type: newType,
      kisiKisi: { ...prev.kisiKisi!, bentukSoal: newType },
      options: (newType === QuestionType.MCSA || newType === QuestionType.MCMA) ? ['', '', '', '', ''] : ['', '', ''],
      correctAnswer: (newType === QuestionType.MCMA || isBinaryType(newType)) ? [] : 0
    }));
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPackageId) return;
    try {
      if (!questionForm.text) { alert("Harap isi teks pertanyaan."); return; }
      const questionData: Question = {
        id: editingQuestion?.id || Date.now().toString(),
        text: questionForm.text || '',
        type: (questionForm.type as QuestionType) || QuestionType.MCSA,
        options: questionForm.options || [],
        correctAnswer: questionForm.correctAnswer ?? 0,
        stimulus: questionForm.stimulus || '',
        imageUrl: questionForm.imageUrl || '',
        imagePosition: questionForm.imagePosition || 'above',
        kisiKisi: {
          kompetensi: questionForm.kisiKisi?.kompetensi || '',
          subKompetensi: questionForm.kisiKisi?.subKompetensi || '',
          jenisTeks: questionForm.kisiKisi?.jenisTeks || 'Teks Deskripsi',
          indikatorSoal: questionForm.kisiKisi?.indikatorSoal || '',
          bentukSoal: questionForm.kisiKisi?.bentukSoal || (questionForm.type as string) || QuestionType.MCSA,
          jenisSoal: questionForm.kisiKisi?.jenisSoal || 'TUNGGAL',
          nomorSoal: questionForm.kisiKisi?.nomorSoal || 1,
          elemen: questionForm.kisiKisi?.elemen || '',
          subElemen: questionForm.kisiKisi?.subElemen || '',
          levelKognitif: questionForm.kisiKisi?.levelKognitif || 'L1',
          konteks: questionForm.kisiKisi?.konteks || 'Saintifik'
        }
      };
      if (editingQuestion) await onUpdateQuestion(editingPackageId, questionData); 
      else await onAddQuestion(editingPackageId, questionData);
      
      setIsAddingQuestion(false);
      setEditingQuestion(null);
      setQuestionForm({
        text: '', type: QuestionType.MCSA, options: ['', '', '', '', ''], correctAnswer: 0, stimulus: '', imagePosition: 'above',
        kisiKisi: { elemen: '', subElemen: '', levelKognitif: 'L1', konteks: 'Saintifik', kompetensi: '', subKompetensi: '', jenisTeks: 'Teks Deskripsi', indikatorSoal: '', bentukSoal: QuestionType.MCSA, jenisSoal: 'TUNGGAL', nomorSoal: (activePackage?.questions.length || 0) + 1 }
      });
      alert("Berhasil menyimpan butir soal.");
    } catch (err) { alert("Terjadi kesalahan."); }
  };

  const startEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setQuestionForm(q);
    setIsAddingQuestion(true);
  };

  const confirmDeletePackage = async () => {
    if (!deletePackageId) return;
    await onDeletePackage(deletePackageId);
    setDeletePackageId(null);
    if (editingPackageId === deletePackageId) setEditingPackageId(null);
  };

  const confirmDeleteQuestion = async () => {
    if (!deleteQuestionId || !editingPackageId) return;
    await onDeleteQuestion(editingPackageId, deleteQuestionId);
    setDeleteQuestionId(null);
  };

  const isAuthorizedToEdit = activePackage && (role === 'SUPER_ADMIN' || (!activePackage.isMaster && !activePackage.originalId && role === 'ADMIN'));

  if (editingPackageId && activePackage) {
    const lockInfo = getLockInfo(activePackage);
    
    if (lockInfo.locked && role !== 'SUPER_ADMIN' && role !== 'MONITOR') {
        return (
            <div className="flex flex-col items-center justify-center py-32 space-y-6 animate-in fade-in duration-500">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center shadow-xl border ${lockInfo.type === 'READY' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                    {lockInfo.type === 'READY' ? <PackageCheck size={48} /> : <Lock size={48} />}
                </div>
                <div className="text-center space-y-2 px-6">
                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{lockInfo.type === 'READY' ? 'Paket Siap Dijadwalkan' : 'Konten Soal Tersegel'}</h3>
                    <p className={`text-slate-500 font-bold max-w-sm mx-auto py-2 rounded-xl border mt-4 flex items-center justify-center gap-2 ${lockInfo.type === 'READY' ? 'bg-indigo-50 border-indigo-100' : 'bg-red-50 border-red-100'}`}><Lock size={16} /> {lockInfo.message}</p>
                </div>
                <button onClick={() => setEditingPackageId(null)} className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all flex items-center gap-2"><ChevronLeft size={16} /> Kembali ke Daftar</button>
            </div>
        );
    }

    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
        <div className="flex flex-col md:flex-row items-center justify-between bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button onClick={() => setEditingPackageId(null)} className="p-3 hover:bg-slate-100 rounded-2xl text-slate-400 transition-all"><ChevronLeft size={24} /></button>
            <div>
              <div className="flex items-center gap-2"><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{activePackage.name}</h3>{(role === 'SUPER_ADMIN' || role === 'MONITOR') && <span className="bg-amber-100 text-amber-700 text-[8px] font-black px-2 py-0.5 rounded border border-amber-200 uppercase">Akses Pusat Terbuka</span>}</div>
              <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{activePackage.subject} • {activePackage.questions.length} Butir Soal</p>
            </div>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <button onClick={() => setIsViewingFullKisiKisi(true)} className="flex-1 md:flex-none bg-sky-50 hover:bg-sky-100 text-sky-600 px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-sky-100"><ClipboardList size={16} /> Kisi-Kisi</button>
            {isAuthorizedToEdit && (
              <button onClick={() => { 
                setEditingQuestion(null); 
                setQuestionForm({ 
                  text: '', type: QuestionType.MCSA, options: ['', '', '', '', ''], correctAnswer: 0,
                  kisiKisi: { elemen: '', subElemen: '', levelKognitif: 'L1', konteks: 'Saintifik', kompetensi: '', subKompetensi: '', jenisTeks: 'Teks Deskripsi', indikatorSoal: '', bentukSoal: QuestionType.MCSA, jenisSoal: 'TUNGGAL', nomorSoal: activePackage.questions.length + 1 }
                }); 
                setIsAddingQuestion(true); 
              }}
              className="flex-1 md:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2"
              ><Plus size={16} /> Tambah Butir Soal</button>
            )}
          </div>
        </div>

        {isAddingQuestion ? (
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
               <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">{editingQuestion ? 'Edit Butir Soal' : 'Buat Soal Baru'}</h4>
               <button onClick={() => setIsAddingQuestion(false)} className="text-slate-400 hover:text-slate-600 p-2 transition-all"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleSaveQuestion} className="p-8 space-y-10">
               <div className="space-y-4">
                  <h5 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-2 mb-4"><Target size={14} /> Matriks Kisi-Kisi Soal ({activePackage.subject})</h5>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-1 space-y-1.5">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">No. Soal</label>
                       <input type="number" className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.nomorSoal} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, nomorSoal: parseInt(e.target.value)}})} />
                    </div>
                    {isMath ? (
                      <>
                        <div className="md:col-span-3 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Elemen</label>
                          <input className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.elemen} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, elemen: e.target.value}})} placeholder="Misal: Bilangan / Aljabar..." />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Sub-elemen</label>
                          <input className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.subElemen} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, subElemen: e.target.value}})} placeholder="Misal: Bilangan Bulat..." />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Kompetensi</label>
                          <input className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.kompetensi} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, kompetensi: e.target.value}})} placeholder="Misal: Menghitung Luas..." />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Level Kognitif</label>
                          <select className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.levelKognitif} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, levelKognitif: e.target.value}})}>
                            <option value="L1">L1 (Pengetahuan & Pemahaman)</option><option value="L2">L2 (Aplikasi)</option><option value="L3">L3 (Penalaran)</option>
                          </select>
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Konteks</label>
                          <select className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.konteks} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, konteks: e.target.value}})}>
                            <option value="Personal">Personal</option><option value="Sosial Budaya">Sosial Budaya</option><option value="Saintifik">Saintifik</option>
                          </select>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="md:col-span-3 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Kompetensi</label>
                          <input className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.kompetensi} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, kompetensi: e.target.value}})} />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Sub Kompetensi</label>
                          <input className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.subKompetensi} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, subKompetensi: e.target.value}})} />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Jenis Teks</label>
                          <input className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.jenisTeks} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, jenisTeks: e.target.value}})} />
                        </div>
                      </>
                    )}
                    <div className="md:col-span-4 space-y-1.5">
                       <div className="flex justify-between items-end mb-1 px-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Indikator Soal</label>
                          <button type="button" disabled={isGeneratingAI} onClick={handleGenerateAIIndicator} className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest disabled:opacity-50 shadow-lg">{isGeneratingAI ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />} Generate (AI)</button>
                       </div>
                       <textarea className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm min-h-[60px]" value={questionForm.kisiKisi?.indikatorSoal} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, indikatorSoal: e.target.value}})} />
                    </div>
                    <div className="md:col-span-2 space-y-1.5">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Bentuk Soal</label>
                       <select className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.bentukSoal} onChange={(e) => handleTypeChange(e.target.value as QuestionType)}>
                         {Object.values(QuestionType).map(type => (<option key={type} value={type}>{type}</option>))}
                       </select>
                    </div>
                    {!isMath && (
                      <div className="md:col-span-2 space-y-1.5">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Jenis Soal</label>
                        <select className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl outline-none font-bold text-sm" value={questionForm.kisiKisi?.jenisSoal} onChange={(e) => setQuestionForm({...questionForm, kisiKisi: {...questionForm.kisiKisi!, jenisSoal: e.target.value}})}>
                          <option value="TUNGGAL">TUNGGAL</option><option value="Grup">Grup</option>
                        </select>
                      </div>
                    )}
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <div className="flex justify-between items-center px-1 mb-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><AlignLeft size={14} /> Stimulus / Materi</label>
                          <div className="flex gap-2">
                             <button type="button" onClick={handleCopyPreviousStimulus} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 text-white rounded-lg text-[8px] font-black uppercase"><Copy size={10} /> Copas No. Prev</button>
                             <button type="button" disabled={isGeneratingStimulusAI} onClick={handleGenerateStimulusAI} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[8px] font-black uppercase disabled:opacity-50"><Wand2 size={10} /> AI Stimulus</button>
                          </div>
                       </div>
                       <textarea className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl min-h-[220px] outline-none font-medium text-sm leading-relaxed" value={questionForm.stimulus} onChange={(e) => setQuestionForm({...questionForm, stimulus: e.target.value})} />
                    </div>

                    <div className="space-y-2">
                       <div className="flex justify-between items-center px-1 mb-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pertanyaan (SOAL)</label>
                          <button type="button" disabled={isGeneratingQuestionAI} onClick={handleGenerateQuestionAI} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[8px] font-black uppercase disabled:opacity-50"><BrainCircuit size={10} /> AI Magic</button>
                       </div>
                       <textarea required className="w-full px-5 py-4 bg-white border border-slate-300 rounded-2xl min-h-[120px] outline-none font-bold text-base" value={questionForm.text} onChange={(e) => setQuestionForm({...questionForm, text: e.target.value})} />
                    </div>

                    <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-200 space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-2"><ImageIcon size={14} /> Gambar Pendukung</label>
                       <div className="flex flex-col md:flex-row items-center gap-3">
                          <input type="text" placeholder="URL Gambar..." className="flex-1 w-full pl-4 pr-4 py-3 bg-white border border-slate-200 rounded-xl outline-none text-[11px]" value={questionForm.imageUrl || ''} onChange={(e) => setQuestionForm({...questionForm, imageUrl: e.target.value})} />
                          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="q-image" />
                          <label htmlFor="q-image" className="cursor-pointer bg-white border border-slate-200 px-6 py-3 rounded-xl text-[10px] font-black uppercase text-slate-600">Upload</label>
                       </div>
                       {questionForm.imageUrl && <div className="mt-4 p-4 bg-white rounded-2xl border border-slate-200 text-center"><img src={questionForm.imageUrl} className="max-h-48 rounded-lg mx-auto" alt="Preview" /><div className="mt-4 flex gap-2"><button type="button" onClick={() => setQuestionForm({...questionForm, imagePosition: 'above'})} className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase border ${questionForm.imagePosition === 'above' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400'}`}>Atas</button><button type="button" onClick={() => setQuestionForm({...questionForm, imagePosition: 'below'})} className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase border ${questionForm.imagePosition === 'below' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400'}`}>Bawah</button></div></div>}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KUNCI JAWABAN & Opsi</label>
                    <div className="space-y-3">
                      {isBinaryType(questionForm.type as QuestionType) ? (
                        <div className="bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-sm">
                          <div className="bg-[#26a69a] p-4 flex justify-between text-[10px] font-black text-white uppercase tracking-widest px-6">
                            <span className="flex-1">PERNYATAAN</span>
                            <div className="flex gap-8 md:gap-16 pr-8">
                              <span>{getBinaryLabels(questionForm.type as QuestionType).h1}</span>
                              <span>{getBinaryLabels(questionForm.type as QuestionType).h2}</span>
                            </div>
                            <span className="w-10"></span>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {questionForm.options?.map((opt, idx) => {
                              const currentKeys = (questionForm.correctAnswer as number[]) || [];
                              return (
                                <div key={idx} className="p-4 px-6 flex items-center gap-4 hover:bg-slate-50">
                                  <input className="flex-1 bg-transparent border-none outline-none font-bold text-slate-700 text-sm" placeholder="Tulis pernyataan..." value={opt} onChange={(e) => { const newOpts = [...(questionForm.options || [])]; newOpts[idx] = e.target.value; setQuestionForm({...questionForm, options: newOpts}); }} />
                                  <div className="flex gap-10 md:gap-16 pr-4">
                                    <button type="button" onClick={() => { const newKeys = [...currentKeys]; newKeys[idx] = 0; setQuestionForm({...questionForm, correctAnswer: newKeys}); }} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${currentKeys[idx] === 0 ? 'border-[#26a69a] bg-[#26a69a]/10' : 'border-slate-200'}`}>{currentKeys[idx] === 0 && <div className="w-4 h-4 rounded-full bg-[#26a69a]"></div>}</button>
                                    <button type="button" onClick={() => { const newKeys = [...currentKeys]; newKeys[idx] = 1; setQuestionForm({...questionForm, correctAnswer: newKeys}); }} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${currentKeys[idx] === 1 ? 'border-red-500 bg-red-50' : 'border-slate-200'}`}>{currentKeys[idx] === 1 && <div className="w-4 h-4 rounded-full bg-red-500"></div>}</button>
                                  </div>
                                  <button type="button" onClick={() => setQuestionForm({...questionForm, options: questionForm.options?.filter((_, i) => i !== idx), correctAnswer: ((questionForm.correctAnswer as number[]) || []).filter((_, i) => i !== idx)})} className="p-2 text-slate-300 hover:text-red-500"><Trash2 size={16} /></button>
                                </div>
                              );
                            })}
                          </div>
                          <button type="button" onClick={() => setQuestionForm({...questionForm, options: [...(questionForm.options || []), ''], correctAnswer: [...((questionForm.correctAnswer as number[]) || []), 0]})} className="w-full py-4 text-[10px] font-black text-indigo-600 uppercase border-t border-slate-100 bg-slate-50/30">+ Tambah Pernyataan</button>
                        </div>
                      ) : (
                        <>
                          {questionForm.options?.map((opt, idx) => (
                            <div key={idx} className="flex gap-3 items-start">
                              <button type="button" onClick={() => { if (questionForm.type === QuestionType.MCSA) setQuestionForm({...questionForm, correctAnswer: idx}); else { const current = (questionForm.correctAnswer as number[]) || []; const newAns = current.includes(idx) ? current.filter(i => i !== idx) : [...current, idx]; setQuestionForm({...questionForm, correctAnswer: newAns}); } }} className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${(questionForm.type === QuestionType.MCSA && questionForm.correctAnswer === idx) || (Array.isArray(questionForm.correctAnswer) && questionForm.correctAnswer.includes(idx)) ? 'bg-emerald-500 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>{String.fromCharCode(65 + idx)}</button>
                              <input required className="flex-1 px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm" value={opt} onChange={(e) => { const newOpts = [...(questionForm.options || [])]; newOpts[idx] = e.target.value; setQuestionForm({...questionForm, options: newOpts}); }} />
                              <button type="button" onClick={() => setQuestionForm({...questionForm, options: questionForm.options?.filter((_, i) => i !== idx)})} className="p-3 text-slate-300 hover:text-red-500"><Trash2 size={18} /></button>
                            </div>
                          ))}
                          <button type="button" onClick={() => setQuestionForm({...questionForm, options: [...(questionForm.options || []), '']})} className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 font-black text-[10px] uppercase tracking-widest">+ Tambah Opsi Jawaban</button>
                        </>
                      )}
                    </div>
                  </div>
               </div>

               <div className="pt-10 border-t border-slate-100 flex flex-col md:flex-row gap-4">
                  <button type="button" onClick={() => setIsAddingQuestion(false)} className="flex-1 py-5 border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest">Batalkan</button>
                  <button type="submit" className="flex-[2] py-5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl flex items-center justify-center gap-3"><Save size={20} /> Simpan Butir Soal</button>
               </div>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {activePackage.questions.length > 0 ? [...activePackage.questions].sort((a,b) => (a.kisiKisi?.nomorSoal || 0) - (b.kisiKisi?.nomorSoal || 0)).map((q, idx) => (
              <div key={q.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col md:flex-row gap-6 hover:border-indigo-200 transition-all group relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-1.5 h-full bg-slate-900 group-hover:bg-indigo-600 transition-colors"></div>
                 <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-lg group-hover:bg-indigo-600">{q.kisiKisi?.nomorSoal || idx + 1}</div>
                 <div className="flex-1 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                       <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 uppercase tracking-widest">{q.type}</span>
                       {(isMath ? q.kisiKisi?.elemen : q.kisiKisi?.kompetensi) && <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 uppercase tracking-widest">{isMath ? q.kisiKisi?.elemen : q.kisiKisi?.kompetensi}</span>}
                    </div>
                    <p className="text-slate-800 font-bold text-lg leading-tight tracking-tight">{q.text}</p>
                 </div>
                 <div className="flex md:flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all">
                    <button onClick={() => setViewingKisiKisi(q.kisiKisi as KisiKisi)} className="p-3.5 bg-sky-50 text-sky-600 rounded-2xl hover:bg-sky-600 hover:text-white transition-all border border-sky-100"><FileSearch size={18} /></button>
                    {isAuthorizedToEdit && (<><button onClick={() => startEditQuestion(q)} className="p-3.5 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all border border-indigo-100"><Edit3 size={18} /></button><button onClick={() => setDeleteQuestionId(q.id)} className="p-3.5 bg-red-50 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all border border-red-100"><Trash2 size={18} /></button></>)}
                 </div>
              </div>
            )) : (
              <div className="bg-white py-32 rounded-[3.5rem] border-2 border-dashed border-slate-200 text-center flex flex-col items-center gap-4 shadow-sm"><AlignLeft size={48} className="text-slate-200" /><p className="text-slate-800 font-black text-xl uppercase tracking-tight">Belum Ada Soal</p></div>
            )}
          </div>
        )}

        {viewingKisiKisi && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center z-[150] p-6">
            <div className="bg-white rounded-[3rem] w-full max-w-3xl shadow-2xl overflow-hidden border border-slate-200">
              <div className="p-10 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center"><div className="flex items-center gap-4"><div className="p-4 bg-sky-100 text-sky-600 rounded-2xl"><FileSearch size={24} /></div><div><h3 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Detail Kisi-Kisi Soal</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No. {viewingKisiKisi.nomorSoal}</p></div></div><button onClick={() => setViewingKisiKisi(null)} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-400"><X size={24} /></button></div>
              <div className="p-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {isMath ? (
                    <>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Elemen</label><div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 font-bold">{viewingKisiKisi.elemen || '-'}</div></div>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Level Kognitif</label><div className="p-4 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100 font-black">{viewingKisiKisi.levelKognitif || '-'}</div></div>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Konteks</label><div className="p-4 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100 font-black">{viewingKisiKisi.konteks || '-'}</div></div>
                    </>
                  ) : (
                    <>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Kompetensi</label><div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 font-bold">{viewingKisiKisi.kompetensi || '-'}</div></div>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Jenis Teks</label><div className="p-4 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100 font-black">{viewingKisiKisi.jenisTeks || '-'}</div></div>
                    </>
                  )}
                  <div className="md:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Indikator Soal</label><div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 font-medium italic">"{viewingKisiKisi.indikatorSoal || '-'}"</div></div>
                </div>
                <div className="mt-10 pt-10 border-t border-slate-100 flex justify-end"><button onClick={() => setViewingKisiKisi(null)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase">Tutup</button></div>
              </div>
            </div>
          </div>
        )}

        {isViewingFullKisiKisi && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-lg flex items-center justify-center z-[160] p-4 md:p-10">
            <div className="bg-white rounded-[3rem] w-full max-w-[95vw] h-[90vh] shadow-2xl flex flex-col overflow-hidden">
              <div className="p-8 md:p-10 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                <div>
                   <h3 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Matriks Kisi-Kisi Paket Soal</h3>
                   <div className="flex gap-4 mt-1"><span className="text-[10px] font-black text-indigo-600 uppercase">{activePackage.subject}</span><span className="text-[10px] font-black text-slate-400 uppercase">TAHUN: {settings.academicYear}</span></div>
                </div>
                <div className="flex gap-3">
                  <button onClick={handlePrint} className="hidden md:flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-600 px-6 py-4 rounded-2xl font-black text-[10px] uppercase shadow-sm"><Printer size={16} /> Cetak Dokumen</button>
                  <button onClick={() => setIsViewingFullKisiKisi(false)} className="p-4 bg-white hover:bg-slate-100 rounded-2xl text-slate-400 border border-slate-200"><X size={28} /></button>
                </div>
              </div>
              
              <div className="flex-1 overflow-auto p-4 md:p-10 bg-slate-50/30">
                <div className="bg-white border border-slate-300 rounded-[1.5rem] overflow-hidden">
                  <table className="w-full text-left border-collapse min-w-[1600px] table-fixed">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-widest border-b border-slate-300">
                        {isMath ? (
                          <>
                            <th className="px-3 py-4 w-32 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Elemen</th>
                            <th className="px-3 py-4 w-32 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Sub-elemen</th>
                            <th className="px-3 py-4 w-40 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Kompetensi</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Level Kognitif</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Konteks</th>
                            <th className="px-4 py-4 w-48 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Indikator</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Tipe Soal</th>
                            <th className="px-3 py-4 w-12 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">No</th>
                          </>
                        ) : (
                          <>
                            <th className="px-3 py-4 text-center w-12 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">No</th>
                            <th className="px-4 py-4 w-32 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Kompetensi</th>
                            <th className="px-4 py-4 w-36 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Sub Kompetensi</th>
                            <th className="px-4 py-4 w-48 border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Indikator</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Jenis Teks</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Bentuk Soal</th>
                            <th className="px-3 py-4 w-28 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Jenis Soal</th>
                          </>
                        )}
                        <th className="px-4 py-4 w-[600px] border-r border-slate-300 sticky top-0 bg-slate-100 z-10">Stimulus, Butir & Opsi</th>
                        <th className="px-3 py-4 w-24 border-r border-slate-300 sticky top-0 bg-slate-100 z-10 text-center">Kunci</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {activePackage.questions.length > 0 ? [...activePackage.questions].sort((a,b) => (a.kisiKisi?.nomorSoal || 0) - (b.kisiKisi?.nomorSoal || 0)).map((q, idx) => {
                        const { title, body } = getCleanedStimulus(q.stimulus);
                        const binary = isBinaryType(q.type);
                        const labels = binary ? getBinaryLabels(q.type) : null;
                        const answers = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
                        return (
                        <tr key={q.id} className="hover:bg-indigo-50/30 transition-colors">
                          {isMath ? (
                            <>
                              <td className="px-3 py-6 font-bold text-slate-800 text-[11px] border-r border-slate-200">{q.kisiKisi?.elemen || '-'}</td>
                              <td className="px-3 py-6 text-slate-500 text-[11px] border-r border-slate-200">{q.kisiKisi?.subElemen || '-'}</td>
                              <td className="px-3 py-6 font-bold text-slate-700 text-[11px] border-r border-slate-200">{q.kisiKisi?.kompetensi || '-'}</td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-indigo-50 text-indigo-700 text-[9px] font-black px-2 py-1 rounded">{q.kisiKisi?.levelKognitif || '-'}</span></td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-amber-50 text-amber-700 text-[9px] font-black px-2 py-1 rounded">{q.kisiKisi?.konteks || '-'}</span></td>
                              <td className="px-4 py-6 font-medium text-slate-600 text-[11px] italic leading-relaxed border-r border-slate-200">{q.kisiKisi?.indikatorSoal || '-'}</td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-emerald-50 text-emerald-700 text-[9px] font-black px-2 py-1 rounded">{q.kisiKisi?.bentukSoal || q.type || '-'}</span></td>
                              <td className="px-3 py-6 text-center font-black text-slate-400 border-r border-slate-200">{q.kisiKisi?.nomorSoal || idx + 1}</td>
                            </>
                          ) : (
                            <>
                              <td className="px-3 py-6 text-center font-black text-slate-400 border-r border-slate-200">{q.kisiKisi?.nomorSoal || idx + 1}</td>
                              <td className="px-4 py-6 font-bold text-slate-800 text-xs leading-snug border-r border-slate-200">{q.kisiKisi?.kompetensi || '-'}</td>
                              <td className="px-4 py-6 font-bold text-slate-500 text-[11px] leading-snug border-r border-slate-200">{q.kisiKisi?.subKompetensi || '-'}</td>
                              <td className="px-4 py-6 font-medium text-slate-600 text-[11px] italic leading-relaxed border-r border-slate-200">{q.kisiKisi?.indikatorSoal || '-'}</td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-2 py-1 rounded border border-indigo-100 uppercase">{q.kisiKisi?.jenisTeks || '-'}</span></td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-emerald-50 text-emerald-600 text-[9px] font-black px-2 py-1 rounded border border-emerald-100 uppercase leading-none inline-block">{q.kisiKisi?.bentukSoal || q.type || '-'}</span></td>
                              <td className="px-3 py-6 text-center border-r border-slate-200"><span className="bg-slate-100 text-slate-600 text-[9px] font-black px-2 py-1 rounded border border-slate-200 uppercase">{q.kisiKisi?.jenisSoal || 'TUNGGAL'}</span></td>
                            </>
                          )}
                          <td className="px-4 py-6 border-r border-slate-200 align-top">
                            <div className="space-y-4">
                               {q.imageUrl && q.imagePosition === 'above' && <div className="flex justify-center bg-slate-50 p-2 rounded-lg border border-slate-200"><img src={q.imageUrl} className="max-h-32 object-contain" alt="Visual" /></div>}
                               {title && <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg"><div className="text-[11px] font-black text-center text-slate-900 uppercase mb-1">{title}</div><div className="text-[10px] text-slate-600 leading-relaxed text-justify whitespace-pre-wrap">{body}</div></div>}
                               {q.imageUrl && q.imagePosition === 'below' && <div className="flex justify-center bg-slate-50 p-2 rounded-lg border border-slate-200"><img src={q.imageUrl} className="max-h-32 object-contain" alt="Visual" /></div>}
                               <div className="text-[11px] font-black text-slate-900 leading-snug">{q.text}</div>
                               <div className="pt-2">
                                 {binary && labels ? (
                                   <div className="overflow-hidden rounded-md border border-slate-300 bg-white">
                                      <table className="w-full text-left border-collapse table-auto">
                                        <thead><tr className="bg-slate-50 text-[8px] font-black text-slate-900 uppercase border-b border-slate-300"><th className="px-2 py-1.5 border-r border-slate-300 text-center">PERNYATAAN</th><th className="px-2 py-1.5 border-r border-slate-300 text-center w-10">{labels.h1}</th><th className="px-2 py-1.5 text-center w-10">{labels.h2}</th></tr></thead>
                                        <tbody>{q.options.map((opt, oIdx) => (<tr key={oIdx} className="text-[9px] border-b border-slate-200 last:border-b-0"><td className="px-2 py-1.5 border-r border-slate-300 text-slate-700 leading-tight">{oIdx + 1}. {opt}</td><td className="px-2 py-1.5 border-r border-slate-300 text-center text-base leading-none font-black text-indigo-700">{answers[oIdx] === 0 ? '•' : ''}</td><td className="px-2 py-1.5 text-center text-base leading-none font-black text-indigo-700">{answers[oIdx] === 1 ? '•' : ''}</td></tr>))}</tbody>
                                      </table>
                                   </div>
                                 ) : (<div className="pl-3 border-l-2 border-indigo-200 space-y-1">{q.options.map((opt, oIdx) => (<div key={oIdx} className="text-[10px] text-slate-600 flex gap-2"><span className="font-black text-indigo-600 shrink-0">{String.fromCharCode(65 + oIdx)}.</span><span className="leading-snug">{opt}</span></div>))}</div>)}
                               </div>
                            </div>
                          </td>
                          <td className="px-3 py-6 text-center border-r border-slate-200 align-middle"><div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 font-black text-xs text-center min-w-[40px] shadow-sm">{formatCorrectAnswer(q)}</div></td>
                        </tr>
                      )}) : (<tr><td colSpan={10} className="px-6 py-32 text-center text-slate-400 italic font-bold">Belum ada matriks soal yang terisi.</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="p-8 md:p-10 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0"><button onClick={() => setIsViewingFullKisiKisi(false)} className="w-full md:w-auto px-10 py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-slate-800 active:scale-95 transition-all">Tutup Matriks</button></div>
            </div>
          </div>
        )}

        {deleteQuestionId && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
            <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in fade-in zoom-in duration-200">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} /></div>
              <h3 className="text-xl font-black text-slate-800">Hapus Soal?</h3>
              <div className="flex gap-3 pt-6"><button onClick={() => setDeleteQuestionId(null)} className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase">Batal</button><button onClick={confirmDeleteQuestion} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase">Ya, Hapus</button></div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Manajemen Bank Soal</h3><p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Pusat Distribusi Soal {settings.schoolName === 'ADMINISTRATOR PUSAT' ? 'Pusat' : 'Lembaga'}</p></div>
        {role === 'ADMIN' && (
          <div className="flex bg-slate-200/50 p-1.5 rounded-2xl border border-slate-200 w-full md:w-auto">
            <button onClick={() => setActiveSource('LOCAL')} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${activeSource === 'LOCAL' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}><Layout size={16} /> DATA SEKOLAH</button>
            <button onClick={() => setActiveSource('MASTER')} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${activeSource === 'MASTER' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}><Database size={16} /> PUSAT SOAL</button>
          </div>
        )}
        {(role === 'SUPER_ADMIN' || role === 'MONITOR') && (
           <div className="px-6 py-2.5 bg-white text-emerald-600 rounded-xl text-xs font-black shadow-md border border-slate-200 flex items-center gap-2"><Database size={16} /> PUSAT SOAL</div>
        )}
      </div>
      {activeSource === 'MASTER' && role === 'ADMIN' && (<div className="bg-emerald-50 border border-emerald-200 p-6 rounded-[2rem] flex gap-4 items-center"><div className="p-4 bg-emerald-100 text-emerald-600 rounded-2xl"><Sparkles size={28} /></div><div><h4 className="font-black text-emerald-900 text-sm uppercase tracking-tight">Repositori Cloud Aktif</h4><p className="text-emerald-700 text-xs font-medium">Klik tombol "Import" untuk menggunakan butir soal pusat di sekolah Anda.</p></div></div>)}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {displayPackages.map(pkg => {
          const lockInfo = getLockInfo(pkg);
          const showOverlay = activeSource === 'LOCAL' && lockInfo.locked && role === 'ADMIN';

          return (
            <div key={pkg.id} className={`bg-white rounded-[2.5rem] p-8 border border-slate-200 shadow-sm flex flex-col group hover:border-indigo-300 hover:shadow-xl transition-all relative overflow-hidden ${showOverlay ? 'grayscale-[0.8] opacity-90' : ''}`}>
              <div className={`absolute top-0 right-0 p-4 ${pkg.isMaster ? 'text-emerald-500' : 'text-indigo-500'} opacity-10 -rotate-12 translate-x-4 -translate-y-4`}><BookOpen size={120} /></div>
              {showOverlay && (<div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] flex flex-col items-center justify-center z-20"><div className={`text-white p-3 rounded-2xl shadow-2xl mb-2 ${lockInfo.type === 'READY' ? 'bg-indigo-600' : 'bg-slate-900'}`}><Lock size={24} /></div><span className="text-[10px] font-black uppercase tracking-widest text-slate-800">{lockInfo.message}</span></div>)}
              <div className="flex justify-between items-start mb-6 relative z-10"><div className={`p-4 rounded-2xl shadow-inner ${pkg.subject === Subject.MATEMATIKA ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}><BookOpen size={28} /></div><div className="flex gap-2">{activeSource === 'MASTER' && role === 'ADMIN' ? (<button disabled={isImporting === pkg.id} onClick={() => handleImport(pkg)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg active:scale-95">{isImporting === pkg.id ? <Loader2 className="animate-spin" size={14} /> : <Database size={14} />} IMPORT</button>) : (role === 'SUPER_ADMIN' || (role === 'ADMIN' && activeSource === 'LOCAL')) && (<button onClick={() => setDeletePackageId(pkg.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={20} /></button>)}</div></div>
              <div className="relative z-10"><h4 className="text-xl font-black text-slate-800 leading-tight mb-1 group-hover:text-indigo-600 transition-colors">{pkg.name}</h4><p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8">{pkg.subject}</p></div>
              <div className="mt-auto flex items-center justify-between pt-6 border-t border-slate-50 relative z-10"><div className="flex flex-col"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Konten</span><span className="text-sm font-black text-slate-800">{pkg.questions.length} Butir</span></div><button onClick={() => setEditingPackageId(pkg.id)} className={`flex items-center gap-2 px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg active:scale-95 ${lockInfo.locked && role === 'ADMIN' ? 'bg-slate-900/90 text-white/70 hover:bg-indigo-600' : 'bg-slate-900 text-white hover:bg-indigo-600'}`}>{lockInfo.locked && role === 'ADMIN' ? <Lock size={14} className="text-amber-400" /> : null} {role === 'MONITOR' ? 'Buka Kisi-Kisi' : 'Kelola Soal'} <ChevronRight size={14} /></button></div>
            </div>
          );
        })}
        {(activeSource === 'MASTER' && role === 'SUPER_ADMIN') && (<button onClick={() => { setPackageForm({ name: '', subject: Subject.BAHASA_INDONESIA }); setIsModalOpen(true); }} className="rounded-[2.5rem] border-4 border-dashed border-slate-200 flex flex-col items-center justify-center p-12 text-slate-400 hover:border-indigo-300 transition-all bg-slate-50/50 group"><div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-4 shadow-sm group-hover:shadow-indigo-100"><Plus size={32} /></div><span className="font-black text-xs uppercase tracking-[0.2em]">Tambah Paket Baru</span></button>)}
      </div>

      {deletePackageId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-8 text-center animate-in fade-in zoom-in duration-200"><div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} /></div><h3 className="text-xl font-black text-slate-800">Hapus Paket Soal?</h3><div className="flex gap-3 pt-6"><button onClick={() => setDeletePackageId(null)} className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase">Batal</button><button onClick={confirmDeletePackage} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase">Hapus</button></div></div>
        </div>
      )}

      {isModalOpen && (<div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4"><div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in duration-200"><div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center"><h3 className="text-2xl font-black text-slate-800 tracking-tight">Paket Soal Baru</h3><button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-2 hover:bg-slate-200 rounded-full transition-all"><X size={24} /></button></div><form onSubmit={handleCreatePackage} className="p-8 space-y-6"><div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Paket Ujian</label><input required className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-lg" value={packageForm.name} onChange={(e) => setPackageForm({...packageForm, name: e.target.value})} /></div><div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Mata Pelajaran</label><select className="w-full px-5 py-4 bg-white border-2 border-slate-200 rounded-2xl outline-none font-black text-indigo-600" value={packageForm.subject} onChange={(e) => setPackageForm({...packageForm, subject: e.target.value as Subject})}><option value={Subject.BAHASA_INDONESIA}>Bahasa Indonesia</option><option value={Subject.MATEMATIKA}>Matematika</option></select></div><button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase shadow-2xl mt-4 active:scale-95 transition-all">Terbitkan Paket</button></form></div></div>)}
    </div>
  );
};

export default QuestionBank;
