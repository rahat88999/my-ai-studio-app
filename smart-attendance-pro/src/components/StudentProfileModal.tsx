/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student, AttendanceRecord, MarkRecord, LeaveRecord, LessonPerformanceRecord, AppSettings } from '../types';
import { X, Award, CheckCircle, XCircle, Calendar, GraduationCap, Home, Clock, Sparkles, Medal, BookOpen, Send, TrendingUp, Info, CreditCard } from 'lucide-react';
import { motion } from 'motion/react';

interface StudentProfileModalProps {
  student: Student | null;
  attendance: AttendanceRecord[];
  marks: MarkRecord[];
  leaves: LeaveRecord[];
  lessons?: LessonPerformanceRecord[];
  selectedDate: string;
  onClose: () => void;
  onEditStudent?: (id: string, name: string, roll: string, phone?: string, photo?: string) => void;
  settings?: AppSettings;
}

export default function StudentProfileModal({
  student,
  attendance,
  marks,
  leaves,
  lessons = [],
  selectedDate,
  onClose,
  onEditStudent,
  settings,
}: StudentProfileModalProps) {
  if (!student) return null;

  // Active Timeframe filter tab state
  const [activeTimeframe, setActiveTimeframe] = useState<'day' | 'week' | 'month' | 'year'>('month');

  // Local calendar reference date state
  const [localDate, setLocalDate] = useState(selectedDate);

  // Helper: Filter records based on timeframe relative to localDate or calendar view
  const getFilteredTimeframeData = (time: 'day' | 'week' | 'month' | 'year') => {
    const pDate = new Date(localDate);
    const studentRecords = attendance.filter((rec) => 
      rec.roll === student.roll && 
      (rec.classId || 'class1') === (student.classId || 'class1')
    );
    
    return studentRecords.filter((rec) => {
      if (time === 'day') {
        return rec.date === localDate;
      }
      
      const recDate = new Date(rec.date);
      const diffMs = pDate.getTime() - recDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      
      if (time === 'week') return diffDays >= 0 && diffDays < 7;
      if (time === 'month') return diffDays >= 0 && diffDays < 30;
      if (time === 'year') return diffDays >= 0 && diffDays < 365;
      return true;
    });
  };

  const getFilteredLessons = (time: 'day' | 'week' | 'month' | 'year') => {
    const pDate = new Date(localDate);
    const studentLessons = lessons.filter((l) => 
      l.roll === student.roll && 
      (l.classId || 'class1') === (student.classId || 'class1')
    );
    
    return studentLessons.filter((l) => {
      if (time === 'day') return l.date === localDate;
      
      const lDate = new Date(l.date);
      const diffMs = pDate.getTime() - lDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      
      if (time === 'week') return diffDays >= 0 && diffDays < 7;
      if (time === 'month') return diffDays >= 0 && diffDays < 30;
      if (time === 'year') return diffDays >= 0 && diffDays < 365;
      return true;
    });
  };

  // 1. Calculate general stats
  const allRecords = attendance.filter((rec) => 
    rec.roll === student.roll && 
    (rec.classId || 'class1') === (student.classId || 'class1')
  );
  const generalAttendancePct = allRecords.length > 0 
    ? Math.round((allRecords.filter((r) => r.status === '✅' || r.status === '⏰').length / allRecords.length) * 100) 
    : 100;

  // 2. Timeframe-specific calculations
  const timeframeRecords = getFilteredTimeframeData(activeTimeframe);
  const tfTotalDays = timeframeRecords.length;
  const tfPresentDays = timeframeRecords.filter((r) => r.status === '✅' || r.status === '⏰').length;
  const tfLateDays = timeframeRecords.filter((r) => r.status === '⏰').length;
  const tfAbsentDays = timeframeRecords.filter((r) => r.status === '❌').length;
  const tfLeaveDays = timeframeRecords.filter((r) => r.status === '🏠').length;
  const tfAttendancePct = tfTotalDays > 0 ? Math.round((tfPresentDays / tfTotalDays) * 100) : 100;

  // 3. Lessons data
  const tfLessons = getFilteredLessons(activeTimeframe);
  const tfTotalLessons = tfLessons.length;
  const tfGoodLessons = tfLessons.filter((l) => l.status === 'good').length;
  const tfAverageLessons = tfLessons.filter((l) => l.status === 'average').length;
  const tfGoodLessonsPct = tfTotalLessons > 0 ? Math.round((tfGoodLessons / tfTotalLessons) * 100) : 0;

  // 4. Gather exam marks & averages
  const studentMarks = marks.filter((m) => 
    m.roll === student.roll && 
    (m.classId || 'class1') === (student.classId || 'class1')
  );
  let totalObtained = 0;
  let totalPossible = 0;
  studentMarks.forEach((m) => {
    totalObtained += m.marks;
    totalPossible += m.total;
  });
  const avgMarksPct = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;

  const studentLeaves = leaves.filter((l) => 
    l.roll === student.roll && 
    (l.classId || 'class1') === (student.classId || 'class1')
  );

  // Performance badges (calculated from overall attendance to stay stable)
  let attendanceBadge = 'নিয়মিত অনুরাগী 🕊️';
  let attendanceBadgeColor = 'text-indigo-400 bg-indigo-950/40 border-indigo-900/45';
  if (generalAttendancePct >= 90) {
    attendanceBadge = 'উপস্থিতি তারকা 🌟';
    attendanceBadgeColor = 'text-emerald-400 bg-emerald-950/40 border-emerald-900/45';
  } else if (generalAttendancePct < 75) {
    attendanceBadge = 'বিশেষ অবলোকন প্রয়োজন ⚠️';
    attendanceBadgeColor = 'text-amber-400 bg-amber-950/40 border-amber-900/45';
  }

  let marksBadge = 'পরিশ্রমী সাধক 📚';
  let marksBadgeColor = 'text-slate-400 bg-slate-900/40 border-slate-850';
  if (studentMarks.length > 0) {
    if (avgMarksPct >= 80) {
      marksBadge = 'মেধাবী রত্ন 👑';
      marksBadgeColor = 'text-amber-400 bg-amber-950/40 border-amber-900/45';
    } else if (avgMarksPct >= 60) {
      marksBadge = 'অগ্রগামী শিক্ষার্থী 🎓';
      marksBadgeColor = 'text-indigo-400 bg-indigo-950/40 border-indigo-900/45';
    }
  } else {
    marksBadge = 'নতুন রিক্রুট 🌱';
    marksBadgeColor = 'text-teal-400 bg-teal-950/40 border-teal-900/45';
  }

  // Sparkline/progress offset calculations
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (tfAttendancePct / 100) * circumference;

  // WhatsApp individual group share handler
  const handleShareIndividualReport = () => {
    const timeframeText = {
      day: 'দৈনিক হাজিরা ও অগ্রগতি',
      week: 'সাপ্তাহিক সামগ্রিক কাজের অগ্রগতি',
      month: 'মাসিক কাজের খতিয়ান রিপোর্ট',
      year: 'বার্ষিক সামগ্রিক খতিয়ান রিপোর্ট'
    }[activeTimeframe];

    const timeLabel = {
      day: `আজকের তারিখ: ${localDate}`,
      week: `সাম্প্রতিক সময়সীমা: ৭ দিন (শেষ তারিখ: ${localDate})`,
      month: `সাম্প্রতিক সময়সীমা: ৩০ দিন (শেষ তারিখ: ${localDate})`,
      year: `বার্ষিক সময়সীমা: ৩৬৫ দিন (শেষ তারিখ: ${localDate})`
    }[activeTimeframe];

    const attendanceText = `${tfAttendancePct}% (${tfPresentDays} দিন উপস্থিত, ${tfAbsentDays} দিন অনুপস্থিত, ${tfLateDays} দিন দেরি)`;
    const lessonsText = tfTotalLessons > 0 
      ? `${tfTotalLessons} টির মধ্যে ${tfGoodLessons} টি পড়া উত্তম শুনিয়েছে (${tfGoodLessonsPct}% সাফল্য)` 
      : `এই সময়ে মূল্যায়ন করা হয়নি।`;
      
    const examText = studentMarks.length > 0
      ? `অর্জিত গড় স্কোর: ${avgMarksPct}% (${studentMarks.length} টি পরীক্ষা)`
      : `কোনো পরীক্ষা এখনও অনুষ্ঠিত হয়নি।`;

    const rawMessage = `*দারুল খবীর ইসলামীক স্কুল* 🏫
*শিক্ষার্থীর ব্যক্তিগত প্রগতি খতিয়ান* 📊

*ছাত্রের নাম:* ${student.name}
*রোল নম্বর:* ${student.roll} 
*আইডি নম্বর:* ${student.id}

📋 *রিপোর্টের ধরন:* ${timeframeText}
📅 *সময়/তারিখ:* ${timeLabel}

⭐ *হাজিরা বিবরণ:*
👉 ${attendanceText}

📖 *দৈনিক সবক পারফরম্যান্স:*
👉 ${lessonsText}

🏅 *পরীক্ষার সামরি স্কোর:*
👉 ${examText}

---
🤖 _সরাসরি শেয়ার করেছেন: রাইসুল ইসলাম রাহাত_ 💻`;

    const encodedMessage = encodeURIComponent(rawMessage);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      {/* Main Premium Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 15 }}
        transition={{ type: 'spring', damping: 26, stiffness: 360 }}
        className="relative bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 max-h-[92vh] flex flex-col z-10"
      >
        {/* Header - Slate Theme */}
        <div className="relative p-5 bg-slate-900 text-white shrink-0 overflow-hidden">
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-650/25 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-28 h-28 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
          <Sparkles className="absolute top-4 right-14 w-5 h-5 text-indigo-400/40 animate-pulse pointer-events-none" />

          <div className="flex items-center justify-between relative">
            <div className="flex items-center gap-4">
              <div className="relative group shrink-0">
                {student.photo ? (
                  <img
                    src={student.photo}
                    alt={student.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-700 shadow-inner"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-800 text-white flex flex-col items-center justify-center border border-slate-700 shadow-inner">
                    <span className="text-[9px] uppercase font-black tracking-wider text-slate-400 leading-none">রোল</span>
                    <span className="text-xl font-black font-sans leading-none mt-1 text-indigo-350">{student.roll}</span>
                  </div>
                )}
                {onEditStudent && (
                  <label className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition duration-150 text-[9px] text-white font-black select-none text-center leading-normal">
                    <span>ছবি</span>
                    <span>{student.photo ? 'বদলে নিন' : 'যোগ করুন'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const img = new Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              const MAX_SIZE = 150;
                              let width = img.width;
                              let height = img.height;
                              if (width > height) {
                                if (width > MAX_SIZE) {
                                  height *= MAX_SIZE / width;
                                  width = MAX_SIZE;
                                }
                              } else {
                                if (height > MAX_SIZE) {
                                  width *= MAX_SIZE / height;
                                  height = MAX_SIZE;
                                }
                              }
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              if (ctx) {
                                ctx.drawImage(img, 0, 0, width, height);
                                const compressedBase64 = canvas.toDataURL('image/png');
                                onEditStudent(student.id, student.name, student.roll, student.phone || '', compressedBase64);
                              }
                            };
                            img.src = event.target?.result as string;
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <div>
                <h3 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                  <span>{student.name}</span>
                  {student.photo && (
                    <span className="bg-indigo-500/30 text-indigo-300 text-[10px] px-1.5 py-0.5 rounded-lg font-black font-mono">
                      রোল {student.roll}
                    </span>
                  )}
                </h3>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5 font-mono flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>আইডি নম্বর: #{student.id}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-800 hover:bg-slate-755 text-slate-400 hover:text-white p-2 rounded-xl transition cursor-pointer border border-white/5 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Timeline Selector Filter Section (Day, Week, Month, Year) */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 shrink-0 space-y-3.5">
          <div className="flex items-center justify-between gap-1.5 bg-white p-1 rounded-2xl border border-slate-205/60 shadow-inner">
            {[
              { id: 'day', label: 'আজ' },
              { id: 'week', label: 'সপ্তাহ' },
              { id: 'month', label: 'মাস' },
              { id: 'year', label: 'বছর' },
            ].map((t) => {
              const isActive = activeTimeframe === t.id;
              return (
                <button
                   key={t.id}
                   type="button"
                   onClick={() => setActiveTimeframe(t.id as 'day' | 'week' | 'month' | 'year')}
                   className={`flex-1 text-center py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white font-black shadow-md'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Date reference field (Calendar layout) */}
          <div className="flex items-center justify-between gap-2.5 bg-white border border-slate-150 p-2.5 rounded-2xl">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <span className="text-[11px] font-extrabold text-slate-700">খতিয়ান রেফারেন্স তারিখ:</span>
            </div>
            <input
              type="date"
              value={localDate}
              onChange={(e) => setLocalDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-[11px] font-black text-slate-750 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 min-h-0 bg-slate-50/40 scrollbar-thin">
          
          {/* Achievements Badges */}
          <div className="flex flex-wrap gap-2">
            <span className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${attendanceBadgeColor}`}>
              {attendanceBadge}
            </span>
            <span className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${marksBadgeColor}`}>
              {marksBadge}
            </span>
          </div>

          {/* Timeframe Gauge Content */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span>উপস্থিতির প্রগতি খতিয়ান ({activeTimeframe === 'day' ? 'আজকের' : activeTimeframe === 'week' ? 'সাপ্তাহিক' : activeTimeframe === 'month' ? 'মাসিক' : 'বার্ষিক'})</span>
            </h4>
            
            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-xs flex flex-col sm:flex-row items-center gap-6">
              {/* Circular SVG Gauge */}
              <div className="relative flex items-center justify-center shrink-0">
                <svg className="w-24 h-24 transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="transparent"
                    stroke="#f1f5f9"
                    strokeWidth="7"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="transparent"
                    stroke={tfAttendancePct >= 80 ? '#10b981' : tfAttendancePct >= 65 ? '#f59e0b' : '#ef4444'}
                    strokeWidth="7"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-xl font-black text-slate-800 tracking-tighter sm:text-2xl font-sans">{tfAttendancePct}%</p>
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">হাজিরা</p>
                </div>
              </div>

              {/* Attendance metrics counts list */}
              <div className="flex-1 w-full grid grid-cols-2 gap-2.5">
                <div className="bg-emerald-50/40 rounded-xl p-2.5 border border-emerald-100/60 text-center">
                  <p className="text-[10px] text-emerald-600 font-extrabold">উপস্থিত</p>
                  <h5 className="text-sm font-black text-emerald-850 font-mono mt-0.5">{tfPresentDays} দিন</h5>
                </div>
                <div className="bg-rose-50/40 rounded-xl p-2.5 border border-rose-100/65 text-center">
                  <p className="text-[10px] text-rose-600 font-extrabold font-sans">অনুপস্থিত</p>
                  <h5 className="text-sm font-black text-rose-855 font-mono mt-0.5">{tfAbsentDays} দিন</h5>
                </div>
                <div className="bg-amber-50/40 rounded-xl p-2.5 border border-amber-250/50 text-center">
                  <p className="text-[10px] text-amber-600 font-extrabold">বিলম্ব</p>
                  <h5 className="text-sm font-black text-amber-850 font-mono mt-0.5">{tfLateDays} দিন</h5>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-center">
                  <p className="text-[10px] text-slate-500 font-extrabold">মোট দিবস</p>
                  <h5 className="text-sm font-black text-slate-800 font-mono mt-0.5">{tfTotalDays} দিন</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Lesson Performance Progress & Evaluations */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-teal-500" />
              <span>দৈনিক পড়া খতিয়ান ({activeTimeframe === 'day' ? 'আজকের' : activeTimeframe === 'week' ? 'সাপ্তাহিক' : activeTimeframe === 'month' ? 'মাসিক' : 'বার্ষিক'})</span>
            </h4>

            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-xs space-y-3">
              {tfTotalLessons === 0 ? (
                <div className="text-center py-4 text-slate-400">
                  <BookOpen className="w-8 h-8 mx-auto stroke-[1.25] mb-1 text-slate-300 animate-pulse" />
                  <p className="text-xs font-semibold">এই সময়সীমায় কোনো পড়া মূল্যায়ন রেকর্ড নেই।</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase">মোট পড়া শুনিয়েছে</p>
                      <h6 className="text-sm font-black text-slate-800 font-mono mt-0.5">{tfTotalLessons} বার</h6>
                    </div>
                    <div className="bg-emerald-50/40 rounded-2xl p-2.5 border border-emerald-100/40">
                      <p className="text-[9px] font-black text-emerald-600 uppercase">উত্তম হয়েছে</p>
                      <h6 className="text-sm font-black text-emerald-700 font-mono mt-0.5">{tfGoodLessons} বার ({tfGoodLessonsPct}%)</h6>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section: 12-Month Payment Ledger */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-amber-500" />
              <span>১২ মাসের বেতন খতিয়ান বিবরণী</span>
            </h4>

            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-xs space-y-3.5">
              {/* Fee Information Header */}
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">নির্ধারিত মাসিক বেতন</p>
                  <p className="text-base font-black text-slate-800">
                    ৳{(() => {
                      const baseFee = settings?.tuitionFees?.[student.classId || 'class1'] || 500;
                      const customFee = settings?.studentCustomFees?.[student.id];
                      const actualFee = customFee !== undefined ? customFee : baseFee;
                      const bnDigits: Record<string, string> = {
                        '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
                        '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
                      };
                      return actualFee.toString().split('').map(c => bnDigits[c] || c).join('');
                    })()}
                  </p>
                </div>

                {settings?.studentCustomFees?.[student.id] !== undefined && (
                  <div className="bg-amber-100 text-amber-800 text-[9px] font-black px-2.5 py-1 rounded-lg border border-amber-200">
                    👑 বিশেষ ছাড়কৃত বেতন হার
                  </div>
                )}
              </div>

              {/* 12 Months Status Dots Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {[
                  { id: '1', name: 'জানুয়ারি', short: 'জা' },
                  { id: '2', name: 'ফেব্রুয়ারি', short: 'ফে' },
                  { id: '3', name: 'মার্চ', short: 'মা' },
                  { id: '4', name: 'এপ্রিল', short: 'এ' },
                  { id: '5', name: 'মে', short: 'মে' },
                  { id: '6', name: 'জুন', short: 'জু' },
                  { id: '7', name: 'জুলাই', short: 'জু' },
                  { id: '8', name: 'আগস্ট', short: 'আ' },
                  { id: '9', name: 'সেপ্টেম্বর', short: 'সে' },
                  { id: '10', name: 'অক্টোবর', short: 'অ' },
                  { id: '11', name: 'নভেম্বর', short: 'ন' },
                  { id: '12', name: 'ডিসেম্বর', short: 'ডি' },
                ].map((m) => {
                  const record = settings?.paymentsMonthly?.[student.id]?.[m.id];
                  const isPaid = record?.status === 'paid';
                  return (
                    <div
                      key={m.id}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition ${
                        isPaid
                          ? 'bg-emerald-500/[0.04] border-emerald-200 text-emerald-800'
                          : 'bg-rose-500/[0.02] border-rose-100 text-rose-700'
                      }`}
                    >
                      <span className="text-[9px] font-black font-mono text-slate-400">{m.id.split('').map(c => ({
                        '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
                        '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
                      })[c] || c).join('')}</span>
                      <span className="text-[11px] font-extrabold leading-none">{m.name}</span>
                      <span className={`w-2 h-2 rounded-full mt-1 ${isPaid ? 'bg-emerald-500' : 'bg-rose-450 bg-rose-400'}`}></span>
                      <span className="text-[8px] font-bold opacity-80 mt-0.5">
                        {isPaid ? 'পরিশোধিত' : 'বকেয়া'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section: Exam performance chart progress */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              <span>পরীক্ষা ও বিষয় মূল্যায়ন অগ্রগতি</span>
            </h4>

            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-xs space-y-4">
              {studentMarks.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4 font-bold">কোনো পরীক্ষার রেকর্ড পাওয়া যায়নি।</p>
              ) : (
                <div className="space-y-3.5">
                  {studentMarks.slice(0, 3).map((m) => {
                    const pct = Math.round((m.marks / m.total) * 100);
                    return (
                      <div key={m.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-slate-700">{m.subject} <span className="text-[9px] text-slate-400 font-medium">({m.exam})</span></span>
                          <span className="font-mono text-slate-600 font-bold">{m.marks}/{m.total} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                          <div className="bg-slate-900 h-full rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* WhatsApp Share Card Footer Action Buttons */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={handleShareIndividualReport}
            className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white py-3 px-4 rounded-2xl font-black text-sm transition-all cursor-pointer active:scale-95 shadow-md flex items-center justify-center gap-2"
            style={{ boxShadow: '0 4px 15px rgba(37, 211, 102, 0.25)' }}
          >
            <Send className="w-4 h-4" />
            <span>এই অংশটি WhatsApp গ্রুপে শেয়ার করুন 💬</span>
          </button>
          
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-slate-850 hover:bg-slate-900 text-white font-extrabold py-3.5 rounded-2xl transition text-xs cursor-pointer select-none active:scale-95"
          >
            বন্ধ করুন
          </button>
        </div>
      </motion.div>
    </div>
  );
}
