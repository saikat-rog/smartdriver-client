import { useEffect, useRef, useState, type FormEvent, type ReactNode, type ComponentType } from 'react';
import {
  ArrowLeftIcon, CalendarIcon, ChevronRightIcon, FileCheckIcon, IndianRupeeIcon, MapPinIcon,
  ShieldCheckIcon, TruckIcon, WalletIcon, ZapIcon, type IconProps,
} from '../components/Icons';
import { requestVehicleFinance, type VehiclePurchaseDeposit } from '../api/client';
import { openCashfreeCheckout } from '../services/cashfree';
import { formatMonthlyIncome, MONTHLY_INCOME_RANGES } from '../data/financeIncome';
import { getIndianStateName, INDIAN_STATES } from '../utils/stateDetection';

const vehicles = [
  { name: 'Tata Ace', model: 'Tata Ace', image: 'tata-ace.png', price: 700000, category: 'Mini truck', specs: ['1,550 kg', '0.7 L', '20 HP', 'Diesel'] },
  { name: 'Two Wheeler', model: 'Delivery motorcycle', image: 'bike.png', price: 100000, category: 'Two wheeler', specs: ['Model dependent', '125 cc', '10 HP', 'Petrol'] },
  { name: 'Mahindra Treo', model: 'Mahindra Treo', image: 'e-rickshaw-i.png', price: 330000, category: 'Electric three wheeler', specs: ['Model dependent', 'Electric motor', '8 kW', 'Electric'] },
  { name: '3 Wheeler', model: 'Cargo three wheeler', image: '3-wheeler.png', price: 350000, category: 'Cargo vehicle', specs: ['Model dependent', '0.6 L', '10 HP', 'Diesel'] },
  { name: 'Pickup Truck', model: 'Commercial pickup', image: 'pickup.png', price: 950000, category: 'Pickup truck', specs: ['Model dependent', '2.5 L', '75 HP', 'Diesel'] },
  { name: 'Heavy Truck', model: 'Eicher Pro 3019', image: 'truck.png', price: 2875000, category: 'Heavy truck', specs: ['18,000 kg', '3.8 L', '190 HP', 'Diesel'] },
  { name: 'Dumper Truck', model: 'Heavy-duty tipper', image: 'dumper-truck.png', price: 3800000, category: 'Dumper truck', specs: ['Model dependent', '6.7 L', '250 HP', 'Diesel'] },
  { name: 'Commercial Car', model: 'Commercial sedan', image: 'car.png', price: 780000, category: 'Passenger vehicle', specs: ['Model dependent', '1.2 L', '80 HP', 'Petrol'] },
  { name: 'Travel Car', model: 'Passenger traveller', image: 'travel-car.jpg', price: 1600000, category: 'Passenger vehicle', specs: ['Model dependent', '2.6 L', '115 HP', 'Diesel'] },
  { name: 'JCB', model: 'Backhoe loader', image: 'jcb-i.png', price: 3500000, category: 'Construction equipment', specs: ['Model dependent', '4.4 L', '74 HP', 'Diesel'] },
  { name: 'Excavator / Poclain', model: 'Crawler excavator', image: 'excavator-poclain-i.png', price: 5800000, category: 'Construction equipment', specs: ['Model dependent', '5.7 L', '140 HP', 'Diesel'] },
];

const lenders = [
  { name: 'HDFC Bank', rate: 9.15, mark: 'hdfc' },
  { name: 'State Bank of India', rate: 9.25, mark: 'sbi' },
  { name: 'ICICI Bank', rate: 9.35, mark: 'icici' },
] as const;

