export const LIMITS = {
  amount: { min: 1000, max: 100000000, label: 'Loan amount' },
  rate: { min: 0.1, max: 50, label: 'Interest rate' },
  months: { min: 1, max: 360, label: 'Tenure' },
}

/** Returns an error message, or '' when the value is valid. */
export function validate(field, raw) {
  const { min, max, label } = LIMITS[field]
  if (raw === '' || raw == null) return `${label} is required`
  const n = Number(raw)
  if (!Number.isFinite(n)) return `${label} must be a number`
  if (field === 'months' && !Number.isInteger(n)) return 'Tenure must be a whole number of months'
  if (n < min || n > max) return `${label} must be between ${min.toLocaleString('en-US')} and ${max.toLocaleString('en-US')}`
  return ''
}

/** EMI = P * r * (1+r)^n / ((1+r)^n - 1), with r the monthly rate. */
export function calculateEmi(principal, annualRate, months) {
  const r = annualRate / 12 / 100
  const emi = r === 0
    ? principal / months
    : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
  const totalPayment = emi * months
  return { emi, totalPayment, totalInterest: totalPayment - principal }
}
