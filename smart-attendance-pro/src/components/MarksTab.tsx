/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Student, MarkRecord } from '../types';
import { 
  Award, 
  Plus, 
  Trash2, 
  ListOrdered, 
  GraduationCap, 
  CheckCircle, 
  Share2, 
  Printer, 
  Trophy, 
  FileText, 
  BookOpen, 
  UserCheck 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDialog } from './CustomDialog';
import { toBengaliDigits } from '../utils';

interface MarksTabProps {
  students: Student[];
  marks: MarkRecord[];
  onAddMark: (roll: string, exam: string, subject: string, marks: number, total: number) => void;
  onDeleteMark: (id: string) => void;
  isGuardian?: boolean;
  schoolName?: string;
}

const EXAMS_LIST = [
  '১ম টিউটোরিয়াল',
  '১ম সাময়িক',
  '২য় টিউটোরিয়াল',
  '২য় সাময়িক',
  '৩য় টিউটোরিয়াল',
  'বার্ষিক'
];

const PLAY_TO_2ND_SUBJECTS = [
  'বাংলা',
  'ইংরেজী',
  'গণিত',
  'আরবী',
  'ড্রইং',
  'সাধারণজ্ঞান',
  'শ্রুতলিপি',
  'dictation'
];

const CLASS3_TO_5TH_SUBJECTS = [
  'বাংলা',
  'ইংরেজী',
  'গণিত',
  'সমাজ',
  'বিজ্ঞান',
  'ইসলাম',
  'আরবী',
  'ড্রইং',
  'সাধারণজ্ঞান'
];

const MADRASAH_SUBJECTS = [
  'কুরআন ও তাজবীদ',
  'আরবী হরফ',
  'মাসনুন দোয়া',
  'আদব ও আখলাক',
  'বাংলা',
  'গণিত'
];

const CLASS_NAMES_BN: Record<string, string> = {
  play: 'প্লে শ্রেণি',
  nursery: 'নার্সারী শ্রেণি',
  class1: 'প্রথম শ্রেণি',
  class2: 'দ্বিতীয় শ্রেণি',
  class3: 'তৃতীয় শ্রেণি',
  class4: 'চতুর্থ শ্রেণি',
  class5: 'পঞ্চম শ্রেণি',
  qaida: 'কায়দা গ্রুপ',
  ampara: 'আমপারা গ্রুপ',
  quran: 'কুরআন গ্রুপ'
};

