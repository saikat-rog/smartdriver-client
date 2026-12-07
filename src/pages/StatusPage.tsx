import React, { useState, useEffect } from 'react';
import {
  getStoredDriverPhone,
  setStoredDriverPhone,
  setStoredDriverId,
  setDriverToken,
  loginDriver,
} from '../api/client';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
} from '../components/Icons';

interface StatusPageProps {
  onNavigate: (path: string) => void;
  onSignIn: (needsDocuments: boolean) => void;
}

const supportNumber = String(import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER || '').trim().replace(/^\+/, '');
const whatsappNumber = /^[1-9]\d{7,14}$/.test(supportNumber) ? supportNumber : '12025550123';
const recoveryUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent('I forgot my PIN.')}`;
const signInMessages = ['PIN verified.', 'Getting your account ready…', 'Almost there…'];
const messageDuration = 1_000;

export const StatusPage: React.FC<StatusPageProps> = ({ onNavigate, onSignIn }) => {
  const [phoneInput, setPhoneInput] = useState(() => (getStoredDriverPhone() || '').replace(/\D/g, '').slice(-10));
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [destination, setDestination] = useState<'dashboard' | 'application' | null>(null);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!destination) return;
    const messages = signInMessages.slice(1).map((_, index) =>
      window.setTimeout(() => setMessageIndex(index + 1), (index + 1) * messageDuration),
    );
    const redirect = window.setTimeout(
      () => onSignIn(destination === 'application'),
      signInMessages.length * messageDuration,
    );
    return () => {
      messages.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(redirect);
    };
  }, [destination, onSignIn]);

  const handlePhoneInputChange = (raw: string) => {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('91') && digits.length > 10) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0') && digits.length > 10) {
      digits = digits.slice(1);
    }
    setPhoneInput(digits.slice(0, 10));
    if (errorMsg) setErrorMsg('');
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || destination || !/^\d{10}$/.test(phoneInput) || !/^\d{6}$/.test(pin)) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await loginDriver(phoneInput, pin);
      if (!result.success || !result.token || !result.driverId) {
        setErrorMsg(result.message || 'Could not sign in. Please try again.');
        return;
      }
      setStoredDriverPhone(phoneInput);
      setStoredDriverId(result.driverId);
      setDriverToken(result.token);
      setPin('');
      setDestination(result.needsDocuments ? 'application' : 'dashboard');
    } catch {
      setErrorMsg('Could not reach the sign-in service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F172A] font-sans flex flex-col justify-between">
      {destination && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 px-5">
          <div role="status" aria-atomic="true" className="w-full max-w-[400px] rounded-3xl bg-white p-8 text-center shadow-xl sm:p-10">
            <span aria-hidden="true" className="mx-auto mb-5 block size-14 rounded-full border-4 border-blue-100 border-t-[#0445DA] motion-safe:animate-spin" />
            <p className="text-[2.1rem] font-bold text-gray-950">
              {destination === 'application' ? 'Taking you to your application' : 'Taking you to the dashboard'}
            </p>
            <p className="mt-2 text-[1.45rem] text-gray-600">{signInMessages[messageIndex]}</p>
          </div>
        </div>
      )}
      {/* Main Content - Centered Lookup Experience */}
      <main inert={Boolean(destination)} className="flex-1 max-w-[1140px] w-full mx-auto px-5 sm:px-8 py-10 md:py-16 flex flex-col items-center justify-center">
        {/* Lookup Box (Uber Minimalist Style) */}
        <div className=" p-8 sm:p-12 w-full max-w-[620px] mx-auto animate-fade-in">
          <div className="mb-8 text-center">
            <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">
              Driver Partner Portal
            </span>
            <h1 className="text-[2.8rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
              Login to your account
            </h1>
            <p className="text-[1.45rem] text-gray-500 mt-2 max-w-md mx-auto">
              Enter your mobile number and six-digit account PIN.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-phone" className="block text-[1.35rem] font-bold text-gray-700 mb-2">
                Mobile Number <span className="text-red-500">*</span>
              </label>

              <div className="relative flex items-center bg-gray-50 border-2 border-gray-200 rounded-2xl focus-within:bg-white focus-within:border-[#0445DA] transition-all overflow-hidden">
                <div className="px-5 py-4 bg-gray-100/80 border-r border-gray-200 text-[1.6rem] font-extrabold text-gray-700 flex items-center gap-1.5 select-none shrink-0">
                  <span>+91</span>
                </div>
                <input
                  id="login-phone"
                  type="tel"
                  autoComplete="username"
                  autoFocus
                  maxLength={14}
                  value={phoneInput}
                  onChange={(e) => handlePhoneInputChange(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full px-5 py-4 text-[2rem] font-mono font-bold text-gray-950 tracking-wider outline-none bg-transparent"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pin" className="block text-[1.35rem] font-bold text-gray-700 mb-2">Account PIN</label>
              <input
                id="login-pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setErrorMsg(''); }}
                className="w-full px-5 py-4 text-[2rem] font-mono tracking-wider bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-[#0445DA] outline-none"
              />
              <a href={recoveryUrl} className="inline-block mt-3 text-[1.35rem] font-semibold text-[#0445DA] hover:underline">
                Forgot PIN?
              </a>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-[1.3rem] rounded-xl flex items-center gap-2 animate-fade-in">
                <AlertTriangleIcon size={18} className="text-red-600 shrink-0" />
                <span className="font-medium">{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || phoneInput.length !== 10 || pin.length !== 6}
              className="w-full py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.65rem] font-extrabold rounded-2xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Signing in…' : 'Login'}</span>
              <ArrowRightIcon size={20} />
            </button>
          </form>

        </div>

        {/* Quick Help Card */}
        <div className="mt-8 max-w-[620px] w-full p-5 rounded-2xl bg-white border border-gray-200/90 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-1 shrink-0">
              <img src="/vehicles/tata-ace.png" alt="Commercial Vehicle" className="w-full h-full object-contain" />
            </div>
            <div>
              <h4 className="text-[1.45rem] font-bold text-gray-950">New vehicle partner?</h4>
              <p className="text-[1.3rem] text-gray-500">Attach your vehicle and start earning.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="px-4.5 py-2.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.35rem] font-bold rounded-xl transition-all cursor-pointer shrink-0"
          >
            Apply Now
          </button>
        </div>
      </main>

      <footer className="text-center py-6 text-gray-400 text-[1.25rem]">
        Smart Driver Partner Network © 2026. All rights reserved.
      </footer>
    </div>
  );
};
