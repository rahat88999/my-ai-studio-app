/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Student, AppSettings } from '../types';
import { Settings, UserPlus, Users, Trash2, Sliders, Type, Download, Upload, ShieldAlert, CheckCircle, RefreshCcw, Edit2, QrCode } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDialog } from './CustomDialog';
import { CLASSES_METADATA } from './LockScreen';

interface SettingsTabProps {
  settings: AppSettings;
  students: Student[];
  onUpdateSettings: (newSettings: AppSettings) => void;
  onAddStudent: (name: string, roll: string, phone?: string, photo?: string) => void;
  onEditStudent: (id: string, name: string, roll: string, phone?: string, photo?: string) => void;
  onDeleteStudent: (id: string) => void;
  onImportBackup: (importedData: any) => void;
  onExportBackup: () => void;
  theme: 'classic' | 'classic_green' | 'classic_purple' | 'classic_orange' | 'classic_rose' | 'dark' | 'forest' | 'sunset';
  onThemeChange: (newTheme: 'classic' | 'classic_green' | 'classic_purple' | 'classic_orange' | 'classic_rose' | 'dark' | 'forest' | 'sunset') => void;
}

export default function SettingsTab({
  settings,
  students,
  onUpdateSettings,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onImportBackup,
  onExportBackup,
  theme,
  onThemeChange,
}: SettingsTabProps) {
  const { showAlert, showConfirm } = useDialog();

  const downloadQrCode = async (student: Student) => {
    try {
      const qrUrl = `/api/qr-proxy?data=${encodeURIComponent(student.id)}`;
      const response = await fetch(qrUrl);
      if (!response.ok) throw new Error("Proxy error");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${student.name}_ID_${student.id}_QR.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download QR code image via proxy, falling back:", err);
      window.open(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${student.id}`, '_blank');
    }
  };

  // Settings Form State
  const [sName, setSName] = useState(settings.schoolName);
  const [sLogo, setSLogo] = useState(settings.schoolLogo || '');
  const [sColor, setSColor] = useState(settings.themeColor);
  const [sFontSize, setSFontSize] = useState(settings.fontSize);
  const [sReward, setSReward] = useState(settings.rewardMsg);
  const [sRedAlert, setSRedAlert] = useState(settings.redAlertMsg);
  const [sIsPasswordProtected, setSIsPasswordProtected] = useState(settings.isPasswordProtected || false);
  const [sAppPassword, setSAppPassword] = useState(settings.appPassword || '');
  const [sSmsProvider, setSSmsProvider] = useState<any>(settings.smsProvider || 'manual');
  const [sSmsApiKey, setSSmsApiKey] = useState(settings.smsApiKey || '');
  const [sSmsSenderId, setSSmsSenderId] = useState(settings.smsSenderId || '');

  // Student Form State
  const [stuName, setStuName] = useState('');
  const [stuRoll, setStuRoll] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuPhoto, setStuPhoto] = useState('');

  // Inline student edit state
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRoll, setEditRoll] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [activeIdCardStudent, setActiveIdCardStudent] = useState<Student | null>(null);

  // File readers for profile images
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean) => {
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
            if (isEdit) {
              setEditPhoto(compressedBase64);
            } else {
              setStuPhoto(compressedBase64);
            }
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim() || !editRoll.trim()) {
      await showAlert('নাম ও রোল নম্বর খালি রাখা যাবে না!', 'warning');
      return;
    }

    // Check if the modified roll is already used by another student
    const duplicateStudent = students.find((s) => s.id !== id && s.roll === editRoll.trim());
    if (duplicateStudent) {
      await showAlert(`রোল ${editRoll.trim()} ইতিপূর্বে "${duplicateStudent.name}" এর জন্য ব্যবহার করা হয়েছে!`, 'error');
      return;
    }

    onEditStudent(id, editName.trim(), editRoll.trim(), editPhone.trim(), editPhoto);
    setEditingStudentId(null);
    triggerNotification('শিক্ষার্থীর তথ্য সফলভাবে আপডেট করা হয়েছে!');
  };

  // Smart Bulk Insert State
  const [bulkText, setBulkText] = useState('');
  const [isBulkOpen, setIsBulkOpen] = useState(false);

  // Server-side historical backups
  const [backupsList, setBackupsList] = useState<{ filename: string; createdAt: string; size: number }[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);

  const [notification, setNotification] = useState('');
  const [innerTab, setInnerTab] = useState<'app' | 'students' | 'backup'>('app');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showAlert('অনুগ্রহ করে শুধুমাত্র ইমেজ ফাইল সিলেক্ট করুন (যেমন: .png, .jpg, .webp)!', 'warning');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Compress to 200x200 max dimension
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 200;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/png');
          setSLogo(compressedBase64);
          triggerNotification('লোগো ইমেজ সফলভাবে লোড ও অপ্টিমাইজ করা হয়েছে!');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const fetchServerBackups = async () => {
    setIsLoadingBackups(true);
    try {
      const response = await fetch('/api/backups');
      const resJson = await response.json();
      if (resJson.success && resJson.backups) {
        setBackupsList(resJson.backups);
      }
    } catch (err) {
      console.warn('Fails to read backups history:', err);
    } finally {
      setIsLoadingBackups(false);
    }
  };

  React.useEffect(() => {
    fetchServerBackups();
  }, []);

  React.useEffect(() => {
    if (settings) {
      setSName(settings.schoolName || '');
      setSLogo(settings.schoolLogo || '');
      setSColor(settings.themeColor || '#1E40AF');
      setSFontSize(settings.fontSize || 16);
      setSReward(settings.rewardMsg || '');
      setSRedAlert(settings.redAlertMsg || '');
      setSIsPasswordProtected(settings.isPasswordProtected || false);
      setSAppPassword(settings.appPassword || '');
      setSSmsProvider(settings.smsProvider || 'manual');
      setSSmsApiKey(settings.smsApiKey || '');
      setSSmsSenderId(settings.smsSenderId || '');
    }
  }, [
    settings.schoolName,
    settings.schoolLogo,
    settings.themeColor,
    settings.fontSize,
    settings.rewardMsg,
    settings.redAlertMsg,
    settings.isPasswordProtected,
    settings.appPassword,
    settings.smsProvider,
    settings.smsApiKey,
    settings.smsSenderId
  ]);

  const handleRestoreServerBackup = async (filename: string) => {
    const isConfirmed = await showConfirm(`আপনি কি নিশ্চিতভাবে এই ব্যাকআপ ফাইলটি (${filename}) রিস্টোর করতে চান? আপনার বর্তমান সমস্ত তথ্য এই ফাইলের ব্যাকআপ দিয়ে ওভাররাইট হবে!`);
    if (!isConfirmed) return;

    try {
      const response = await fetch('/api/restore-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename }),
      });
      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        onImportBackup(resJson.data);
        triggerNotification('ডাটাবেজ সফলভাবে রিস্টোর ও সিঙ্ক করা হয়েছে!');
        await showAlert('রিস্টোর সম্পূর্ণ 🎉', 'আপনার নির্বাচিত সময়ের রিস্টোর পয়েন্ট থেকে ডাটাবেজ সফলভাবে উদ্ধার এবং আপনার ফোন ও কম্পিউটারে রিফ্রেস করা হয়েছে!', 'success');
        fetchServerBackups();
      } else {
        await showAlert('রিস্টোর ব্যর্থ হয়েছে', resJson.error || 'অজানা ত্রুটি', 'error');
      }
    } catch (err) {
      await showAlert('রিস্টোর কানেকশন ব্যর্থ', 'সার্ভারে কানেক্ট করা সম্ভব হয়নি।', 'error');
    }
  };

  const handleDeleteServerBackup = async (filename: string) => {
    const isConfirmed = await showConfirm(`আপনি কি নিশ্চিতভাবে এই ব্যাকআপ ফাইলটি (${filename}) চিরতরে ডিলিট করতে চান?`);
    if (!isConfirmed) return;

    try {
      const response = await fetch('/api/delete-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename }),
      });
      const resJson = await response.json();
      if (resJson.success) {
        triggerNotification('ব্যাকআপ ফাইলটি সফলভাবে ডিলিট করা হয়েছে!');
        fetchServerBackups();
      } else {
        await showAlert('ডিলিট ব্যর্থ হয়েছে', resJson.error || 'অজানা ত্রুটি', 'error');
      }
    } catch (err) {
      await showAlert('কানেকশন ব্যর্থ', 'সার্ভারে কানেক্ট করা সম্ভব হয়নি।', 'error');
    }
  };

  const handleBulkAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim()) {
      await showAlert('অনুগ্রহ করে কন্টেন্ট এরিয়াতে শিক্ষার্থী তালিকা লিখুন বা পেস্ট করুন!', 'warning');
      return;
    }

    const lines = bulkText.split('\n');
    let addedCount = 0;
    let duplicateCount = 0;

    const parsedStudents: { name: string; roll: string }[] = [];

    // Simple roll matching rules: matches roll of form 1, 01, ১০, ১. , ১ -
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Match numbers at the beginning (English digits or Bengali digits, followed by any separator or whitespace)
      const numMatch = line.match(/^([0-9১২৩৪৫৬৭৮৯০]+)[\s\-\.\,\:\/\\\|]+(.*)$/);
      let roll = '';
      let name = '';

      if (numMatch) {
        roll = numMatch[1].trim();
        name = numMatch[2].replace(/[\s\-\.\,\:\/\\\|]+$/, '').trim();
      } else {
        // If no roll number is detected, we will assign one automatically sequentially
        name = line;
      }

      if (name.length < 2) continue;
      parsedStudents.push({ name, roll });
    }

    if (parsedStudents.length === 0) {
      await showAlert('নির্দিষ্ট কন্টেন্ট থেকে কোনো শিক্ষার্থীর নাম বা তালিকা সনাক্ত করা যায়নি। অনুগ্রহ করে প্রতি লাইনে তথ্য দিয়ে পুনরায় চেষ্টা করুন।', 'error');
      return;
    }

    // Determine starting roll if automatic
    let nextAutoRollInt = 1;
    const existingRolls = students.map(s => {
      const num = parseInt(s.roll.replace(/[১২৩৪৫৬৭৮৯০]/g, (match) => {
        const bnToEn: Record<string, string> = { '১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9','০':'0' };
        return bnToEn[match] || '0';
      }), 10);
      return isNaN(num) ? 0 : num;
    });
    if (existingRolls.length > 0) {
      nextAutoRollInt = Math.max(...existingRolls) + 1;
    }

    for (const item of parsedStudents) {
      let finalRoll = item.roll;
      
      // If no roll is matched, assign auto roll in Bengali
      if (!finalRoll) {
        const enRollStr = String(nextAutoRollInt);
        finalRoll = enRollStr.replace(/[0123456789]/g, (match) => {
          const enToBn: Record<string, string> = { '1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯','0':'০' };
          return enToBn[match] || '০';
        });
        nextAutoRollInt++;
      }

      // Check if duplicate roll already in list
      const isDuplicate = students.some(s => s.roll === finalRoll) || parsedStudents.filter(ps => ps.roll === finalRoll).indexOf(item) > 0;
      if (isDuplicate) {
        duplicateCount++;
        continue;
      }

      onAddStudent(item.name, finalRoll);
      addedCount++;
    }

    setBulkText('');
    setIsBulkOpen(false);
    
    if (addedCount > 0) {
      triggerNotification(`সফলভাবে ${addedCount} জন নতুন শিক্ষার্থী যুক্ত হয়েছে!`);
      await showAlert(`অভিনন্দন 🎉`, `আপনার পেস্ট করা টেক্সট থেকে আমরা সর্বমোট ${addedCount} জন শিক্ষার্থীর নাম সনাক্ত করে তালিকাভুক্ত করেছি!${duplicateCount > 0 ? ` (${duplicateCount} টি রোল ডুপ্লিকেট থাকায় এড়িয়ে যাওয়া হয়েছে)` : ''}`, 'success');
    } else {
      await showAlert('ব্যর্থ ⚠️', 'কোনো নতুন শিক্ষার্থী যুক্ত করা যায়নি। তালিকা সম্পূর্ণ রয়েছে।', 'info');
    }
  };

  const handleUpdateSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sIsPasswordProtected && !sAppPassword.trim()) {
      await showAlert('পাসওয়ার্ড লক সক্রিয় করলে অনুগ্রহ করে একটি সঠিক পাসওয়ার্ড দিন!', 'warning');
      return;
    }

    onUpdateSettings({
      ...settings,
      schoolName: sName.trim(),
      themeColor: sColor,
      fontSize: Number(sFontSize),
      rewardMsg: sReward.trim(),
      redAlertMsg: sRedAlert.trim(),
      isPasswordProtected: sIsPasswordProtected,
      appPassword: sAppPassword.trim(),
      schoolLogo: sLogo,
      smsProvider: sSmsProvider,
      smsApiKey: sSmsApiKey.trim(),
      smsSenderId: sSmsSenderId.trim(),
    });
    triggerNotification('সেটিংস সঠিকভাবে আপডেট করা হয়েছে!');
  };

  const handleAddStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim() || !stuRoll.trim()) {
      await showAlert('শিক্ষার্থীর নাম ও রোল পূরণ করুন!', 'warning');
      return;
    }

    // Check duplicate roll
    const exists = students.some((s) => s.roll === stuRoll.trim());
    if (exists) {
      await showAlert(`রোল ${stuRoll} দিয়ে ইতিপূর্বে একজন শিক্ষার্থী যোগ করা হয়েছে!`, 'error');
      return;
    }

    onAddStudent(stuName.trim(), stuRoll.trim(), stuPhone.trim(), stuPhoto);
    setStuName('');
    setStuRoll('');
    setStuPhone('');
    setStuPhoto('');
    triggerNotification('নতুন শিক্ষার্থী তালিকাভুক্ত করা হয়েছে!');
  };

  const handleDeleteStudent = async (stu: Student) => {
    const doubleCheck = await showConfirm(`আপনি কি নিশ্চিতভাবে "${stu.name}" (রোল ${stu.roll}) কে মুছে ফেলতে চান? তার হাজিরা ও টেস্ট তথ্য সম্পূর্ণ হারিয়ে যাবে!`);
    if (doubleCheck) {
      onDeleteStudent(stu.id);
      triggerNotification('শিক্ষার্থীকে সফলভাবে ডিলিট করা হয়েছে।');
    }
  };

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  // Import Backup logic
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (
          json.students &&
          json.attendance &&
          json.diary &&
          json.marks &&
          json.leaves &&
          json.settings
        ) {
          onImportBackup(json);
          triggerNotification('সফলভাবে সমস্ত ব্যাকআপ ডেটা রিস্টোর করা হয়েছে!');
        } else {
          await showAlert('ত্রুটি: ব্যাকআপ ফাইলের ডেটা ফরম্যাট সঠিক নয়!', 'error');
        }
      } catch (err) {
        await showAlert('ত্রুটি: ফাইলটি পড়তে সমস্যা হয়েছে!', 'error');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.roll.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white font-bold px-6 py-3 rounded-full flex items-center gap-2 shadow-2xl z-[9000] text-sm"
          >
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <span>{notification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Capsule Tab Bar for Decluttering */}
      <div className="flex bg-slate-200/60 p-1 rounded-2xl gap-1 max-w-xl border border-slate-300/35 shadow-xs overflow-x-auto scrollbar-none mb-2">
        <button
          type="button"
          onClick={() => setInnerTab('app')}
          className={`flex-1 py-3 px-4 rounded-xl font-extrabold text-xs transition duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            innerTab === 'app'
              ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4 text-indigo-500 shrink-0" />
          <span>স্কুল ও অ্যাপ সেটিংস</span>
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('students')}
          className={`flex-1 py-3 px-4 rounded-xl font-extrabold text-xs transition duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            innerTab === 'students'
              ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>শিক্ষার্থী তালিকা ({students.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setInnerTab('backup')}
          className={`flex-1 py-3 px-4 rounded-xl font-extrabold text-xs transition duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            innerTab === 'backup'
              ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Download className="w-4 h-4 text-sky-500 shrink-0" />
          <span>ডাটা রিকভারি ও ব্যাকআপ</span>
        </button>
      </div>

      {innerTab === 'app' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 max-w-3xl"
        >
          <form onSubmit={handleUpdateSettingsSubmit} className="space-y-5">
            <div className="border-b pb-3 border-slate-100">
              <h4 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-500" />
                <span>⚙️ সাধারণ স্কুল সেটিংস</span>
              </h4>
              <p className="text-xs text-slate-500 font-semibold mt-1">বিদ্যালয়ের নাম, থিম রঙ, ফন্ট সাইজ এবং অ্যাপ্লিকেশনের নিরাপত্তা কনফিগার করুন।</p>
            </div>

            {/* School Name */}
            <div className="space-y-1.5">
              <label htmlFor="school-name-input" className="text-xs font-extrabold text-slate-600 block">বিদ্যালয়ের নাম:</label>
              <input
                id="school-name-input"
                type="text"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                placeholder="বিদ্যালয়ের নাম লিখুন"
              />
            </div>

            {/* School Logo Drag & Drop */}
            <div className="space-y-2">
              <span className="text-xs font-extrabold text-slate-600 block">বিদ্যালয়ের লোগো (School Logo):</span>
              
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => logoInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2.5 ${
                  isDragging
                    ? 'border-[var(--primary)] bg-emerald-50/30'
                    : 'border-slate-200 hover:border-slate-350 bg-slate-50/55 hover:bg-slate-50'
                }`}
              >
                <input
                  type="file"
                  ref={logoInputRef}
                  onChange={handleLogoChange}
                  accept="image/*"
                  className="hidden"
                />

                {sLogo ? (
                  <div className="flex flex-col items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <div className="relative group">
                      <img
                        src={sLogo}
                        alt="Preview School Logo"
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-contain rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSLogo('');
                          triggerNotification('বিদ্যালয়ের লোগোটি রিমুভ করা হয়েছে!');
                        }}
                        className="absolute -top-1.5 -right-1.5 bg-rose-500 hover:bg-rose-600 text-white p-1 rounded-full shadow-md hover:scale-105 transition duration-150 cursor-pointer"
                        title="লোগো মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-xs font-bold text-slate-600">লোগো লোড করা হয়েছে</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-extrabold text-slate-700">এখানে লোগো ইমেজ ড্র্যাগ করে রাখুন অথবা আপলোড করতে ক্লিক করুন</p>
                    <p className="text-[10px] text-slate-500 font-semibold">PNG, JPG, WEBP ফরম্যাট (সর্বোচ্চ রেকমেন্ডেড সাইজ: ২০০x২০০ পিক্সেল)</p>
                  </div>
                )}
              </div>
            </div>

            {/* Theme & Font config */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-150">
                <label htmlFor="theme-color-input" className="text-xs font-extrabold text-slate-700 block">থিম কালার সিলেক্ট করুন:</label>
                <div className="flex items-center gap-3 mt-1">
                  <input
                    id="theme-color-input"
                    type="color"
                    value={sColor}
                    onChange={(e) => setSColor(e.target.value)}
                    className="w-14 h-11 rounded-xl border border-slate-200 cursor-pointer p-0 bg-transparent shrink-0"
                  />
                  <div>
                    <span className="text-xs font-mono font-bold text-slate-600 block">{sColor}</span>
                    <span className="text-[10px] text-slate-500 font-medium block">অ্যাপের সমস্ত বাটনের মূল রঙ হিসেবে এটি ব্যবহৃত হবে</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-150">
                <label htmlFor="theme-select" className="text-xs font-extrabold text-slate-700 block">অ্যাপের মূল থিম মোড:</label>
                <div className="mt-1">
                  <select
                    id="theme-select"
                    value={theme || 'classic'}
                    onChange={(e) => onThemeChange(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  >
                    <option value="classic">Classic Blue (সাদা-নীল)</option>
                    <option value="classic_green">Classic Emerald (সাদা-সবুজ)</option>
                    <option value="classic_purple">Classic Amethyst (সাদা-বেগুনী)</option>
                    <option value="classic_orange">Classic Orange (সাদা-কমলা)</option>
                    <option value="classic_rose">Classic Rose (সাদা-গোলাপী)</option>
                    <option value="dark">Dark Cosmic (কসমিক ডার্ক)</option>
                    <option value="forest">Forest Teal (সবুজ বনানী)</option>
                    <option value="sunset">Sunset Rose (লাল-বেগুনী)</option>
                  </select>
                  <span className="text-[10px] text-slate-500 font-medium mt-1 block">অ্যাপের সম্পূর্ণ ব্যাকগ্রাউন্ড ও কার্ড ডিজাইন পরিবর্তন করবে</span>
                </div>
              </div>

              <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-150">
                <label htmlFor="font-size-input" className="text-xs font-extrabold text-slate-700 block">অ্যাপের মূল হরফ সাইজ (px):</label>
                <div className="flex items-center gap-2 mt-1">
                  <Type className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    id="font-size-input"
                    type="number"
                    min="12"
                    max="24"
                    value={sFontSize}
                    onChange={(e) => setSFontSize(Number(e.target.value))}
                    className="w-24 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 font-bold text-sm text-center"
                  />
                  <span className="text-xs text-slate-500 font-medium">ডিফল্ট: ১৬px (সীমা: ১২-২৪)</span>
                </div>
              </div>
            </div>

            {/* Reward msg */}
            <div className="space-y-1.5">
              <label htmlFor="reward-msg-input" className="text-xs font-extrabold text-slate-655 block">🏆 পুরস্কার বার্তা (Reward message):</label>
              <textarea
                id="reward-msg-input"
                value={sReward}
                onChange={(e) => setSReward(e.target.value)}
                className="w-full h-16 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-705 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs leading-relaxed"
                placeholder="চমৎকার ফলাফলের জন্য পুরস্কার মেসেজ"
              />
            </div>

            {/* Red alert msg */}
            <div className="space-y-1.5">
              <label htmlFor="red-alert-msg-input" className="text-xs font-extrabold text-slate-655 block">🚨 রেড নোটিশ বার্তা:</label>
              <textarea
                id="red-alert-msg-input"
                value={sRedAlert}
                onChange={(e) => setSRedAlert(e.target.value)}
                className="w-full h-16 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-705 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs leading-relaxed"
                placeholder="টানা অনুপস্থিত থাকার কারণে নোটিফিকেশন বার্তা"
              />
            </div>

            {/* SMS API Gateway config */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <span className="text-lg">✉️</span>
                <div>
                  <span className="text-xs font-extrabold text-slate-800 block">এসএমএস এপিআই গেটওয়ে (SMS API Gateway)</span>
                  <span className="text-[10px] text-slate-500 font-medium block">গ্রীনওয়েব বা বিডিয়েসএমএস এর মাধ্যমে সরাসরি নোটিশ ও SMS পাঠাতে কনফিগার করুন</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="sms-provider-select" className="text-[11px] font-extrabold text-slate-600 block">গেটওয়ে প্রোভাইডার:</label>
                  <select
                    id="sms-provider-select"
                    value={sSmsProvider}
                    onChange={(e) => setSSmsProvider(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  >
                    <option value="manual">ম্যানুয়াল / হোয়াটসঅ্যাপ (ফ্রি)</option>
                    <option value="greenweb">গ্রীনওয়েব (Greenweb)</option>
                    <option value="bdsms">বিডিয়েসএমএস (BDSMS)</option>
                  </select>
                </div>

                {sSmsProvider !== 'manual' && (
                  <>
                    <div className="space-y-1">
                      <label htmlFor="sms-api-key" className="text-[11px] font-extrabold text-slate-600 block">এপিআই টোকেন (API Token / Key):</label>
                      <input
                        id="sms-api-key"
                        type="password"
                        value={sSmsApiKey}
                        onChange={(e) => setSSmsApiKey(e.target.value)}
                        placeholder="যেমন: 10254215984..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="sms-sender-id" className="text-[11px] font-extrabold text-slate-600 block">সেন্ডার আইডি (Sender ID / Masking):</label>
                      <input
                        id="sms-sender-id"
                        type="text"
                        value={sSmsSenderId}
                        onChange={(e) => setSSmsSenderId(e.target.value)}
                        placeholder="ঐচ্ছিক (যেমন: Non-Masking)"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                      />
                    </div>
                  </>
                )}
              </div>

              {sSmsProvider !== 'manual' && (
                <div className="bg-emerald-50/50 border border-emerald-150 rounded-xl p-3 text-[10px] text-slate-600 leading-normal font-semibold">
                  <p className="text-emerald-800 font-extrabold mb-0.5">ℹ️ কিভাবে কাজ করবে?</p>
                  আপনার প্রোভাইডার হিসেবে <strong className="text-emerald-700">{sSmsProvider === 'greenweb' ? 'Greenweb SMS Gateway' : 'BDSMS Gateway'}</strong> সিলেক্ট করা থাকলে, "যোগাযোগ ও নোটিশ" ট্যাপ থেকে সরাসরি অভিভাবকদের মোবাইলে মাস্কিং অথবা নন-মাস্কিং উপায়ে নোটিশ চলে যাবে। কোনো এপিআই কী না থাকলে 'ম্যানুয়াল / হোয়াটসঅ্যাপ' মোড ব্যবহার করুন যা সম্পূর্ণ ফ্রি!
                </div>
              )}
            </div>

            {/* Lock/Passcode config */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🔒</span>
                  <div>
                    <span className="text-xs font-extrabold text-slate-800 block">পাসওয়ার্ড লক প্রোটেকশন</span>
                    <span className="text-[10px] text-slate-500 font-medium block">অনাকাঙ্ক্ষিত ব্যবহার এড়াতে লক স্ক্রিন সক্রিয় করুন</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sIsPasswordProtected}
                  onChange={(e) => setSIsPasswordProtected(e.target.checked)}
                  className="w-4.5 h-4.5 text-[var(--primary)] border-slate-300 rounded focus:ring-[var(--primary)] cursor-pointer"
                />
              </div>

              {sIsPasswordProtected && (
                <div className="space-y-1.5 pt-3 border-t border-slate-200/60 transition-all">
                  <label htmlFor="app-password-input" className="text-[11px] font-bold text-slate-705 block">লক স্ক্রিন পাসওয়ার্ড বা পীন (PIN):</label>
                  <input
                    id="app-password-input"
                    type="text"
                    required
                    placeholder="পাসওয়ার্ড দিন (যেমন: 1234)"
                    value={sAppPassword}
                    onChange={(e) => setSAppPassword(e.target.value)}
                    className="w-full max-w-sm bg-white border border-slate-250 rounded-xl px-3 py-2 text-slate-800 font-extrabold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs tracking-wider text-center"
                  />
                  <p className="text-[10px] text-slate-500 leading-tight font-medium">
                    💡 <span className="font-bold text-[var(--primary)]">কাউন্টার-মেজার:</span> পাসওয়ার্ডে শুধুমাত্র সংখ্যা (যেমন <code>1234</code>) ব্যবহার করলে মোবাইল ফোনের টাচপ্যাডে দ্রুত লগইন করা যাবে।
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="px-6 bg-[var(--primary)] hover:opacity-95 text-white py-3 rounded-xl font-bold text-sm shadow-sm transition cursor-pointer"
            >
              সব সেটিংস আপডেট করুন 💾
            </button>
          </form>
        </motion.div>
      )}

      {innerTab === 'students' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Add Student Form */}
            <div className="lg:col-span-4 bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between h-fit self-start">
              <div className="flex items-center justify-between border-b pb-2.5 mb-3">
                <h4 className="text-[16px] font-extrabold text-slate-800 flex items-center gap-1.5">
                  <UserPlus className="w-4.5 h-4.5 text-emerald-500" />
                  <span>নতুন তালিকাভুক্তি</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsBulkOpen(!isBulkOpen)}
                  className="text-[11px] text-indigo-600 hover:text-indigo-850 font-black flex items-center gap-1 cursor-pointer transition whitespace-nowrap bg-indigo-50 px-2.5 py-1 rounded-md"
                >
                  <span>{isBulkOpen ? '✏️ সাধারণ একক যোগ' : '📝 টেক্সট পেস্ট (বাল্ক)'}</span>
                </button>
              </div>

              {isBulkOpen ? (
                <form onSubmit={handleBulkAddSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="bulk-text-input" className="text-xs font-extrabold text-slate-700 block my-1">মেসেজ কন্টেন্ট বা শিক্ষার্থীর নাম পেস্ট করুন:</label>
                    <textarea
                      id="bulk-text-input"
                      required
                      placeholder={`যেমন:\n১. আবির রহমান\n২. মাইশা চৌধুরী\n৩. সিয়াম হোসাইন\n\n(অথবা শুধু প্রতি লাইনে একটি করে নাম লিখুন, রোল অটো বসবে)`}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      className="w-full h-36 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-750 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs leading-relaxed"
                    />
                    <span className="text-[10px] text-slate-500 font-semibold block leading-tight pt-1">
                      ℹ️ <strong>ম্যাজিক পার্সার:</strong> ডিলিমিটার ছাড়াই নাম পেস্ট করা হলে এটি অটোমেটিক্যালি ধারাবাহিকভাবে নতুন রোল আইডি দিয়ে শিক্ষার্থী তৈরি করে দিবে।
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-2.5 rounded-xl font-bold text-xs shadow-sm transition cursor-pointer"
                  >
                    বাল্ক ইমপোর্ট করুন 🚀
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddStudentSubmit} className="space-y-3">
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label htmlFor="new-name-input" className="text-xs font-extrabold text-slate-700">শিক্ষার্থীর নাম:</label>
                      <input
                        id="new-name-input"
                        type="text"
                        placeholder="আবির রহমান"
                        value={stuName}
                        onChange={(e) => setStuName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-755 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="new-roll-input" className="text-xs font-extrabold text-slate-700">রোল নাম্বার (ID/Roll):</label>
                      <input
                        id="new-roll-input"
                        type="text"
                        placeholder="যেমন: ১০"
                        value={stuRoll}
                        onChange={(e) => setStuRoll(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2.5 text-slate-755 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="new-phone-input" className="text-xs font-extrabold text-slate-700">অভিভাবকের মোবাইল নাম্বার:</label>
                      <input
                        id="new-phone-input"
                        type="text"
                        placeholder="যেমন: ০১৭১২৩৪৫৬৭৮"
                        value={stuPhone}
                        onChange={(e) => setStuPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2.5 text-slate-755 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-extrabold text-slate-700 block">শিক্ষার্থীর ছবি (ঐচ্ছিক):</label>
                      <div className="flex items-center gap-3">
                        {stuPhoto ? (
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0">
                            <img src={stuPhoto} alt="Preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setStuPhoto('')}
                              className="absolute inset-0 bg-black/40 text-white flex items-center justify-center text-[9px] font-black opacity-0 hover:opacity-100 transition duration-150"
                            >
                              মুছুন
                            </button>
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                            📷
                          </div>
                        )}
                        <div className="flex-1">
                          <label className="inline-block bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold text-slate-700 cursor-pointer transition active:scale-95">
                            <span>ছবি আপলোড</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePhotoUpload(e, false)}
                              className="hidden"
                            />
                          </label>
                          <p className="text-[9px] text-slate-400 font-bold mt-0.5 font-sans">JPG/PNG (সর্বোচ্চ ২ MB)</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl font-bold text-xs shadow-sm transition cursor-pointer"
                  >
                    তালিকায় যুক্ত করুন 👤
                  </button>
                </form>
              )}
            </div>

            {/* Right: Searchable Student List */}
            <div className="lg:col-span-8 bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 mb-4 gap-3">
                  <div>
                    <h4 className="text-[17px] font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-5 h-5 text-[var(--primary)]" />
                      <span>নিবন্ধিত ছাত্র-ছাত্রীর তালিকা</span>
                    </h4>
                    <p className="text-xs text-slate-500 font-semibold mt-0.5">মোট নিবন্ধিত শিক্ষার্থী সংখ্যা: {students.length} জন</p>
                  </div>

                  {/* Quick Dynamic Filter */}
                  <input
                    type="text"
                    placeholder="🔍 নাম বা রোল দিয়ে খুঁজুন..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] w-full sm:w-60"
                  />
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 font-bold bg-slate-50/70 border border-dashed rounded-2xl border-slate-205">
                    {searchQuery ? '🔍 এই নামে কোনো শিক্ষার্থী পাওয়া যায়নি!' : 'তালিকা খালি রয়েছে! নতুন শিক্ষার্থী যোগ করুন।'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[350px] overflow-y-auto pr-1">
                    {filteredStudents.map((stu) => {
                      if (editingStudentId === stu.id) {
                        return (
                          <div
                            key={stu.id}
                            className="bg-indigo-50 border border-indigo-200 p-2.5 rounded-2xl flex flex-col justify-between transition gap-2"
                          >
                            <div className="space-y-1.5">
                              <div className="space-y-0.5">
                                <label className="text-[9px] font-black text-indigo-600 block uppercase">নাম:</label>
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  placeholder="নাম লিখুন"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[9px] font-black text-indigo-600 block uppercase">রোল:</label>
                                <input
                                  type="text"
                                  value={editRoll}
                                  onChange={(e) => setEditRoll(e.target.value)}
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-black text-slate-805 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  placeholder="রোল"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[9px] font-black text-indigo-600 block uppercase">মোবাইল:</label>
                                <input
                                  type="text"
                                  value={editPhone}
                                  onChange={(e) => setEditPhone(e.target.value)}
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-black text-slate-805 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  placeholder="মোবাইল"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[9px] font-black text-indigo-600 block uppercase">ছবি (ঐচ্ছিক):</label>
                                <div className="flex items-center gap-2 mt-1">
                                  {editPhoto ? (
                                    <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                                      <img src={editPhoto} alt="Preview" className="w-full h-full object-cover" />
                                      <button
                                        type="button"
                                        onClick={() => setEditPhoto('')}
                                        className="absolute inset-0 bg-black/40 text-white flex items-center justify-center text-[8px] font-bold opacity-0 hover:opacity-100"
                                      >
                                        মুছুন
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                                      📷
                                    </div>
                                  )}
                                  <label className="bg-slate-200 hover:bg-slate-300 px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition active:scale-95 shrink-0">
                                    <span>আপলোড</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handlePhotoUpload(e, true)}
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-1 border-t border-indigo-100/60 pt-2">
                              <button
                                type="button"
                                onClick={() => setEditingStudentId(null)}
                                className="bg-slate-200 text-slate-700 hover:bg-slate-300 px-2 py-1 rounded-lg text-[9px] font-bold transition cursor-pointer"
                              >
                                বাতিল
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(stu.id)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded-lg text-[9px] font-black transition cursor-pointer"
                              >
                                সেভ 💾
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={stu.id}
                          className="bg-slate-50 hover:bg-slate-100 border border-slate-150 p-2.5 rounded-2xl flex items-center justify-between transition group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {stu.photo ? (
                              <img
                                src={stu.photo}
                                alt={stu.name}
                                className="w-7 h-7 rounded-full object-cover border border-slate-200 group-hover:border-indigo-200 shadow-xs shrink-0"
                              />
                            ) : (
                              <span className="w-7 h-7 bg-white group-hover:bg-indigo-50 border border-slate-200 group-hover:border-indigo-200 shadow-xs flex items-center justify-center rounded-full text-[11px] font-black font-mono text-slate-650 shrink-0">
                                {stu.roll}
                              </span>
                            )}
                            <div className="flex flex-col min-w-0">
                              <span className="font-bold text-slate-800 text-xs truncate flex items-center gap-1.5" title={stu.name}>
                                {stu.photo && (
                                  <span className="bg-indigo-500/10 text-indigo-600 text-[8px] px-1 py-0.5 rounded font-black font-mono shrink-0">
                                    {stu.roll}
                                  </span>
                                )}
                                <span className="truncate">{stu.name}</span>
                              </span>
                              {stu.phone && (
                                <span className="text-[9px] text-slate-450 font-mono font-bold leading-none mt-0.5">
                                  📞 {stu.phone}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition">
                            <button
                              type="button"
                              onClick={() => setActiveIdCardStudent(stu)}
                              className="text-slate-450 hover:text-amber-600 hover:bg-amber-50 p-1 rounded-lg transition shrink-0 cursor-pointer animate-none"
                              title={`${stu.name}-এর ডিজিটাল আইডি কার্ড ও QR কোড জেনারেট করুন`}
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStudentId(stu.id);
                                setEditName(stu.name);
                                setEditRoll(stu.roll);
                                setEditPhone(stu.phone || '');
                                setEditPhoto(stu.photo || '');
                              }}
                              className="text-slate-450 hover:text-indigo-600 hover:bg-indigo-50 p-1 rounded-lg transition shrink-0 cursor-pointer animate-none"
                              title={`${stu.name}-এর রোল বা নাম এডিট করুন`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(stu)}
                              className="text-slate-450 hover:text-rose-500 hover:bg-rose-50 p-1 rounded-lg transition shrink-0 cursor-pointer animate-none"
                              title={`${stu.name} ডিলিট করুন`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {innerTab === 'backup' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          {/* Lock/JSON File recovery */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-[17px] font-extrabold text-slate-800 border-b pb-2.5 border-slate-100 flex items-center gap-2">
                <Download className="w-5 h-5 text-indigo-500" />
                <span>💾 লোকাল ব্যাকআপ ডাউনলোড ও আপলোড</span>
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                আপনার ক্লাস হাজিরা, পরীক্ষার নাম্বার, ডায়েরি সহ সমস্ত ক্লাস ডেটা একটি সুরক্ষিত ব্যাকআপ ফাইল (.json) হিসেবে কম্পিউটারে সেভ করে রাখতে পারেন। যেকোনো সময় তা আপলোড করে ওল্ড ডেটা ফিরিয়ে আনা যাবে।
              </p>

              <div className="grid grid-cols-2 gap-3 pt-3">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="bg-slate-900 text-white font-extrabold hover:bg-slate-950 border border-slate-800 text-xs py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-4 h-4 text-sky-400" />
                  <span>ব্যাকআপ ডাউনলোড</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-extrabold text-xs py-3 px-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-emerald-500" />
                  <span>ব্যাকআপ ফাইল আপলোড</span>
                </button>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportFileChange}
                accept=".json"
                className="hidden"
              />
            </div>
          </div>

          {/* Server-side History automatic points */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-3">
            <div className="flex items-center justify-between border-b pb-2.5">
              <h4 className="text-[17px] font-extrabold text-slate-800 flex items-center gap-2">
                <span className="text-lg">🕰️</span>
                <span>সার্ভার অটো-ব্যাকআপ হিস্ট্রি</span>
              </h4>
              <button
                type="button"
                onClick={fetchServerBackups}
                disabled={isLoadingBackups}
                className="text-[11px] font-black text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50 animate-none shrink-0"
              >
                <RefreshCcw className={`w-3 h-3 ${isLoadingBackups ? 'animate-spin' : ''}`} />
                <span>রিফ্রেশ</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              হাজিরা বা ডেটাতে কোনো পরিবর্তন আসলেই সার্ভার স্বয়ংক্রিয়াভাবে পূর্বের ডেটা ব্যাকআপ হিসেবে রেখে দেয়। যদি ভুলে কোনো তথ্য মুছে ফেলেন, তবে নিচের হিস্ট্রি পয়েন্টগুলোর যেকোনোটি থেকে সরাসরি পুনরুদ্ধার করতে পারবেন:
            </p>

            {isLoadingBackups ? (
              <div className="py-8 text-center text-xs font-semibold text-slate-401">লোডিং ব্যাকআপ লিস্ট...</div>
            ) : backupsList.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-2xl text-center text-xs text-slate-400 font-bold border border-dashed border-slate-200 animate-none">
                খুঁজে পাওয়া যায়নি! ডাটা এডিট বা সেভ করা হলে স্বয়ংক্রিয় ব্যাকআপ পয়েন্ট তৈরি হবে।
              </div>
            ) : (
              <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                {backupsList.map((bp) => {
                  const dateObj = new Date(bp.createdAt);
                  const showTime = dateObj.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  const showDate = dateObj.toLocaleDateString('bn-BD', { day: '2-digit', month: 'short', year: 'numeric' });
                  return (
                    <div key={bp.filename} className="bg-slate-50 border border-slate-150 p-2 text-xs rounded-xl flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-slate-700 flex items-center gap-1.5">
                          <span>📅 {showDate}</span>
                          <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 px-1 rounded">{showTime}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold">আকার: {(bp.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRestoreServerBackup(bp.filename)}
                          className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500 hover:text-white border border-emerald-500/30 px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer animate-none"
                          title="রিস্টোর করুন"
                        >
                          রিস্টোর ↩️
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteServerBackup(bp.filename)}
                          className="bg-rose-500/15 text-rose-700 hover:bg-rose-500 hover:text-white border border-rose-500/30 px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer animate-none"
                          title="ডিলিট করুন"
                        >
                          ডিলিট ❌
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Dynamic Digital Student ID Card & QR Code Modal */}
      <AnimatePresence>
        {activeIdCardStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999]"
            onClick={() => setActiveIdCardStudent(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl overflow-hidden max-w-sm w-full shadow-2xl border border-slate-100 flex flex-col justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Card top banner */}
              <div className="bg-slate-900 p-4 text-white text-center relative">
                <span className="text-[10px] font-black tracking-widest text-amber-400 block uppercase">Student ID Card</span>
                <h4 className="text-sm font-extrabold truncate mt-1">{sName || 'বিদ্যালয়ের নাম'}</h4>
                {sLogo && (
                  <img
                    src={sLogo}
                    alt="School Logo"
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 object-contain bg-white rounded-full p-0.5 border border-slate-700 mx-auto mt-2"
                  />
                )}
              </div>

              {/* Card body with student profile info & QR Code */}
              <div className="p-6 text-center space-y-4">
                {/* Photo or placeholder */}
                {activeIdCardStudent.photo ? (
                  <img
                    src={activeIdCardStudent.photo}
                    alt={activeIdCardStudent.name}
                    className="w-20 h-20 rounded-full object-cover border-2 border-slate-100 shadow-sm mx-auto"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 text-2xl flex items-center justify-center mx-auto text-slate-400">
                    👤
                  </div>
                )}

                {/* Profile Details */}
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900">{activeIdCardStudent.name}</h3>
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md">শ্রেণি: {
                      CLASSES_METADATA.find(c => c.id === activeIdCardStudent.classId)?.banglaName || 'নির্ধারিত নয়'
                    }</span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md">রোল: {activeIdCardStudent.roll}</span>
                  </div>
                  <p className="text-[11px] font-mono font-black text-slate-600 bg-slate-100/60 rounded-full py-0.5 px-3 max-w-[150px] mx-auto mt-2">
                    আইডি: {activeIdCardStudent.id}
                  </p>
                </div>

                {/* Generated QR Code */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 w-fit mx-auto relative group">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${activeIdCardStudent.id}`}
                    alt="QR Code"
                    className="w-36 h-36 object-contain"
                  />
                  <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition rounded-2xl pointer-events-none"></div>
                </div>

                <p className="text-[10px] text-slate-500 font-semibold leading-normal">
                  *এই কিউআর কোডটি ডাউনলোড করে প্রিন্ট করে শিক্ষার্থীর গলায় ঝুলালে বা ডায়েরিতে পেস্ট করলে স্ক্যানার দিয়ে মোবাইল বা পিসিতে অটোমেটিক হাজিরা নেওয়া যাবে।
                </p>
              </div>

              {/* Action buttons */}
              <div className="bg-slate-50 border-t border-slate-100 p-4 grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setActiveIdCardStudent(null)}
                  className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 rounded-xl text-xs active:scale-95 transition-all cursor-pointer text-center"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="button"
                  onClick={() => downloadQrCode(activeIdCardStudent)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-black py-2.5 rounded-xl text-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10 text-center"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ডাউনলোড করুন</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
