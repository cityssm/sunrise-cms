/* eslint-disable max-lines */

import type { DatabaseSync, SQLInputValue } from 'node:sqlite'

import {
  type DateString,
  dateIntegerToString,
  dateStringToInteger,
  dateToInteger,
  timeIntegerToPeriodString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import { getCachedContractTypeById } from '../helpers/cache/contractTypes.cache.js'
import { getConfigProperty } from '../helpers/config.helpers.js'
import {
  getDatabaseConnection,
  sanitizeLimit,
  sanitizeOffset
} from '../helpers/database.helpers.js'
import {
  getBurialSiteNameWhereClause,
  getContractTimeWhereClause,
  getDeceasedNameWhereClause,
  getPurchaserNameWhereClause
} from '../helpers/functions.sqlFilters.js'
import type { Contract, ServiceType, WorkOrder } from '../types/record.types.js'

import getContractFees from './getContractFees.js'
import getContractInterments from './getContractInterments.js'
import getContractTransactions from './getContractTransactions.js'

export type GetContractsFilters = {
  contractNumber?: string
  searchValue?: string

  feeId?: number | string
  fees?: '' | 'hasFees' | 'noFees'
  transactions?:
    '' | 'hasOutstandingBalance' | 'hasTransactions' | 'noTransactions'

  burialSiteId?: number | string

  contractEffectiveDateString?: string
  contractStartYear?: number | string
  contractStartDateString?: '' | DateString
  contractTime?: '' | 'current' | 'future' | 'past'

  cemeteryId?: number | string
  contractTypeId?: number | string

  deceasedName?: string
  purchaserName?: string

  burialSiteName?: string
  burialSiteNameSearchType?: '' | 'endsWith' | 'startsWith'

  burialSiteTypeId?: number | string

  funeralHomeId?: number | string

  funeralDateString?: '' | DateString
  funeralTime?: '' | 'upcoming'

  funeralDateStringOnOrAfter?: '' | DateString
  serviceTypeId?: number | string

  notWorkOrderId?: number | string
  workOrderId?: number | string

  notContractId?: number | string

  notRelatedContractId?: number | string
  relatedContractId?: number | string
}

const validOrderByStrings = [
  'c.funeralDate, c.funeralTime, c.contractId'
] as const

export type GetContractsOptions = {
  /**
   * -1 for no limit
   */
  limit: number | string
  offset: number | string

  orderBy?: (typeof validOrderByStrings)[number]

  includeFees?: boolean
  includeInterments?: boolean
  includeOpenWorkOrders?: boolean
  includeServiceTypes?: boolean
  includeTransactions?: boolean
}

export default async function getContracts(
  filters: GetContractsFilters,
  options: GetContractsOptions,
  connectedDatabase?: DatabaseSync
): Promise<{ contracts: Contract[]; count: number }> {
  const database = connectedDatabase ?? getDatabaseConnection()

  const { sqlParameters, sqlWhereClause } = buildWhereClause(filters)

  let count =
    typeof options.limit === 'string'
      ? Math.trunc(Number(options.limit))
      : options.limit

  const isLimited = options.limit !== -1

  if (isLimited) {
    const countResult = database
      .prepare(/* sql */ `
        SELECT
          COUNT(*) AS recordCount
        FROM
          Contracts c
          LEFT JOIN BurialSites b ON c.burialSiteId = b.burialSiteId
          LEFT JOIN Cemeteries cem ON b.cemeteryId = cem.cemeteryId
          ${sqlWhereClause}
      `)
      .get(...sqlParameters) as unknown as { recordCount: number }

    count = countResult.recordCount
  }

  let contracts: Contract[] = []

  if (count !== 0) {
    const sqlLimitClause = isLimited
      ? ` limit ${sanitizeLimit(options.limit)}
          offset ${sanitizeOffset(options.offset)}`
      : ''

    contracts = database
      .prepare(/* sql */ `
        SELECT
          c.contractId,
          c.contractNumber,
          c.contractTypeId,
          t.contractType,
          t.isPreneed,
          c.burialSiteId,
          lt.burialSiteType,
          b.burialSiteName,
          CASE
            WHEN b.recordDelete_timeMillis IS NULL THEN 1
            ELSE 0
          END AS burialSiteIsActive,
          b.cemeteryId,
          cem.cemeteryName,
          c.contractStartDate,
          c.contractEndDate,
          c.purchaserName,
          c.purchaserAddress1,
          c.purchaserAddress2,
          c.purchaserCity,
          c.purchaserProvince,
          c.purchaserCountry,
          c.purchaserPostalCode,
          c.purchaserPhoneNumber,
          c.purchaserEmail,
          c.purchaserRelationship,
          c.funeralHomeId,
          c.funeralDirectorName,
          f.funeralHomeName,
          c.funeralDate,
          c.funeralTime,
          c.directionOfArrival,
          COALESCE(
            d.directionOfArrivalDescription,
            pd.directionOfArrivalDescription
          ) AS directionOfArrivalDescription,
          c.committalTypeId,
          cm.committalType
        FROM
          Contracts c
          LEFT JOIN ContractTypes t ON c.contractTypeId = t.contractTypeId
          LEFT JOIN CommittalTypes cm ON c.committalTypeId = cm.committalTypeId
          LEFT JOIN BurialSites b ON c.burialSiteId = b.burialSiteId
          LEFT JOIN BurialSiteTypes lt ON b.burialSiteTypeId = lt.burialSiteTypeId
          LEFT JOIN Cemeteries cem ON b.cemeteryId = cem.cemeteryId
          LEFT JOIN CemeteryDirectionsOfArrival d ON cem.cemeteryId = d.cemeteryId
          AND c.directionOfArrival = d.directionOfArrival
          LEFT JOIN CemeteryDirectionsOfArrival pd ON cem.parentCemeteryId = pd.cemeteryId
          AND c.directionOfArrival = pd.directionOfArrival
          LEFT JOIN FuneralHomes f ON c.funeralHomeId = f.funeralHomeId
          ${sqlWhereClause}
          ${options.orderBy !== undefined &&
          validOrderByStrings.includes(options.orderBy)
            ? ` order by ${options.orderBy}`
            : ` order by c.contractStartDate desc, IFNULL(c.contractEndDate, 99999999) desc,
                  b.burialSiteNameSegment1,
                  b.burialSiteNameSegment2,
                  b.burialSiteNameSegment3,
                  b.burialSiteNameSegment4,
                  b.burialSiteNameSegment5,
                  c.burialSiteId, c.contractId desc`}
          ${sqlLimitClause}
      `)
      .all(...sqlParameters) as unknown as Contract[]

    if (!isLimited) {
      count = contracts.length
    }

    const currentDateInteger = dateToInteger(new Date())

    for (const contract of contracts) {
      /*
       * Format dates and times
       */

      contract.contractStartDateString = dateIntegerToString(
        contract.contractStartDate
      )

      contract.contractEndDateString = dateIntegerToString(
        contract.contractEndDate ?? 0
      )

      contract.funeralDateString = dateIntegerToString(
        contract.funeralDate ?? 0
      )

      contract.funeralTimeString = timeIntegerToString(contract.funeralTime)

      contract.funeralTimePeriodString = timeIntegerToPeriodString(
        contract.funeralTime as number
      )

      contract.contractIsActive =
        contract.contractEndDate === null ||
        (contract.contractEndDate ?? 0) > currentDateInteger

      contract.contractIsFuture =
        contract.contractStartDate > currentDateInteger

      /*
       * Print
       */

      addPrint(contract)
    }

    await addInclusions(contracts, options, database)
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return {
    contracts,
    count
  }
}

function addPrint(contract: Contract): Contract {
  const contractType = getCachedContractTypeById(contract.contractTypeId)

  if (contractType !== undefined) {
    contract.printEJS = (contractType.contractTypePrints ?? []).includes('*')
      ? getConfigProperty('settings.contracts.prints')[0]
      : (contractType.contractTypePrints ?? [])[0]
  }

  return contract
}

async function addInclusions(
  contracts: Contract[],
  options: GetContractsOptions,
  database: DatabaseSync
): Promise<void> {
  if (contracts.length === 0) {
    return
  }

  const contractIds = contracts.map((contract) => contract.contractId)

  if (options.includeFees) {
    const fees = getContractFees(contractIds, database)
    for (const contract of contracts) {
      contract.contractFees = fees.filter(
        (fee) => fee.contractId === contract.contractId
      )
    }
  }

  if (options.includeServiceTypes ?? false) {
    const placeholders = contractIds.map(() => '?').join(', ')
    const serviceTypes = database
      .prepare(/* sql */ `
        SELECT
          cst.contractId,
          st.serviceTypeId,
          st.serviceType
        FROM
          ContractServiceTypes cst
          INNER JOIN ServiceTypes st ON cst.serviceTypeId = st.serviceTypeId
        WHERE
          cst.contractId IN (${placeholders})
          AND cst.recordDelete_timeMillis IS NULL
          AND st.recordDelete_timeMillis IS NULL
        ORDER BY
          st.orderNumber,
          st.serviceType
      `)
      .all(...contractIds) as unknown as Array<
      ServiceType & { contractId: number }
    >

    for (const contract of contracts) {
      contract.contractServiceTypes = serviceTypes
        .filter((serviceType) => serviceType.contractId === contract.contractId)
        .map(({ contractId: _contractId, ...serviceType }) => serviceType)
    }
  }

  if (options.includeTransactions ?? false) {
    const transactions = await getContractTransactions(
      contractIds,
      { includeIntegrations: false },
      database
    )
    for (const contract of contracts) {
      contract.contractTransactions = transactions.filter(
        (transaction) => transaction.contractId === contract.contractId
      )
    }
  }

  if (options.includeInterments ?? false) {
    const interments = getContractInterments(contractIds, database)
    for (const contract of contracts) {
      contract.contractInterments = interments.filter(
        (interment) => interment.contractId === contract.contractId
      )
    }
  }

  // eslint-disable-next-line unicorn/prefer-early-return
  if (options.includeOpenWorkOrders ?? false) {
    const placeholders = contractIds.map(() => '?').join(', ')
    const workOrders = database
      .prepare(/* sql */ `
        SELECT
          wc.contractId,
          w.workOrderId,
          w.workOrderNumber,
          w.workOrderDescription,
          w.workOrderOpenDate,
          w.workOrderCloseDate
        FROM
          WorkOrderContracts wc
          INNER JOIN WorkOrders w ON wc.workOrderId = w.workOrderId
        WHERE
          wc.contractId IN (${placeholders})
          AND wc.recordDelete_timeMillis IS NULL
          AND w.recordDelete_timeMillis IS NULL
          AND w.workOrderCloseDate IS NULL
        ORDER BY
          w.workOrderOpenDate DESC,
          w.workOrderNumber DESC
      `)
      .all(...contractIds) as unknown as Array<
      Pick<
        WorkOrder,
        | 'workOrderCloseDate'
        | 'workOrderDescription'
        | 'workOrderId'
        | 'workOrderNumber'
        | 'workOrderOpenDate'
      > & { contractId: number }
    >

    for (const contract of contracts) {
      contract.workOrders = workOrders
        .filter((workOrder) => workOrder.contractId === contract.contractId)
        .map(({ contractId: _contractId, ...workOrder }) => workOrder)
    }
  }
}

// eslint-disable-next-line complexity
function buildWhereClause(filters: GetContractsFilters): {
  sqlParameters: SQLInputValue[]
  sqlWhereClause: string
} {
  let sqlWhereClause = ' where c.recordDelete_timeMillis IS NULL'
  const sqlParameters: SQLInputValue[] = []

  /*
   * General Search
   */

  if (
    filters.searchValue !== undefined &&
    (filters.searchValue ?? '').trim() !== ''
  ) {
    const usedPieces = new Set<string>()

    for (const searchPiece of filters.searchValue.toLowerCase().split(' ')) {
      if (searchPiece === '' || usedPieces.has(searchPiece)) {
        continue
      }

      usedPieces.add(searchPiece)
      sqlWhereClause += /* sql */ `
        AND (
          INSTR(LOWER(c.contractNumber), ?) > 0
          OR INSTR(LOWER(IFNULL(b.burialSiteName, '')), ?) > 0
          OR INSTR(LOWER(IFNULL(c.purchaserName, '')), ?) > 0
          OR c.contractId IN (
            SELECT
              contractId
            FROM
              ContractInterments ci
            WHERE
              INSTR(LOWER(IFNULL(ci.deceasedName, '')), ?) > 0
          )
        )
      `
      sqlParameters.push(searchPiece, searchPiece, searchPiece, searchPiece)
    }
  }

  /*
   * Contract Number
   */

  if (
    filters.contractNumber !== undefined &&
    (filters.contractNumber ?? '') !== ''
  ) {
    sqlWhereClause += " AND c.contractNumber LIKE '%' || ? || '%'"
    sqlParameters.push(filters.contractNumber.trim())
  }

  /*
   * Contract Start Year
   */

  if (
    filters.contractStartYear !== undefined &&
    (filters.contractStartYear ?? '') !== ''
  ) {
    const year = filters.contractStartYear.toString().padStart(4, '0').slice(-4)

    sqlWhereClause +=
      ' AND c.contractStartDate >= ? and c.contractStartDate <= ?'
    sqlParameters.push(`${year}0101`, `${year}1231`)
  }

  /*
   * Burial Site
   */

  if (
    filters.burialSiteId !== undefined &&
    (filters.burialSiteId ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.burialSiteId = ?'
    sqlParameters.push(filters.burialSiteId)
  }

  const burialSiteNameFilters = getBurialSiteNameWhereClause(
    filters.burialSiteName,
    filters.burialSiteNameSearchType ?? '',
    'b'
  )

  sqlWhereClause += burialSiteNameFilters.sqlWhereClause
  sqlParameters.push(...burialSiteNameFilters.sqlParameters)

  /*
   * Funeral Date
   */

  if (
    filters.funeralDateString !== undefined &&
    (filters.funeralDateString ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.funeralDate = ?'
    sqlParameters.push(
      dateStringToInteger(filters.funeralDateString as DateString)
    )
  }

  /*
   * Purchaser Name
   */

  const purchaserNameFilters = getPurchaserNameWhereClause(
    filters.purchaserName,
    'c'
  )

  if (purchaserNameFilters.sqlParameters.length > 0) {
    sqlWhereClause += purchaserNameFilters.sqlWhereClause
    sqlParameters.push(...purchaserNameFilters.sqlParameters)
  }

  /*
   * Deceased Name
   */

  const deceasedNameFilters = getDeceasedNameWhereClause(
    filters.deceasedName,
    'ci'
  )

  if (deceasedNameFilters.sqlParameters.length > 0) {
    sqlWhereClause += /* sql */ `
      AND c.contractId IN (
        SELECT
          contractId
        FROM
          ContractInterments ci
        WHERE
          recordDelete_timeMillis IS NULL
          ${deceasedNameFilters.sqlWhereClause}
      )
    `
    sqlParameters.push(...deceasedNameFilters.sqlParameters)
  }

  if (
    filters.contractTypeId !== undefined &&
    (filters.contractTypeId ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.contractTypeId = ?'
    sqlParameters.push(filters.contractTypeId)
  }

  const contractTimeFilters = getContractTimeWhereClause(
    filters.contractTime ?? '',
    'c'
  )
  sqlWhereClause += contractTimeFilters.sqlWhereClause
  sqlParameters.push(...contractTimeFilters.sqlParameters)

  if (
    filters.contractStartDateString !== undefined &&
    filters.contractStartDateString !== ''
  ) {
    sqlWhereClause += ' AND c.contractStartDate = ?'
    sqlParameters.push(
      dateStringToInteger(filters.contractStartDateString as DateString)
    )
  }

  if (
    filters.contractEffectiveDateString !== undefined &&
    (filters.contractEffectiveDateString ?? '') !== ''
  ) {
    sqlWhereClause += /* sql */ `
      AND (
        c.contractEndDate IS NULL
        OR (
          c.contractStartDate <= ?
          AND c.contractEndDate >= ?
        )
      )
    `
    sqlParameters.push(
      dateStringToInteger(filters.contractEffectiveDateString as DateString),
      dateStringToInteger(filters.contractEffectiveDateString as DateString)
    )
  }

  if (filters.cemeteryId !== undefined && (filters.cemeteryId ?? '') !== '') {
    sqlWhereClause += ' AND (cem.cemeteryId = ? OR cem.parentCemeteryId = ?)'
    sqlParameters.push(filters.cemeteryId, filters.cemeteryId)
  }

  if (
    filters.burialSiteTypeId !== undefined &&
    (filters.burialSiteTypeId ?? '') !== ''
  ) {
    sqlWhereClause += ' AND b.burialSiteTypeId = ?'
    sqlParameters.push(filters.burialSiteTypeId)
  }

  if (
    filters.serviceTypeId !== undefined &&
    (filters.serviceTypeId ?? '') !== ''
  ) {
    sqlWhereClause += /* sql */ `
      AND EXISTS (
        SELECT
          1
        FROM
          ContractServiceTypes cst
        WHERE
          cst.contractId = c.contractId
          AND cst.serviceTypeId = ?
          AND cst.recordDelete_timeMillis IS NULL
      )
    `
    sqlParameters.push(filters.serviceTypeId)
  }

  if (
    filters.funeralDateStringOnOrAfter !== undefined &&
    (filters.funeralDateStringOnOrAfter ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.funeralDate >= ?'
    sqlParameters.push(
      dateStringToInteger(filters.funeralDateStringOnOrAfter as DateString)
    )
  }

  if (filters.feeId !== undefined && (filters.feeId ?? '') !== '') {
    sqlWhereClause += /* sql */ `
      AND EXISTS (
        SELECT
          1
        FROM
          ContractFees cf
        WHERE
          cf.contractId = c.contractId
          AND cf.feeId = ?
          AND cf.recordDelete_timeMillis IS NULL
      )
    `
    sqlParameters.push(filters.feeId)
  }

  if (filters.fees === 'noFees') {
    sqlWhereClause += /* sql */ `
      AND NOT EXISTS (
        SELECT
          1
        FROM
          ContractFees cf
        WHERE
          cf.contractId = c.contractId
          AND cf.recordDelete_timeMillis IS NULL
      )
    `
  } else if (filters.fees === 'hasFees') {
    sqlWhereClause += /* sql */ `
      AND EXISTS (
        SELECT
          1
        FROM
          ContractFees cf
        WHERE
          cf.contractId = c.contractId
          AND cf.recordDelete_timeMillis IS NULL
      )
    `
  }

  switch (filters.transactions) {
    case '':
    case undefined: {
      // No filter applied for empty or undefined transactions
      break
    }

    case 'hasOutstandingBalance': {
      sqlWhereClause += /* sql */ `
        AND (
          (
            SELECT
              ROUND(
                IFNULL(
                  SUM((cf.feeAmount + cf.taxAmount) * cf.quantity),
                  0
                ),
                2
              )
            FROM
              ContractFees cf
            WHERE
              cf.contractId = c.contractId
              AND cf.recordDelete_timeMillis IS NULL
          ) > (
            SELECT
              ROUND(IFNULL(SUM(ct.transactionAmount), 0), 2)
            FROM
              ContractTransactions ct
            WHERE
              ct.contractId = c.contractId
              AND ct.recordDelete_timeMillis IS NULL
          )
        )
      `

      break
    }

    case 'hasTransactions': {
      sqlWhereClause += /* sql */ `
        AND EXISTS (
          SELECT
            1
          FROM
            ContractTransactions ct
          WHERE
            ct.contractId = c.contractId
            AND ct.recordDelete_timeMillis IS NULL
        )
      `

      break
    }

    case 'noTransactions': {
      sqlWhereClause += /* sql */ `
        AND NOT EXISTS (
          SELECT
            1
          FROM
            ContractTransactions ct
          WHERE
            ct.contractId = c.contractId
            AND ct.recordDelete_timeMillis IS NULL
        )
      `

      break
    }
  }

  if (
    filters.funeralHomeId !== undefined &&
    (filters.funeralHomeId ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.funeralHomeId = ?'
    sqlParameters.push(filters.funeralHomeId)
  }

  if (
    filters.funeralTime !== undefined &&
    (filters.funeralTime ?? '') === 'upcoming'
  ) {
    sqlWhereClause += ' AND c.funeralDate >= ?'
    sqlParameters.push(dateToInteger(new Date()))
  }

  if (filters.workOrderId !== undefined && (filters.workOrderId ?? '') !== '') {
    sqlWhereClause += /* sql */ `
      AND c.contractId IN (
        SELECT
          contractId
        FROM
          WorkOrderContracts
        WHERE
          recordDelete_timeMillis IS NULL
          AND workOrderId = ?
      )
    `
    sqlParameters.push(filters.workOrderId)
  }

  if (
    filters.notWorkOrderId !== undefined &&
    (filters.notWorkOrderId ?? '') !== ''
  ) {
    sqlWhereClause += /* sql */ `
      AND c.contractId NOT IN (
        SELECT
          contractId
        FROM
          WorkOrderContracts
        WHERE
          recordDelete_timeMillis IS NULL
          AND workOrderId = ?
      )
    `
    sqlParameters.push(filters.notWorkOrderId)
  }

  if (
    filters.notContractId !== undefined &&
    (filters.notContractId ?? '') !== ''
  ) {
    sqlWhereClause += ' AND c.contractId <> ?'
    sqlParameters.push(filters.notContractId)
  }

  if (
    filters.relatedContractId !== undefined &&
    (filters.relatedContractId ?? '') !== ''
  ) {
    sqlWhereClause += /* sql */ `
      AND (
        c.contractId IN (
          SELECT
            contractIdA
          FROM
            RelatedContracts
          WHERE
            contractIdB = ?
        )
        OR c.contractId IN (
          SELECT
            contractIdB
          FROM
            RelatedContracts
          WHERE
            contractIdA = ?
        )
      )
    `
    sqlParameters.push(filters.relatedContractId, filters.relatedContractId)
  }

  if (
    filters.notRelatedContractId !== undefined &&
    (filters.notRelatedContractId ?? '') !== ''
  ) {
    sqlWhereClause += /* sql */ `
      AND c.contractId NOT IN (
        SELECT
          contractIdA
        FROM
          RelatedContracts
        WHERE
          contractIdB = ?
      )
      AND c.contractId NOT IN (
        SELECT
          contractIdB
        FROM
          RelatedContracts
        WHERE
          contractIdA = ?
      )
    `

    sqlParameters.push(
      filters.notRelatedContractId,
      filters.notRelatedContractId
    )
  }

  return {
    sqlParameters,
    sqlWhereClause
  }
}
