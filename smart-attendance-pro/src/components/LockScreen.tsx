import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  Unlock, 
  Shield, 
  Sparkles, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  ArrowRight, 
  School, 
  User, 
  Phone, 
  CheckCircle2, 
  ShieldAlert, 
  Globe, 
  Check, 
  ChevronDown,
  BookOpen,
  Award,
  BellRing,
  Users
} from 'lucide-react';

export interface ClassItem {
  id: string;
  name: string;
  banglaName: string;
  icon: string;
  bg: string;
  glow: string;
  border: string;
  text: string;
}

export const CLASSES_METADATA: ClassItem[] = [
  { id: 'play', name: 'Play', banglaName: 'প্লে শ্রেণি', icon: '👶', bg: 'from-amber-500/10 to-amber-600/5', glow: 'shadow-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400' },
  { id: 'nursery', name: 'Nursery', banglaName: 'নার্সারী শ্রেণি', icon: '🌸', bg: 'from-pink-500/10 to-pink-600/5', glow: 'shadow-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-400' },
  { id: 'class1', name: 'Class 1', banglaName: 'প্রথম শ্রেণি', icon: '📚', bg: 'from-emerald-500/10 to-emerald-600/5', glow: 'shadow-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' },
  { id: 'class2', name: 'Class 2', banglaName: 'দ্বিতীয় শ্রেণি', icon: '✏️', bg: 'from-blue-500/10 to-blue-600/5', glow: 'shadow-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
  { id: 'class3', name: 'Class 3', banglaName: 'তৃতীয় শ্রেণি', icon: '📖', bg: 'from-teal-500/10 to-teal-600/5', glow: 'shadow-teal-500/10', border: 'border-teal-500/20', text: 'text-teal-400' },
  { id: 'class4', name: 'Class 4', banglaName: 'চতুর্থ শ্রেণি', icon: '📐', bg: 'from-purple-500/10 to-purple-600/5', glow: 'shadow-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400' },
  { id: 'class5', name: 'Class 5', banglaName: 'পঞ্চম শ্রেণি', icon: '🎓', bg: 'from-indigo-500/10 to-indigo-600/5', glow: 'shadow-indigo-500/10', border: 'border-indigo-500/20', text: 'text-indigo-400' },
  { id: 'qaida', name: 'Qaida Group', banglaName: 'কায়দা গ্রুপ', icon: '🕌', bg: 'from-orange-500/10 to-amber-600/5', glow: 'shadow-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-400' },
  { id: 'ampara', name: 'Ampara Group', banglaName: 'আমপারা গ্রুপ', icon: '📗', bg: 'from-cyan-500/10 to-sky-600/5', glow: 'shadow-cyan-500/10', border: 'border-cyan-500/20', text: 'text-cyan-400' },
  { id: 'quran', name: 'Quran Group', banglaName: 'কুরআন গ্রুপ', icon: '🕋', bg: 'from-rose-500/10 to-rose-600/5', glow: 'shadow-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-400' },
];

interface LockScreenProps {
  correctPassword?: string;
  schoolName: string;
  onUnlock: (role: 'admin' | 'guardian', classId: string) => void;
  onTenantChange: (tenantId: string, schoolName: string) => void;
  onSuperAdminUnlock: (password: string) => void;
}

export default function LockScreen({
  correctPassword = '1234',
  schoolName,
  onUnlock,
  onTenantChange,
  onSuperAdminUnlock
}: LockScreenProps) {
  const [selectedTab, setSelectedTab] = useState<'admin' | 'guardian'>('admin');
  const [selectedClassId, setSelectedClassId] = useState<string>('class1');
  const [inputCode, setInputCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isUnlockedSuccess, setIsUnlockedSuccess] = useState(false);
  const [language, setLanguage] = useState<'BN' | 'EN'>('BN');

  // Slide Carousel State
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Multi-Tenant States
  const [schoolList, setSchoolList] = useState<{ id: string; schoolName: string }[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState('default');
  const [localAlert, setLocalAlert] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Forms Visibility States
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [showSuperAdminForm, setShowSuperAdminForm] = useState(false);

  // Registration Form Values
  const [regSchoolName, setRegSchoolName] = useState('');
  const [regAdminName, setRegAdminName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Super Admin Credentials
  const [superAdminPass, setSuperAdminPass] = useState('');
  const [isVerifyingSuperAdmin, setIsVerifyingSuperAdmin] = useState(false);

  // Fetch school list on mount
  const fetchSchools = async () => {
    try {
      const res = await fetch('/api/tenant/list');
      const data = await res.json();
      if (data.success && data.list) {
        setSchoolList(data.list);
        const storedId = localStorage.getItem('smart_attendance_tenant_id');
        if (storedId && data.list.some((s: any) => s.id === storedId)) {
          setSelectedTenantId(storedId);
        } else {
          setSelectedTenantId('default');
        }
      }
    } catch (e) {
      console.error('Failed to load schools list:', e);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, [schoolName]);

  // Carousel timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % 3);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const showLocalAlert = (msg: string, type: 'success' | 'error' | 'info' = 'error') => {
    setLocalAlert({ msg, type });
    setTimeout(() => setLocalAlert(null), 4000);
  };

  const handleVerify = async (codeToVerify: string) => {
    try {
      const res = await fetch('/api/tenant/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: selectedTenantId, password: codeToVerify })
      });
      const data = await res.json();
      
      if (data.success) {
        setIsUnlockedSuccess(true);
        setTimeout(() => {
          onUnlock('admin', selectedClassId);
          setIsUnlockedSuccess(false);
          setInputCode('');
        }, 800);
      } else {
        setIsError(true);
        setTimeout(() => {
          setIsError(false);
          setInputCode('');
        }, 1200);
      }
    } catch (e) {
      showLocalAlert(language === 'BN' ? 'সার্ভার সিঙ্ক ত্রুটি!' : 'Connection error!', 'error');
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTab === 'guardian') {
      setIsUnlockedSuccess(true);
      setTimeout(() => {
        onUnlock('guardian', selectedClassId);
        setIsUnlockedSuccess(false);
      }, 700);
    } else {
      if (!inputCode) {
        showLocalAlert(language === 'BN' ? 'অনুগ্রহ করে ৪ ডিজিটের পিন কোড দিন' : 'Please enter 4 digit PIN code', 'error');
        return;
      }
      handleVerify(inputCode);
    }
  };

  const handleRegisterSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regSchoolName || !regAdminName || !regPhone || !regPassword) {
      showLocalAlert(language === 'BN' ? 'সবগুলো ফিল্ড সঠিকভাবে পূরণ করুন' : 'Please fill all fields', 'error');
      return;
    }
    if (regPassword.length < 4) {
      showLocalAlert(language === 'BN' ? 'লগইন পিন সর্বনিম্ন ৪ ডিজিট হতে হবে' : 'PIN must be at least 4 digits', 'error');
      return;
    }

    setIsRegistering(true);
    try {
      const res = await fetch('/api/tenant/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName: regSchoolName,
          adminName: regAdminName,
          phone: regPhone,
          password: regPassword
        })
      });
      const data = await res.json();
      
      if (data.success) {
        showLocalAlert(language === 'BN' ? ' can be unlocked!' : 'School onboarded successfully!', 'success');
        setSelectedTenantId(data.tenantId);
        localStorage.setItem('smart_attendance_tenant_id', data.tenantId);
        onTenantChange(data.tenantId, data.schoolName);

        setRegSchoolName('');
        setRegAdminName('');
        setRegPhone('');
        setRegPassword('');
        setShowRegistrationForm(false);
        
        // Log in directly to the new school in Play class
        setIsUnlockedSuccess(true);
        setTimeout(() => {
          onUnlock('admin', 'play');
          setIsUnlockedSuccess(false);
        }, 800);
        fetchSchools();
      } else {
        showLocalAlert(data.error || 'নিবন্ধনে ত্রুটি!', 'error');
      }
    } catch (err) {
      showLocalAlert('সার্ভার কানেকশন ত্রুটি!', 'error');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSuperAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!superAdminPass) return;

    setIsVerifyingSuperAdmin(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: superAdminPass })
      });
      const data = await res.json();
      
      if (data.success) {
        showLocalAlert(language === 'BN' ? 'মাস্টার অথেন্টিকেশন সফল!' : 'Master authorization successful!', 'success');
        setTimeout(() => {
          onSuperAdminUnlock(superAdminPass);
          setShowSuperAdminForm(false);
          setSuperAdminPass('');
        }, 1000);
      } else {
        showLocalAlert(language === 'BN' ? 'ভুল সুপার পাসওয়ার্ড!' : 'Incorrect super password!', 'error');
      }
    } catch (err) {
      showLocalAlert('সার্ভার কানেকশন ত্রুটি!', 'error');
    } finally {
      setIsVerifyingSuperAdmin(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-100 overflow-y-auto p-0 md:p-6 font-sans select-none">
      
      {/* Toast alerts */}
      <AnimatePresence>
        {localAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-4 right-4 md:left-auto md:right-8 md:w-96 z-[250] p-4 rounded-2xl border text-sm font-black shadow-lg flex items-center gap-3 ${
              localAlert.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : localAlert.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {localAlert.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{localAlert.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Split/Overlay Container (Link3 style) */}
      <div className="w-full h-full md:h-auto md:max-w-4xl md:min-h-[580px] bg-white md:rounded-[32px] md:shadow-2xl overflow-hidden flex flex-col md:flex-row relative">
        
        {/* Left Column (Desktop) / Top Column (Mobile): Promotional Slide Carousel */}
        <div className="w-full md:w-1/2 h-[290px] md:h-auto bg-gradient-to-tr from-indigo-900 via-indigo-950 to-slate-900 relative flex flex-col justify-between p-6 text-white shrink-0 overflow-hidden">
          {/* Subtle pattern background overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.01)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-40" />

          {/* Carousel Top Header Block: Logo & Language Toggle */}
          <div className="relative z-10 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-[0_0_12px_rgba(251,191,36,0.2)] animate-pulse">
                <Sparkles className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h2 className="font-black text-xs leading-none text-white tracking-wide uppercase">
                  DEVELOPED BY RAHAT 👑
                </h2>
                <p className="text-[9px] text-amber-400 font-extrabold tracking-wider uppercase mt-0.5">Smart SaaS System</p>
              </div>
            </div>

            {/* Language Toggle (Screenshot 1 top right) */}
            <button
              type="button"
              onClick={() => setLanguage((prev) => prev === 'BN' ? 'EN' : 'BN')}
              className="bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider text-white transition cursor-pointer flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === 'BN' ? 'English' : 'বাংলা'}</span>
            </button>
          </div>

          {/* Carousel Active Slide Display (Link3 style advertisement slider) */}
          <div className="relative z-10 flex-1 flex flex-col justify-center py-4">
            <AnimatePresence mode="wait">
              {carouselIndex === 0 && (
                <motion.div
                  key="banner0"
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-2.5"
                >
                  <div className="inline-flex items-center gap-1.5 bg-amber-500 text-slate-950 font-black text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-sm">
                    {language === 'BN' ? 'প্রিমিয়াম স্কুল অটোমেশন' : 'PREMIUM SCHOOL SAAS'}
                  </div>
                  <h3 className="text-lg md:text-xl font-black text-white leading-tight">
                    {language === 'BN' ? 'ডিজিটাল হাজিরা ও ইনস্ট্যান্ট অভিভাবক নোটিফিকেশন! 📨' : 'Attendance & Real-Time Notifications'}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-indigo-200 font-medium">
                    {language === 'BN' 
                      ? 'শিক্ষার্থী ক্লাসে প্রবেশ বা অনুপস্থিত থাকলেই তার অভিভাবকের মোবাইলে রিয়েল-টাইম বাংলা অটো নোটিফিকেশন চলে যাবে। অত্র সফটওয়্যারটি আপনার প্রতিষ্ঠানে যুক্ত করতে আজই অনবোর্ড করুন!' 
                      : 'Parents get instant automated SMS/WhatsApp messages as soon as a student registers. Make your school 100% paperless.'}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md border border-white/10">⚡ ৮০% সময় সাশ্রয়ী</span>
                    <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md border border-white/10">🔥 শতভাগ পেপারলেস</span>
                  </div>
                </motion.div>
              )}

              {carouselIndex === 1 && (
                <motion.div
                  key="banner1"
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-2.5"
                >
                  <div className="inline-flex items-center gap-1.5 bg-emerald-500 text-slate-950 font-black text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-sm">
                    {language === 'BN' ? 'স্বয়ংক্রিয় মূল্যায়ন' : 'AUTOMATED REPORTS'}
                  </div>
                  <h3 className="text-lg md:text-xl font-black text-white leading-tight">
                    {language === 'BN' ? 'জিপিএ, মেরিট লিস্ট ও পরীক্ষার রেজাল্ট জেনারেটর 🏆' : 'Instant Gradebooks & Merit Lists'}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-indigo-200 font-medium">
                    {language === 'BN' 
                      ? 'কোনো জটিলতা ছাড়াই বিষয়ের প্রাপ্ত নম্বর এন্ট্রি করুন। আমাদের ইন্টেলিজেন্ট ইঞ্জিন নিজে থেকেই মেধা তালিকা ও প্রোগ্রেস রিপোর্টের প্রফেশনাল পিডিএফ জেনারেট করে দেবে।' 
                      : 'Input sessional scores, and the system automatically generates complete student transcripts, rankings, and PDFs.'}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md border border-white/10">📋 অটোমেটিক গ্রেডিং</span>
                    <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md border border-white/10">📄 পিডিএফ ডাউনলোড</span>
                  </div>
                </motion.div>
              )}

              {carouselIndex === 2 && (
                <motion.div
                  key="banner2"
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-2.5"
                >
                  <div className="inline-flex items-center gap-1.5 bg-indigo-500 text-white font-black text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-sm">
                    {language === 'BN' ? 'রাহাত পার্টনারশিপ' : 'PARTNER WITH RAHAT'}
                  </div>
                  <h3 className="text-lg md:text-xl font-black text-white leading-tight">
                    {language === 'BN' ? 'আপনার প্রতিষ্ঠানের জন্য নিজস্ব স্মার্ট ব্র্যান্ডিং! 🚀' : 'Custom Corporate Setup for Schools'}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-indigo-200 font-medium">
                    {language === 'BN' 
                      ? 'রাসিউল ইসলাম রাহাতের তৈরি এই স্টেট-অফ-দ্য-আর্ট সিস্টেমে রয়েছে ডেডিকেটেড মাল্টি-টেন্যান্ট সুবিধা। এখনই নতুন বিদ্যালয় অনবোর্ড করে ২ মিনিটে আপনার ডেডিকেটেড পোর্টাল চালু করুন।' 
                      : 'Take your institute to the next level with our cloud architecture. Onboard your institution in just two minutes.'}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <span className="text-[9px] font-bold bg-amber-400 text-slate-950 px-2 py-1 rounded-md font-black">🔒 সিকিউরড লগইন</span>
                    <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-md border border-white/10">⚙️ ক্লাউড ড্যাশবোর্ড</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Carousel Dot Indicators (Link3 style pagination dots) */}
          <div className="relative z-10 flex justify-between items-center border-t border-white/10 pt-3 mt-1">
            <div className="flex gap-2 items-center">
              {[0, 1, 2].map((idx) => {
                const isActive = idx === carouselIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCarouselIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive ? 'w-6 bg-white shadow-md shadow-white/30' : 'w-2 bg-white/40 hover:bg-white/60'
                    }`}
                    title={`Slide ${idx + 1}`}
                  />
                );
              })}
            </div>
            <div className="text-[9px] text-indigo-300 font-extrabold select-none">
              {language === 'BN' ? 'পৃষ্ঠা: ' : 'Slide: '}{carouselIndex + 1}/৩
            </div>
          </div>
        </div>

        {/* Right Column: High Contrast White Interactive Card Form */}
        <div className="flex-1 bg-white p-6 md:p-10 flex flex-col justify-between shrink-0 relative rounded-t-[32px] md:rounded-none -mt-8 md:mt-0 z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.06)] md:shadow-none">
          
          {/* Top subtle visual strip */}
          <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-5 md:hidden" />

          <AnimatePresence mode="wait">
            
            {/* FORM VIEW 1: REGISTRATION FORM */}
            {showRegistrationForm ? (
              <motion.div
                key="registerForm"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col h-full justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setShowRegistrationForm(false)}
                    className="mb-4 inline-flex items-center gap-1.5 text-[11px] font-black text-slate-600 hover:text-indigo-600 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'BN' ? 'ফিরে যান' : 'Go Back'}</span>
                  </button>

                  <div className="mb-6">
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                      <School className="w-6 h-6 text-indigo-600" />
                      {language === 'BN' ? 'নতুন বিদ্যালয় যুক্ত করুন' : 'Add New Institution'}
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-1">
                      {language === 'BN' 
                        ? 'নিচের বিবরণী প্রদান করে ১০ সেকেন্ডে আপনার প্রতিষ্ঠানের ডাটাবেজ তৈরি করুন।' 
                        : 'Create your custom isolated school database and dashboard in seconds.'}
                    </p>
                  </div>

                  <form onSubmit={handleRegisterSchool} className="space-y-4 text-xs">
                    
                    {/* Floating-label style inputs */}
                    <div className="relative border border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {language === 'BN' ? 'প্রতিষ্ঠানের নাম' : 'School Name'}
                      </label>
                      <input
                        type="text"
                        placeholder={language === 'BN' ? 'যেমন: আইডিয়াল কেজি স্কুল' : 'e.g., Ideal High School'}
                        required
                        value={regSchoolName}
                        onChange={(e) => setRegSchoolName(e.target.value)}
                        className="w-full bg-transparent border-none p-0.5 text-slate-800 text-xs font-bold focus:outline-none placeholder-slate-300"
                      />
                    </div>

                    <div className="relative border border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {language === 'BN' ? 'প্রধান শিক্ষকের নাম' : 'Principal Name'}
                      </label>
                      <input
                        type="text"
                        placeholder={language === 'BN' ? 'যেমন: হযরত আলী সাহেব' : 'e.g., Mr. Hazrat Ali'}
                        required
                        value={regAdminName}
                        onChange={(e) => setRegAdminName(e.target.value)}
                        className="w-full bg-transparent border-none p-0.5 text-slate-800 text-xs font-bold focus:outline-none placeholder-slate-300"
                      />
                    </div>

                    <div className="relative border border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {language === 'BN' ? 'মোবাইল নম্বর' : 'Phone Number'}
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g., 01700000000"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full bg-transparent border-none p-0.5 text-slate-800 text-xs font-mono font-bold focus:outline-none placeholder-slate-300"
                      />
                    </div>

                    <div className="relative border border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {language === 'BN' ? 'লগইন পিন (৪ ডিজিট)' : 'Login PIN (4 Digits)'}
                      </label>
                      <input
                        type="password"
                        placeholder="e.g., 4321"
                        required
                        maxLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full bg-transparent border-none p-0.5 text-slate-800 text-xs font-mono font-bold focus:outline-none placeholder-slate-300"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isRegistering}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white font-extrabold text-xs py-3.5 rounded-xl transition cursor-pointer shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 mt-2"
                    >
                      {isRegistering ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>{language === 'BN' ? 'অ্যাকাউন্ট তৈরি ও প্রবেশ করুন' : 'Register and Launch'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </motion.div>
            ) : showSuperAdminForm ? (
              
              /* FORM VIEW 2: SUPER ADMIN MASTER LOGIN */
              <motion.div
                key="superAdminForm"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col h-full justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setShowSuperAdminForm(false)}
                    className="mb-4 inline-flex items-center gap-1.5 text-[11px] font-black text-slate-600 hover:text-indigo-600 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'BN' ? 'ফিরে যান' : 'Go Back'}</span>
                  </button>

                  <div className="mb-6">
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                      <Shield className="w-6 h-6 text-indigo-600" />
                      {language === 'BN' ? 'সুপার এডমিন প্যানেল' : 'Super Admin Gate'}
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-1">
                      {language === 'BN' 
                        ? 'মাস্টার ডাটাবেজ ও প্রশাসনিক প্যানেল নিয়ন্ত্রণের জন্য আপনার মাস্টার পাসওয়ার্ড দিন।' 
                        : 'Access master administrative tools and cloud databases with your master key.'}
                    </p>
                  </div>

                  <form onSubmit={handleSuperAdminLogin} className="space-y-4 text-xs">
                    
                    <div className="relative border border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {language === 'BN' ? 'সিক্রেট এডমিন পাসওয়ার্ড' : 'Master Password'}
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        required
                        value={superAdminPass}
                        onChange={(e) => setSuperAdminPass(e.target.value)}
                        className="w-full bg-transparent border-none p-0.5 text-slate-800 text-xs font-bold focus:outline-none placeholder-slate-300"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isVerifyingSuperAdmin}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white font-extrabold text-xs py-3.5 rounded-xl transition cursor-pointer shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 mt-2"
                    >
                      {isVerifyingSuperAdmin ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>{language === 'BN' ? 'মাস্টার ডাটাবেজে প্রবেশ করুন' : 'Authorize Admin'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </motion.div>
            ) : (
              
              /* FORM VIEW 3: LINK3 STYLE MAIN SIGN-IN CARD */
              <motion.div
                key="signInForm"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="w-full flex flex-col h-full justify-between"
              >
                <div>
                  
                  {/* Title & subtitle (Screenshot 1 Sign in layout) */}
                  <div className="mb-6">
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                      {language === 'BN' ? 'লগইন করুন' : 'Sign In'}
                    </h3>
                    <p className="text-xs text-slate-400 font-bold mt-1">
                      {language === 'BN' 
                        ? `${schoolName} স্মার্ট স্কুল ম্যানেজমেন্ট পোর্টালে আপনাকে স্বাগতম` 
                        : `Welcome to ${schoolName} Smart School Portal`}
                    </p>
                  </div>

                  {/* High fidelity interactive form fields */}
                  <form onSubmit={handleSignIn} className="space-y-4">
                    
                    {/* Input Field 1: Institution (Dropdown styled exactly like floating border Customer ID in Screenshot 1) */}
                    <div className="relative border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-600 transition-all flex items-center">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                        {language === 'BN' ? 'শিক্ষা প্রতিষ্ঠান' : 'Institution'}
                      </label>
                      <School className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                      <select
                        value={selectedTenantId}
                        onChange={(e) => {
                          const tid = e.target.value;
                          setSelectedTenantId(tid);
                          localStorage.setItem('smart_attendance_tenant_id', tid);
                          const found = schoolList.find(s => s.id === tid);
                          if (found) {
                            onTenantChange(tid, found.schoolName);
                          }
                          setInputCode('');
                        }}
                        className="w-full bg-transparent border-none p-0 text-slate-800 text-xs font-black focus:outline-none focus:ring-0 cursor-pointer pr-6"
                      >
                        {schoolList.map(s => (
                          <option key={s.id} value={s.id} className="font-extrabold text-slate-700">
                            {s.schoolName}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                    </div>

                    {/* Input Field 2: Role Selection Toggles (EN / BN standard Link3 tab styling) */}
                    <div className="grid grid-cols-2 gap-1 w-full bg-slate-100/80 border border-slate-150 rounded-xl p-1 select-none">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTab('admin');
                          setInputCode('');
                        }}
                        className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition duration-200 cursor-pointer ${
                          selectedTab === 'admin'
                            ? 'bg-indigo-600 text-white shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{language === 'BN' ? 'শ্রেণি শিক্ষক' : 'Teacher'}</span>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTab('guardian');
                          setInputCode('');
                        }}
                        className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition duration-200 cursor-pointer ${
                          selectedTab === 'guardian'
                            ? 'bg-indigo-600 text-white shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{language === 'BN' ? 'অভিভাবক ভিউ' : 'Guardian View'}</span>
                      </button>
                    </div>

                    {/* Input Field 3: Class Selector (Direct login path to class) */}
                    <div className="relative border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-600 transition-all flex items-center">
                      <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                        {language === 'BN' ? 'শ্রেণি / সেশন' : 'Class / Session'}
                      </label>
                      <BookOpen className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                      <select
                        value={selectedClassId}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full bg-transparent border-none p-0 text-slate-800 text-xs font-black focus:outline-none focus:ring-0 cursor-pointer pr-6"
                      >
                        {CLASSES_METADATA.map(cls => (
                          <option key={cls.id} value={cls.id} className="font-extrabold text-slate-700">
                            {cls.banglaName}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                    </div>

                    {/* Input Field 4: PIN Code Input Field (Only for Teachers - Screenshot 1 Style Password input) */}
                    {selectedTab === 'admin' && (
                      <div className="relative border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-600 transition-all flex items-center">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                          {language === 'BN' ? 'লগইন পিন' : 'Login PIN'}
                        </label>
                        <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder={language === 'BN' ? 'ডিফল্ট পিন কোড: 1234' : 'Default PIN Code: 1234'}
                          maxLength={8}
                          value={inputCode}
                          onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-transparent border-none p-0 text-slate-800 text-xs font-mono font-black focus:outline-none placeholder-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="p-1 text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    )}

                    {/* Remember me & Forgot PIN (Screenshot 1 form bottom inline links) */}
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 pt-0.5 select-none">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span>{language === 'BN' ? 'পাসওয়ার্ড মনে রাখুন' : 'Remember me'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => showLocalAlert(language === 'BN' ? 'ডিফল্ট পিন কোড ১২৩৪ ব্যবহার করুন অথবা নতুন বিদ্যালয় যুক্ত করে নতুন পিন কোড সেট করুন।' : 'Default PIN is 1234, or onboard a new school with a custom PIN.', 'info')}
                        className="text-indigo-600 hover:underline cursor-pointer"
                      >
                        {language === 'BN' ? 'পিন ভুলে গেছেন?' : 'Forgot Password?'}
                      </button>
                    </div>

                    {/* Submit Button (Screenshot 1 Button) */}
                    <button
                      type="submit"
                      disabled={isUnlockedSuccess}
                      className="w-full bg-[#0c6cfc] hover:bg-blue-600 active:scale-98 text-white font-black text-xs py-3.5 rounded-xl transition duration-150 cursor-pointer shadow-md shadow-blue-200 border border-blue-600 text-center flex items-center justify-center gap-2"
                    >
                      {isUnlockedSuccess ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>{language === 'BN' ? 'লগইন করুন / Sign In' : 'Sign In'}</span>
                          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                        </>
                      )}
                    </button>
                  </form>
                  
                  {/* Informational Error Message below */}
                  {isError && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 text-center bg-rose-50 border border-rose-150 rounded-lg p-2.5 text-[11px] font-black text-rose-600"
                    >
                      ❌ {language === 'BN' ? 'ভুল পিন কোড! পুনরায় সঠিক ৪ ডিজিটের পিন দিন।' : 'Incorrect PIN! Please enter the correct login PIN.'}
                    </motion.div>
                  )}
                </div>

                {/* Footer Quick Links (Screenshot 1: "First time using our mobile app? Sign Up Now!") */}
                <div className="mt-6 border-t border-slate-100 pt-4 space-y-3">
                  <div className="text-center">
                    <p className="text-[11px] text-slate-500 font-bold">
                      {language === 'BN' ? 'আপনার বিদ্যালয়টি আমাদের সিস্টেমে নেই?' : 'First time using our school app?'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowRegistrationForm(true)}
                      className="text-indigo-600 font-black text-[11.5px] hover:underline mt-0.5 cursor-pointer inline-flex items-center gap-1"
                    >
                      <span>{language === 'BN' ? 'নতুন বিদ্যালয় যুক্ত করুন! অনবোর্ড ফরম' : 'Sign Up / Onboard Your School Now!'}</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </div>

                  <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-50">
                    <button
                      type="button"
                      onClick={() => setShowSuperAdminForm(true)}
                      className="text-[9px] text-slate-400 hover:text-indigo-600 font-bold tracking-wider uppercase border border-slate-100 bg-slate-50 px-3 py-1 rounded-full hover:border-indigo-100 transition shrink-0"
                    >
                      🛡️ {language === 'BN' ? 'সুপার গেট' : 'Super Gate'}
                    </button>
                    <p className="text-[10px] text-slate-400 font-bold tracking-wide text-right select-none">
                      © 2026 • Designed & Built by Rasiul Islam Rahat
                    </p>
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
