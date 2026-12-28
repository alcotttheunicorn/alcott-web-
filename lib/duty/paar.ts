// Nigeria import duty estimate, using the same arithmetic Nigeria Customs
// applies on a PAAR (checked to the kobo against real PAARs):
//   CIF (NGN)   = (assessed FOB + 1.5% insurance on FOB + freight) × exchange rate
//   Import duty = HS duty rate × CIF
//   4% FCS      = 4% × invoiced FOB × exchange rate
// Customs may assess ("uplift") a higher FOB or freight than invoiced; the
// duty is then charged on the assessed figures.

export const INSURANCE_RATE = 0.015
export const FCS_RATE = 0.04

export const DUTY_BANDS = [
  { rate: 0, label: '0%: some essential and social goods' },
  { rate: 5, label: '5%: raw materials, some machinery and parts' },
  { rate: 10, label: '10%: intermediate goods' },
  { rate: 20, label: '20%: finished consumer goods, e.g. furniture' },
  { rate: 35, label: '35%: goods Nigeria protects most' },
]

export type DutyInput = {
  invoicedFobUsd: number
  assessedFobUsd?: number
  freightUsd: number
  dutyRatePct: number
  exchangeRate: number
}

export type DutyResult = {
  assessedFobUsd: number
  insuranceUsd: number
  cifUsd: number
  cifNgn: number
  dutyNgn: number
  fcsNgn: number
  totalNgn: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function estimateDuty(input: DutyInput): DutyResult {
  const assessedFobUsd = input.assessedFobUsd && input.assessedFobUsd > 0 ? input.assessedFobUsd : input.invoicedFobUsd
  const insuranceUsd = assessedFobUsd * INSURANCE_RATE
  const cifUsd = assessedFobUsd + insuranceUsd + input.freightUsd
  const cifNgn = round2(cifUsd * input.exchangeRate)
  const dutyNgn = round2(cifNgn * (input.dutyRatePct / 100))
  const fcsNgn = round2(input.invoicedFobUsd * input.exchangeRate * FCS_RATE)
  return { assessedFobUsd, insuranceUsd: round2(insuranceUsd), cifUsd: round2(cifUsd), cifNgn, dutyNgn, fcsNgn, totalNgn: round2(dutyNgn + fcsNgn) }
}
