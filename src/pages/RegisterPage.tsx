import React, { useState, useEffect } from 'react';
import {
  registerDriverPin,
  getDriverToken,
  setDriverToken,
  getDriverProfile,
  submitDriverDocuments,
  setStoredDriverPhone,
  setStoredDriverId,
  getStoredDriverPhone,
  createCashfreePaymentOrder,
  verifyCashfreePaymentOrder,
  getPublicFeeSettings,
} from '../api/client';
import { openCashfreeCheckout } from '../services/cashfree';
import {
  CheckIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  UserIcon,
  CreditCardIcon,
  FileTextIcon,
  ZapIcon,
} from '../components/Icons';

interface RegisterPageProps {
  currentState?: string;
  currentCity?: string;
  initialVehicle?: string;
  onNavigate: (path: string) => void;
}

interface VehicleOption {
  id: string;
  name: string;
  capacity: string;
  badge?: string;
  image: string;
}

type WorkPreference = 'monthly' | 'daily';

const WORK_PREFERENCE_OPTIONS: { id: WorkPreference; label: string }[] = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'daily', label: 'Daily' },
];

const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'tata-ace',
    name: 'Tata Ace',
    capacity: 'Up to 750 kg',
    image: '/vehicles/tata-ace.png',
  },
  {
    id: '2-wheeler',
    name: 'Two Wheeler',
    capacity: 'Up to 20 kg',
    image: '/vehicles/bike.png',
  },
  {
    id: 'e-rickshaw',
    name: 'Mahindra Treo',
    capacity: 'Up to 4 Passengers / 400 kg',
    image: '/vehicles/e-rickshaw-i.png',
  },
  {
    id: '3-wheeler',
    name: '3 Wheeler',
    capacity: 'Up to 500 kg',
    image: '/vehicles/3-wheeler.png',
  },
  {
    id: 'pickup-8ft',
    name: 'Pickup Truck',
    capacity: 'Up to 1,200 kg',
    image: '/vehicles/pickup.png',
  },
  {
    id: 'tata-407',
    name: 'Heavy Truck',
    capacity: 'Up to 2,500 kg',
    image: '/vehicles/truck.png',
  },
  {
    id: 'dumper-truck',
    name: 'Dumper Truck',
    capacity: 'Bulk Material Transport',
    image: '/vehicles/dumper-truck.png',
  },
  {
    id: 'car-commercial',
    name: 'Commercial Car',
    capacity: 'Up to 4 Passengers / 300 kg',
    image: '/vehicles/car.png',
  },
  {
    id: 'travel-car',
    name: 'Travel Car',
    capacity: 'Passenger Travel',
    image: '/vehicles/travel-car.jpg',
  },
  {
    id: 'jcb',
    name: 'JCB',
    capacity: 'Loading & Heavy Projects',
    image: '/vehicles/jcb-i.png',
  },
  {
    id: 'excavator-poclain',
    name: 'Excavator / Poclain',
    capacity: 'Excavation & Heavy Projects',
    image: '/vehicles/excavator-poclain-i.png',
  },
];

interface MockDoc {
  id: string;
  title: string;
  subtitle: string;
  required: boolean;
  status: 'pending' | 'uploading' | 'verified';
  fileName?: string;
}

function RegistrationActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white px-5 pt-3 pb-[calc(1.2rem+env(safe-area-inset-bottom))] sm:px-8">
      <div className="mx-auto flex w-full max-w-[620px] items-stretch gap-3">
        {children}
      </div>
    </div>
  );
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  initialVehicle = 'tata-ace',
  onNavigate,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [driverId, setDriverId] = useState<number | null>(null);

  // Form fields
  const [vehicle, setVehicle] = useState<string>(initialVehicle);
  const [workPreference, setWorkPreference] = useState<WorkPreference | ''>('');
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>(() => getStoredDriverPhone() || '');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Payment states
  const [, setFeeTxId] = useState<string>('');
  const [, setFeePaid] = useState<boolean>(false);

  // Subscription states
  const [, setSubTxId] = useState<string>('');
  const [, setSubPaid] = useState<boolean>(false);

  // Dynamic fee settings from Admin Panel
  const [feeSettings, setFeeSettings] = useState<{ registration_fee: number; subscription_fee: number }>({
    registration_fee: 3000,
    subscription_fee: 2000,
  });

  // Documents illusion
  const [documents, setDocuments] = useState<MockDoc[]>([
    {
      id: 'dl',
      title: 'Driving License (DL)',
      subtitle: 'Valid commercial or private driving license',
      required: true,
      status: 'pending',
    },
    {
      id: 'rc',
      title: 'Vehicle Registration Certificate (RC)',
      subtitle: 'Vehicle registration smart card or certificate',
      required: true,
      status: 'pending',
    },
    {
      id: 'aadhaar',
      title: 'Aadhaar Card / Government ID',
      subtitle: 'Clear photo of front & back of Aadhaar',
      required: true,
      status: 'pending',
    },
    {
      id: 'photo',
      title: 'Driver Profile Photo',
      subtitle: 'Clear front-facing photo or selfie for your ID',
      required: true,
      status: 'pending',
    },
  ]);

  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [processingText, setProcessingText] = useState('Fetching your details…');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  useEffect(() => {
    if (currentStep !== 7) return;
    const messages = ['Fetching your details…', 'Verifying your documents…', 'Securing your information…', 'Finalising your application…'];
    let index = 0;
    setProcessingText(messages[0]);
    const messageTimer = window.setInterval(() => {
      index = Math.min(index + 1, messages.length - 1);
      setProcessingText(messages[index]);
    }, 900);
    const nextTimer = window.setTimeout(() => setCurrentStep(8), 3600);
    return () => { window.clearInterval(messageTimer); window.clearTimeout(nextTimer); };
  }, [currentStep]);

  useEffect(() => {
    if (currentStep !== 8) return;
    const nextTimer = window.setTimeout(() => setCurrentStep(9), 2300);
    return () => window.clearTimeout(nextTimer);
  }, [currentStep]);

  useEffect(() => {
    if (currentStep !== 9) return;
    const nextTimer = window.setTimeout(() => onNavigate('/profile'), 1800);
    return () => window.clearTimeout(nextTimer);
  }, [currentStep, onNavigate]);

  useEffect(() => {
    // Load dynamic fee amounts configured in Admin Panel
    getPublicFeeSettings().then((res) => {
      if (res && res.success) {
        setFeeSettings({
          registration_fee: Number(res.registration_fee) || 3000,
          subscription_fee: Number(res.subscription_fee) || 2000,
        });
      }
    });

    if (getDriverToken()) {
      getDriverProfile().then((res) => {
        if (!res.success || !res.driver) {
          onNavigate('/login');
          return;
        }
        const driver = res.driver;
        if (driver.status !== 'draft' || driver.documents_submitted) {
          onNavigate('/profile');
          return;
        }
        setDriverId(driver.id);
        setName(driver.name);
        setPhone(driver.phone || '');
        setVehicle(driver.vehicle_category);
        setWorkPreference(driver.work_preference || '');
        setCurrentStep(6);
      }).catch(() => setErrorMsg('Could not load your application. Please refresh and try again.'));
    }
  }, []);

  const handlePhoneChange = (raw: string) => {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('91') && digits.length > 10) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0') && digits.length > 10) {
      digits = digits.slice(1);
    }
    setPhone(digits.slice(0, 10));
  };

  // Step 1: Vehicle Select
  const handleStep1Vehicle = async () => {
    setErrorMsg('');
    setCurrentStep(2);
  };

  // Step 2: Work Preference
  const handleStep2WorkPreference = async () => {
    setErrorMsg('');
    if (!workPreference) {
      setErrorMsg('Please choose Monthly or Daily.');
      return;
    }
    setCurrentStep(3);
  };

  // Step 3: Name
  const handleStep3Name = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = name.trim();
    if (!trimmed || trimmed.length < 2) {
      setErrorMsg('Please enter your full name as per your ID.');
      return;
    }

    setCurrentStep(4);
  };

  // Step 4: Phone
  const handleStep4Phone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(phone)) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    setErrorMsg('');
    setCurrentStep(5);
  };

  const handleCreatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!/^\d{6}$/.test(pin) || pin !== confirmPin) {
      setErrorMsg('Enter a six-digit PIN and confirm it.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await registerDriverPin({
        phone, pin, name: name.trim(), vehicle_category: vehicle, work_preference: workPreference,
      });
      if (!result.success || !result.token || !result.driverId) {
        setErrorMsg(result.message || 'Could not create your account. Please try again.');
        return;
      }
      setDriverToken(result.token);
      setStoredDriverPhone(phone);
      setStoredDriverId(result.driverId);
      setDriverId(result.driverId);
      setPin('');
      setConfirmPin('');
      window.history.replaceState(window.history.state, '', '/register?resume=1');
      setCurrentStep(6);
    } catch {
      setErrorMsg('Could not reach the registration service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Cashfree Automated Step 5: Pay Fee
  const handleCashfreeFeePayment = async () => {
    setErrorMsg('');
    setLoading(true);

    try {
      const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10);
      const orderRes = await createCashfreePaymentOrder({
        driverId: driverId || undefined,
        phone: cleanPhone,
        name: name.trim() || undefined,
        order_type: 'registration_fee',
      });

      if (!orderRes.success || !orderRes.payment_session_id || !orderRes.order_id) {
        throw new Error(orderRes.message || 'Could not initiate Cashfree checkout session.');
      }

      if (orderRes.driver_id) {
        setDriverId(orderRes.driver_id);
        setStoredDriverId(orderRes.driver_id);
      }

      setLoading(false);
      const outcome = await openCashfreeCheckout(orderRes.payment_session_id);

      if (outcome.type === 'COMPLETED') {
        setLoading(true);
        const verifyRes = await verifyCashfreePaymentOrder(orderRes.order_id);
        if (verifyRes.is_paid) {
          setFeePaid(true);
          if (verifyRes.driver?.fee_tx_id) {
            setFeeTxId(verifyRes.driver.fee_tx_id);
          }
          setCurrentStep(6);
        } else {
          setErrorMsg('Payment verification is processing. Please give it a few moments.');
        }
      } else if (outcome.type === 'DISMISSED') {
        setErrorMsg('Payment was not completed. You can try again whenever you are ready.');
      } else if (outcome.type === 'FAILED') {
        setErrorMsg(outcome.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate Cashfree payment.');
    } finally {
      setLoading(false);
    }
  };

  // Cashfree Automated Step 6: Subscription
  const handleCashfreeSubPayment = async () => {
    setErrorMsg('');
    setLoading(true);

    try {
      const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10);
      const orderRes = await createCashfreePaymentOrder({
        driverId: driverId || undefined,
        phone: cleanPhone,
        name: name.trim() || undefined,
        order_type: 'subscription',
      });

      if (!orderRes.success || !orderRes.payment_session_id || !orderRes.order_id) {
        throw new Error(orderRes.message || 'Could not initiate Cashfree subscription session.');
      }

      if (orderRes.driver_id) {
        setDriverId(orderRes.driver_id);
        setStoredDriverId(orderRes.driver_id);
      }

      setLoading(false);
      const outcome = await openCashfreeCheckout(orderRes.payment_session_id);

      if (outcome.type === 'COMPLETED') {
        setLoading(true);
        const verifyRes = await verifyCashfreePaymentOrder(orderRes.order_id);
        if (verifyRes.is_paid) {
          setSubPaid(true);
          if (verifyRes.driver?.subscription_tx_id) {
            setSubTxId(verifyRes.driver.subscription_tx_id);
          }
          setCurrentStep(7);
        } else {
          setErrorMsg('Subscription payment is processing. Please wait a moment.');
        }
      } else if (outcome.type === 'DISMISSED') {
        setErrorMsg('Payment was not completed. You can try again whenever you are ready.');
      } else if (outcome.type === 'FAILED') {
        setErrorMsg(outcome.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate Cashfree subscription payment.');
    } finally {
      setLoading(false);
    }
  };

  // Step 7: Simulate Document Upload
  const handleSimulateUpload = (docId: string, file?: File) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? {
              ...d,
              status: 'uploading',
              fileName: file ? file.name : `${docId}_verified.jpg`,
            }
          : d
      )
    );

    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                status: 'verified',
              }
            : d
        )
      );
    }, 1100);
  };

  // Final form step: submit documents, then show the account creation sequence.
  const handleStep7Submit = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const result = await submitDriverDocuments();
      if (result.success) setCurrentStep(7);
      else setErrorMsg(result.message || 'Could not submit your documents. Please try again.');
    } catch {
      setErrorMsg('Could not submit your documents. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedVehicleObj =
    VEHICLE_OPTIONS.find((v) => v.id === vehicle) || VEHICLE_OPTIONS[0];

  return (
    <div className={`min-h-screen bg-[#F6F8FB] text-[#0F172A] font-sans flex flex-col justify-between ${currentStep <= 6 || currentStep === 9 ? 'pb-[calc(8rem+env(safe-area-inset-bottom))]' : ''}`}>
      {/* Main Container - Desktop Friendly Spacing */}
      <main className={`flex-1 w-full max-w-[1140px] mx-auto px-5 sm:px-8 py-6 md:py-10 flex flex-col ${currentStep > 6 ? 'justify-center' : 'justify-start'}`}>
        {currentStep <= 6 && (
          <div className="mb-3 w-full max-w-[620px] self-center">
            <div className="mb-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[1.25rem] font-semibold">
              <button type="button" onClick={() => onNavigate('/auth')} aria-label="Go back to the driver portal" className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 justify-self-start text-[1.35rem] font-bold text-[#0445DA] hover:underline">
                <ArrowLeftIcon size={14} aria-hidden="true" />
                Go back
              </button>
              <span className="text-center font-bold uppercase tracking-wider text-gray-950">
                Step {currentStep} of 6
              </span>
            </div>
            <div className="w-full">
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden flex gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <div
                    key={s}
                    className={`h-full flex-1 rounded-full transition-all duration-300 ${
                      s <= currentStep ? 'bg-[#0445DA]' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="max-w-[700px] mx-auto w-full mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-[1.35rem] flex items-center gap-3 animate-fade-in">
            <AlertTriangleIcon size={18} className="shrink-0 text-red-600" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 1: VEHICLE TYPE (Desktop 3-Column Grid) */}
        {/* ========================================================= */}
        {currentStep === 1 && (
          <div className="w-full p-6 sm:p-8 md:p-6">
            <div className="mb-7 md:mb-5 text-center md:text-left">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">
                Vehicle Partner Onboarding
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.2rem] md:text-[3.2rem] font-black text-gray-950 tracking-tight leading-tight">
                Choose your vehicle
              </h1>
              <p className="text-[1.5rem] text-gray-500 mt-1 max-w-xl">
                Select the vehicle category you will attach with Smart Driver to start earning.
              </p>
            </div>

            {/* Compact 4-column grid on desktop, 2 columns on smaller screens */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-4 mb-7 md:mb-6">
              {VEHICLE_OPTIONS.map((opt) => {
                const isSelected = vehicle === opt.id;
                return (
                  <div
                    key={opt.id}
                    onClick={() => setVehicle(opt.id)}
                    className={`p-4 sm:p-5 md:p-4 rounded-3xl border-2 cursor-pointer transition-all flex flex-col items-center justify-center text-center group ${
                      isSelected
                        ? 'border-[#0445DA] bg-blue-50/40 shadow-md ring-2 ring-[#0445DA]/20'
                        : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                    }`}
                  >
                    {/* Large Vehicle Image */}
                    <div className="w-full h-28 sm:h-32 md:h-24 flex items-center justify-center mb-3">
                      <img
                        src={opt.image}
                        alt={opt.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>

                    {/* Short Vehicle Name (1 or 2 words) */}
                    <h3 className="text-[1.7rem] sm:text-[2rem] md:text-[1.7rem] font-black text-gray-950 mb-1 leading-tight">
                      {opt.name}
                    </h3>

                  </div>
                );
              })}
            </div>

            <RegistrationActions>
              <button
                type="button"
                onClick={handleStep1Vehicle}
                disabled={loading}
                className="w-full px-6 py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.6rem] font-extrabold rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>Continue</span>
                <ArrowRightIcon size={20} />
              </button>
            </RegistrationActions>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 2: WORK PREFERENCE */}
        {/* ========================================================= */}
        {currentStep === 2 && (
          <div className="max-w-[620px] mx-auto w-full p-6 sm:p-10 md:p-12">
            <div className="mb-8 text-center">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">Work Preference</span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">How would you like to work?</h1>
              <p className="text-[1.45rem] text-gray-500 mt-2">Choose the earning schedule that works best for you.</p>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-8">
              {WORK_PREFERENCE_OPTIONS.map((option) => {
                const isSelected = workPreference === option.id;
                return (
                  <button key={option.id} type="button" aria-pressed={isSelected} onClick={() => { setWorkPreference(option.id); setErrorMsg(''); }} className={`px-4 py-8 rounded-2xl border-2 text-[1.7rem] font-extrabold transition-all cursor-pointer ${isSelected ? 'border-[#0445DA] bg-blue-50 text-[#0445DA] shadow-sm ring-2 ring-[#0445DA]/20' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'}`}>
                    {option.label}
                  </button>
                );
              })}
            </div>
            <RegistrationActions>
              <button type="button" onClick={() => setCurrentStep(1)} className="shrink-0 px-3 sm:px-6 py-4 rounded-2xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 font-bold text-[1.5rem] transition-colors cursor-pointer flex items-center justify-center gap-2"><ArrowLeftIcon size={18} aria-hidden="true" /> <span>Previous step</span></button>
              <button type="button" onClick={handleStep2WorkPreference} disabled={loading} className="flex-1 px-3 sm:px-8 py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.6rem] font-extrabold rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">Continue <ArrowRightIcon size={20} /></button>
            </RegistrationActions>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 3: FULL NAME */}
        {/* ========================================================= */}
        {currentStep === 3 && (
          <form
            onSubmit={handleStep3Name}
            className="max-w-[620px] mx-auto w-full  p-6 sm:p-10 md:p-12"
          >
            <div className="mb-8">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">
                Profile Setup
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
                What&apos;s your full name?
              </h1>
              <p className="text-[1.45rem] text-gray-500 mt-1">
                Enter your official legal name as printed on your Driving License.
              </p>
            </div>

            <div className="mb-8">
              <label className="block text-[1.35rem] font-bold text-gray-700 mb-2">
                Full Legal Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full px-5 py-4.5 text-[1.8rem] font-bold text-gray-950 bg-gray-50 border-2 border-gray-200 rounded-2xl outline-none focus:bg-white focus:border-[#0445DA] transition-all"
              />
              <div className="mt-3 flex items-center gap-2.5 text-[1.35rem] text-gray-600 font-medium">
                <img src={selectedVehicleObj.image} alt="" className="w-10 h-7 object-contain shrink-0" />
                <span>
                  Attached Vehicle: <strong>{selectedVehicleObj.name}</strong>
                </span>
              </div>
            </div>

            <RegistrationActions>
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => setCurrentStep(2)}
                className="px-6 py-4.5 rounded-2xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 font-bold text-[1.5rem] transition-colors cursor-pointer"
              >
                <ArrowLeftIcon size={20} />
              </button>

              <button
                type="submit"
                disabled={loading || !name.trim()}
                className="flex-1 py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.6rem] font-extrabold rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>Continue</span>
                <ArrowRightIcon size={20} />
              </button>
            </RegistrationActions>
          </form>
        )}

        {/* ========================================================= */}
        {/* STEP 4: MOBILE NUMBER (Desktop Centered Card) */}
        {/* ========================================================= */}
        {currentStep === 4 && (
          <form
            onSubmit={handleStep4Phone}
            className="max-w-[620px] mx-auto w-full  p-6 sm:p-10 md:p-12"
          >
            <div className="mb-8">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">
                Account &amp; Sign-In ID
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
                Enter your mobile number
              </h1>
              <p className="text-[1.45rem] text-gray-500 mt-1">
                You’ll use this mobile number and your account PIN to log in.
              </p>
            </div>

            <div className="mb-8">
              <label className="block text-[1.35rem] font-bold text-gray-700 mb-2">
                Mobile Number <span className="text-red-500">*</span>
              </label>

              <div className="relative flex items-center bg-gray-50 border-2 border-gray-200 rounded-2xl focus-within:bg-white focus-within:border-[#0445DA] transition-all overflow-hidden">
                <div className="px-5 py-4.5 bg-gray-100/80 border-r border-gray-200 text-[1.6rem] font-extrabold text-gray-700 flex items-center gap-1.5 select-none shrink-0">
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  autoFocus
                  maxLength={14}
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full px-5 py-4.5 text-[2rem] font-mono font-bold text-gray-950 tracking-wider outline-none bg-transparent"
                />
              </div>

              <div className="mt-3 flex items-center gap-2 text-[1.3rem] text-gray-500">
                <UserIcon size={16} className="text-gray-400" />
                <span>
                  Applicant: <strong>{name}</strong>
                </span>
              </div>
            </div>

            <RegistrationActions>
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => setCurrentStep(3)}
                className="px-6 py-4.5 rounded-2xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 font-bold text-[1.5rem] transition-colors cursor-pointer"
              >
                <ArrowLeftIcon size={20} />
              </button>

              <button
                type="submit"
                disabled={loading || phone.trim().length !== 10}
                className="flex-1 py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.6rem] font-extrabold rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>Continue</span>
                <ArrowRightIcon size={20} />
              </button>
            </RegistrationActions>
          </form>
        )}

        {/* ========================================================= */}
        {/* STEP 5: REGISTRATION FEE (Desktop 2-Column Side-by-Side) */}
        {/* ========================================================= */}
        {false && currentStep === 5 && (
          <div className="max-w-[1040px] mx-auto w-full  p-6 sm:p-10 md:p-12">
            <div className="mb-8 md:mb-10">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-emerald-700 block mb-1">
                One-Time Onboarding
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
                Pay Registration Fee
              </h1>
              <p className="text-[1.45rem] text-gray-500 mt-1">
                Complete your ₹{feeSettings.registration_fee.toLocaleString('en-IN')} onboarding and background verification fee.
              </p>
            </div>

            {/* Desktop 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10 items-stretch mb-8">
              {/* Left Column: Receipt Breakdown (7 cols) */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6 sm:p-7 space-y-4">
                  <h3 className="text-[1.6rem] font-extrabold text-gray-950 pb-3 border-b border-gray-200">
                    Payment Breakdown
                  </h3>

                  <div className="space-y-3">
                    <div className="flex justify-between py-1 text-[1.4rem]">
                      <span className="text-gray-500">Applicant Name</span>
                      <span className="font-bold text-gray-950">{name}</span>
                    </div>
                    <div className="flex justify-between py-1 text-[1.4rem]">
                      <span className="text-gray-500">Mobile Identifier</span>
                      <span className="font-mono font-bold text-gray-950">+91 {phone}</span>
                    </div>
                    <div className="flex justify-between py-1 text-[1.4rem]">
                      <span className="text-gray-500">Vehicle Type</span>
                      <span className="font-bold text-gray-950 flex items-center gap-2">
                        <img src={selectedVehicleObj.image} alt="" className="w-8 h-6 object-contain inline-block shrink-0" />
                        <span>{selectedVehicleObj.name}</span>
                      </span>
                    </div>
                    <div className="flex justify-between py-1 text-[1.4rem]">
                      <span className="text-gray-500">Background Verification</span>
                      <span className="text-emerald-700 font-bold">Included</span>
                    </div>
                    <div className="flex justify-between py-1 text-[1.4rem]">
                      <span className="text-gray-500">Driver Kit &amp; Uniform</span>
                      <span className="text-emerald-700 font-bold">Included</span>
                    </div>
                  </div>

                  <div className="flex justify-between pt-5 border-t border-gray-200 text-[2rem] font-black text-gray-950">
                    <span>Total Due</span>
                    <span className="text-emerald-700 font-mono text-[2.2rem]">
                      ₹{feeSettings.registration_fee.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-[1.35rem] flex items-center gap-3">
                  <ShieldCheckIcon size={20} className="text-emerald-700 shrink-0" />
                  <span>Verified 100% Secure Smart Driver Payment Gateway</span>
                </div>
              </div>

              {/* Right Column: Cashfree Payment CTA (5 cols) */}
              <div className="lg:col-span-5 border border-gray-200 rounded-2xl p-6 sm:p-7 text-center bg-gray-50/70 flex flex-col justify-between">
                <div>
                  <div className="p-5 bg-white border border-gray-200 rounded-2xl shadow-xs mb-4 text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-[1.2rem] font-bold uppercase tracking-wider text-emerald-700">Instant Verification</span>
                    </div>
                    <h4 className="text-[1.6rem] font-extrabold text-gray-950 mb-1">
                      Pay Online via Cashfree
                    </h4>
                    <p className="text-[1.3rem] text-gray-500 leading-relaxed mb-4">
                      Pay securely with any UPI App (GPay, PhonePe, Paytm), Debit/Credit Card, or Netbanking. Automatic instant activation.
                    </p>

                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-2 text-[1.15rem] font-medium text-gray-600">
                      <span className="flex items-center gap-1.5 font-bold text-gray-800">
                        <CheckIcon size={14} className="text-emerald-600" /> UPI / QR
                      </span>
                      <span className="flex items-center gap-1.5 font-bold text-gray-800">
                        <CheckIcon size={14} className="text-emerald-600" /> Cards
                      </span>
                      <span className="flex items-center gap-1.5 font-bold text-gray-800">
                        <CheckIcon size={14} className="text-emerald-600" /> Netbanking
                      </span>
                    </div>
                  </div>

                  {/* Cashfree Main Action Button */}
                  <button
                    type="button"
                    onClick={handleCashfreeFeePayment}
                    disabled={loading}
                    className="w-full py-4.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-[1.6rem] font-black rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                  >
                    <CreditCardIcon size={22} />
                    <span>
                      {loading
                        ? 'Opening Cashfree...'
                        : `Pay ₹${feeSettings.registration_fee.toLocaleString('en-IN')} via Cashfree`}
                    </span>
                    <ArrowRightIcon size={18} />
                  </button>
                </div>

                <div className="flex items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-700 hover:bg-white font-bold text-[1.4rem] transition-colors cursor-pointer"
                  >
                    <ArrowLeftIcon size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 6: DRIVER SUBSCRIPTION (Desktop 2-Column - No Amount in Button) */}
        {/* ========================================================= */}
        {false && currentStep === 6 && (
          <div className="max-w-[1040px] mx-auto w-full  p-6 sm:p-10 md:p-12">
            <div className="mb-8 md:mb-10">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-purple-700 block mb-1">
                VIP Driver Membership
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
                Driver Monthly Subscription
              </h1>
              <p className="text-[1.45rem] text-gray-500 mt-1">
                Zero platform commission on every trip. Keep 100% of your earnings.
              </p>
            </div>

            {/* Desktop 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10 items-stretch mb-8">
              {/* Left Column: Benefits & Value Proposition (7 cols) */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div className="bg-purple-50/50 rounded-2xl border border-purple-200 p-6 sm:p-7 space-y-4">
                  <h3 className="text-[1.6rem] font-black text-purple-950 flex items-center gap-2 pb-3 border-b border-purple-200/60">
                    <ZapIcon size={20} className="text-purple-600" />
                    <span>VIP Member Benefits</span>
                  </h3>

                  <div className="space-y-3.5 text-[1.4rem] text-gray-800">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckIcon size={12} />
                      </div>
                      <span><strong>0% Commission</strong> – Keep 100% of customer trip fare</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckIcon size={12} />
                      </div>
                      <span><strong>Priority Dispatch</strong> – Receive local booking requests first</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckIcon size={12} />
                      </div>
                      <span><strong>Daily Instant Payouts</strong> – Direct wallet to bank withdrawal</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckIcon size={12} />
                      </div>
                      <span><strong>24x7 Roadside Support</strong> – Dedicated hotline assistance</span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-purple-200 flex items-center justify-between text-[1.9rem] font-black text-purple-950">
                    <span>Monthly Subscription</span>
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-purple-700 text-[2.2rem]">
                        ₹{feeSettings.subscription_fee.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[1.3rem] text-gray-500 font-semibold">/ mo</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 text-[1.35rem]">
                  Can be cancelled or renewed anytime with no lock-in period.
                </div>
              </div>

              {/* Right Column: Cashfree Subscription CTA (5 cols) */}
              <div className="lg:col-span-5 border border-gray-200 rounded-2xl p-6 sm:p-7 text-center bg-gray-50/70 flex flex-col justify-between">
                <div>
                  <div className="p-5 bg-white border border-gray-200 rounded-2xl shadow-xs mb-4 text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse"></span>
                      <span className="text-[1.2rem] font-bold uppercase tracking-wider text-purple-700">Official Partner Subscription</span>
                    </div>
                    <h4 className="text-[1.6rem] font-extrabold text-gray-950 mb-1">
                      Activate via Cashfree
                    </h4>
                    <p className="text-[1.3rem] text-gray-500 leading-relaxed mb-4">
                      Complete your monthly driver partner subscription securely via Cashfree with instant activation.
                    </p>

                    <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 flex flex-wrap items-center justify-between gap-2 text-[1.15rem] font-medium text-purple-900">
                      <span className="flex items-center gap-1.5 font-bold">
                        <CheckIcon size={14} className="text-purple-700" /> UPI / QR
                      </span>
                      <span className="flex items-center gap-1.5 font-bold">
                        <CheckIcon size={14} className="text-purple-700" /> All Cards
                      </span>
                      <span className="flex items-center gap-1.5 font-bold">
                        <CheckIcon size={14} className="text-purple-700" /> Netbanking
                      </span>
                    </div>
                  </div>

                  {/* Cashfree Main Action Button */}
                  <button
                    type="button"
                    onClick={handleCashfreeSubPayment}
                    disabled={loading}
                    className="w-full py-4.5 bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white text-[1.6rem] font-extrabold rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                  >
                    <ZapIcon size={22} />
                    <span>
                      {loading
                        ? 'Opening Cashfree...'
                        : `Activate Subscription (₹${feeSettings.subscription_fee.toLocaleString('en-IN')})`}
                    </span>
                    <ArrowRightIcon size={18} />
                  </button>
                </div>

                <div className="flex items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-700 hover:bg-white font-bold text-[1.4rem] transition-colors cursor-pointer"
                  >
                    <ArrowLeftIcon size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {currentStep === 5 && (
          <form onSubmit={handleCreatePin} className="max-w-[620px] mx-auto w-full p-6 sm:p-10 md:p-12 space-y-5">
            <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950">Create your account PIN</h1>
            <p className="text-[1.45rem] text-gray-500">Choose a six-digit PIN to use whenever you log in.</p>
            <label className="block text-[1.35rem] font-bold text-gray-700">
              Account PIN
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} required
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="mt-2 w-full rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 text-[2rem] tracking-wider" />
            </label>
            <label className="block text-[1.35rem] font-bold text-gray-700">
              Confirm PIN
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} required
                value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                className="mt-2 w-full rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 text-[2rem] tracking-wider" />
            </label>
            <RegistrationActions>
              <button type="button" disabled={loading} onClick={() => { setErrorMsg(''); setCurrentStep(4); }}
                className="rounded-2xl border-2 border-gray-200 px-6 py-4 font-bold text-[1.5rem]">Back</button>
              <button type="submit" disabled={loading || pin.length !== 6 || confirmPin.length !== 6}
                className="flex-1 rounded-2xl bg-[#0445DA] px-6 py-4 font-bold text-white text-[1.6rem] disabled:opacity-50">
                {loading ? 'Creating account…' : 'Continue'}
              </button>
            </RegistrationActions>
          </form>
        )}

        {/* STEP 7: DOCUMENTS (Desktop 2x2 Grid) */}
        {/* ========================================================= */}
        {currentStep === 6 && (
          <div className="max-w-[1040px] mx-auto w-full  p-6 sm:p-10 md:p-12">
            <div className="mb-8 md:mb-10">
              <span className="text-[1.25rem] font-bold uppercase tracking-wider text-[#0445DA] block mb-1">
                Final Step
              </span>
              <h1 className="text-[2.6rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight">
                Required verification documents
              </h1>
              <p className="text-[1.45rem] text-gray-500 mt-1">
                Take a photo or upload clear copies of your documents.
              </p>
            </div>

            {/* Desktop 2-Column Grid for Documents */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8 md:mb-10">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className={`p-6 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                    doc.status === 'verified'
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : doc.status === 'uploading'
                      ? 'border-blue-300 bg-blue-50/20'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-13 h-13 rounded-xl flex items-center justify-center shrink-0 ${
                        doc.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {doc.status === 'verified' ? (
                        <CheckIcon size={20} />
                      ) : (
                        <FileTextIcon size={20} />
                      )}
                    </div>
                    <div>
                      <h4 className="text-[1.55rem] font-bold text-gray-950">
                        {doc.title}
                      </h4>
                      <p className="text-[1.3rem] text-gray-500 mt-0.5">
                        {doc.status === 'verified'
                          ? '✓ Document verified & attached'
                          : doc.status === 'uploading'
                          ? 'Scanning document security...'
                          : doc.subtitle}
                      </p>
                    </div>
                  </div>

                  <div>
                    {doc.status === 'verified' ? (
                      <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-[1.2rem] font-bold">
                        <CheckIcon size={12} />
                        <span>Ready</span>
                      </span>
                    ) : doc.status === 'uploading' ? (
                      <div className="flex items-center gap-2 text-blue-600 text-[1.25rem] font-bold">
                        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <span>Scanning</span>
                      </div>
                    ) : (
                      <label className="px-4.5 py-2.5 bg-gray-900 hover:bg-black text-white text-[1.3rem] font-bold rounded-xl cursor-pointer transition-colors inline-block text-center">
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => handleSimulateUpload(doc.id, e.target.files?.[0])}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <RegistrationActions>
              <button
                type="button"
                onClick={handleStep7Submit}
                disabled={loading}
                className="w-full px-5 py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.6rem] font-extrabold rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheckIcon size={20} className="shrink-0" aria-hidden="true" />
                <span>Submit for Final Review</span>
                <ArrowRightIcon size={20} />
              </button>
            </RegistrationActions>
          </div>
        )}

        {currentStep === 7 && (
          <div className="max-w-[560px] mx-auto w-full p-8 sm:p-12 text-center animate-fade-in">
            <div className="w-20 h-20 mx-auto mb-7 rounded-full border-8 border-blue-100 border-t-[#0445DA] animate-spin" />
            <p className="text-[1.25rem] font-bold uppercase tracking-[0.18em] text-[#0445DA] mb-2">Please wait</p>
            <h1 className="text-[2.7rem] sm:text-[3.3rem] font-black text-gray-950 mb-3">{processingText}</h1>
            <p className="text-[1.45rem] text-gray-500">We are checking everything you submitted. Please don&apos;t close this page.</p>
            <div className="mt-8 h-2 rounded-full bg-blue-100 overflow-hidden"><div className="h-full bg-[#0445DA] rounded-full animate-[pulse_1s_ease-in-out_infinite] w-4/5" /></div>
          </div>
        )}

        {currentStep === 8 && (
          <div className="max-w-[560px] mx-auto w-full p-8 sm:p-12 text-center animate-fade-in">
            <div className="w-24 h-24 mx-auto mb-7 rounded-2xl bg-neutral-100 flex items-center justify-center animate-pulse">
              <UserIcon size={32} aria-hidden="true" />
            </div>
            <h1 className="text-[2.7rem] sm:text-[3.3rem] font-black text-gray-950 mb-3">Creating your account on Smart Driver</h1>
            <p className="text-[1.45rem] text-gray-500">Setting up your driver profile and wallet…</p>
          </div>
        )}

        {currentStep === 9 && (
          <>
            <div className="max-w-[540px] mx-auto w-full p-8 sm:p-12 text-center animate-fade-in my-6">
              {/* Animated Green Tick */}
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-emerald-50 border-4 border-emerald-100 flex items-center justify-center mx-auto mb-6 shadow-sm animate-scale-pop">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <CheckIcon size={38} className="stroke-[3]" />
                </div>
              </div>

              {/* Success Heading & Subtitle */}
              <h1 className="text-[2.8rem] sm:text-[3.4rem] font-black text-gray-950 tracking-tight leading-tight mb-2">
                Congratulations, {name.split(' ')[0]}!
              </h1>
              <p className="text-[1.5rem] text-gray-500 max-w-sm mx-auto mb-8 leading-relaxed">
                Your Smart Driver account is ready. Taking you to your profile now…
              </p>

            </div>
            <RegistrationActions>
                <button
                  type="button"
                  onClick={() => onNavigate('/profile')}
                  className="w-full py-4.5 bg-[#0445DA] hover:bg-[#0336aa] text-white text-[1.65rem] font-extrabold rounded-2xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Open My Profile</span>
                  <ArrowRightIcon size={20} />
                </button>

            </RegistrationActions>
          </>
        )}
      </main>

      <footer className="text-center py-6 text-gray-400 text-[1.25rem]">
        Smart Driver Partner Network © 2026. All rights reserved.
      </footer>
    </div>
  );
};
