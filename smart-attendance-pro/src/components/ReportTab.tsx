/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from 'react';
import { Student, AttendanceRecord, LeaveRecord } from '../types';
import {
  Share2,
  Users,
  CheckCircle,
  XCircle,
  Home,
  Send,
  Award,
  Calendar,
  Printer,
  TrendingUp,
  FileSpreadsheet,
  AlertCircle,
  ThumbsUp,
  Clock,
  Sparkles,
  Phone,
  MessageSquare,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toBengaliDigits } from '../utils';

interface ReportTabProps {
  students: Student[];
  attendance: AttendanceRecord[];
  leaves: LeaveRecord[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  rewardMsg: string;
  schoolName: string;
  schoolLogo?: string;
}

const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export default function ReportTab({
  students,
  attendance,
  leaves,
  selectedDate,
  setSelectedDate,
  rewardMsg,
  schoolName,
  schoolLogo,
}: ReportTabProps) {
  // Navigation for Daily vs Monthly reports
  const [subTab, setSubTab] = useState<'daily' | 'monthly'>('daily');

  // Month & Year state hooks for monthly report
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    const d = new Date(selectedDate);
    return isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  });
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const d = new Date(selectedDate);
    return isNaN(d.getTime()) ? new Date().getMonth() + 1 : d.getMonth() + 1;
  });

  // Helper: Convert status symbols to text labels
  const getStatusLabelText = (status: '✅' | '❌' | '⏰' | '🏠') => {
    if (status === '✅') return 'উপস্থিত';
    if (status === '❌') return 'অনুপস্থিত';
    if (status === '⏰') return 'বিলম্ব';
    if (status === '🏠') return 'ছুটি';
    return 'N/A';
  };

  // Helper: Get Day Name
  const getDayNameBengali = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return WEEKDAYS_BN[d.getDay()];
    } catch (e) {
      return '';
    }
  };

  const dayNameBengali = getDayNameBengali(selectedDate);

  // --- DAILY ATTENDANCE COMPUTATIONS ---
  const getAttendanceSummary = () => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;

    const list = students.map((stu) => {
      // Check approved leave
      const onLeave = leaves.some(
        (l) => stu.roll === l.roll && selectedDate >= l.startDate && selectedDate <= l.endDate
      );

      if (onLeave) {
        leave++;
        return { stu, status: '🏠' as const };
      }

      const rec = attendance.find((a) => a.date === selectedDate && a.roll === stu.roll);
      if (rec) {
        if (rec.status === '✅') present++;
        else if (rec.status === '❌') absent++;
        else if (rec.status === '⏰') late++;
        else if (rec.status === '🏠') leave++;
        return { stu, status: rec.status };
      } else {
        // Attendance not taken yet, default to absent for reports, or N/A
        absent++;
        return { stu, status: '❌' as const };
      }
    });

    return { present, absent, late, leave, list };
  };

  const { present, absent, late, leave, list: dailyList } = getAttendanceSummary();
  const totalStudents = students.length;
  const dailyAttendanceRate = totalStudents > 0 ? Math.round(((present + late) / totalStudents) * 100) : 0;

  const handleShareWhatsApp = () => {
    const listText = dailyList
      .map(
        (item) =>
          `📌 রোল ${item.stu.roll}. ${item.stu.name} - ${
            item.status === '✅'
              ? 'Present ✅'
              : item.status === '❌'
              ? 'Absent ❌'
              : item.status === '⏰'
              ? 'Late ⏰'
              : 'Leave 🏠'
          }`
      )
      .join('\n');

    const message = `📊 দৈনিক হাজিরা রিপোর্ট - ${schoolName} (আমপারা গ্রুপ)\n📅 তারিখ: ${selectedDate} (${dayNameBengali})\n━━━━━━━━━━━━━━━━━━\n👥 মোট ছাত্র-ছাত্রী: ${totalStudents} জন\n✅ উপস্থিত: ${present} জন\n⏰ বিলম্বে উপস্থিতি: ${late} জন\n❌ অনুপস্থিত: ${absent} জন\n🏠 চিকিৎসাধীন বা ছুটিতে: ${leave} জন\n📈 উপস্থিতির শতকরা হার: ${dailyAttendanceRate}%\n━━━━━━━━━━━━━━━━━━\n🏆 আজ বিশেষ বার্তা:\n${rewardMsg}\n━━━━━━━━━━━━━━━━━━\n\nবিস্তারিত হাজিরা তালিকা:\n${listText}`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'referrerPolicy=no-referrer');
  };

  // --- MONTHLY ATTENDANCE COMPUTATIONS ---
  const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
  
  // Find all unique dates on which attendance records exist in the system for this month
  const activeMonthDates = Array.from(
    new Set(
      attendance
        .filter((rec) => rec.date.startsWith(monthPrefix))
        .map((rec) => rec.date)
    )
  ).sort();

  // Process monthly data matrix
  const studentMonthlyReports = students.map((stu) => {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let leaveCount = 0;

    activeMonthDates.forEach((dateString) => {
      // Check leave
      const hasLeaveEnforcement = leaves.some(
        (l) => stu.roll === l.roll && dateString >= l.startDate && dateString <= l.endDate
      );

      const findRec = attendance.find((a) => a.date === dateString && a.roll === stu.roll);
      if (findRec) {
        if (findRec.status === '✅') presentCount++;
        else if (findRec.status === '❌') {
          if (hasLeaveEnforcement) leaveCount++;
          else absentCount++;
        }
        else if (findRec.status === '⏰') lateCount++;
        else if (findRec.status === '🏠') leaveCount++;
      } else {
        if (hasLeaveEnforcement) {
          leaveCount++;
        } else {
          absentCount++;
        }
      }
    });

    const activeDaysCount = activeMonthDates.length;
    const attendedDays = presentCount + lateCount;
    const percentage = activeDaysCount > 0 ? Math.round((attendedDays / activeDaysCount) * 100) : 0;

    return {
      student: stu,
      presentCount,
      absentCount,
      lateCount,
      leaveCount,
      percentage,
    };
  });

  const overallMonthlyAttendanceRate = studentMonthlyReports.length > 0
    ? Math.round(studentMonthlyReports.reduce((sum, item) => sum + item.percentage, 0) / studentMonthlyReports.length)
    : 0;

  // Sorting to find highest/lowest attendance performers
  const topMonthlyStudents = [...studentMonthlyReports].sort((a, b) => b.percentage - a.percentage);
  const lowestMonthlyStudents = [...studentMonthlyReports].sort((a, b) => a.percentage - b.percentage);

  const bestAttender = topMonthlyStudents.length > 0 ? topMonthlyStudents[0] : null;
  const lowestAttender = lowestMonthlyStudents.length > 0 ? lowestMonthlyStudents[0] : null;

  // Get printed timestamp
  const getPrintedDateStringBN = () => {
    const d = new Date();
    const formatted = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    return toBengaliDigits(formatted);
  };

  const getMonthlyPerformanceLabel = (rate: number) => {
    if (rate >= 90) return { label: 'অসাধারণ', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    if (rate >= 75) return { label: 'সন্তোষজনক', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
    if (rate >= 60) return { label: 'উন্নতি প্রয়োজন', color: 'bg-amber-100 text-amber-850 border-amber-250' };
    return { label: 'অগ্রহণযোগ্য ⚠️', color: 'bg-rose-100 text-rose-800 border-rose-200' };
  };

  return (
    <>
      {/* SCREEN UI INTERFACE (Hidden entirely during printing) */}
      <div className="no-print space-y-5">
        {/* Subtab Segment Selector */}
        <div className="flex bg-slate-100/80 p-1.5 rounded-2xl max-w-lg shadow-sm border border-slate-200/50">
          <button
            type="button"
            onClick={() => setSubTab('daily')}
            className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-extrabold text-[12.5px] transition-all cursor-pointer active:scale-97 select-none ${
              subTab === 'daily'
                ? 'bg-white text-slate-800 shadow-xs border border-slate-200/20'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            📋 দৈনিক হাজিরা রিপোর্ট
          </button>
          <button
            type="button"
            onClick={() => setSubTab('monthly')}
            className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-extrabold text-[12.5px] transition-all cursor-pointer active:scale-97 select-none ${
              subTab === 'monthly'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-700/10'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            📅 মাসিক রিপোর্ট ও PDF ডাউনলোড
          </button>
        </div>

        {/* DAILY REPORT SUB-TAB */}
        {subTab === 'daily' && (
          <div className="space-y-4">
            {/* Date Selector Header */}
            <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <span className="text-slate-800 font-extrabold text-[15px] block leading-none">রিপোর্ট দেখার তারিখ নির্ধারণ করুন:</span>
                  <span className="text-[10px] text-slate-400 block mt-1">ঐদিনের শিক্ষার্থীর দৈনিক হাজিরা সারসংক্ষেপ দেখতে পারবেন</span>
                </div>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-slate-50 border border-slate-205 rounded-xl px-4 py-2 text-slate-800 font-black text-xs shrink-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            {/* Stats Board */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {/* Total students */}
              <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-4 shadow-xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/40 flex items-center justify-center text-white shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-black tracking-wider uppercase">মোট শিক্ষার্থী</p>
                  <h3 className="text-lg font-black font-mono mt-0.5">{toBengaliDigits(totalStudents)} জন</h3>
                </div>
              </div>

              {/* Present card */}
              <div className="bg-emerald-50/75 border border-emerald-100 text-emerald-900 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs font-semibold">
                  <span>✅</span>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-600/95 font-black uppercase tracking-wider">উপস্থিত (দেরিসহ)</p>
                  <h3 className="text-lg font-black font-mono mt-0.5 text-emerald-700">
                    {toBengaliDigits(present + late)} জন
                  </h3>
                </div>
              </div>

              {/* Absent card */}
              <div className="bg-rose-50/75 border border-rose-100 text-rose-900 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs font-semibold">
                  <span>❌</span>
                </div>
                <div>
                  <p className="text-[10px] text-rose-600/95 font-black uppercase tracking-wider">অনুপস্থিত</p>
                  <h3 className="text-lg font-black font-mono mt-0.5 text-rose-700">{toBengaliDigits(absent)} জন</h3>
                </div>
              </div>

              {/* Leaves card */}
              <div className="bg-indigo-50/75 border border-indigo-100 text-indigo-900 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-xs font-semibold">
                  <span>🏠</span>
                </div>
                <div>
                  <p className="text-[10px] text-indigo-600/95 font-black uppercase tracking-wider">ছুটিতে</p>
                  <h3 className="text-lg font-black font-mono mt-0.5 text-indigo-700">{toBengaliDigits(leave)} জন</h3>
                </div>
              </div>
            </div>

            {/* Attendance Goal Percentage Bar */}
            <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60">
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <span className="text-xs font-black text-slate-700">📈 আজকের ক্লাসের উপস্থিতির অগ্রগতি হার</span>
                  <p className="text-[10px] text-slate-400 mt-0.5">নিবন্ধিত শিক্ষার্থীর তুলনায় উপস্থিত থাকা ছাত্র-ছাত্রীর শতক কোটা</p>
                </div>
                <span className="text-sm font-black text-emerald-600 font-mono bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100/50">
                  {toBengaliDigits(dailyAttendanceRate)}%
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${dailyAttendanceRate}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="bg-emerald-500 h-full rounded-full"
                />
              </div>
            </div>

            {/* Reward Message Notice */}
            {rewardMsg && (
              <div className="bg-amber-50/70 rounded-2xl p-4.5 shadow-xs border border-amber-200/60 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-amber-805 font-black">🏆 আজকের বিশেষ অনুপ্রেরণামূলক পুরস্কার বার্তা:</p>
                  <p className="text-[13px] text-amber-900 font-bold mt-1 leading-normal">{rewardMsg}</p>
                </div>
              </div>
            )}

            {/* Students Status List */}
            <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60">
              <h4 className="text-[15px] font-extrabold text-slate-800 mb-3 border-b border-slate-100 pb-3 flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-4 bg-emerald-500 rounded-full inline-block"></span>
                <span>আজকের হাজিরা বিস্তারিত তালিকা ({selectedDate})</span>
              </h4>

              <div className="divide-y divide-slate-100/80 max-h-[350px] overflow-y-auto pr-1">
                {dailyList.map((item) => {
                  let badgeBg = 'bg-slate-100 text-slate-600 border-slate-200';
                  let label = 'N/A';

                  if (item.status === '✅') {
                    badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-150';
                    label = 'উপস্থিত';
                  } else if (item.status === '❌') {
                    badgeBg = 'bg-rose-50 text-rose-700 border-rose-150';
                    label = 'অনুপস্থিত';
                  } else if (item.status === '⏰') {
                    badgeBg = 'bg-amber-50 text-amber-705 border-amber-200';
                    label = 'দেরি';
                  } else if (item.status === '🏠') {
                    badgeBg = 'bg-indigo-50 text-indigo-700 border-indigo-150';
                    label = 'ছুটি';
                  }

                  return (
                    <div key={item.stu.id} className="py-3 flex items-center justify-between text-sm transition hover:bg-slate-50/40 rounded-xl px-1.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-slate-400 text-xs font-black w-6">#{toBengaliDigits(item.stu.roll)}</span>
                        <span className="font-extrabold text-slate-800 truncate">{item.stu.name}</span>
                      </div>
                      <div className={`text-xs font-black px-3 py-1.5 rounded-full border shadow-xs flex items-center gap-1 shrink-0 ${badgeBg}`}>
                        <span>{item.status}</span>
                        <span>{label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Absent Students Detailed Section */}
            <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60">
              <h4 className="text-[15px] font-extrabold text-slate-800 mb-1 flex items-center gap-1.5 select-none text-rose-600">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
                <span>অনুপস্থিত শিক্ষার্থীদের বিস্তারিত তালিকা ({selectedDate})</span>
              </h4>
              <p className="text-[10px] text-slate-400 mb-3 ml-6.5">
                আজকে যারা অনুপস্থিত, তাদের অভিভাবকদের সাথে সরাসরি ফোনে বা এসএমএসে যোগাযোগ করুন
              </p>

              {dailyList.filter(item => item.status === '❌').length === 0 ? (
                <div className="py-6 text-center bg-emerald-50/30 rounded-2xl border border-emerald-100/50">
                  <p className="text-emerald-700 font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <span>🌟</span> আলহামদুলিল্লাহ্‌! আজকের দিনে কোনো শিক্ষার্থী অনুপস্থিত নেই।
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-150 max-h-[350px] overflow-y-auto pr-1">
                  {dailyList.filter(item => item.status === '❌').map((item) => (
                    <div key={item.stu.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm transition hover:bg-rose-50/10 rounded-xl px-1.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-sans font-black text-rose-600 text-xs bg-rose-50 px-2 py-1 rounded-lg shrink-0 mt-0.5 animate-pulse">
                          রোল {toBengaliDigits(item.stu.roll)}
                        </span>
                        <div className="min-w-0">
                          <span className="font-extrabold text-slate-800 block text-sm">{item.stu.name}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">আইডি: {item.stu.id}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {item.stu.phone ? (
                          <>
                            <span className="text-[11px] font-black font-mono text-slate-500 bg-slate-100/70 px-2.5 py-1 rounded-lg border border-slate-200/50 mr-1">
                              📞 {item.stu.phone}
                            </span>
                            <a
                              href={`tel:${item.stu.phone}`}
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-2 rounded-xl border border-emerald-200 transition-all active:scale-90"
                              title="অভিভাবককে সরাসরি ফোন করুন"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`https://wa.me/${item.stu.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-2 rounded-xl border border-indigo-200 transition-all active:scale-90"
                              title="অভিভাবককে WhatsApp বার্তা পাঠান"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          </>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/50 leading-relaxed">
                            ⚠️ অভিভাবকের মোবাইল নম্বর দেওয়া নেই
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 select-none">
              {/* Print Button */}
              <button
                type="button"
                onClick={() => window.print()}
                className="text-sm bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-850 hover:to-indigo-900 text-white py-3.5 px-4 rounded-2xl font-black shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-95"
              >
                <Printer className="w-4 h-4 shrink-0 text-slate-300" />
                <span>আজকের রিপোর্ট প্রিন্ট বা PDF ডাউনলোড</span>
              </button>

              {/* WhatsApp Button */}
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="text-sm bg-[#25D366] hover:bg-[#20ba59] text-white py-3.5 px-4 rounded-2xl font-black shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-95"
                style={{ boxShadow: '0 8px 24px rgba(37, 211, 102, 0.15)' }}
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>গ্রুপে WhatsApp হাজিরা পাঠান</span>
              </button>
            </div>
          </div>
        )}

        {/* MONTHLY REPORT SUB-TAB */}
        {subTab === 'monthly' && (
          <div className="space-y-4">
            {/* Year & Month Selection Header */}
            <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <span className="text-slate-850 font-extrabold text-[15px] block leading-none">মাসিক হাজিরা রিপোর্ট পোর্টাল</span>
                  <span className="text-[10px] text-slate-400 block mt-1">শিক্ষার্থীর মাসব্যাপী সামগ্রিক মেধার উপস্থিতির অনুপাত পর্যবেক্ষণ</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* Year Dropdown */}
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-800 font-extrabold text-xs focus:outline-none cursor-pointer"
                >
                  <option value={2025}>২০২৫</option>
                  <option value={2026}>২০২৬</option>
                  <option value={2027}>২০২৭</option>
                  <option value={2028}>২০২৮</option>
                </select>

                {/* Month Dropdown */}
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-800 font-extrabold text-xs focus:outline-none cursor-pointer w-32"
                >
                  {MONTHS_BN.map((m, index) => (
                    <option key={index + 1} value={index + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Check if attendance exists for the selected month */}
            {activeMonthDates.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-150 select-none">
                <div className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-3.5 shadow-inner">
                  <Calendar className="w-6 h-6 text-slate-350 stroke-[1.5]" />
                </div>
                <h5 className="text-base font-extrabold text-slate-700">এই মাসে কোনো হাজিরা রেকর্ড নেই!</h5>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  {MONTHS_BN[selectedMonth - 1]} {toBengaliDigits(selectedYear)}-তে কোনো শ্রেণির হাজিরা এখনো লিপিবদ্ধ করা হয়নি। হাজিরা রেকর্ড শুরু করতে পূর্ববর্তী পেজে ফিরে দিন নির্বাচন করুন।
                </p>
              </div>
            ) : (
              <>
                {/* Monthly Bento Stats Overview */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Total Working Days */}
                  <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-slate-300" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-black tracking-wider uppercase">মোট কার্যদিবস</p>
                      <h3 className="text-base font-black font-semibold mt-0.5">{toBengaliDigits(activeMonthDates.length)} দিন</h3>
                    </div>
                  </div>

                  {/* Avg Attendance Rate */}
                  <div className="bg-emerald-50/70 border border-emerald-100 text-emerald-900 rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-inner">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-emerald-600 font-black tracking-wider uppercase">গড় উপস্থিতির হার</p>
                      <h3 className="text-base font-black font-semibold mt-0.5 text-emerald-700">{toBengaliDigits(overallMonthlyAttendanceRate)}%</h3>
                    </div>
                  </div>

                  {/* Best Attender */}
                  <div className="bg-indigo-50/70 border border-indigo-100 text-indigo-900 rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5 col-span-2">
                    <div className="w-10 h-10 rounded-xl bg-indigo-505 bg-indigo-505 bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-amber-300 fill-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-indigo-650 font-black tracking-wider uppercase">সর্বোচ্চ উপস্থিতি (সেরা ছাত্র)</p>
                      <h3 className="text-sm font-black text-indigo-950 mt-0.5 truncate leading-tight">
                        {bestAttender ? `${bestAttender.student.name} (${toBengaliDigits(bestAttender.percentage)}%)` : 'পাওয়া যায়নি'}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Subtitle Progress Meter */}
                <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-xs font-black text-slate-700">📋 উপস্থিতির মাসব্যাপী সামগ্রিক হার</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">সব শিক্ষার্থীর গড় হিসাব: {toBengaliDigits(overallMonthlyAttendanceRate)}%</p>
                    </div>
                    <span className="text-xs font-black font-mono px-2.5 py-1 rounded-full bg-slate-100 text-slate-705 border border-slate-200">
                      {toBengaliDigits(overallMonthlyAttendanceRate)} / ১০০%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${overallMonthlyAttendanceRate}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        overallMonthlyAttendanceRate >= 85 ? 'bg-emerald-500' :
                        overallMonthlyAttendanceRate >= 70 ? 'bg-indigo-600' :
                        overallMonthlyAttendanceRate >= 50 ? 'bg-amber-500' :
                        'bg-rose-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Detailed Student Ledger List Table */}
                <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/60 overflow-hidden">
                  <h4 className="text-[15px] font-extrabold text-slate-800 mb-4 border-b border-slate-100 pb-3.5 flex items-center gap-1.5 select-none">
                    <span className="w-1.5 h-4 bg-emerald-600 rounded-full inline-block"></span>
                    <span>মাসিক উপস্থিতির বিস্তারিত বিবরণী তালিকা</span>
                  </h4>

                  {/* Responsive Scroll pane */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-150 text-slate-600 font-extrabold text-center select-none uppercase tracking-wider">
                          <th className="py-3 px-2 text-center rounded-l-xl">রোল</th>
                          <th className="py-3 px-3 text-left">শিক্ষার্থীর নাম</th>
                          <th className="py-3 px-2 text-center">উপস্থিত (✅)</th>
                          <th className="py-3 px-2 text-center">দেরি (⏰)</th>
                          <th className="py-3 px-2 text-center">অনুপস্থিত (❌)</th>
                          <th className="py-3 px-2 text-center">ছুটি (🏠)</th>
                          <th className="py-3 px-1 text-center">মোট ক্লাস</th>
                          <th className="py-3 px-2 text-center">শতকরা হার</th>
                          <th className="py-3 px-3 text-center rounded-r-xl">শ্রেণী মান</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                        {studentMonthlyReports.map((row) => {
                          const performance = getMonthlyPerformanceLabel(row.percentage);
                          return (
                            <tr key={row.student.id} className="hover:bg-slate-50/50 transition duration-150">
                              <td className="py-3 px-2 text-center font-mono text-slate-400 font-black">
                                #{toBengaliDigits(row.student.roll)}
                              </td>
                              <td className="py-3 px-3 text-left font-extrabold text-slate-800 whitespace-nowrap">
                                {row.student.name}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-emerald-600 font-bold">
                                {toBengaliDigits(row.presentCount)}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-amber-600 font-bold">
                                {toBengaliDigits(row.lateCount)}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-rose-500 font-bold">
                                {toBengaliDigits(row.absentCount)}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-indigo-500 font-bold">
                                {toBengaliDigits(row.leaveCount)}
                              </td>
                              <td className="py-3 px-1 text-center font-mono text-slate-505 bg-slate-50 rounded-lg py-1">
                                {toBengaliDigits(activeMonthDates.length)}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-900 font-black">
                                {toBengaliDigits(row.percentage)}%
                              </td>
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                <span className={`px-2 py-1 rounded-full text-[10px] font-black border uppercase ${performance.color}`}>
                                  {performance.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Print Monthly Button */}
                <div className="pt-2 select-none">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full text-base bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 px-4 rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition cursor-pointer active:scale-97"
                    style={{ boxShadow: '0 8px 24px rgba(16, 185, 129, 0.18)' }}
                  >
                    <Printer className="w-5 h-5 shrink-0" />
                    <span>📥 মাসিক রিপোর্ট প্রিন্ট / PDF ডাউনলোড</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* --- OFFICIAL ARCHIVAL PRINT LAYOUTS (Invisible on Screen, Visible on Printing) --- */}

      {/* 1. DAILY PRINT REPORT */}
      {subTab === 'daily' && (
        <div className="hidden print:block font-sans text-[#1e293b] bg-white p-8 w-full max-w-4xl mx-auto leading-relaxed">
          {/* Main Institution Title banner */}
          <div className="flex flex-col items-center justify-center text-center space-y-1.5 border-b-2 border-slate-900 pb-5">
            {schoolLogo && (
              <img
                src={schoolLogo}
                alt="School Logo"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain mb-1"
              />
            )}
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{schoolName}</h1>
            <p className="text-sm font-semibold text-slate-650">আমপারা কোরআন শিক্ষা বিভাগ</p>
            <h2 className="text-base font-black px-4 py-1 bg-slate-100 rounded-md inline-block text-slate-800 uppercase mt-2">
              দৈনিক শিক্ষার্থী উপস্থিতি প্রতিবেদন
            </h2>
            <div className="text-xs text-slate-500 font-bold pt-1 flex items-center justify-center gap-4">
              <span>📅 তারিখ: {toBengaliDigits(selectedDate)} ({dayNameBengali})</span>
              <span>•</span>
              <span>মুদ্রণ তারিখ: {getPrintedDateStringBN()}</span>
            </div>
          </div>

          {/* Quick Analytical Summary table */}
          <div className="grid grid-cols-4 gap-3 border border-slate-400 rounded-md p-4 bg-slate-50 mt-6 print-page-break">
            <div className="text-center">
              <p className="text-[10px] text-slate-500 font-bold uppercase">মোট শিক্ষার্থী</p>
              <h4 className="text-sm font-black text-slate-900 font-mono mt-0.5">{toBengaliDigits(totalStudents)} জন</h4>
            </div>
            <div className="text-center border-l border-slate-300">
              <p className="text-[10px] text-emerald-600 font-bold uppercase">উপস্থিত (দেরিসহ)</p>
              <h4 className="text-sm font-black text-emerald-700 font-mono mt-0.5">{toBengaliDigits(present + late)} জন</h4>
            </div>
            <div className="text-center border-l border-slate-300">
              <p className="text-[10px] text-rose-500 font-bold uppercase">অনুপস্থিত</p>
              <h4 className="text-sm font-black text-rose-600 font-mono mt-0.5">{toBengaliDigits(absent)} জন</h4>
            </div>
            <div className="text-center border-l border-slate-300">
              <p className="text-[10px] text-indigo-650 font-bold uppercase">উপস্থিতির হার</p>
              <h4 className="text-sm font-black text-indigo-700 font-mono mt-0.5">{toBengaliDigits(dailyAttendanceRate)}%</h4>
            </div>
          </div>

          {rewardMsg && (
            <div className="mt-4 p-3 border border-slate-300 bg-amber-50/20 text-xs rounded">
              <h5 className="font-extrabold text-slate-900 mb-0.5">🏆 বিশেষ আজকের পুরস্কার ঘোষণা:</h5>
              <p className="font-semibold text-slate-800">{rewardMsg}</p>
            </div>
          )}

          {/* Full Grid Daily Details roster */}
          <div className="mt-6">
            <table className="w-full text-xs text-center border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-extrabold border-b border-slate-400">
                  <th className="border border-slate-400 px-3 py-2 w-16">রোল</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">শিক্ষার্থীর নাম</th>
                  <th className="border border-slate-400 px-3 py-2 w-28">উপস্থিতি স্ট্যাটাস</th>
                  <th className="border border-slate-400 px-3 py-2 text-left w-52">মন্তব্য</th>
                </tr>
              </thead>
              <tbody className="font-medium text-slate-800">
                {dailyList.map((item) => (
                  <tr key={item.stu.id} className="border-b border-slate-300">
                    <td className="border border-slate-400 px-3 py-2 font-mono font-bold">
                      {toBengaliDigits(item.stu.roll)}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 text-left font-bold text-slate-900">
                      {item.stu.name}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 font-bold">
                      {item.status} {getStatusLabelText(item.status)}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 text-left text-[11px] text-slate-550 italic">
                      {item.status === '✅' ? 'সঠিক সময়ে উপস্থিত' : item.status === '⏰' ? 'আজ ক্লাসে দেরি হয়েছে' : item.status === '🏠' ? 'অনুমোদিত ছুটির আবেদন' : 'ক্লাসে অনুপস্থিত'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verification Signature seal area */}
          <div className="mt-16 flex items-center justify-between text-xs font-bold pt-8 border-t border-slate-200 print-page-break">
            <div className="text-center w-48">
              <div className="border-b border-slate-400 w-full mb-1.5 h-6"></div>
              <span>শ্রেণী শিক্ষকের স্বাক্ষর</span>
            </div>
            <div className="text-center text-[10px] text-slate-400 font-medium">
              <span>রিপোর্ট জেনারেটেড বাই: স্মার্ট হাজিরা পোর্টাল</span>
            </div>
            <div className="text-center w-48">
              <div className="border-b border-slate-400 w-full mb-1.5 h-6"></div>
              <span>প্রধান শিক্ষকের স্বাক্ষর</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. MONTHLY PRINT REPORT */}
      {subTab === 'monthly' && (
        <div className="hidden print:block font-sans text-[#1e293b] bg-white p-8 w-full max-w-4xl mx-auto leading-relaxed">
          {/* Main Institution Title banner */}
          <div className="flex flex-col items-center justify-center text-center space-y-1.5 border-b-2 border-slate-900 pb-5">
            {schoolLogo && (
              <img
                src={schoolLogo}
                alt="School Logo"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain mb-1"
              />
            )}
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{schoolName}</h1>
            <p className="text-sm font-semibold text-slate-650">আমপারা কোরআন শিক্ষা বিভাগ</p>
            <h2 className="text-base font-black px-4 py-1 bg-slate-100 rounded-md inline-block text-slate-800 uppercase mt-2">
              মাসিক শিক্ষার্থী উপস্থিতি প্রতিবেদন
            </h2>
            <div className="text-xs text-slate-500 font-bold pt-1 flex items-center justify-center gap-4">
              <span>📅 মাস: {MONTHS_BN[selectedMonth - 1]} {toBengaliDigits(selectedYear)}</span>
              <span>•</span>
              <span>মোট ক্লাস দিন: {toBengaliDigits(activeMonthDates.length)} দিন</span>
              <span>•</span>
              <span>মুদ্রণ তারিখ: {getPrintedDateStringBN()}</span>
            </div>
          </div>

          {/* Quick Analytical Summary table */}
          <div className="grid grid-cols-4 gap-3 border border-slate-400 rounded-md p-4 bg-slate-50 mt-6 print-page-break">
            <div className="text-center">
              <p className="text-[10px] text-slate-550 font-bold uppercase">মোট শিক্ষার্থী</p>
              <h4 className="text-sm font-black text-slate-900 font-mono mt-0.5">{toBengaliDigits(studentMonthlyReports.length)} জন</h4>
            </div>
            <div className="text-center border-l border-slate-300">
              <p className="text-[10px] text-slate-555 font-bold uppercase">মোট কার্যদিবস</p>
              <h4 className="text-sm font-black text-slate-900 font-mono mt-0.5">{toBengaliDigits(activeMonthDates.length)} দিন</h4>
            </div>
            <div className="text-center border-l border-slate-300">
              <p className="text-[10px] text-emerald-600 font-bold uppercase">গড় উপস্থিতির হার</p>
              <h4 className="text-sm font-black text-emerald-700 font-mono mt-0.5">{toBengaliDigits(overallMonthlyAttendanceRate)}%</h4>
            </div>
            <div className="text-center border-l border-slate-300 min-w-0">
              <p className="text-[10px] text-indigo-650 font-bold uppercase">সর্বোচ্চ উপস্থিতি</p>
              <h4 className="text-xs font-black text-indigo-750 mt-0.5 truncate px-1">
                {bestAttender ? bestAttender.student.name : 'N/A'}
              </h4>
            </div>
          </div>

          {/* Full Grid Monthly Details table */}
          <div className="mt-6">
            <table className="w-full text-xs text-center border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-400">
                  <th className="border border-slate-400 px-2 py-2 w-14">রোল</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">শিক্ষার্থীর নাম</th>
                  <th className="border border-slate-400 px-2 py-2 w-14">উপস্থিত (✅)</th>
                  <th className="border border-slate-400 px-2 py-2 w-14">দেরি (⏰)</th>
                  <th className="border border-slate-400 px-2 py-2 w-14">অনুপস্থিত (❌)</th>
                  <th className="border border-slate-400 px-2 py-2 w-14">ছুটি (🏠)</th>
                  <th className="border border-slate-400 px-2 py-2 w-16">মোট ক্লাস</th>
                  <th className="border border-slate-400 px-2 py-2 w-20">শতকরা হার</th>
                  <th className="border border-slate-400 px-2 py-2 w-24">শ্রেণী মূল্যায়ন</th>
                </tr>
              </thead>
              <tbody className="medium text-slate-800">
                {studentMonthlyReports.map((row) => (
                  <tr key={row.student.id} className="border-b border-slate-300">
                    <td className="border border-slate-400 px-2 py-2 font-mono font-bold">
                      {toBengaliDigits(row.student.roll)}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 text-left font-bold text-slate-900">
                      {row.student.name}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono">
                      {toBengaliDigits(row.presentCount)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono">
                      {toBengaliDigits(row.lateCount)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono">
                      {toBengaliDigits(row.absentCount)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono">
                      {toBengaliDigits(row.leaveCount)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono bg-slate-50">
                      {toBengaliDigits(activeMonthDates.length)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-mono font-bold text-slate-950">
                      {toBengaliDigits(row.percentage)}%
                    </td>
                    <td className="border border-slate-400 px-2 py-2 font-bold text-[11px]">
                      {getMonthlyPerformanceLabel(row.percentage).label}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verification Signature seal area */}
          <div className="mt-16 flex items-center justify-between text-xs font-bold pt-8 border-t border-slate-200 print-page-break">
            <div className="text-center w-48">
              <div className="border-b border-slate-400 w-full mb-1.5 h-6"></div>
              <span>শ্রেণী শিক্ষকের স্বাক্ষর</span>
            </div>
            <div className="text-center text-[10px] text-slate-400 font-medium">
              <span>রিপোর্ট জেনারেটেড বাই: স্মার্ট হাজিরা পোর্টাল</span>
            </div>
            <div className="text-center w-48">
              <div className="border-b border-slate-400 w-full mb-1.5 h-6"></div>
              <span>প্রধান শিক্ষকের স্বাক্ষর</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
