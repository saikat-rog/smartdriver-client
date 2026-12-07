import { CarIcon, TagIcon, WalletIcon } from '../components/Icons';

export function FastagPage({ onRecharge }: { onRecharge: () => void }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-[#F6F8FC] px-5 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-[780px]">
        <section aria-labelledby="fastag-title" className="overflow-hidden rounded-3xl bg-[#08275D] text-white">
          <div className="relative isolate overflow-hidden bg-gradient-to-br from-[#08275D] via-[#0B3A91] to-[#0445DA] px-6 py-9 sm:px-10 sm:py-12">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full border-[1.5rem] border-white/10 sm:size-96" />
            <h1 id="fastag-title" className="inline-flex rounded-xl bg-white px-4 py-3 sm:px-5">
              <img src="/fastag-logo.png" alt="FASTag" width={998} height={222} className="h-auto w-[160px] sm:w-[200px]" />
            </h1>
            <p className="mt-5 max-w-[440px] text-[2.5rem] font-black leading-tight tracking-tight sm:text-[3.5rem]">
              Cashless tolls for your vehicle
            </p>
            <p className="mt-2 max-w-[420px] text-[1.45rem] leading-relaxed text-blue-100 sm:text-[1.6rem]">
              FASTag lets you pay tolls electronically at equipped toll plazas using a tag on your windshield.
            </p>
          </div>
        </section>

        <section aria-labelledby="wallet-recharge-title" className="mt-4 rounded-2xl border border-blue-100 bg-white p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#0445DA]" aria-hidden="true">
              <WalletIcon size={22} />
            </span>
            <div>
              <h2 id="wallet-recharge-title" className="text-[1.8rem] font-bold text-slate-950">Smart Driver wallet</h2>
              <p className="mt-1 text-[1.35rem] text-slate-600">This recharge adds funds to your Smart Driver balance. Your FASTag balance is managed by your tag issuer.</p>
            </div>
          </div>
          <button type="button" onClick={onRecharge}
            className="mt-4 min-h-12 w-full cursor-pointer rounded-xl bg-[#0445DA] px-5 py-3 text-[1.5rem] font-bold text-white hover:bg-[#0336aa] sm:w-auto">
            Recharge main wallet
          </button>
        </section>

        <section aria-labelledby="fastag-guide-title" className="mt-6 px-1 sm:px-2">
          <h2 id="fastag-guide-title" className="text-[2rem] font-black tracking-tight text-slate-950">How FASTag works</h2>
          <dl className="mt-2 grid divide-y divide-slate-200 sm:grid-cols-2 sm:gap-6 sm:divide-y-0">
            <div className="flex gap-3 py-3">
              <TagIcon size={22} className="mt-0.5 shrink-0 text-[#0445DA]" aria-hidden="true" />
              <div>
                <dt className="text-[1.45rem] font-bold text-slate-950">One tag per vehicle</dt>
                <dd className="mt-1 text-[1.35rem] leading-relaxed text-slate-600">Your windshield tag is linked to your vehicle and an account with your FASTag issuer.</dd>
              </div>
            </div>
            <div className="flex gap-3 py-3">
              <CarIcon size={22} className="mt-0.5 shrink-0 text-[#0445DA]" aria-hidden="true" />
              <div>
                <dt className="text-[1.45rem] font-bold text-slate-950">Automatic toll payment</dt>
                <dd className="mt-1 text-[1.35rem] leading-relaxed text-slate-600">The toll reader scans your tag and deducts the fare from your linked account.</dd>
              </div>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