function LenderMark({ mark }: { mark: (typeof lenders)[number]['mark'] }) {
  return (
    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-50">
      <svg viewBox="0 0 24 24" width="25" height="25">
        {mark === 'hdfc' && <><path fill="#d51624" d="M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zM2 14h3v5h5v3H2zm17 0h3v8h-8v-3h5z" /><path fill="#004b91" d="M8 8h8v8H8z" /></>}
        {mark === 'sbi' && <path fill="#008bcb" d="M12 1a11 11 0 0 0-1.3 21.9v-8.7a2.5 2.5 0 1 1 2.6 0v8.7A11 11 0 0 0 12 1z" />}
        {mark === 'icici' && <><ellipse cx="12" cy="12" rx="8" ry="11" transform="rotate(36 12 12)" fill="#a32127" /><path fill="#f69235" d="M3 18c1 6 7 6 12 1-5 3-5-3-3-7l-3 2c-3 3-4 5-6 4z" /><path fill="#fff" d="M14 9c-4 3-6 7-5 10h2c0-3 2-7 5-10z" /><circle cx="16" cy="6.5" r="1.8" fill="#fff" /></>}
      </svg>
    </span>
  );
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const exampleBookingAmount = 9_999;
const bookingRefundPolicy = 'If your vehicle finance is not approved or the financing process is not completed for any reason, the booking amount of ₹9,999 will be 100% refundable.';
const refundWhatsAppUrl = 'https://wa.me/910000000000';
const stateOptions = [...INDIAN_STATES].sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));
const inputClass = 'min-h-13 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[1.6rem] font-semibold text-slate-950 outline-none hover:border-slate-400 focus-visible:border-[#0445DA] focus-visible:ring-2 focus-visible:ring-blue-100';
const fieldLabelClass = 'flex items-center gap-2 text-[1.4rem] font-bold text-slate-800';

function FinanceField({ Icon, label, children }: { Icon: ComponentType<IconProps>; label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-2">
      <span className={fieldLabelClass}><Icon size={17} className="shrink-0 text-[#0445DA]" aria-hidden="true" />{label}</span>
      {children}
    </label>
  );
}
const actionClass = 'inline-flex min-h-13 w-full cursor-pointer items-center justify-center rounded-xl bg-[#0445DA] px-5 py-3 text-[1.55rem] font-bold text-white hover:bg-[#0336aa] disabled:opacity-60';
const cardClass = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-7';

type Screen = 'categories' | 'details' | 'lenders' | 'application' | 'edit' | 'review' | 'payment';

