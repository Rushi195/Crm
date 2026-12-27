import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Building2, ChevronDown, Info, MessageSquare, Download, X, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AntocLogo } from '../components/AntocSymbols';

export default function LoginPage() {
  const { loginWithToken, notify, user } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('staff'); // 'staff' | 'owner'
  const [authMethod, setAuthMethod] = useState('otp'); // 'otp' | 'password'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('7048136875');
  const [otp, setOtp] = useState(['1', '2', '3', '4']);
  const [resendTimer, setResendTimer] = useState(59);
  const [email, setEmail] = useState('keval@antoc.ai');
  const [password, setPassword] = useState('antoc123');
  const [loading, setLoading] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);

  useEffect(() => {
    if (user) navigate('/dashboard/realestate-dashboard');
  }, [user, navigate]);

  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const t = setInterval(() => setResendTimer((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [step, resendTimer]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api('/auth/send-otp', { method: 'POST', body: { phone, mode } });
      notify('OTP sent successfully!');
      setStep('otp');
      setResendTimer(59);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const code = otp.join('');
      const res = await api('/auth/verify-otp', { method: 'POST', body: { phone, otp: code, mode } });
      loginWithToken(res.token, res.user);
      notify(`Welcome back, ${res.user.name}!`);
      navigate('/dashboard/realestate-dashboard');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api('/auth/login', { method: 'POST', body: { email, password } });
      loginWithToken(res.token, res.user);
      notify(`Signed in as ${res.user.name}`);
      navigate('/dashboard/realestate-dashboard');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateOtpDigit = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = clean;
    setOtp(next);
    if (clean && idx < 3) {
      const el = document.getElementById(`otp-box-${idx + 1}`);
      if (el) el.focus();
    }
  };

  const isPhoneValid = phone.replace(/\D/g, '').length >= 10;

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Left Split Visual — Clean architectural lounge visual matching Antoc video */}
      <div className="hidden lg:block relative bg-slate-900 overflow-hidden">
        <img
          src="/images/login-hero.svg"
          alt="Antoc Real Estate Advisor"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-[380px]">
          <div className="flex justify-center mb-5">
            <AntocLogo size={48} rounded="rounded-xl" />
          </div>

          {step === 'phone' ? (
            <>
              <div className="text-center mb-6">
                <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">Welcome to Antoc CRM</h1>
                <p className="text-xs text-slate-500 mt-1">Get started with your phone number</p>
              </div>

              {/* Staff Login / Business Owner Toggle */}
              <div className="grid grid-cols-2 border border-slate-200 rounded-xl p-1 mb-5 bg-white">
                <button
                  type="button"
                  onClick={() => setMode('staff')}
                  className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
                    mode === 'staff' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Staff Login
                </button>
                <button
                  type="button"
                  onClick={() => setMode('owner')}
                  className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
                    mode === 'owner' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" /> Business Owner
                </button>
              </div>

              {authMethod === 'otp' ? (
                <form onSubmit={handleSendOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Phone Number</label>
                    <div className="flex items-center rounded-xl border-2 border-[#155DFC] overflow-hidden bg-white">
                      <div className="relative flex items-center border-r border-slate-200">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="appearance-none bg-transparent pl-3.5 pr-7 py-2.5 text-sm font-medium text-slate-800 outline-none cursor-pointer"
                        >
                          <option value="+91">+91</option>
                          <option value="+971">+971</option>
                          <option value="+1">+1</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter phone number"
                        className="flex-1 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                        required
                      />
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2">
                      <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>We&apos;ll send you a one-time password for verification</span>
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-2.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition ${
                      isPhoneValid ? 'bg-[#6E67F6] hover:bg-[#5B4DF7]' : 'bg-[#9490F9]'
                    } disabled:opacity-60`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">Staff Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#155DFC]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#155DFC]"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#5B4DF7] hover:bg-[#4F46E5] text-white font-semibold text-sm transition"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              )}

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setAuthMethod((m) => (m === 'otp' ? 'password' : 'otp'))}
                  className="text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  {authMethod === 'otp' ? 'Sign in with Email & Password instead' : 'Sign in with Phone & OTP instead'}
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="text-center">
                <h1 className="text-[22px] font-bold text-slate-900">Enter Verification Code</h1>
                <p className="text-xs text-slate-600 mt-1.5">We&apos;ve sent a 4-digit code to {countryCode} {phone}</p>
              </div>
              <div className="flex justify-center gap-3">
                {otp.map((d, i) => (
                  <input
                    key={i}
                    id={`otp-box-${i}`}
                    value={d}
                    onChange={(e) => updateOtpDigit(i, e.target.value)}
                    maxLength={1}
                    className="w-12 h-12 text-center text-lg font-bold rounded-xl border-2 border-slate-300 focus:border-slate-900 outline-none bg-white"
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#7C76F7] hover:bg-[#5B4DF7] text-white font-semibold text-sm transition"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
              <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                <button type="button" onClick={() => setStep('phone')} className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </button>
                <span className="font-medium">
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : (
                    <button type="button" onClick={handleSendOtp} className="text-[#4F46E5] font-semibold">Resend OTP</button>
                  )}
                </span>
              </div>
            </form>
          )}

          <div className="mt-7 text-center space-y-3">
            <p className="text-[11px] text-slate-500">
              By continuing, you agree to our <span className="font-semibold text-slate-700">Terms of Service</span> and <span className="font-semibold text-slate-700">Privacy Policy</span>
            </p>
            <button
              type="button"
              onClick={() => setShowAppModal(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-[#4F46E5]"
            >
              <Download className="w-3.5 h-3.5" /> Download Mobile App
            </button>
          </div>
        </div>
      </div>

      {showAppModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAppModal(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2 font-bold text-sm"><Smartphone className="w-4 h-4 text-[#4F46E5]" /> Antoc AI CRM Mobile App</div>
              <button onClick={() => setShowAppModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-slate-600">Track team calls, log site visits with GPS, and receive instant lead alerts on iOS & Android.</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-3 rounded-xl bg-slate-900 text-white text-center font-semibold">Google Play</div>
              <div className="p-3 rounded-xl bg-slate-900 text-white text-center font-semibold">App Store</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
