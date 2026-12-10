import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  feeImportColumnNames,
  parseFeeImportCsv,
  validateFeeImportRow
} from '../helpers/feeImport.helpers.js'

describe('Fee import helpers', () => {
  it('provides all template columns', () => {
    assert.deepEqual(feeImportColumnNames, [
      'feeCategory',
      'isGroupedFee',
      'feeName',
      'feeDescription',
      'feeAccount',
      'includeQuantity',
      'quantityUnit',
      'feeAmount',
      'taxPercentage'
    ])
  })

  it('allows reordered and missing optional columns and ignores unknown columns', () => {
    const [row] = parseFeeImportCsv(
      [
        'ignored,feeName,feeCategory',
        'value,"Interment, Adult","Burial Services"'
      ].join('\n')
    )

    assert.equal(row.feeName, 'Interment, Adult')
    assert.equal(row.feeCategory, 'Burial Services')
    assert.equal(row.feeDescription, '')
    assert.deepEqual(row.errors, [])
  })

  it('normalizes checkbox and numeric fields', () => {
    const row = validateFeeImportRow({
      errors: [],
      feeAccount: '',
      feeAmount: '125.50',
      feeCategory: 'Services',
      feeDescription: '',
      feeName: 'Opening',
      includeQuantity: 'yes',
      isGroupedFee: 'true',
      quantityUnit: 'person',
      rowNumber: 2,
      taxPercentage: '13'
    })

    assert.equal(row.includeQuantity, '1')
    assert.equal(row.isGroupedFee, '1')
    assert.deepEqual(row.errors, [])
  })

  it('accepts true and false values case-insensitively', () => {
    const trueRow = validateFeeImportRow({
      errors: [],
      feeAccount: '',
      feeAmount: '100',
      feeCategory: 'Services',
      feeDescription: '',
      feeName: 'Case True',
      includeQuantity: 'TrUe',
      isGroupedFee: 'TRUE',
      quantityUnit: '',
      rowNumber: 2,
      taxPercentage: ''
    })

    const falseRow = validateFeeImportRow({
      errors: [],
      feeAccount: '',
      feeAmount: '100',
      feeCategory: 'Services',
      feeDescription: '',
      feeName: 'Case False',
      includeQuantity: 'faLsE',
      isGroupedFee: 'FALSE',
      quantityUnit: '',
      rowNumber: 3,
      taxPercentage: ''
    })

    assert.equal(trueRow.includeQuantity, '1')
    assert.equal(trueRow.isGroupedFee, '1')
    assert.equal(falseRow.includeQuantity, '')
    assert.equal(falseRow.isGroupedFee, '')
  })

  it('reports required and invalid numeric fields', () => {
    const row = validateFeeImportRow({
      errors: [],
      feeAccount: '',
      feeAmount: 'unknown',
      feeCategory: ' ',
      feeDescription: '',
      feeName: '',
      includeQuantity: '',
      isGroupedFee: '',
      quantityUnit: '',
      rowNumber: 2,
      taxPercentage: 'tax'
    })

    assert.deepEqual(row.errors, [
      'Fee category is required.',
      'Fee name is required.',
      'Fee amount must be a number.',
      'Tax percentage must be a number.'
    ])
  })
})
