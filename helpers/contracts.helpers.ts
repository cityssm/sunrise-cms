import type { Contract, ContractFee } from '../types/record.types.js'

export function getFeesByFeeCategory(
  contract: Contract,
  feeCategory: string,
  isFeeCategoryContainsFilter = false
): ContractFee[] {
  const feeCategoryLowerCase = feeCategory.toLowerCase()

  return (contract.contractFees ?? []).filter((possibleFee) =>
    isFeeCategoryContainsFilter
      ? (possibleFee.feeCategory as string)
          .toLowerCase()
          .includes(feeCategoryLowerCase)
      : (possibleFee.feeCategory as string).toLowerCase() ===
        feeCategoryLowerCase
  )
}

export function getFieldValueByContractTypeField(
  contract: Contract,
  contractTypeField: string
): string | undefined {
  const contractTypeFieldLowerCase = contractTypeField.toLowerCase()

  const field = (contract.contractFields ?? []).find(
    (possibleField) =>
      (possibleField.contractTypeField as string).toLowerCase() ===
      contractTypeFieldLowerCase
  )

  return field === undefined ? undefined : field.fieldValue
}

export function getTransactionTotal(contract: Contract): number {
  let transactionTotal = 0

  const contractTransactions = contract.contractTransactions ?? []

  for (const transaction of contractTransactions) {
    transactionTotal += transaction.transactionAmount
  }

  return transactionTotal
}

const defaultExports = {
  getFeesByFeeCategory,
  getFieldValueByContractTypeField,
  getTransactionTotal
}

export default defaultExports
