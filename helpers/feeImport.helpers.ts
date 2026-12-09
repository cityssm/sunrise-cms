import Papa from 'papaparse'

export const feeImportColumnNames = [
  'feeCategory',
  'isGroupedFee',
  'feeName',
  'feeDescription',
  'feeAccount',
  'includeQuantity',
  'quantityUnit',
  'feeAmount',
  'taxPercentage'
] as const

export type FeeImportRow = {
  errors: string[]
  feeAccount: string
  feeAmount: string
  feeCategory: string
  feeDescription: string
  feeName: string
  includeQuantity: '' | '1'
  isGroupedFee: '' | '1'
  quantityUnit: string
  rowNumber: number
  skip?: boolean
  taxPercentage: string
}

function normalizeBoolean(value: unknown): '' | '1' {
  const normalizedValue = String(value ?? '')
    .trim()
    .toLowerCase()

  return ['1', 'true', 'yes', 'y', 'on'].includes(normalizedValue) ? '1' : ''
}

export function validateFeeImportRow(row: FeeImportRow): FeeImportRow {
  const errors: string[] = []

  row.feeCategory = String(row.feeCategory ?? '').trim()
  row.feeName = String(row.feeName ?? '').trim()
  row.feeDescription = String(row.feeDescription ?? '').trim()
  row.feeAccount = String(row.feeAccount ?? '').trim()
  row.quantityUnit = String(row.quantityUnit ?? '').trim()
  row.feeAmount = String(row.feeAmount ?? '').trim()
  row.taxPercentage = String(row.taxPercentage ?? '').trim()
  row.isGroupedFee = normalizeBoolean(row.isGroupedFee)
  row.includeQuantity = normalizeBoolean(row.includeQuantity)

  if (row.feeCategory === '') {
    errors.push('Fee category is required.')
  }

  if (row.feeName === '') {
    errors.push('Fee name is required.')
  }

  if (row.feeAmount !== '' && !Number.isFinite(Number(row.feeAmount))) {
    errors.push('Fee amount must be a number.')
  }

  if (
    row.taxPercentage !== '' &&
    !Number.isFinite(Number(row.taxPercentage))
  ) {
    errors.push('Tax percentage must be a number.')
  }

  return {
    ...row,
    errors
  }
}

export function parseFeeImportCsv(csv: string): FeeImportRow[] {
  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader(header) {
      return header.replace(/^\uFEFF/, '').trim()
    }
  })

  const rows = result.data.map((data, index) =>
    validateFeeImportRow({
      errors: [],
      feeAccount: data.feeAccount ?? '',
      feeAmount: data.feeAmount ?? '',
      feeCategory: data.feeCategory ?? '',
      feeDescription: data.feeDescription ?? '',
      feeName: data.feeName ?? '',
      includeQuantity: normalizeBoolean(data.includeQuantity),
      isGroupedFee: normalizeBoolean(data.isGroupedFee),
      quantityUnit: data.quantityUnit ?? '',
      rowNumber: index + 2,
      taxPercentage: data.taxPercentage ?? ''
    })
  )

  for (const parseError of result.errors) {
    const rowIndex = parseError.row ?? 0
    const row = rows[Math.max(0, Math.min(rowIndex, rows.length - 1))]
    row?.errors.push(parseError.message)
  }

  return rows
}