function ApplicationDetails({ deposit }: { deposit: VehiclePurchaseDeposit }) {
  const stateName = getIndianStateName(deposit.state_code);
  const fields = [
    ['Applicant', deposit.name],
    ['Mobile number', `+91 ${deposit.phone}`],
    ['Vehicle', deposit.vehicle_name],
    ['Preferred lender', deposit.lender],
    [stateName ? 'State / union territory' : 'Location', stateName ?? deposit.city],
    ['Monthly income', formatMonthlyIncome(deposit.monthly_income_range, deposit.monthly_income)],
    ['Requested loan amount', rupees.format(deposit.loan_amount)],
    ['Preferred tenure', `${deposit.tenure_months} months`],
  ];
  if (deposit.order_status === 'PAID') {
    fields.push(['Booking paid', rupees.format(deposit.down_payment) + (deposit.checkout_mode === 'sandbox' ? ' (sandbox)' : '')]);
  }

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[1.35rem]">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-slate-600">{label}</dt>
          <dd className="break-words font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function VehicleFinance({ onExit }: { onExit: () => void }) {
  const pane = useRef<HTMLDivElement>(null);
  const requestKey = useRef('');
  const [screen, setScreen] = useState<Screen>('categories');
  const [vehicle, setVehicle] = useState(vehicles[0]);
  const [lender, setLender] = useState<(typeof lenders)[number]>(lenders[0]);
  const [loanAmount, setLoanAmount] = useState(0);
  const [tenure, setTenure] = useState(60);
  const [applicationId, setApplicationId] = useState<number | null>(null);
  const [deposit, setDeposit] = useState<VehiclePurchaseDeposit | null>(null);
  const [initialLoad, setInitialLoad] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const isPaid = deposit?.order_status === 'PAID';
  const editing = screen === 'edit' && deposit !== null;
  useEffect(() => {
    let active = true;
    requestVehicleFinance('', undefined, 'GET')
      .then((result) => {
        if (!active) return;
        if (result.deposit) {
          setDeposit(result.deposit);
          setApplicationId(result.deposit.id);
          setScreen('payment');
        }
        setInitialLoad('ready');
        const booking = result.deposit;
        if (booking?.has_order && booking.order_status === 'ACTIVE') {
          void requestVehicleFinance(`/${booking.id}/verify`)
            .then((payment) => {
              const status = payment.order_status;
              if (active && status) {
                setDeposit((current) => current?.id === booking.id && current.order_status === 'ACTIVE'
                  ? { ...current, order_status: status } : current);
              }
            })
            .catch(() => { /* The checkout request will verify the status again if retried. */ });
        }
      })
      .catch(() => { if (active) setInitialLoad('failed'); });
    return () => { active = false; };
  }, []);

  async function refreshDeposit(id: number) {
    const { deposit: updated } = await requestVehicleFinance(`/${id}`, undefined, 'GET');
    if (!updated) throw new Error('Could not find this vehicle application.');
    setDeposit(updated);
    setAccepted(false);
  }

  async function reloadBooking() {
    if (!applicationId || busy) return;
    setBusy(true);
    setMessage('');
    try {
      await refreshDeposit(applicationId);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load your booking. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const examplePrincipal = vehicle.price - exampleBookingAmount;
  const monthlyRate = 9.25 / 1200;
  const exampleEmi = examplePrincipal * monthlyRate / (1 - (1 + monthlyRate) ** -60);

  function show(next: Screen) {
    setMessage('');
    setScreen(next);
    pane.current?.scrollTo(0, 0);
  }

  function goBack() {
    if (screen === 'categories' || screen === 'review') onExit();
    else if (screen === 'edit') show('review');
    else if (screen === 'payment') {
      if (!deposit) {
        onExit();
        return;
      }
      setAccepted(false);
      show('review');
    } else show({ details: 'categories', lenders: 'details', application: 'lenders' }[screen] as Screen);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const details = {
      state_code: form.get('state_code'),
      monthly_income_range: form.get('income_range'),
      loan_amount: loanAmount,
      tenure_months: tenure,
      consent: form.get('consent') === 'on',
    };
    setBusy(true);
    setMessage('');
    try {
      if (editing) {
        const result = await requestVehicleFinance(`/${deposit.id}`, {
          ...details,
          vehicle_name: form.get('vehicle_name'),
        }, 'PATCH');
        if (!result.deposit) throw new Error('Could not save your changes.');
        setDeposit(result.deposit);
        setAccepted(false);
        show('review');
        return;
      }
      requestKey.current ||= crypto.randomUUID();
      const result = await requestVehicleFinance('', {
        ...details,
        request_key: requestKey.current,
        vehicle_name: vehicle.name,
        lender: lender.name,
      });
      if (!result.application_id) throw new Error('Could not save your application.');
      setApplicationId(result.application_id);
      show('payment');
      await refreshDeposit(result.application_id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save your application.');
    } finally {
      setBusy(false);
    }
  }

  async function updatePayment() {
    if (!deposit || busy || isPaid || !accepted) return;
    setBusy(true);
    setMessage('');
    try {
      const order = await requestVehicleFinance(`/${deposit.id}/checkout`, { accepted: true });
      if (!order.is_paid) {
        if (!order.payment_session_id || !order.checkout_mode) throw new Error('This payment session is unavailable. Contact Smart Driver for help.');
        const outcome = await openCashfreeCheckout(order.payment_session_id, order.checkout_mode);
        if (outcome.type === 'FAILED') throw new Error(outcome.message);
      }
      const result = await requestVehicleFinance(`/${deposit.id}/verify`);
      if (!result.is_paid) setMessage('Cashfree has not confirmed the payment yet.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not confirm the down payment.');
    } finally {
      try {
        await refreshDeposit(deposit.id);
      } catch {
        setMessage('Could not refresh the application. Please try again.');
      }
      setBusy(false);
    }
  }

  const title = isPaid ? 'Your Application' : { categories: 'Vehicle Finance', details: 'Vehicle Details', lenders: 'Finance & Subsidy', application: 'Loan Application', edit: 'Edit Application', review: 'Review Application', payment: 'Loan Processing Fee' }[screen];
  return (
    <div ref={pane} className="min-h-0 flex-1 overflow-y-auto bg-[#f5f7fc]">
      <main className="mx-auto w-full max-w-[820px] space-y-5 px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-center gap-3">
          {!isPaid && (
            <button type="button" disabled={busy} onClick={goBack} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[1.3rem] font-semibold text-slate-800">
              <ArrowLeftIcon size={18} aria-hidden="true" /> Go back
            </button>
          )}
          <h1 className="text-[2.5rem] font-black tracking-tight">{title}</h1>
        </div>

        {initialLoad === 'loading' && <p role="status" className="text-[1.45rem] text-slate-600">Loading vehicle finance…</p>}
        {initialLoad === 'failed' && <p role="alert" className="text-[1.45rem] text-red-800">Could not load vehicle finance. Reopen this tab to try again.</p>}
        {screen === 'categories' && initialLoad === 'ready' && (
          <>
            <p className="text-[1.5rem] text-slate-600">Choose the vehicle you would like to finance.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {vehicles.map((item) => (
                <button key={item.name} type="button"
                  onClick={() => { setVehicle(item); setLoanAmount(item.price - exampleBookingAmount); show('details'); }}
                  className="grid cursor-pointer justify-items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-center text-[1.45rem] font-bold hover:border-blue-500 hover:bg-blue-50">
                  <img src={`/vehicles/${item.image}`} alt="" className="h-20 w-full object-contain sm:h-28" />
                  {item.name}
                </button>
              ))}
            </div>
          </>
        )}

        {screen === 'details' && (
          <>
            <section className={cardClass}>
              <img src={`/vehicles/${vehicle.image}`} alt={vehicle.name} className="mx-auto h-52 w-full object-contain sm:h-68" />
              <h2 className="mt-4 text-[2.5rem] font-black">{vehicle.model}</h2>
              <p className="text-[1.4rem] text-slate-600">{vehicle.category} · Example configuration</p>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-[2.4rem]">{rupees.format(vehicle.price)}</strong>
                <span className="text-[1.3rem] text-slate-600">Illustrative ex-showroom price</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-[1.35rem] sm:grid-cols-4">
                {['GVW', 'Engine', 'Power', 'Fuel type'].map((label, index) => (
                  <div key={label}><dt className="text-slate-600">{label}</dt><dd className="font-bold">{vehicle.specs[index]}</dd></div>
                ))}
              </dl>
            </section>
            <section className={cardClass}>
              <h2 className="text-[1.6rem] font-bold">Example monthly EMI</h2>
              <p className="mt-1 text-[2.5rem] font-black text-[#0445DA]">{rupees.format(exampleEmi)} <span className="text-[1.4rem] font-semibold">/ month</span></p>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-[1.25rem] sm:text-[1.4rem]">
                <div><dt className="text-slate-600">Loan amount</dt><dd className="font-bold">{rupees.format(examplePrincipal)}</dd></div>
                <div><dt className="text-slate-600">Example rate</dt><dd className="font-bold">9.25% p.a.</dd></div>
                <div><dt className="text-slate-600">Tenure</dt><dd className="font-bold">5 years</dd></div>
              </dl>
              <details className="mt-4 text-[1.3rem] text-slate-700">
                <summary className="cursor-pointer font-semibold text-[#0445DA]">View EMI breakdown</summary>
                <p className="mt-2">Example down payment {rupees.format(vehicle.price - examplePrincipal)}. Total interest {rupees.format(exampleEmi * 60 - examplePrincipal)} over 60 months, excluding fees.</p>
              </details>
            </section>
            <button type="button" onClick={() => show('lenders')} className={actionClass}>Apply for Loan</button>
          </>
        )}

        {screen === 'lenders' && (
          <>
            <section className={cardClass}>
              <h2 className="text-[1.8rem] font-extrabold">Choose a preferred lender</h2>
              <p className="mt-1 text-[1.35rem] text-slate-600">Sample rates for comparison. Your enquiry goes to Smart Driver for follow-up. These are not bank offers.</p>
              <div className="mt-4 grid gap-3">
                {lenders.map((bank) => (
                  <button key={bank.name} type="button" onClick={() => { setLender(bank); show('application'); }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left hover:bg-blue-50">
                    <LenderMark mark={bank.mark} />
                    <span className="flex-1 text-[1.35rem] font-bold">{bank.name}</span>
                    <span className="shrink-0 text-[1.3rem] font-bold text-emerald-800">{bank.rate.toFixed(2)}% p.a.</span>
                    <ChevronRightIcon size={16} className="shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
            <section className={cardClass}>
              <h2 className="flex items-center gap-2 text-[1.7rem] font-bold"><ZapIcon size={19} aria-hidden="true" /> Government subsidy schemes</h2>
              <p className="mt-2 text-[1.35rem] text-slate-600">Check PM E-DRIVE for qualifying electric vehicles and current eligibility.</p>
              <a className="mt-2 inline-block text-[1.35rem] font-bold text-[#0445DA] underline" href="https://pmedrive.heavyindustries.gov.in/" target="_blank" rel="noreferrer">View PM E-DRIVE</a>
            </section>
            <section className={cardClass}>
              <h2 className="flex items-center gap-2 text-[1.7rem] font-bold"><ShieldCheckIcon size={21} aria-hidden="true" /> Loan eligibility</h2>
              <p className="mt-2 text-[1.35rem] text-slate-600">The lender may review your income proof, credit history, business tenure, and existing repayments.</p>
            </section>
          </>
        )}

        {(screen === 'application' || editing) && !isPaid && (
          <form onSubmit={submit} className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="flex items-center gap-3 bg-gradient-to-r from-blue-50 to-slate-50 px-5 py-4 sm:px-7 sm:py-5">
              <LenderMark mark={(lenders.find((item) => item.name === deposit?.lender) ?? lender).mark} />
              <div className="min-w-0">
                <p className="text-[1.25rem] font-semibold text-slate-600">Preferred lender</p>
                <p className="text-[1.7rem] font-extrabold leading-tight text-slate-950">{editing ? deposit.lender : lender.name}</p>
              </div>
              {!editing && (
                <div className="ml-auto flex items-center gap-2 text-right text-[1.35rem] font-bold text-slate-700">
                  <TruckIcon size={20} className="shrink-0 text-[#0445DA]" aria-hidden="true" />
                  {vehicle.name}
                </div>
              )}
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              <div className="grid gap-4 sm:grid-cols-2">
                {editing && (
                  <FinanceField Icon={TruckIcon} label="Vehicle">
                    <select name="vehicle_name" required defaultValue={deposit.vehicle_name} className={inputClass}>
                      {!vehicles.some((item) => item.name === deposit.vehicle_name) && (
                        <option value={deposit.vehicle_name}>{deposit.vehicle_name}</option>
                      )}
                      {vehicles.map(({ name }) => <option key={name} value={name}>{name}</option>)}
                    </select>
                  </FinanceField>
                )}
                <div className={editing ? undefined : 'sm:col-span-2'}>
                  <FinanceField Icon={MapPinIcon} label="State / union territory">
                    <select name="state_code" autoComplete="address-level1" required defaultValue={editing ? deposit.state_code ?? '' : ''} className={inputClass}>
                      <option value="" disabled>Select a state or union territory</option>
                      {stateOptions.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                    </select>
                  </FinanceField>
                </div>
              </div>

              <fieldset>
                <legend>
                  <span className={fieldLabelClass}><WalletIcon size={17} className="text-[#0445DA]" aria-hidden="true" />Monthly income</span>
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {Object.entries(MONTHLY_INCOME_RANGES).map(([value, label]) => (
                    <label key={value} className="relative cursor-pointer">
                      <input type="radio" name="income_range" value={value} required
                        defaultChecked={editing && deposit.monthly_income_range === value} className="peer sr-only" />
                      <span className="flex min-h-11 items-center justify-center rounded-full border border-slate-300 px-2 py-2 text-center text-[1.3rem] font-bold leading-tight text-slate-700 hover:border-blue-500 peer-checked:border-[#0445DA] peer-checked:bg-blue-50 peer-checked:text-[#0445DA] peer-focus-visible:ring-2 peer-focus-visible:ring-[#0445DA] peer-focus-visible:ring-offset-2">
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <FinanceField Icon={IndianRupeeIcon} label="Requested loan amount (₹)">
                  <input type="number" inputMode="numeric" min={1} max={50000000} required value={loanAmount || ''} onChange={(event) => setLoanAmount(Number(event.target.value))} className={inputClass} />
                </FinanceField>
                <FinanceField Icon={CalendarIcon} label="Preferred tenure">
                  <select value={tenure} onChange={(event) => setTenure(Number(event.target.value))} className={inputClass}>
                    {[24, 36, 48, 60, 72].map((months) => <option key={months} value={months}>{months / 12} years</option>)}
                  </select>
                </FinanceField>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-7 sm:py-5">
              <label className="flex cursor-pointer items-start gap-3 text-[1.35rem] leading-relaxed text-slate-700">
                <input type="checkbox" name="consent" required defaultChecked={editing} className="mt-1 size-5 shrink-0 accent-[#0445DA]" />
                Smart Driver can use these details and my account name and phone number to contact me about this enquiry.
              </label>
              <div className="flex justify-end">
                <button type="submit" disabled={busy} className={`${actionClass} gap-2 sm:w-auto sm:min-w-[180px]`}>
                  <FileCheckIcon size={20} aria-hidden="true" />
                  {busy ? 'Saving…' : editing ? 'Save changes' : 'Submit application'}
                </button>
              </div>
            </div>
          </form>
        )}

        {screen === 'review' && !isPaid && deposit && (
          <section className={`${cardClass} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[2rem] font-black">Saved application</h2>
              <button type="button" onClick={() => {
                setLoanAmount(deposit.loan_amount);
                setTenure(deposit.tenure_months);
                show('edit');
              }} className="min-h-11 cursor-pointer rounded-xl border border-slate-300 px-3 py-2 text-[1.3rem] font-bold text-[#0445DA] hover:bg-blue-50">
                Edit application
              </button>
            </div>
            <ApplicationDetails deposit={deposit} />
            <button type="button" onClick={() => show('payment')} className={actionClass}>Continue to payment</button>
          </section>
        )}

        {isPaid && deposit && (
          <section className={`${cardClass} space-y-4`}>
            <div>
              <h2 className="text-[2rem] font-black">Booking confirmed</h2>
              <p className="mt-1 text-[1.35rem] text-slate-600">Application #{deposit.id}</p>
            </div>
            <p className="rounded-xl bg-blue-50 p-4 text-[1.45rem] font-semibold text-[#0445DA]">
              Our team will contact you within 24 hours.
            </p>
            <ApplicationDetails deposit={deposit} />
          </section>
        )}

        {screen === 'payment' && !isPaid && (
          <section className={`${cardClass} space-y-4`}>
            <h2 className="text-[2rem] font-black">{deposit?.vehicle_name || 'Vehicle booking'}</h2>
            {/* <p className="text-[1.4rem] text-slate-700">Booking #{applicationId}. Smart Driver is the vehicle seller.</p> */}
            {deposit ? (
              <>
                <dl className="flex justify-between gap-3 rounded-xl bg-blue-50 p-4 text-[1.55rem]">
                  <dt>Loan Processing Fee (Inclusive GST)</dt><dd className="font-bold">{rupees.format(deposit.down_payment)}</dd>
                </dl>
                <p className="text-[1.35rem] text-slate-700">
                  The ₹9,999 loan processing fee is applicable towards the processing of your vehicle finance application. All financing is subject to approval by the lending partner.
                </p>
                <div className="rounded-xl border border-slate-200 p-4 text-[1.35rem] text-slate-800">
                  <p className="font-bold">Cancellation and refund policy</p>
                  <p className="mt-1">{bookingRefundPolicy}</p>
                  <p className="mt-2">
                    To request your refund, please contact our{' '}
                    <a href={refundWhatsAppUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0445DA] underline">
                      Customer Care on WhatsApp
                    </a>.
                  </p>
                </div>
                {deposit.checkout_mode === 'sandbox' && <p className="text-[1.35rem] text-amber-800">Sandbox checkout. No real money is collected.</p>}
                {!isPaid && (
                  <>
                    {deposit.order_status === 'EXPIRED' || deposit.order_status === 'TERMINATED'
                      ? <p className="text-[1.35rem] text-slate-700">This checkout expired. Contact Smart Driver for help with your booking.</p>
                      : <>
                          <label className="flex items-start gap-3 text-[1.35rem] text-slate-800">
                            <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 size-5 shrink-0" />
                            I agree to book this vehicle and accept the refund policy.
                          </label>
                          <button type="button" disabled={!accepted || busy} onClick={() => void updatePayment()} className={actionClass}>
                            {busy ? 'Checking payment…' : `Pay ${rupees.format(deposit.down_payment)} & complete application`}
                          </button>
                        </>}
                  </>
                )}
              </>
            ) : (
              <button type="button" disabled={busy} onClick={() => void reloadBooking()} className={actionClass}>
                {busy ? 'Checking…' : 'Load booking details'}
              </button>
            )}
          </section>
        )}

        {message && !isPaid && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-[1.4rem] text-red-800">{message}</p>}
      </main>
    </div>
  );
}
