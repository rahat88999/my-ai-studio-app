/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student, LeaveRecord } from '../types';
import { Home, Calendar, Plus, Trash2, Plane, Clock, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDialog } from './CustomDialog';
import { getLocalDateString } from '../utils';

interface LeaveTabProps {
  students: Student[];
  leaves: LeaveRecord[];
  onAddLeave: (roll: string, startDate: string, endDate: string, reason: string) => void;
  onDeleteLeave: (id: string) => void;
}

export default function LeaveTab({
  students,
  leaves,
  onAddLeave,
  onDeleteLeave,
}: LeaveTabProps) {
  const { showAlert } = useDialog();
  const [selectedRoll, setSelectedRoll] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRoll || !startDate || !endDate || !reason.trim()) {
      await showAlert('সবগুলো ঘর সঠিকভাবে পূরণ করুন!', 'warning');
      return;
    }

    if (startDate > endDate) {
      await showAlert('ছুটি শুরুর তারিখ, শেষ তারিখের চেয়ে বড় হতে পারে না!', 'error');
      return;
    }

    onAddLeave(selectedRoll, startDate, endDate, reason.trim());
    setSelectedRoll('');
    setStartDate('');
    setEndDate('');
    setReason('');

    setSuccessMsg('ছুটি মঞ্জুর সম্পন্ন হয়েছে!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const getStudentName = (roll: string) => {
    const s = students.find((x) => x.roll === roll);
    return s ? s.name : 'অজানা শিক্ষার্থী';
  };

  const todayStr = getLocalDateString();

  const getLeaveStatusLabel = (start: string, end: string) => {
    if (todayStr >= start && todayStr <= end) {
      return { label: 'চলতি ছুটি', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    } else if (todayStr < start) {
      return { label: 'আসন্ন ছুটি', style: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
    } else {
      return { label: 'অতীত ছুটি', style: 'bg-slate-100 text-slate-500 border-slate-200' };
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Column */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h4 className="text-[17px] font-extrabold text-slate-800 border-b pb-3 border-slate-100 flex items-center gap-2">
              <Home className="w-5 h-5 text-indigo-500" />
              <span>🏠 ছুটি মঞ্জুর ফরম</span>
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

            {/* Roll selection */}
            <div className="space-y-1">
              <label htmlFor="leave-roll-select" className="text-xs font-bold text-slate-500">শিক্ষার্থী নির্বাচন (রোল):</label>
              <select
                id="leave-roll-select"
                value={selectedRoll}
                onChange={(e) => setSelectedRoll(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
              >
                <option value="">রোল ও নাম নির্বাচন করুন</option>
                {students.map((s) => (
                  <option key={s.id} value={s.roll}>
                    রোল {s.roll} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dates range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="leave-start-date" className="text-xs font-bold text-slate-500">শুরুর তারিখ:</label>
                <input
                  id="leave-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="leave-end-date" className="text-xs font-bold text-slate-500">শেষের তারিখ:</label>
                <input
                  id="leave-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>

            {/* Reason */}
            <div className="space-y-1">
              <label htmlFor="leave-reason" className="text-xs font-bold text-slate-500">ছুটি চেওয়ার কারণ:</label>
              <input
                id="leave-reason"
                type="text"
                placeholder="যেমন: চিকিৎসাজনিত কারণ, পারিবারিক অনুষ্ঠান"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm font-semibold"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[var(--primary)] hover:opacity-95 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm text-sm cursor-pointer mt-2"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>ছুটি কনফার্ম করুন</span>
            </button>
          </form>
        </div>

        {/* List Column */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col">
          <h4 className="text-[17px] font-extrabold text-slate-800 border-b pb-3 border-slate-100 flex items-center gap-2 mb-3">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>📋 ছুটির রেজিস্টার লগ ({leaves.length})</span>
          </h4>

          <div className="flex-1 overflow-y-auto max-h-[380px] divide-y divide-slate-100 pr-1">
            <AnimatePresence mode="popLayout">
              {leaves.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Plane className="w-12 h-12 mx-auto text-slate-300 stroke-1 mb-2" />
                  <p className="text-sm font-bold">কোনো ছুটির রেকর্ড পাওয়া যায়নি।</p>
                </div>
              ) : (
                leaves.map((l) => {
                  const status = getLeaveStatusLabel(l.startDate, l.endDate);
                  return (
                    <motion.div
                      key={l.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-[15px] text-slate-800">
                            {getStudentName(l.roll)}
                          </span>
                          <span className="text-xs bg-slate-150 text-slate-600 px-1.5 py-0.5 rounded-md font-bold">
                            রোল {l.roll}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${status.style}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold mt-1">
                          মেয়াদকাল: <span className="text-slate-800 font-bold font-mono">{l.startDate}</span> থেকে{' '}
                          <span className="text-slate-800 font-bold font-mono">{l.endDate}</span>
                        </p>
                        <p className="text-xs text-indigo-600 font-bold mt-1">💡 কারণ: {l.reason}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteLeave(l.id)}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg self-end sm:self-center transition"
                        title="সরিয়ে ফেলুন"
                      >
                        <Trash2 className="w-4.5 h-4.5 shrink-0" />
                      </button>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
