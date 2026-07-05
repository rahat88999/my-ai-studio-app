/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student, AttendanceRecord, AttendanceStatus, LeaveRecord } from '../types';
import { Search, CheckCircle, XCircle, Clock, Home, UserCheck, CheckSquare, RefreshCw, MessageCircle, Smartphone, QrCode } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import GuardianSMSModal from './GuardianSMSModal';
import MobileScanner from './MobileScanner';

interface AttendanceTabProps {
  students: Student[];
  allStudents?: Student[];
  attendance: AttendanceRecord[];
  allAttendance?: AttendanceRecord[];
  leaves: LeaveRecord[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onSaveAttendance: (records: AttendanceRecord[], silent?: boolean) => void;
  onOpenStudentProfile: (student: Student) => void;
  isGuardian?: boolean;
}

export default function AttendanceTab({
  students,
  allStudents,
  attendance,
  allAttendance,
  leaves,
  selectedDate,
  setSelectedDate,
  onSaveAttendance,
  onOpenStudentProfile,
  isGuardian = false,
}: AttendanceTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [tempAttendance, setTempAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [isModified, setIsModified] = useState(false);
  const [smsStudent, setSmsStudent] = useState<Student | null>(null);
  const [showScanner, setShowScanner] = useState(false);

  // Reset local temp state when the student list or selected date changes to avoid cross-class/cross-date state bleeding
  React.useEffect(() => {
    setTempAttendance({});
    setIsModified(false);
  }, [students, selectedDate]);

  // Check if a student is on approved leave for selectedDate
  const isStudentOnLeave = (roll: string) => {
    return leaves.some(
      (leave) =>
        leave.roll === roll &&
        selectedDate >= leave.startDate &&
        selectedDate <= leave.endDate
    );
  };

  // Get attendance status for a student on selectedDate
  const getStatus = (roll: string, id: string): AttendanceStatus => {
    if (isStudentOnLeave(roll)) return '🏠';
    if (tempAttendance[roll] !== undefined) return tempAttendance[roll];
    
    // Fallback to saved attendance
    const saved = attendance.find((rec) => rec.date === selectedDate && rec.roll === roll);
    if (saved) return saved.status;
    
    return '❌'; // Default is absent
  };

  const handleStatusChange = (roll: string, status: AttendanceStatus) => {
    const updated = { ...tempAttendance, [roll]: status };
    setTempAttendance(updated);

    const recordsToSave: AttendanceRecord[] = students.map((stu) => {
      let activeStatus = stu.roll === roll ? status : updated[stu.roll];
      if (activeStatus === undefined) {
        if (isStudentOnLeave(stu.roll)) {
          activeStatus = '🏠';
        } else {
          const saved = attendance.find((rec) => rec.date === selectedDate && rec.roll === stu.roll);
          activeStatus = saved ? saved.status : '❌';
        }
      }
      return {
        date: selectedDate,
        id: stu.id,
        name: stu.name,
        roll: stu.roll,
        status: activeStatus,
      };
    });
    onSaveAttendance(recordsToSave, true);
    setIsModified(true);
  };

  const handleToggleAll = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach((student) => {
      if (!isStudentOnLeave(student.roll)) {
        updated[student.roll] = status;
      }
    });
    setTempAttendance(updated);
    setIsModified(true);

    const recordsToSave: AttendanceRecord[] = students.map((stu) => {
      const activeStatus = isStudentOnLeave(stu.roll) ? '🏠' : status;
      return {
        date: selectedDate,
        id: stu.id,
        name: stu.name,
        roll: stu.roll,
        status: activeStatus,
      };
    });
    onSaveAttendance(recordsToSave, true);
  };

  const handleReset = () => {
    setTempAttendance({});
    setIsModified(false);

    const recordsToSave: AttendanceRecord[] = students.map((stu) => {
      const activeStatus = isStudentOnLeave(stu.roll) ? '🏠' : '❌';
      return {
        date: selectedDate,
        id: stu.id,
        name: stu.name,
        roll: stu.roll,
        status: activeStatus,
      };
    });
    onSaveAttendance(recordsToSave, true);
  };

  const handleSave = () => {
    const recordsToSave: AttendanceRecord[] = students.map((stu) => {
      const activeStatus = getStatus(stu.roll, stu.id);
      return {
        date: selectedDate,
        id: stu.id,
        name: stu.name,
        roll: stu.roll,
        status: activeStatus,
      };
    });
    onSaveAttendance(recordsToSave, false);
    setIsModified(false);
  };

  const filteredStudents = students.filter(
    (stu) =>
      stu.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stu.roll.includes(searchTerm)
  );

  if (showScanner) {
    return (
      <MobileScanner
        students={allStudents || students}
        attendance={allAttendance || attendance}
        selectedDate={selectedDate}
        onSaveAttendance={onSaveAttendance}
        onClose={() => setShowScanner(false)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls Card */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-3 sm:gap-4 items-center justify-between select-none">
        <div className="w-full md:w-auto flex items-center justify-between md:justify-start gap-3">
          <label htmlFor="att-date-input" className="text-xs sm:text-sm font-semibold text-slate-600 shrink-0">তারিখ নির্বাচন:</label>
          <input
            id="att-date-input"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setTempAttendance({});
              setIsModified(false);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition cursor-pointer"
          />
        </div>

        {/* Bulk Action Controls */}
        {!isGuardian && (
          <div className="w-full md:w-auto flex flex-wrap gap-1.5 sm:gap-2 justify-center md:justify-end">
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="flex items-center gap-1.5 text-[10px] sm:text-xs bg-slate-950 hover:bg-slate-900 text-amber-400 font-black px-3 py-1.5 rounded-lg border border-slate-800 transition cursor-pointer active:scale-95 shadow-sm shadow-slate-950/15"
            >
              <Smartphone className="w-3.5 h-3.5 animate-pulse text-amber-400" /> মোবাইল টার্মিনাল 📱
            </button>
            <button
              type="button"
              onClick={() => handleToggleAll('✅')}
              className="flex items-center gap-1 text-[10px] sm:text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1.5 rounded-lg border border-emerald-200 transition cursor-pointer active:scale-95"
            >
              <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> সর্বমোট উপস্থিত
            </button>
            <button
              type="button"
              onClick={() => handleToggleAll('❌')}
              className="flex items-center gap-1 text-[10px] sm:text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2.5 py-1.5 rounded-lg border border-rose-200 transition cursor-pointer active:scale-95"
            >
              <XCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> সর্বমোট অনুপস্থিত
            </button>
            {isModified && (
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1 text-[10px] sm:text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-2.5 py-1.5 rounded-lg transition active:scale-95"
              >
                <RefreshCw className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> রিসেট
              </button>
            )}
          </div>
        )}
      </div>

      {/* Unsaved changes top alert warning */}
      <AnimatePresence>
        {isModified && (
          <motion.div
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: 'auto', scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs font-bold shadow-xs select-none"
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse relative flex shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <span>⚠️ পরিবর্তন করা হয়েছে কিন্তু সেভ করা হয়নি! সেভ করতে ভুলবেন না।</span>
            </div>
            <button
              type="button"
              onClick={handleSave}
              className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-3.5 py-1.5 cursor-pointer active:scale-95 transition-all"
            >
              এখনই সেভ করুন 💾
            </button>
          </motion.div>
        )}

        {!isGuardian && !isModified && !attendance.some((rec) => rec.date === selectedDate) && students.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: 'auto', scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            className="bg-indigo-50 border border-indigo-150 text-indigo-900 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs font-bold shadow-xs select-none"
          >
            <div className="flex items-start gap-2">
              <span className="text-sm shrink-0">ℹ️</span>
              <div>
                <span className="block font-black text-indigo-950 text-xs">এই তারিখের কোনো হাজিরা এখনও সেভ করা হয়নি!</span>
                <span className="block font-medium text-indigo-700/90 mt-0.5 leading-relaxed text-[10px] sm:text-xs">
                  সব শিক্ষার্থীকে ডিফল্টভাবে 'অনুপস্থিত' দেখানো হচ্ছে। হাজিরা ডাটাবেজে সংরক্ষণ করে ড্যাশবোর্ড আপডেট করতে অবধারিতভাবে নিচে থাকা <strong className="text-indigo-900">"💾 হাজিরা রিপোর্ট সেভ করুন"</strong> বাটনে ক্লিক করে নিশ্চিত করবেন।
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          placeholder="শিক্ষার্থীর নাম বা রোল নং দিয়ে খুঁজুন..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] shadow-xs transition"
        />
      </div>

      {/* Student Attendance List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredStudents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center py-10 bg-white rounded-2xl border border-slate-100 shadow-sm"
            >
              <p className="text-slate-500 font-medium">কোনো শিক্ষার্থী পাওয়া যায়নি।</p>
            </motion.div>
          ) : (
            filteredStudents.map((stu, idx) => {
              const currentStatus = getStatus(stu.roll, stu.id);
              const onLeave = currentStatus === '🏠';

              // Decide card style based on active attendance value
              let bgStyle = 'bg-white border-slate-100';
              if (currentStatus === '✅') bgStyle = 'bg-emerald-50/40 border-emerald-100';
              if (currentStatus === '❌') bgStyle = 'bg-rose-50/40 border-rose-100';
              if (currentStatus === '⏰') bgStyle = 'bg-amber-50/40 border-amber-100';
              if (currentStatus === '🏠') bgStyle = 'bg-indigo-50/40 border-indigo-100';

              return (
                <motion.div
                  key={stu.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: idx * 0.03 } }}
                  exit={{ opacity: 0 }}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3.5 sm:p-4 rounded-2xl border shadow-sm transition-all duration-300 gap-3 ${bgStyle}`}
                >
                  {/* Left: Name and Profile Access */}
                  <div className="flex items-center gap-3">
                    {stu.photo ? (
                      <img
                        src={stu.photo}
                        alt={stu.name}
                        onClick={() => onOpenStudentProfile(stu)}
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 cursor-pointer hover:opacity-90 transition shadow-sm"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-black flex items-center justify-center shrink-0 border border-slate-200 text-xs font-sans">
                        {stu.roll}
                      </div>
                    )}
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenStudentProfile(stu)}
                        className="text-base sm:text-[17px] font-extrabold text-slate-800 hover:text-[var(--primary)] transition text-left cursor-pointer focus:outline-none flex items-center gap-1.5"
                      >
                        {stu.photo && (
                          <span className="bg-indigo-50 text-indigo-600 text-[10px] px-1.5 py-0.5 rounded font-black font-mono shrink-0">
                            রোল {stu.roll}
                          </span>
                        )}
                        <span>{stu.name}</span>
                        <span className="text-[10px] text-indigo-500 font-normal bg-indigo-50 px-1.5 py-0.5 rounded-md leading-none sm:inline-block hidden">প্রোফাইল ↗</span>
                      </button>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-400 font-bold font-mono">ID: {stu.id}</span>
                        {!isGuardian && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSmsStudent(stu);
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-650 bg-indigo-50 hover:bg-slate-100 px-1.5 py-0.5 rounded-md cursor-pointer transition active:scale-95 border border-indigo-100/50"
                            title="অভিভাবক নোটিফিকেশন"
                          >
                            <MessageCircle className="w-2.8 h-2.8 text-indigo-500" />
                            <span>অভিভাবক বার্তা</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions (Perfect mobile optimization) */}
                  <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 text-xs sm:text-sm">
                    {onLeave ? (
                      <span className="w-full sm:w-auto flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs border border-indigo-150">
                        <Home className="w-3.5 h-3.5" /> ছুটিতে আছেন
                      </span>
                    ) : isGuardian ? (
                      <div className="w-full sm:w-auto flex items-center justify-center sm:justify-end">
                        {currentStatus === '✅' && (
                          <span className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white font-extrabold text-xs shadow-md border border-emerald-450">
                            <CheckCircle className="w-3.5 h-3.5" /> উপস্থিত
                          </span>
                        )}
                        {currentStatus === '❌' && (
                          <span className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 text-white font-extrabold text-xs shadow-md border border-rose-450">
                            <XCircle className="w-3.5 h-3.5" /> অনুপস্থিত
                          </span>
                        )}
                        {currentStatus === '⏰' && (
                          <span className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white font-extrabold text-xs shadow-md border border-amber-450">
                            <Clock className="w-3.5 h-3.5" /> বিলম্বিত
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(stu.roll, '✅')}
                          className={`flex-1 sm:flex-initial px-2 py-2 sm:px-3 sm:py-2 rounded-xl border font-bold text-[11px] sm:text-xs md:text-sm flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                            currentStatus === '✅'
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-250/20'
                              : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>উপস্থিত</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStatusChange(stu.roll, '❌')}
                          className={`flex-1 sm:flex-initial px-2 py-2 sm:px-3 sm:py-2 rounded-xl border font-bold text-[11px] sm:text-xs md:text-sm flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                            currentStatus === '❌'
                              ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-250/20'
                              : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>অনুপস্থিত</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStatusChange(stu.roll, '⏰')}
                          className={`flex-1 sm:flex-initial px-2 py-2 sm:px-3 sm:py-2 rounded-xl border font-bold text-[11px] sm:text-xs md:text-sm flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                            currentStatus === '⏰'
                              ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-250/20'
                              : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>দেরি</span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Floating Save Actions */}
      {!isGuardian && (
        <div className="pt-4">
          <button
            type="button"
            onClick={handleSave}
            className="w-full text-[17px] bg-[var(--primary)] hover:opacity-90 active:scale-[0.99] text-white py-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            style={{ boxShadow: '0 8px 30px rgba(16, 185, 129, 0.2)' }}
          >
            <UserCheck className="w-5 h-5 animate-pulse" />
            <span>💾 হাজিরা রিপোর্ট সেভ করুন</span>
          </button>
        </div>
      )}

      {/* Guardian Notification Modal */}
      <AnimatePresence>
        {smsStudent && (
          <GuardianSMSModal
            student={smsStudent}
            selectedDate={selectedDate}
            onClose={() => setSmsStudent(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
