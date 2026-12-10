import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { LIMITS, calculateEmi, validate } from './emi.js'

const money = (n) =>
  n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const DASH = '--'
const fmt = (n) => (n == null ? DASH : money(n))

const PRINCIPAL_COLOR = '#1a2326'
const INTEREST_COLOR = '#e04427'

function Field({ id, label, unit, value, error, onChange, min, max, step, minLabel, maxLabel, extra }) {
  const n = Number(value)
  const clamped = error || value === '' ? min : Math.min(Math.max(n, min), max)
  const fill = ((clamped - min) / (max - min)) * 100

  return (
    <div>
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      <div className="mt-1 flex items-center justify-between">
        <div className="flex items-baseline gap-1">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            value={value}
            step={step}
            onChange={(e) => onChange(e.target.value)}
            placeholder="0"
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            style={{ width: `${Math.max(String(value).length, 1) + 1}ch` }}
            className={`max-w-full bg-transparent text-3xl font-bold outline-none ${
              error ? 'text-red-600' : 'text-ink'
            }`}
          />
          {unit && <span className="text-sm font-semibold text-ink">{unit}</span>}
        </div>
        {extra}
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        className="range mt-3"
        min={min}
        max={max}
        step={step}
        value={clamped}
        style={{ '--fill': `${fill}%` }}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="mt-2 flex justify-between text-xs text-slate-600">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
      <p id={`${id}-error`} role="alert" className="min-h-5 pt-1 text-xs text-red-600">
        {error}
      </p>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-ink/10 py-3 text-sm last:border-0">
      <span className="text-ink/80">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  )
}

const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  const RAD = Math.PI / 180
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + r * Math.cos(-midAngle * RAD)
  const y = cy + r * Math.sin(-midAngle * RAD)
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" className="text-sm font-bold">
      {(percent * 100).toFixed(1)}%
    </text>
  )
}

export default function EmiCalculator() {
  const [form, setForm] = useState({ amount: '2500000', rate: '8.5', tenure: '5' })
  const [unit, setUnit] = useState('years')
  const [result, setResult] = useState(() => calculateEmi(2500000, 8.5, 60))
  const [applied, setApplied] = useState({ amount: 2500000 })

  // Clear the summary as soon as any input becomes invalid or empty.
  const isValid = (f, u) => {
    const m = u === 'years' ? Number(f.tenure) * 12 : Number(f.tenure)
    return (
      !validate('amount', f.amount) &&
      !validate('rate', f.rate) &&
      !validate('months', f.tenure === '' ? '' : Math.round(m * 1e6) / 1e6)
    )
  }
  const set = (key) => (v) => {
    const next = { ...form, [key]: v }
    setForm(next)
    if (!isValid(next, unit)) setResult(null)
  }
  const months = unit === 'years' ? Number(form.tenure) * 12 : Number(form.tenure)

  const errors = {
    amount: validate('amount', form.amount),
    rate: validate('rate', form.rate),
    tenure: validate('months', form.tenure === '' ? '' : Math.round(months * 1e6) / 1e6),
  }
  const valid = !errors.amount && !errors.rate && !errors.tenure

  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    setResult(calculateEmi(Number(form.amount), Number(form.rate), months))
    setApplied({ amount: Number(form.amount) })
  }

  const switchUnit = (next) => {
    if (next === unit) return
    const n = Number(form.tenure)
    if (form.tenure !== '' && Number.isFinite(n)) {
      const v = next === 'months' ? n * 12 : n / 12
      const nextForm = { ...form, tenure: String(Math.round(v * 100) / 100) }
      setForm(nextForm)
      if (!isValid(nextForm, next)) setResult(null)
    }
    setUnit(next)
  }

  const tenureCfg =
    unit === 'years'
      ? { min: 1, max: 30, step: 1, minLabel: '1 yr', maxLabel: '30 yrs' }
      : { min: 1, max: 360, step: 1, minLabel: '1 mo', maxLabel: '360 mo' }

  const principal = result ? applied.amount : null
  const data = result
    ? [
        { name: 'Principal', value: principal, color: PRINCIPAL_COLOR },
        { name: 'Interest', value: result.totalInterest, color: INTEREST_COLOR },
      ]
    : []

  return (
    <section className="w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl sm:p-10">
      <h1 className="text-3xl font-bold text-ink">EMI Calculator</h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <Field
            id="amount"
            label="Loan amount"
            unit="₹"
            value={form.amount}
            error={errors.amount}
            onChange={set('amount')}
            min={LIMITS.amount.min}
            max={10000000}
            step={1000}
            minLabel="₹1,000"
            maxLabel="₹1,00,00,000"
          />
          <Field
            id="rate"
            label="Interest rate (per year) %"
            unit="%"
            value={form.rate}
            error={errors.rate}
            onChange={set('rate')}
            min={LIMITS.rate.min}
            max={30}
            step={0.1}
            minLabel="0.1%"
            maxLabel="30%"
          />
          <Field
            id="tenure"
            label="Loan tenure"
            value={form.tenure}
            error={errors.tenure}
            onChange={set('tenure')}
            {...tenureCfg}
            extra={
              <div className="inline-flex overflow-hidden rounded border border-ink text-xs font-semibold" role="group" aria-label="Tenure unit">
                {[
                  ['years', 'Yr'],
                  ['months', 'Mo'],
                ].map(([u, text]) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={unit === u}
                    onClick={() => switchUnit(u)}
                    className={`px-2.5 py-1 ${unit === u ? 'bg-ink text-white' : 'bg-white text-ink'}`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            }
          />

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={!valid}
              className="rounded-full bg-ink px-10 py-3 text-sm font-semibold text-white transition hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
            >
              Calculate
            </button>
          </div>
        </div>

        <div className="relative pt-10">
          <div className="relative rounded-t-2xl bg-cream p-6 pb-8">
            {result && (
            <div className="absolute -top-10 right-2 h-40 w-40 sm:right-4 sm:h-44 sm:w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                    outerRadius="100%"
                    stroke="none"
                    labelLine={false}
                    label={renderLabel}
                    animationDuration={500}
                  >
                    {data.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, name) => [money(v), name]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

            <h2 className="max-w-[45%] text-lg font-bold leading-tight text-ink">Loan Summary</h2>
            <div className="mt-1 h-0.5 w-6 bg-brand" />

            <div className="mt-16">
              <Row label="Principal amount" value={fmt(principal)} />
              <Row label="Total interest" value={fmt(result?.totalInterest)} />
              <Row label="Total payment" value={fmt(result?.totalPayment)} />
            </div>
            <div className="absolute -bottom-3 left-1/2 h-6 w-6 -translate-x-1/2 rotate-45 bg-cream" />
          </div>

          <div className="rounded-b-2xl bg-teal-card p-6 pt-8">
            <h3 className="font-bold text-ink">Monthly EMI</h3>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-sm text-ink/80">Monthly</p>
                <p className="text-3xl font-bold text-ink" aria-live="polite">
                  {fmt(result?.emi)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-ink/80">Yearly</p>
                <p className="text-3xl font-bold text-ink">{fmt(result && result.emi * 12)}</p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </section>
  )
}
