import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, School, Users, Key, Trash2, ExternalLink, ArrowLeft, Search, Check, X, RefreshCw, Phone, Lock } from 'lucide-react';

interface TenantStats {
  id: string;
  schoolName: string;
  adminName: string;
  phone: string;
  password?: string;
  studentsCount: number;
  attendanceCount: number;
  diaryCount: number;
  lastModified: number;
}

interface SuperAdminPanelProps {
  adminPass: string;
  onClose: () => void;
  onImpersonate: (tenantId: string, schoolName: string) => void;
  showAlert: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => Promise<void>;
  showConfirm: (msg: string) => Promise<boolean>;
}

export default function SuperAdminPanel({
  adminPass,
  onClose,
  onImpersonate,
  showAlert,
  showConfirm
}: SuperAdminPanelProps) {
  const [tenants, setTenants] = useState<TenantStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Password reset inline state
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');

  const fetchTenants = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: adminPass })
      });
      const data = await res.json();
      if (data.success) {
        setTenants(data.tenants || []);
      } else {
        await showAlert(data.error || 'স্কুল তালিকা লোড করতে ব্যর্থ হয়েছে।', 'error');
      }
    } catch (e: any) {
      console.error(e);
      await showAlert('সার্ভার থেকে কানেক্ট করতে ব্যর্থ হয়েছে।', 'error');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, [adminPass]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTenants(true);
  };

  const handleDeleteTenant = async (tenantId: string, name: string) => {
    if (tenantId === 'default') {
      await showAlert('মূল ডেমো স্কুলটি ডিলিট করা সম্ভব নয়।', 'error');
      return;
    }

    const confirm = await showConfirm(`আপনি কি নিশ্চিতভাবে "${name}" স্কুল অ্যাকাউন্টটি এবং এর সাথে যুক্ত সব স্টুডেন্ট ও হাজিরা ডাটা ডিলিট করতে চান? এটি আর ফিরিয়ে আনা যাবে না!`);
    if (!confirm) return;

    try {
      const res = await fetch('/api/admin/delete-tenant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPass, tenantId })
      });
      const data = await res.json();
      if (data.success) {
        await showAlert('স্কুল অ্যাকাউন্টটি সফলভাবে ডিলিট করা হয়েছে।', 'success');
        fetchTenants(true);
      } else {
        await showAlert(data.error || 'ডিলিট করতে ব্যর্থ হয়েছে।', 'error');
      }
    } catch (e) {
      await showAlert('সার্ভার ত্রুটি ঘটেছে।', 'error');
    }
  };

  const handleSavePassword = async (tenantId: string) => {
    if (!newPasswordValue || newPasswordValue.length < 4) {
      await showAlert('পাসওয়ার্ডটি অবশ্যই ৪ ডিজিটের বা তার চেয়ে বড় হতে হবে।', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/admin/update-tenant-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPass, tenantId, newPassword: newPasswordValue })
      });
      const data = await res.json();
      if (data.success) {
        await showAlert('পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে।', 'success');
        setEditingTenantId(null);
        setNewPasswordValue('');
        fetchTenants(true);
      } else {
        await showAlert(data.error || 'পাসওয়ার্ড আপডেট করতে ব্যর্থ হয়েছে।', 'error');
      }
    } catch (e) {
      await showAlert('সার্ভার ত্রুটি ঘটেছে।', 'error');
    }
  };

  const filteredTenants = tenants.filter(t =>
    t.schoolName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.adminName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Stats selectors
  const totalSchools = tenants.length;
  const totalStudents = tenants.reduce((sum, t) => sum + t.studentsCount, 0);
  const totalAttendance = tenants.reduce((sum, t) => sum + t.attendanceCount, 0);

  return (
    <div className="fixed inset-0 z-[250] flex flex-col bg-[#070b13] text-white overflow-y-auto p-4 md:p-6 font-sans">
      {/* Glow Backdrops */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[80vw] h-[80vw] rounded-full bg-violet-500/10 blur-[130px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[80vw] h-[80vw] rounded-full bg-emerald-500/10 blur-[130px]" />
      </div>

      <div className="max-w-6xl w-full mx-auto relative z-10 flex flex-col gap-6 my-auto">
        
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-900/60 border border-white/[0.08] rounded-3xl p-6 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
              <Shield className="w-8 h-8 stroke-[1.8]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black">সুপার এডমিন কন্ট্রোল প্যানেল</h1>
                <span className="bg-violet-500/15 text-violet-400 border border-violet-500/30 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  MASTER CONTROLLER
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                আপনার সিস্টেমের সকল স্কুল অ্যাকাউন্ট পরিচালনা, পরিদর্শন ও তথ্য তদারকি করার কেন্দ্রীয় ড্যাশবোর্ড।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 py-2.5 px-5 bg-slate-800 hover:bg-slate-700 border border-white/[0.08] text-white text-xs font-bold rounded-2xl cursor-pointer transition active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>লগইন স্ক্রিনে ফিরে যান</span>
          </button>
        </div>

        {/* Bento Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          <div className="bg-gradient-to-br from-indigo-500/10 to-indigo-600/5 border border-indigo-500/20 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-4 right-4 text-indigo-400 opacity-25 group-hover:scale-110 transition-transform">
              <School className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">মোট নিবন্ধিত বিদ্যালয়</span>
            <div className="text-3xl md:text-4xl font-extrabold mt-1 text-white">
              {loading ? '...' : totalSchools} টি
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5 font-bold">স্বয়ংক্রিয় সেলফ অনবোর্ডিং দ্বারা নিবন্ধিত</p>
          </div>

          <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border border-emerald-500/20 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-4 right-4 text-emerald-400 opacity-25 group-hover:scale-110 transition-transform">
              <Users className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block">মোট শিক্ষার্থী সংখ্যা</span>
            <div className="text-3xl md:text-4xl font-extrabold mt-1 text-white">
              {loading ? '...' : totalStudents} জন
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5 font-bold">সকল প্রতিষ্ঠানের মোট সক্রিয় শিক্ষার্থী</p>
          </div>

          <div className="bg-gradient-to-br from-violet-500/10 to-violet-600/5 border border-violet-500/20 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-4 right-4 text-violet-400 opacity-25 group-hover:scale-110 transition-transform">
              <RefreshCw className="w-12 h-12" />
            </div>
            <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest block">মোট হাজিরা ডাটা রেকর্ড</span>
            <div className="text-3xl md:text-4xl font-extrabold mt-1 text-white">
              {loading ? '...' : totalAttendance} টি
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5 font-bold">সার্ভার ডাটাবেজে স্টোরড মোট উপস্থিতি রেকর্ড</p>
          </div>

        </div>

        {/* Search and Action Bar */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-900/40 border border-white/[0.05] rounded-2xl p-4">
          
          {/* Search box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="স্কুলের নাম, আইডি, ফোন বা এডমিন লিখে খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950/80 border border-white/[0.08] text-white text-xs rounded-xl pl-9 pr-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-violet-500 placeholder-slate-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`flex items-center gap-1.5 py-2 px-4 bg-slate-800 hover:bg-slate-700 border border-white/[0.08] text-slate-300 hover:text-white text-xs font-bold rounded-xl cursor-pointer transition active:scale-95 ${
                isRefreshing ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>রিফ্রেশ তালিকা</span>
            </button>
            <span className="text-[11px] text-slate-400 font-bold">
              মোট রেজাল্ট: {filteredTenants.length} টি স্কুল
            </span>
          </div>

        </div>

        {/* Tenants Table & List Block */}
        <div className="bg-slate-950/40 border border-white/[0.08] rounded-3xl overflow-hidden backdrop-blur-md">
          {loading ? (
            <div className="py-20 text-center">
              <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-xs text-slate-400 font-black animate-pulse">সব স্কুল অ্যাকাউন্ট লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...</p>
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-slate-400 font-bold mb-1">কোনো স্কুল পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-500">আপনার সার্চ করা কিওয়ার্ডটি পরিবর্তন করে আবার ট্রাই করুন।</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-slate-900/30 text-[10px] font-black uppercase tracking-widest text-slate-400 select-none">
                    <th className="py-4 px-6">প্রতিষ্ঠানের নাম ও আইডি</th>
                    <th className="py-4 px-6">প্রধান শিক্ষক ও মোবাইল</th>
                    <th className="py-4 px-6 text-center">শিক্ষার্থী সংখ্যা</th>
                    <th className="py-4 px-6 text-center">হাজিরা রেকর্ড</th>
                    <th className="py-4 px-6">লগইন পিন / পাসওয়ার্ড</th>
                    <th className="py-4 px-6 text-right">অ্যাকশন ও ব্যবস্থাপনা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] text-xs font-medium">
                  {filteredTenants.map((tenant) => {
                    const isEditingPassword = editingTenantId === tenant.id;

                    return (
                      <tr key={tenant.id} className="hover:bg-white/[0.02] transition duration-150">
                        
                        {/* Name & ID Slug */}
                        <td className="py-4 px-6">
                          <div className="font-extrabold text-white text-[13px]">{tenant.schoolName}</div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-mono text-[9px] text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded border border-violet-500/20">
                              ID: {tenant.id}
                            </span>
                            {tenant.id === 'default' && (
                              <span className="text-[8px] bg-amber-500/15 text-amber-400 border border-amber-500/20 px-1 py-0.2 rounded font-black">
                                DEMO INSTANCE
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Admin Name & Phone */}
                        <td className="py-4 px-6">
                          <div className="text-slate-200 font-bold">{tenant.adminName}</div>
                          <div className="flex items-center gap-1 mt-0.5 text-slate-400 text-[11px] font-mono">
                            <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{tenant.phone}</span>
                          </div>
                        </td>

                        {/* Students count */}
                        <td className="py-4 px-6 text-center">
                          <span className="inline-flex items-center justify-center bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono font-bold">
                            {tenant.studentsCount} জন
                          </span>
                        </td>

                        {/* Attendance Count */}
                        <td className="py-4 px-6 text-center">
                          <span className="font-mono text-slate-300 font-bold">
                            {tenant.attendanceCount} টি
                          </span>
                        </td>

                        {/* PIN / Password */}
                        <td className="py-4 px-6">
                          {isEditingPassword ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                placeholder="নতুন ৪ পিন..."
                                value={newPasswordValue}
                                onChange={(e) => setNewPasswordValue(e.target.value)}
                                className="w-24 bg-slate-900 border border-violet-500/50 text-white rounded px-2 py-1 font-mono text-[11px] focus:outline-none"
                                maxLength={8}
                              />
                              <button
                                type="button"
                                onClick={() => handleSavePassword(tenant.id)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white p-1 rounded cursor-pointer transition active:scale-90"
                                title="সংরক্ষণ"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTenantId(null);
                                  setNewPasswordValue('');
                                }}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-400 p-1 rounded cursor-pointer transition active:scale-90"
                                title="বাতিল"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-amber-400 font-extrabold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[11px]">
                                🔑 {tenant.password || 'N/A'}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTenantId(tenant.id);
                                  setNewPasswordValue(tenant.password || '');
                                }}
                                className="text-[10px] font-black text-violet-400 hover:text-violet-300 cursor-pointer transition underline"
                              >
                                রিসেট
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2.5">
                            
                            {/* Impersonation / Visit school */}
                            <button
                              type="button"
                              onClick={() => onImpersonate(tenant.id, tenant.schoolName)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-[11px] rounded-xl transition cursor-pointer active:scale-95 shadow-sm"
                              title="স্কুলটির তথ্য দেখুন ও হাজিরা দিন"
                            >
                              <ExternalLink className="w-3 h-3 stroke-[2.2]" />
                              <span>পরিদর্শন</span>
                            </button>

                            {/* Delete School */}
                            {tenant.id !== 'default' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTenant(tenant.id, tenant.schoolName)}
                                className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-xl transition active:scale-95 cursor-pointer border border-rose-500/15"
                                title="অ্যাকাউন্টটি ডিলিট করুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer info badge */}
        <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-extrabold select-none uppercase tracking-widest mt-4">
          <Lock className="w-3.5 h-3.5" />
          <span>দ্বি-স্তর মাস্টার নিরাপত্তা এনক্রিপশন সিস্টেম সক্রিয়</span>
        </div>

      </div>
    </div>
  );
}
