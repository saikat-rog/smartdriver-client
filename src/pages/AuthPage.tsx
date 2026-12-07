import { ArrowRightIcon, CalendarIcon, ShieldCheckIcon, UserIcon, WalletIcon } from '../components/Icons';
import './AuthPage.css';

const benefits = [
  { Icon: WalletIcon, label: <>Earn<br />More</> },
  { Icon: CalendarIcon, label: <>Flexible<br />Schedule</> },
  { Icon: ShieldCheckIcon, label: <>Trusted<br />&amp; Secure</> },
];

const buildingHeights = [32, 49, 34, 72, 40, 55, 35, 62, 44, 63, 49, 91, 54, 37];

export function AuthPage() {
  return (
    <main className="auth-page">
      <div className="auth-wave auth-wave-top" aria-hidden="true" />
      <div className="auth-wave auth-wave-bottom" aria-hidden="true" />

      <div className="auth-hero" aria-hidden="true">
        <div className="auth-skyline">
          {buildingHeights.map((height, index) => (
            <span key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="auth-road" />
        <div className="auth-route">
          <span className="auth-route-left" />
          <span className="auth-route-right" />
          <span className="auth-pin" />
        </div>
        <img src="/vehicles/car.png" alt="" width={612} height={408} className="auth-car" />
      </div>

      <div className="auth-content relative z-10 mx-auto px-6 text-center">
        <h1>
          <img src="/logo2.png" alt="Smart Driver" className="mx-auto h-auto w-[clamp(16rem,55vw,27rem)]" />
        </h1>
        <p className="mx-auto mt-4 max-w-[34rem] text-[clamp(1.55rem,4vw,2.05rem)] leading-snug text-slate-700">
          Join our driver network and start earning with flexible trips
        </p>

        <div className="mt-8 grid gap-3.5 sm:mt-10">
          <a href="/login" className="auth-action bg-[#0445DA] text-white hover:bg-[#0336aa]">
            <UserIcon size={24} aria-hidden="true" />
            <span>Log in</span>
            <ArrowRightIcon size={23} className="ml-auto" aria-hidden="true" />
          </a>
          <a href="/register" className="auth-action border-2 border-[#aecaff] text-[#0445DA] hover:bg-blue-50">
            <span className="relative shrink-0" aria-hidden="true">
              <UserIcon size={24} />
              <span className="absolute -right-1.5 -top-1 bg-[#f9fbff] text-[1.55rem] leading-none">+</span>
            </span>
            <span>Register to our platform</span>
          </a>
        </div>

        <ul className="auth-benefits mt-7 grid grid-cols-3 sm:mt-9">
          {benefits.map(({ Icon, label }, index) => (
            <li key={index} className="relative flex flex-col items-center gap-2.5 text-[1.35rem] font-semibold leading-tight sm:text-[1.6rem]">
              <span className="grid size-15 place-items-center rounded-xl bg-[#e6efff] text-[#0445DA] sm:size-16">
                <Icon size={23} aria-hidden="true" />
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
