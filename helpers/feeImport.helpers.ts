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
  const normalizedValue =
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
      ? `${value}`.trim().toLowerCase()
      : ''

  if (['1', 'on', 'true', 'y', 'yes'].includes(normalizedValue)) {
    return '1'
  }

  if (['0', 'false', 'n', 'no', 'off'].includes(normalizedValue)) {
    return ''
  }

  return ''
}

export function validateFeeImportRow(row: FeeImportRow): FeeImportRow {
  const errors: string[] = []

  row.feeCategory = normalizeText(row.feeCategory)
  row.feeName = normalizeText(row.feeName)
  row.feeDescription = normalizeText(row.feeDescription)
  row.feeAccount = normalizeText(row.feeAccount)
  row.quantityUnit = normalizeText(row.quantityUnit)
  row.feeAmount = normalizeText(row.feeAmount)
  row.taxPercentage = normalizeText(row.taxPercentage)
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

  if (row.taxPercentage !== '' && !Number.isFinite(Number(row.taxPercentage))) {
    errors.push('Tax percentage must be a number.')
  }

  return {
    ...row,
    errors
  }
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
    ? `${value}`.trim()
    : ''
}

export function parseFeeImportCsv(csv: string): FeeImportRow[] {
  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: 'greedy',

    transformHeader(header) {
      // Remove BOM character if present and trim the header
      return header.trim()
    }
  })

  const rows = result.data.map((data, index) => {
    const {
      feeAccount = '',
      feeAmount = '',
      feeCategory = '',
      feeDescription = '',
      feeName = '',
      includeQuantity = '1',
      isGroupedFee = '0',
      quantityUnit = '',
      taxPercentage = ''
    } = data

    return validateFeeImportRow({
      errors: [],
      feeAccount,
      feeAmount,
      feeCategory,
      feeDescription,
      feeName,
      includeQuantity: normalizeBoolean(includeQuantity),
      isGroupedFee: normalizeBoolean(isGroupedFee),
      quantityUnit,
      rowNumber: index + 2,
      taxPercentage
    })
  })

  for (const parseError of result.errors) {
    const rowIndex = parseError.row ?? 0
    if (rows.length > 0) {
      rows[Math.max(0, Math.min(rowIndex, rows.length - 1))].errors.push(
        parseError.message
      )
    }
  }

  return rows
}
