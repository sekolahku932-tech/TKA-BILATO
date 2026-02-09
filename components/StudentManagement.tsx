
import React, { useState } from 'react';
import { Plus, Search, Trash2, Printer, Eye, EyeOff, X, User as UserIcon, Lock, AlertCircle, ArrowLeft, Edit3, School } from 'lucide-react';
import { Student, AppSettings } from '../types';
import { generateStudentCredentials } from '../utils/auth';

interface StudentManagementProps {
  students: Student[];
  settings: AppSettings;
  schoolCode?: string;
  onAdd: (student: Student) => void;
  onUpdate: (student: Student) => void;
  onDelete: (id: string) => void;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ students, settings, schoolCode, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [isPrintPreview, setIsPrintPreview] = useState(false);
  const [selectedStudentForCard, setSelectedStudentForCard] = useState<Student | null>(null);
  
  const initialFormData = {
    name: '',
    nisn: '',
    gender: 'L' as 'L' | 'P',
    birthPlace: '',
    birthDate: ''
  };

  const [formData, setFormData] = useState(initialFormData);

  const handlePrintLogic = (studentsToPrint: Student[]) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan di browser Anda.');
      return;
    }

    const cardsHtml = studentsToPrint.map(student => `
      <div class="participant-card">
        <div class="card-content-wrapper">
          <div class="card-header">
            <div class="school-name">${settings.schoolName}</div>
            <div class="exam-title">${settings.examTitle}</div>
            <div class="academic-year">TAHUN PELAJARAN ${settings.academicYear}</div>
          </div>

          <div class="card-label-container">
            <div class="card-label">KARTU PESERTA</div>
          </div>

          <div class="student-info">
            <div class="info-row"><strong>Nama</strong><span>: ${student.name.toUpperCase()}</span></div>
            <div class="info-row"><strong>NISN</strong><span>: ${student.nisn}</span></div>
            <div class="info-row"><strong>JK</strong><span>: ${student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</span></div>
            <div class="info-row"><strong>TTL</strong><span>: ${student.birthPlace.toUpperCase()}, ${student.birthDate}</span></div>
          </div>

          <div class="credentials-box">
            <div class="cred-title">KREDENSIAL LOGIN SISTEM</div>
            <div class="cred-row">
              <strong>KODE NPSN:</strong> <span style="font-family: monospace; font-weight: bold; color: #4f46e5;">${schoolCode || '-'}</span>
            </div>
            <div class="cred-main">
              <div class="cred-item">
                <span class="cred-label">USER:</span>
                <span class="cred-value">${student.username}</span>
              </div>
              <div class="cred-item">
                <span class="cred-label">PASS:</span>
                <span class="cred-value">${student.password}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <div class="photo-box">Pas Foto<br>3x4</div>
          <div class="signature-box">
            <p>Kepala Sekolah,</p>
            <div class="sig-line"></div>
            <p>NIP. ..........................</p>
          </div>
        </div>
      </div>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Cetak Kartu Peserta</title>
          <style>
            @page { size: A4; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 10mm; background: white; }
            .print-grid {
              display: grid;
              grid-template-columns: 95mm 95mm;
              gap: 5mm;
              justify-content: center;
            }
            .participant-card {
              width: 95mm;
              height: 140mm;
              border: 1.2pt solid #000;
              padding: 10pt;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              background: white;
              page-break-inside: avoid;
              position: relative;
              overflow: hidden;
            }
            .card-content-wrapper { flex-grow: 1; }
            .card-header { text-align: center; border-bottom: 1.5pt solid #000; padding-bottom: 5pt; margin-bottom: 8pt; }
            .school-name { font-size: 8.5pt; font-weight: bold; text-transform: uppercase; line-height: 1.2; }
            .exam-title { font-size: 9.5pt; font-weight: 900; text-transform: uppercase; margin-top: 2pt; line-height: 1.2; }
            .academic-year { font-size: 7.5pt; margin-top: 1pt; }
            .card-label-container { text-align: center; margin-bottom: 8pt; }
            .card-label { display: inline-block; padding: 3pt 10pt; border: 1pt solid #000; background: #fff; font-weight: bold; font-size: 8.5pt; border-radius: 3pt; }
            .student-info { font-size: 8.5pt; line-height: 1.3; margin-bottom: 5pt; }
            .info-row { display: grid; grid-template-columns: 40pt 1fr; margin-bottom: 2pt; }
            
            .credentials-box { border: 1pt solid #000; background: #fff; padding: 5pt; border-radius: 5pt; margin-top: 2pt; }
            .cred-title { font-size: 7pt; font-weight: 900; color: #000; border-bottom: 0.5pt solid #ddd; margin-bottom: 4pt; padding-bottom: 2pt; text-align: center; letter-spacing: 0.5pt; }
            .cred-row { font-size: 8pt; margin-bottom: 4pt; text-align: center; border-bottom: 0.5pt dashed #eee; padding-bottom: 2pt; }
            .cred-main { display: flex; flex-direction: column; gap: 3pt; }
            .cred-item { display: flex; align-items: center; justify-content: space-between; background: #fcfcfc; padding: 3pt 6pt; border: 0.5pt solid #eee; border-radius: 3pt; }
            .cred-label { font-size: 6.5pt; font-weight: 900; color: #666; }
            .cred-value { font-family: 'Courier New', Courier, monospace; font-weight: 900; font-size: 13pt; color: #000; }
            
            .card-footer { display: flex; justify-content: space-between; align-items: flex-end; padding-top: 5pt; border-top: 0.5pt dashed #eee; margin-top: auto; }
            .photo-box { width: 30mm; height: 40mm; border: 0.8pt solid #000; border-style: dashed; display: flex; align-items: center; justify-content: center; font-size: 7pt; color: #777; text-align: center; box-sizing: border-box; background: #fafafa; }
            .signature-box { text-align: center; width: 40mm; font-size: 8pt; box-sizing: border-box; }
            .sig-line { border-bottom: 1pt solid #000; margin: 22pt 0 3pt 0; width: 100%; }
          </style>
        </head>
        <body>
          <div class="print-grid">
            ${cardsHtml}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormData(initialFormData);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      nisn: student.nisn,
      gender: student.gender,
      birthPlace: student.birthPlace,
      birthDate: student.birthDate
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStudent) {
      onUpdate({
        ...editingStudent,
        ...formData
      });
    } else {
      const creds = generateStudentCredentials();
      const newStudent: Student = {
        id: Date.now().toString(),
        ...formData,
        ...creds,
        schoolId: '' 
      };
      onAdd(newStudent);
    }
    setFormData(initialFormData);
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const filteredStudents = students
    .filter(s => 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      s.nisn.includes(searchTerm)
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const togglePassword = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const ParticipantCard: React.FC<{ student: Student }> = ({ student }) => (
    <div className="participant-card border-2 border-slate-900 p-5 w-[10cm] h-[14.2cm] bg-white text-black flex flex-col shadow-sm shrink-0 scale-90 md:scale-100 origin-top overflow-hidden">
      <div className="flex-grow">
        <div className="text-center border-b-2 border-slate-900 pb-2 mb-3">
          <h4 className="text-[10px] font-bold uppercase leading-tight">{settings.schoolName}</h4>
          <h3 className="text-[12px] font-black uppercase leading-tight mt-1">{settings.examTitle}</h3>
          <p className="text-[8px] font-medium uppercase mt-0.5 opacity-70">TAHUN PELAJARAN {settings.academicYear}</p>
        </div>

        <div className="text-center mb-3">
          <div className="inline-block px-4 py-1 border-2 border-slate-900 rounded font-black text-[10px] uppercase tracking-widest">
            KARTU PESERTA
          </div>
        </div>

        <div className="space-y-2 text-[10px] mb-4">
          <div className="grid grid-cols-4 items-start">
            <span className="font-bold">Nama</span>
            <span className="col-span-3 font-bold truncate">: {student.name.toUpperCase()}</span>
          </div>
          <div className="grid grid-cols-4 items-start">
            <span className="font-bold">NISN</span>
            <span className="col-span-3 font-mono">: {student.nisn}</span>
          </div>
          <div className="grid grid-cols-4 items-start">
            <span className="font-bold">JK</span>
            <span className="col-span-3 font-medium">: {student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
          </div>
          <div className="grid grid-cols-4 items-start">
            <span className="font-bold">TTL</span>
            <span className="col-span-3 font-medium truncate">: {student.birthPlace.toUpperCase()}, {student.birthDate}</span>
          </div>
        </div>

        <div className="p-3 border-2 border-slate-900 rounded-xl bg-white space-y-2">
          <p className="text-[8px] font-black uppercase text-slate-800 mb-1 border-b border-slate-100 tracking-widest pb-1 text-center">KREDENSIAL LOGIN SISTEM</p>
          
          <div className="flex items-center justify-center gap-2 mb-0.5">
            <span className="text-[9px] font-bold text-slate-500 uppercase">KODE NPSN:</span>
            <span className="text-[11px] font-mono font-black tracking-widest text-indigo-600">{schoolCode || '-'}</span>
          </div>

          <div className="space-y-1.5">
            <div className="bg-slate-50 p-1 px-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <span className="text-[7px] font-black text-slate-500 uppercase">USER:</span>
              <span className="text-[14px] font-mono font-black text-slate-950">{student.username}</span>
            </div>
            <div className="bg-slate-50 p-1 px-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <span className="text-[7px] font-black text-slate-500 uppercase">PASS:</span>
              <span className="text-[14px] font-mono font-black text-slate-950">{student.password}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-between items-end pb-1 border-t border-dashed border-slate-200 pt-3">
        <div className="w-[30mm] h-[40mm] border-2 border-slate-300 bg-slate-50 flex items-center justify-center text-[9px] text-slate-400 font-bold border-dashed rounded text-center">
          Pas Foto<br/>3x4
        </div>
        <div className="text-center w-[38mm]">
          <p className="text-[10px] mb-8">Kepala Sekolah,</p>
          <div className="w-full border-b border-slate-900 mx-auto"></div>
          <p className="text-[8px] font-black mt-1">NIP. ..........................</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className={isPrintPreview ? 'hidden' : ''}>
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-4">
          <div className="relative w-full lg:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari nama atau NISN..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex w-full lg:w-auto gap-2">
            <button
              onClick={() => { setSelectedStudentForCard(null); setIsPrintPreview(true); }}
              className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-5 py-2 rounded-xl font-medium transition-colors"
            >
              <Printer size={18} />
              Cetak Semua
            </button>
            <button
              onClick={handleOpenAdd}
              className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-medium transition-colors"
            >
              <Plus size={18} />
              Tambah Siswa
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-bold">
              <tr>
                <th className="px-6 py-4">Siswa</th>
                <th className="px-6 py-4">NISN</th>
                <th className="px-6 py-4">JK</th>
                <th className="px-6 py-4">TTL</th>
                <th className="px-6 py-4">Akses Sistem</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-800">{student.name}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-medium">{student.nisn}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${student.gender === 'L' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                      {student.gender}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm">
                    {student.birthPlace}, {student.birthDate}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">Username: {student.username}</span>
                      <div className="flex items-center gap-2 text-xs font-mono font-bold text-indigo-600">
                        <span>Pass: {showPasswords[student.id] ? student.password : '••••••••'}</span>
                        <button onClick={() => togglePassword(student.id)} className="text-slate-300 hover:text-indigo-600 transition-colors">
                          {showPasswords[student.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => handleOpenEdit(student)}
                        title="Edit Data"
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button 
                        onClick={() => { setSelectedStudentForCard(student); setIsPrintPreview(true); }}
                        title="Cetak Kartu"
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                      >
                        <Printer size={18} />
                      </button>
                      <button 
                        onClick={() => onDelete(student.id)} 
                        title="Hapus"
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isPrintPreview && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-md z-[999] overflow-y-auto p-4 md:p-10">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden mb-10">
              <div className="p-6 md:p-8 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-5">
                  <button 
                    onClick={() => { setIsPrintPreview(false); setSelectedStudentForCard(null); }}
                    className="p-3 bg-white hover:bg-slate-100 rounded-2xl border border-slate-200 transition-all text-slate-600"
                  >
                    <ArrowLeft size={24} />
                  </button>
                  <div>
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">Pratinjau Kartu Peserta</h3>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Hosting Ready • Layout Presisi A4</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handlePrintLogic(selectedStudentForCard ? [selectedStudentForCard] : students)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95"
                  >
                    <Printer size={20} />
                    Cetak Sekarang
                  </button>
                </div>
              </div>

              <div className="p-10 bg-slate-200/30 flex flex-wrap justify-center gap-10">
                {selectedStudentForCard ? (
                  <ParticipantCard student={selectedStudentForCard} />
                ) : (
                  students.sort((a, b) => a.name.localeCompare(b.name)).map(s => <ParticipantCard key={s.id} student={s} />)
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 transition-all">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Nama Lengkap</label>
                <input
                  required
                  className="w-full px-5 py-3 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">NISN</label>
                  <input
                    required
                    className="w-full px-5 py-3 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-mono font-bold"
                    value={formData.nisn}
                    onChange={(e) => setFormData({...formData, nisn: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Jenis Kelamin</label>
                  <div className="flex gap-2 h-[46px]">
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, gender: 'L'})}
                      className={`flex-1 rounded-xl border font-bold text-xs uppercase transition-all ${formData.gender === 'L' ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100' : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'}`}
                    >
                      Laki-laki
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, gender: 'P'})}
                      className={`flex-1 rounded-xl border font-bold text-xs uppercase transition-all ${formData.gender === 'P' ? 'bg-rose-600 text-white border-rose-600 shadow-lg shadow-rose-100' : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'}`}
                    >
                      Perempuan
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Tempat Lahir</label>
                  <input
                    required
                    className="w-full px-5 py-3 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold"
                    value={formData.birthPlace}
                    onChange={(e) => setFormData({...formData, birthPlace: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Tanggal Lahir</label>
                  <input
                    required
                    type="date"
                    className="w-full px-5 py-3 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold"
                    value={formData.birthDate}
                    onChange={(e) => setFormData({...formData, birthDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-6 py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-50 transition-all"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  {editingStudent ? 'UPDATE DATA' : 'SIMPAN DATA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;
