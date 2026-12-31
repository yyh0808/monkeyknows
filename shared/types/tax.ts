export type TaxJurisdictionId =
  | 'us-ca'
  | 'us-ny-nyc'
  | 'us-wa'
  | 'us-tx'
  | 'us-fl'
  | 'us-ma'
  | 'us-il'
  | 'ca-on'
  | 'ca-bc'
  | 'uk'
  | 'de'
  | 'nl'
  | 'ch-zh'
  | 'es-md'
  | 'es-ct'
  | 'fr'
  | 'ie'
  | 'pt'
  | 'ae'
  | 'sg'
  | 'jp'
  | 'kr'
  | 'au'
  | 'cn'
  | 'hk'

export type FilingStatus = 'single' | 'married'

export interface TaxBracket {
  /** Upper threshold of this bracket in local annual currency. null = infinity */
  upTo: number | null
  /** Marginal tax rate as a decimal (e.g. 0.22 for 22%) */
  rate: number
}

export interface TaxCalculationInput {
  jurisdictionId: TaxJurisdictionId
  grossAnnualLocal: number
  filingStatus?: FilingStatus
  /** Applies special expat regime where applicable (e.g., NL 30% ruling, SG foreign employee exempt from CPF) */
  expatTaxRegime?: boolean
}

export interface TaxLineItem {
  key: string
  label: string
  amount: number
  note?: string
}

export interface TaxBreakdown {
  jurisdictionId: TaxJurisdictionId
  currency: string
  taxYear: number
  grossAnnual: number
  incomeTax: number
  localOrStateTax: number
  socialSecurity: number
  totalTax: number
  netAnnual: number
  netMonthly: number
  effectiveTaxRate: number
  marginalTaxRate: number
  lineItems: TaxLineItem[]
  warnings: string[]
  sourceName: string
  sourceUrl: string
}
