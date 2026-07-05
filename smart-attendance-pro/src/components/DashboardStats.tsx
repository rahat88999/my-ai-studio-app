/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Student, AttendanceRecord, LeaveRecord, LessonPerformanceRecord, DiaryRecord } from '../types';
import { Users, BookOpen, FileText, Home } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardStatsProps {
  students: Student[];
  attendance: AttendanceRecord[];
  leaves: LeaveRecord[];
  lessons: LessonPerformanceRecord[];
  diary: DiaryRecord[];
  selectedDate: string;
}

export default function DashboardStats({
  students,
  attendance,
  leaves,
  lessons,
  diary,
  selectedDate,
}: DashboardStatsProps) {
  const totalStudents = students.length;

  // 1. Attendance rate calculations
  const todayAttendance = attendance.filter((a) => a.date === selectedDate);
  const presentCount = todayAttendance.filter((a) => a.status === '✅' || a.status === '⏰').length;
  const attendanceRate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

  // 2. Class diary status
  const hasDiaryValue = diary.some((d) => d.date === selectedDate && d.content.trim().length > 0);

  // 3. Lessons feedback coverage
  const todayLessonsCount = lessons.filter((l) => l.date === selectedDate && l.status !== 'not_given').length;
  const lessonEvalRate = totalStudents > 0 ? Math.round((todayLessonsCount / totalStudents) * 100) : 0;

  // 4. Active leaves
  const activeLeavesCount = leaves.filter(
    (l) => selectedDate >= l.startDate && selectedDate <= l.endDate
  ).length;

  // Streak calculations / Fun teacher metric
  const streakDays = Math.min(7, Math.max(1, Math.round(attendanceRate / 15)));

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 select-none mb-1 sm:mb-2"
    >
      {/* 1. Attendances Card */}
      <div className="bg-linear-to-b from-emerald-500/10 to-transparent border border-emerald-500/15 rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between hover:scale-[1.01] transition-all bg-white shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-black text-emerald-600 uppercase tracking-wider">উপস্থিতি হার</span>
          <div className="p-1 sm:p-1.5 bg-emerald-500/10 text-emerald-600 rounded-lg sm:rounded-xl">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <h4 className="text-xl sm:text-2xl font-black text-slate-800 font-sans tracking-tight">
            {todayAttendance.length === 0 ? '০%' : `${attendanceRate}%`}
          </h4>
          <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 leading-normal truncate">
            {todayAttendance.length === 0 ? 'হাজিরা নেওয়া হয়নি ⏳' : `${presentCount} জন উপস্থিত`}
          </p>
        </div>
        <div className="mt-2 w-full bg-slate-100 h-1 sm:h-1.5 rounded-full overflow-hidden">
          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${todayAttendance.length === 0 ? 0 : attendanceRate}%` }} />
        </div>
      </div>

      {/* 2. Lessons Card */}
      <div className="bg-linear-to-b from-purple-500/10 to-transparent border border-purple-500/15 rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between hover:scale-[1.01] transition-all bg-white shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-black text-purple-600 uppercase tracking-wider">পড়া মূল্যায়ন</span>
          <div className="p-1 sm:p-1.5 bg-purple-500/10 text-purple-600 rounded-lg sm:rounded-xl">
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <h4 className="text-xl sm:text-2xl font-black text-slate-800 font-sans tracking-tight">
            {!lessons.some((l) => l.date === selectedDate) ? '০%' : `${lessonEvalRate}%`}
          </h4>
          <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 leading-normal truncate">
            {!lessons.some((l) => l.date === selectedDate) ? 'সবক রেকর্ড নেই ⌛' : `${todayLessonsCount} জন শুনিয়েছেন`}
          </p>
        </div>
        <div className="mt-2 w-full bg-slate-100 h-1 sm:h-1.5 rounded-full overflow-hidden">
          <div className="bg-purple-500 h-full rounded-full" style={{ width: `${!lessons.some((l) => l.date === selectedDate) ? 0 : lessonEvalRate}%` }} />
        </div>
      </div>

      {/* 3. Class Diary Card */}
      <div className="bg-linear-to-b from-sky-500/10 to-transparent border border-sky-500/15 rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between hover:scale-[1.01] transition-all bg-white shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-black text-sky-600 uppercase tracking-wider">ডায়েরি অগ্রগতি</span>
          <div className="p-1 sm:p-1.5 bg-sky-500/10 text-sky-600 rounded-lg sm:rounded-xl">
            <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <h4 className="text-lg sm:text-xl font-black text-slate-800 font-sans tracking-tight flex items-center gap-1">
            {hasDiaryValue ? 'লিপিবদ্ধ ✅' : 'ফাঁকা 📝'}
          </h4>
          <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 leading-normal truncate">শ্রেণির বাড়ির পড়া</p>
        </div>
        <div className="mt-2 h-2.5 flex items-center">
          <span className={`w-2 h-2 rounded-full ${hasDiaryValue ? 'bg-sky-500 shadow-sm shadow-sky-300' : 'bg-slate-300'} inline-block shrink-0`}></span>
          <span className="text-[9px] font-black text-slate-400 ml-1 truncate">{hasDiaryValue ? 'পড়া সম্পন্ন' : 'আজ লেখা হয়নি'}</span>
        </div>
      </div>

      {/* 4. Active Leaves Card */}
      <div className="bg-linear-to-b from-amber-500/10 to-transparent border border-amber-500/15 rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between hover:scale-[1.01] transition-all bg-white shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-black text-amber-600 uppercase tracking-wider">ছুটি ও ওজর</span>
          <div className="p-1 sm:p-1.5 bg-amber-500/10 text-amber-600 rounded-lg sm:rounded-xl">
            <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <h4 className="text-xl sm:text-2xl font-black text-slate-800 font-sans tracking-tight">
            {activeLeavesCount} জন
          </h4>
          <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 leading-normal truncate">মঞ্জুরকৃত ছুটি</p>
        </div>
        <div className="mt-2 h-4 sm:h-5 flex items-center justify-between text-[8px] sm:text-[9px] font-black text-amber-600 bg-amber-50 rounded px-1.5 select-none leading-none">
          <span className="flex items-center gap-0.5">🔥 {streakDays === 7 ? 'গোল্ডেন' : 'অসাধারণ'}</span>
          <span>লেভেল {streakDays}</span>
        </div>
      </div>
    </motion.div>
  );
}