export default function MarksTab({
  students,
  marks,
  onAddMark,
  onDeleteMark,
  isGuardian = false,
  schoolName = 'দারুল খবীর ইসলামীক স্কুল',
}: MarksTabProps) {
  const { showAlert } = useDialog();

  // Active Class identifier from students prop
  const activeClassId = students[0]?.classId || 'class1';
  const activeClassName = CLASS_NAMES_BN[activeClassId] || 'প্রথম শ্রেণি';

  // State for Form Entry
  const [selectedRoll, setSelectedRoll] = useState('');
  const [examName, setExamName] = useState(EXAMS_LIST[0]);
  const [subject, setSubject] = useState('');
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [totalMarks, setTotalMarks] = '১ম সাময়িক'.includes(examName) || '২য় সাময়িক'.includes(examName) || 'বার্ষিক'.includes(examName) ? useState('100') : useState('25');
  const [successMsg, setSuccessMsg] = useState('');

  // State for Gradebook Filters
  const [gradebookRoll, setGradebookRoll] = useState('');
  const [gradebookExam, setGradebookExam] = useState(EXAMS_LIST[1]); // Default to 1st Term (১ম সাময়িক)

  // Determine standard subjects list for current class
  const getStandardSubjects = (classId: string): string[] => {
    if (['play', 'nursery', 'class1', 'class2'].includes(classId)) {
      return PLAY_TO_2ND_SUBJECTS;
    }
    if (['class3', 'class4', 'class5'].includes(classId)) {
      return CLASS3_TO_5TH_SUBJECTS;
    }
    return MADRASAH_SUBJECTS;
  };

  const standardSubjects = getStandardSubjects(activeClassId);

  // Sync default values when active class changes
  useEffect(() => {
    const classSubs = getStandardSubjects(activeClassId);
    if (classSubs.length > 0) {
      setSubject(classSubs[0]);
      setIsCustomSubject(false);
    }
  }, [activeClassId]);

  // Set first student as default in Gradebook filter when class changes or if selected student is not in class
  useEffect(() => {
    if (students.length > 0) {
      const exists = students.some((s) => s.roll === gradebookRoll);
      if (!exists || !gradebookRoll) {
        setGradebookRoll(students[0].roll);
      }
    }
  }, [activeClassId, students]);

  // Adjust total marks default depending on selected exam
  const handleExamChangeForEntry = (selectedExam: string) => {
    setExamName(selectedExam);
    if (selectedExam.includes('সাময়িক') || selectedExam.includes('বার্ষিক')) {
      setTotalMarks('100');
    } else {
      setTotalMarks('25');
    }
  };

  const handleSubjectChangeForEntry = (selectedSub: string) => {
    if (selectedSub === '__CUSTOM__') {
      setIsCustomSubject(true);
      setSubject('');
    } else {
      setIsCustomSubject(false);
      setSubject(selectedSub);
    }
  };

  // Submit new marks
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalSubject = isCustomSubject ? customSubjectName.trim() : subject;

    if (!selectedRoll || !examName || !finalSubject || !obtainedMarks) {
      await showAlert('সবগুলো ইনপুট ঘর সঠিকভাবে পূরণ করুন!', 'warning');
      return;
    }

    const marksNum = parseFloat(obtainedMarks);
    const totalNum = parseFloat(totalMarks);

    if (isNaN(marksNum) || isNaN(totalNum)) {
      await showAlert('নম্বর সংখ্যায় হতে হবে!', 'error');
      return;
    }

    if (marksNum > totalNum) {
      await showAlert('প্রাপ্ত নম্বর মোট নম্বরের চেয়ে বেশি হতে পারে না!', 'error');
      return;
    }

    onAddMark(selectedRoll, examName, finalSubject, marksNum, totalNum);
    
    // Reset specific states
    setObtainedMarks('');
    if (isCustomSubject) {
      setCustomSubjectName('');
      setIsCustomSubject(false);
      if (standardSubjects.length > 0) {
        setSubject(standardSubjects[0]);
      }
    }

    setSuccessMsg('সাফল্যজনকভাবে পরীক্ষার নম্বর যোগ করা হয়েছে!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  // Find Student details
  const getStudentByRoll = (roll: string) => {
    return students.find((s) => s.roll === roll);
  };

  // Helper for progress remarks
  const getRemarksAndGrade = (pct: number) => {
    if (pct >= 80) return { grade: 'A+', remark: 'অতি উত্তম 🌟', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' };
    if (pct >= 70) return { grade: 'A', remark: 'উত্তম ✨', color: 'text-teal-600 bg-teal-50 border-teal-100' };
    if (pct >= 60) return { grade: 'A-', remark: 'ভালো 👍', color: 'text-sky-600 bg-sky-50 border-sky-100' };
    if (pct >= 50) return { grade: 'B', remark: 'চলতি মান 😊', color: 'text-amber-600 bg-amber-50 border-amber-100' };
    return { grade: 'F', remark: 'আরো যত্নশীল হতে হবে 📖', color: 'text-rose-600 bg-rose-50 border-rose-100' };
  };

  // Calculate dynamic ranking of student in this exam name
  const calculateClassPosition = (roll: string, exam: string) => {
    if (!roll || !exam) return '-';

    // Calculate total scores of all class students in this exam
    const scores = students.map((stu) => {
      // Find all marks for this student and exam
      const studentMarks = marks.filter(
        (m) => m.roll === stu.roll && m.exam === exam
      );
      const totalObtained = studentMarks.reduce((sum, m) => sum + m.marks, 0);
      const hasMarks = studentMarks.length > 0;

      return {
        roll: stu.roll,
        totalObtained,
        hasMarks,
      };
    });

    // Filter to those who have at least one exam score entered
    const rankedScores = scores
      .filter((s) => s.hasMarks)
      .sort((a, b) => b.totalObtained - a.totalObtained);

    const rankIndex = rankedScores.findIndex((s) => s.roll === roll);
    if (rankIndex === -1) return 'অংশগ্রহণ করেনি';

    // Dense rank calculation
    let rank = 1;
    for (let i = 0; i < rankIndex; i++) {
      if (rankedScores[i].totalObtained > rankedScores[rankIndex].totalObtained) {
        rank++;
      }
    }

    const ordinals: Record<number, string> = {
      1: '১ম',
      2: '২য়',
      3: '৩য়',
      4: '৪র্থ',
      5: '৫ম',
      6: '৬ষ্ঠ',
      7: '৭ম',
      8: '৮ম',
      9: '৯ম',
      10: '১০ম'
    };

    return ordinals[rank] || `${toBengaliDigits(rank)}তম`;
  };

  // Active Gradebook view data
  const currentGradebookStudent = getStudentByRoll(gradebookRoll);
  
  // Collect grades for standard subjects + any custom entered subjects
  const getGradebookReport = () => {
    if (!gradebookRoll || !gradebookExam) return null;

    // Filter all exam marks of this student
    const studentExamMarks = marks.filter(
      (m) => m.roll === gradebookRoll && m.exam === gradebookExam
    );

    // Build lists
    const reportRows: { subject: string; obtained: number | null; total: number | null; id?: string }[] = [];

    // Add all standard subjects
    standardSubjects.forEach((sub) => {
      const match = studentExamMarks.find((m) => m.subject === sub);
      if (match) {
        reportRows.push({ subject: sub, obtained: match.marks, total: match.total, id: match.id });
      } else {
        reportRows.push({ subject: sub, obtained: null, total: null });
      }
    });

    // Add any custom entered subjects that are NOT in the standard list
    studentExamMarks.forEach((m) => {
      if (!standardSubjects.includes(m.subject)) {
        reportRows.push({ subject: m.subject, obtained: m.marks, total: m.total, id: m.id });
      }
    });

    // Summary calculations
    const enteredRows = reportRows.filter((r) => r.obtained !== null);
    const grandTotalObtained = enteredRows.reduce((sum, r) => sum + (r.obtained || 0), 0);
    const grandTotalPossible = enteredRows.reduce((sum, r) => sum + (r.total || 0), 0);
    const percentage = grandTotalPossible > 0 ? Math.round((grandTotalObtained / grandTotalPossible) * 100) : 0;
    const positionInClass = calculateClassPosition(gradebookRoll, gradebookExam);

    return {
      reportRows,
      grandTotalObtained,
      grandTotalPossible,
      percentage,
      positionInClass,
      hasSomeMarks: enteredRows.length > 0
    };
  };

  const reportCard = getGradebookReport();

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // WhatsApp Share function
  const handleWhatsAppShare = () => {
    if (!currentGradebookStudent || !reportCard) return;

    let message = `📢 *প্রগ্রেস রিপোর্ট (ফলাফল)* - *${schoolName}*\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `👤 *শিক্ষার্থী:* ${currentGradebookStudent.name}\n`;
    message += `🆔 *রোল:* ${toBengaliDigits(currentGradebookStudent.roll)} | *শ্রেণি:* ${activeClassName}\n`;
    message += `📝 *পরীক্ষা:* ${gradebookExam}\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    message += `*বিষয়ভিত্তিক প্রাপ্ত নম্বর:*\n`;
    message += `--------------------------------------\n`;

    reportCard.reportRows.forEach((row) => {
      if (row.obtained !== null) {
        const pct = Math.round((row.obtained / (row.total || 1)) * 100);
        const { grade } = getRemarksAndGrade(pct);
        message += `📌 ${row.subject}: ${toBengaliDigits(row.obtained)}/${toBengaliDigits(row.total || 0)} (গ্রেড: ${grade})\n`;
      } else {
        message += `📌 ${row.subject}: তথ্য পাওয়া যায়নি\n`;
      }
    });

    message += `\n━━━━━━━━━━━━━━━━━━━━━━\n`;
    if (reportCard.hasSomeMarks) {
      message += `🏆 *সর্বমোট নম্বর:* ${toBengaliDigits(reportCard.grandTotalObtained)}/${toBengaliDigits(reportCard.grandTotalPossible)}\n`;
      message += `📈 *গড় শতকরা:* ${toBengaliDigits(reportCard.percentage)}%\n`;
      message += `🏅 *শ্রেণিতে পজিশন:* ${reportCard.positionInClass}\n`;
    } else {
      message += `⚠️ এখনো কোনো বিষয়ের নম্বর দেওয়া হয়নি।\n`;
    }
    message += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `_সফটওয়্যার জেনারেটেড রিপোর্ট কার্ড_`;

    const encodedText = encodeURIComponent(message);
    window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
  };

  return (
    <div className="space-y-5 flex-1 flex flex-col min-h-0">
      {/* Stylesheet specifically injected for elegant A4 Report Card Printing */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          /* Hide everything except printable element */
          #app-root-container, header, aside, nav, button, .no-print {
            display: none !important;
            height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #printable-report-card {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            border: 2px solid #334155 !important;
            border-radius: 12px !important;
            padding: 40px !important;
            background: white !important;
            box-shadow: none !important;
            z-index: 9999999 !important;
          }
          .print-border {
            border: 1px solid #cbd5e1 !important;
          }
        }
      `}</style>

      {/* Dual Column Layout: Form & Gradebook */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        
        {/* Left Column: Form (Entry Form) */}
        {!isGuardian && (
          <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between no-print">
            <form onSubmit={handleSubmit} className="space-y-4">
              <h4 className="text-[17px] font-extrabold text-slate-800 border-b pb-3 border-slate-100 flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-500" />
                <span>📝 পরীক্ষার নম্বর এন্ট্রি ({activeClassName})</span>
              </h4>

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-50 text-emerald-800 text-xs font-bold p-3 rounded-xl border border-emerald-100 flex items-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  <span>{successMsg}</span>
                </motion.div>
              )}

              {/* Roll Select */}
              <div className="space-y-1">
                <label htmlFor="roll-select" className="text-xs font-bold text-slate-500">শিক্ষার্থী নির্বাচন করুন (রোল):</label>
                <select
                  id="roll-select"
                  value={selectedRoll}
                  onChange={(e) => setSelectedRoll(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                >
                  <option value="">রোল ও নাম নির্বাচন করুন</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.roll}>
                      রোল {toBengaliDigits(s.roll)} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Exam Name Select */}
              <div className="space-y-1">
                <label htmlFor="exam-select" className="text-xs font-bold text-slate-500">পরীক্ষা নির্বাচন করুন:</label>
                <select
                  id="exam-select"
                  value={examName}
                  onChange={(e) => handleExamChangeForEntry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                >
                  {EXAMS_LIST.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject Select */}
              <div className="space-y-1">
                <label htmlFor="subject-select" className="text-xs font-bold text-slate-500">বিষয় নির্বাচন করুন:</label>
                <select
                  id="subject-select"
                  value={isCustomSubject ? '__CUSTOM__' : subject}
                  onChange={(e) => handleSubjectChangeForEntry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                >
                  {standardSubjects.map((subName) => (
                    <option key={subName} value={subName}>
                      {subName}
                    </option>
                  ))}
                  <option value="__CUSTOM__">➕ অন্যান্য বিষয় (নিজে লিখুন)</option>
                </select>
              </div>

              {/* Custom Subject Name Input (Conditional) */}
              {isCustomSubject && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-1"
                >
                  <label htmlFor="custom-subject" className="text-xs font-bold text-rose-500">কাস্টম বিষয়ের নাম:</label>
                  <input
                    id="custom-subject"
                    type="text"
                    placeholder="বিষয়ের নাম লিখুন (যেমন: হাতের লেখা)"
                    value={customSubjectName}
                    onChange={(e) => setCustomSubjectName(e.target.value)}
                    className="w-full bg-slate-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm font-semibold"
                  />
                </motion.div>
              )}

              {/* Marks Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="obtained-input" className="text-xs font-bold text-slate-500">প্রাপ্ত নম্বর:</label>
                  <input
                    id="obtained-input"
                    type="number"
                    step="any"
                    placeholder="যেমন: ৯০"
                    value={obtainedMarks}
                    onChange={(e) => setObtainedMarks(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm font-bold font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="total-input" className="text-xs font-bold text-slate-500">মোট নম্বর:</label>
                  <input
                    id="total-input"
                    type="number"
                    placeholder="যেমন: ১০০"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm font-bold font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[var(--primary)] hover:opacity-95 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm text-sm cursor-pointer mt-2 transition-all active:scale-[0.99]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>নম্বর যোগ করুন</span>
              </button>
            </form>

            <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-500 space-y-1 font-semibold">
              <p className="text-slate-700 font-extrabold flex items-center gap-1.5 mb-1.5">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                সহজ নম্বর এন্ট্রি গাইড:
              </p>
              <li>সাময়িক ও বার্ষিক পরীক্ষার জন্য মোট নম্বর ১০০ এবং টিউটোরিয়ালের জন্য ২৫ ডিফল্ট সেট হবে।</li>
              <li>বিষয়গুলো আপনার নির্বাচিত শ্রেণির সিলেবাস অনুযায়ী স্বয়ংক্রিয়ভাবে ফিল্টার হবে।</li>
            </div>
          </div>
        )}

        {/* Right Column: Gradebook / Report Card Display */}
        <div className={`${isGuardian ? 'lg:col-span-12' : 'lg:col-span-7'} bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between`}>
          
          {/* Header & Filter Row */}
          <div className="no-print space-y-4 border-b pb-4 border-slate-100">
            <div className="flex items-center justify-between">
              <h4 className="text-[17px] font-extrabold text-slate-800 flex items-center gap-2">
                <ListOrdered className="w-5 h-5 text-emerald-500" />
                <span>📊 নম্বর গ্রেডবুক ({activeClassName})</span>
              </h4>
            </div>

            {/* Twin Filter Selectors */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-0.5">
                <label htmlFor="gradebook-student" className="text-[10px] font-bold text-slate-400 uppercase">শিক্ষার্থী নির্বাচন করুন:</label>
                <select
                  id="gradebook-student"
                  value={gradebookRoll}
                  onChange={(e) => setGradebookRoll(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs"
                >
                  <option value="">ছাত্র/ছাত্রী সিলেক্ট করুন</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.roll}>
                      রোল {toBengaliDigits(s.roll)} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-0.5">
                <label htmlFor="gradebook-exam" className="text-[10px] font-bold text-slate-400 uppercase">পরীক্ষা নির্বাচন করুন:</label>
                <select
                  id="gradebook-exam"
                  value={gradebookExam}
                  onChange={(e) => setGradebookExam(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs"
                >
                  {EXAMS_LIST.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Gradebook Report Card Container */}
          <div className="flex-1 overflow-y-auto mt-4 pr-1 min-h-[300px]">
            {!gradebookRoll ? (
              <div className="text-center py-20 text-slate-400 no-print">
                <GraduationCap className="w-16 h-16 mx-auto text-slate-200 stroke-1 mb-2" />
                <p className="text-sm font-bold">শিক্ষার্থী ও পরীক্ষা নির্বাচন করুন ফলাফল দেখতে।</p>
              </div>
            ) : !reportCard ? (
              <div className="text-center py-20 text-slate-400">
                <p className="text-sm font-bold">ফলাফল তৈরি করা সম্ভব হয়নি।</p>
              </div>
            ) : (
              <div className="space-y-5">
                
                {/* 1. Visually stunning print-ready progress report template */}
                <div id="printable-report-card" className="bg-slate-50/50 border border-slate-150 rounded-2xl p-4 sm:p-6 shadow-xs relative">
                  
                  {/* Decorative School Banner & Header */}
                  <div className="text-center space-y-1 mb-5">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{schoolName}</h2>
                    <p className="text-xs sm:text-sm font-extrabold text-indigo-600 uppercase tracking-widest">{gradebookExam} - প্রগতি রিপোর্ট কার্ড</p>
                    <div className="h-1 w-20 bg-indigo-500 mx-auto rounded-full mt-2"></div>
                  </div>

                  {/* Student Details Card */}
                  <div className="grid grid-cols-2 gap-4 bg-white p-3.5 rounded-xl border border-slate-150 mb-5 text-xs font-bold text-slate-600 print-border">
                    <div className="space-y-1">
                      <p>👤 শিক্ষার্থীর নাম: <span className="text-slate-900 font-black">{currentGradebookStudent?.name}</span></p>
                      <p>🆔 রোল নম্বর: <span className="text-slate-900 font-black">{currentGradebookStudent ? toBengaliDigits(currentGradebookStudent.roll) : ''}</span></p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p>🏫 শ্রেণি: <span className="text-slate-900 font-black">{activeClassName}</span></p>
                      <p>🗓️ শিক্ষাবর্ষ: <span className="text-slate-900 font-black">২০২৬</span></p>
                    </div>
                  </div>

                  {/* Marks Table */}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print-border">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 text-xs font-extrabold">
                          <th className="py-2.5 px-3">বিষয়</th>
                          <th className="py-2.5 px-3 text-center">পূর্ণ নম্বর</th>
                          <th className="py-2.5 px-3 text-center">প্রাপ্ত নম্বর</th>
                          <th className="py-2.5 px-3 text-center">গ্রেড ও মন্তব্য</th>
                          {!isGuardian && <th className="py-2.5 px-3 text-center no-print">অ্যাকশন</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm font-semibold text-slate-700">
                        {reportCard.reportRows.map((row, index) => {
                          const hasScore = row.obtained !== null;
                          const pct = hasScore ? Math.round(((row.obtained || 0) / (row.total || 1)) * 100) : 0;
                          const { grade, remark, color } = hasScore ? getRemarksAndGrade(pct) : { grade: '-', remark: 'নম্বর দেওয়া হয়নি', color: 'text-slate-400 bg-slate-50' };

                          return (
                            <tr key={`${row.subject}-${index}`} className="hover:bg-slate-50/50 transition duration-150">
                              <td className="py-3 px-3 font-extrabold text-slate-800">{row.subject}</td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">
                                {row.total !== null ? toBengaliDigits(row.total) : '—'}
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-black text-slate-900">
                                {row.obtained !== null ? toBengaliDigits(row.obtained) : (
                                  <span className="text-slate-300 font-normal italic text-xs">এন্ট্রি নেই</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black border ${color}`}>
                                  {hasScore && <span className="font-mono">{grade}</span>}
                                  <span>{remark}</span>
                                </span>
                              </td>
                              {!isGuardian && (
                                <td className="py-2 px-3 text-center no-print">
                                  {hasScore ? (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteMark(row.id || '')}
                                      className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-1 rounded-lg transition cursor-pointer"
                                      title="নম্বর মুছুন"
                                    >
                                      <Trash2 className="w-4 h-4 mx-auto" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSubject(row.subject);
                                        setIsCustomSubject(false);
                                        if (currentGradebookStudent) {
                                          setSelectedRoll(currentGradebookStudent.roll);
                                        }
                                        // Scroll to top of forms if mobile
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                      }}
                                      className="text-indigo-600 hover:text-indigo-800 hover:underline text-[11px] font-extrabold cursor-pointer flex items-center gap-0.5 justify-center"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      নম্বর দিন
                                    </button>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary & Class Position Footer */}
                  {reportCard.hasSomeMarks ? (
                    <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Grand Total */}
                      <div className="bg-white p-3 rounded-xl border border-slate-150 flex items-center gap-3 print-border">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-500 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">সর্বমোট প্রাপ্ত নম্বর</p>
                          <h5 className="text-sm font-black text-slate-800 font-mono">
                            {toBengaliDigits(reportCard.grandTotalObtained)} / {toBengaliDigits(reportCard.grandTotalPossible)}
                          </h5>
                        </div>
                      </div>

                      {/* Average Percentage */}
                      <div className="bg-white p-3 rounded-xl border border-slate-150 flex items-center gap-3 print-border">
                        <div className="p-2 bg-emerald-50 rounded-lg text-emerald-500 shrink-0">
                          <UserCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">গড় শতকরা হার</p>
                          <h5 className="text-sm font-black text-emerald-600 font-mono">
                            {toBengaliDigits(reportCard.percentage)}%
                          </h5>
                        </div>
                      </div>

                      {/* Class Position / Rank */}
                      <div className="bg-white p-3 rounded-xl border border-slate-150 flex items-center gap-3 print-border">
                        <div className="p-2 bg-amber-50 rounded-lg text-amber-500 shrink-0">
                          <Trophy className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">শ্রেণিতে মেধাক্রম (পজিশন)</p>
                          <h5 className="text-sm font-black text-amber-700">
                            {reportCard.positionInClass} স্থান
                          </h5>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 text-center p-6 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                      <p className="text-slate-400 text-xs font-bold">এই পরীক্ষার কোনো বিষয়ের প্রাপ্ত নম্বর এখনো ডেটাবেজে যুক্ত করা হয়নি।</p>
                    </div>
                  )}

                  {/* Print-Only Signature Row */}
                  <div className="hidden print:flex justify-between items-center mt-12 pt-8 border-t border-dashed border-slate-300 text-xs font-bold text-slate-600">
                    <div>
                      <div className="h-6 w-32 border-b border-slate-400 mb-1 mx-auto"></div>
                      <p className="text-center">অভিভাবকের স্বাক্ষর</p>
                    </div>
                    <div>
                      <div className="h-6 w-32 border-b border-slate-400 mb-1 mx-auto"></div>
                      <p className="text-center">শ্রেণি শিক্ষকের স্বাক্ষর</p>
                    </div>
                    <div>
                      <div className="h-6 w-32 border-b border-slate-400 mb-1 mx-auto"></div>
                      <p className="text-center">প্রধান শিক্ষকের স্বাক্ষর</p>
                    </div>
                  </div>

                </div>

                {/* 2. Control Actions (WhatsApp & Print Buttons) */}
                <div className="flex flex-col sm:flex-row items-center gap-3 mt-4 no-print">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    disabled={!reportCard.hasSomeMarks}
                    className="w-full sm:w-1/2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:hover:bg-emerald-500 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.98] transition-all"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>WhatsApp-এ ফলাফল শেয়ার করুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    disabled={!reportCard.hasSomeMarks}
                    className="w-full sm:w-1/2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:hover:bg-slate-800 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.98] transition-all"
                  >
                    <Printer className="w-4 h-4" />
                    <span>প্রিন্ট / পিডিএফ ডাউনলোড করুন</span>
                  </button>
                </div>

              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
