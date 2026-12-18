import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoSearchContractsResponse } from '../../handlers/contractsPost/doSearchContracts.js'
import type { Contract } from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

declare const exports: {
  sunrise: Sunrise

  contractEndDateIsAvailable: boolean
}

{
  const { sunrise } = exports

  const searchFilterFormElement = document.querySelector(
    '#form--searchFilters'
  ) as HTMLFormElement

  const searchResultsContainerElement = document.querySelector(
    '#container--searchResults'
  ) as HTMLElement

  const limitElement = document.querySelector(
    '#searchFilter--limit'
  ) as HTMLSelectElement

  const offsetElement = document.querySelector(
    '#searchFilter--offset'
  ) as HTMLInputElement

  function getContractTimeHtml(contract: Contract): string {
    if (contract.contractIsFuture) {
      return /* html */ `
        <span title="Future Contract">
          <i class="fa-solid fa-flip-horizontal fa-clock-rotate-left"></i>
        </span>
      `
    }

    if (contract.contractIsActive) {
      return /* html */ `
        <span title="Current Contract">
          <i class="fa-solid fa-play"></i>
        </span>
      `
    }

    return /* html */ `
      <span title="Past Contract">
        <i class="fa-solid fa-stop"></i>
      </span>
    `
  }

  function getContactsHtml(contract: Contract): string {
    let contactsHtml = ''

    const contractInterments = contract.contractInterments ?? []
    for (const interment of contractInterments) {
      contactsHtml += /* html */ `
        <li title="Recipient">
          <span class="fa-li"><i class="fa-solid fa-user"></i></span>
          ${cityssm.escapeHTML(interment.deceasedName)}
        </li>
      `
    }

    if (contract.purchaserName !== '') {
      contactsHtml += /* html */ `
        <li class="has-text-grey-dark" title="Purchaser">
          <span class="fa-li"><i class="fa-solid fa-hand-holding-dollar"></i></span>
          <span class="is-size-7">${cityssm.escapeHTML(contract.purchaserName)}</span>
        </li>
      `
    }

    if (contract.funeralHomeName !== null && contract.funeralHomeName !== '') {
      contactsHtml += /* html */ `
        <li class="has-text-grey-dark" title="Funeral Home">
          <span class="fa-li"><i class="fa-solid fa-place-of-worship"></i></span>
          <span class="is-size-7">${cityssm.escapeHTML(contract.funeralHomeName)}</span>
        </li>
      `
    }

    return contactsHtml
  }

  function buildContractRowElement(contract: Contract): HTMLTableRowElement {
    const contractTimeHtml = getContractTimeHtml(contract)
    const contactsHtml = getContactsHtml(contract)

    const feeTotal = (
      contract.contractFees?.reduce(
        (soFar, currentFee): number =>
          soFar +
          ((currentFee.feeAmount ?? 0) + (currentFee.taxAmount ?? 0)) *
            (currentFee.quantity ?? 0),
        0
      ) ?? 0
    ).toFixed(2)

    const transactionTotal = (
      contract.contractTransactions?.reduce(
        (soFar, currentTransaction): number =>
          soFar + currentTransaction.transactionAmount,
        0
      ) ?? 0
    ).toFixed(2)

    const feeIconColorClass =
      feeTotal === transactionTotal ? 'has-text-success' : 'has-text-danger'

    const feeIconHtml =
      feeTotal === '0.00' && transactionTotal === '0.00'
        ? ''
        : /* html */ `
          <span class="icon"
            title="Total Fees: $${feeTotal}">
            <i class="fa-solid fa-dollar-sign ${feeIconColorClass}"></i>
          </span>
        `

    const openWorkOrdersIconHtml =
      (contract.workOrders ?? []).length === 0
        ? ''
        : /* html */ `
          <span class="icon" title="Open Work Orders: ${(contract.workOrders ?? []).length}">
            <i class="fa-solid fa-hard-hat has-text-success"></i>
          </span>
        `

    const burialSiteLinkClass =
      contract.burialSiteIsActive === 0 ? 'has-text-danger-dark' : ''

    const contractRowElement = document.createElement('tr')
    contractRowElement.className = 'avoid-page-break'

    if (exports.contractEndDateIsAvailable) {
      // eslint-disable-next-line browser-security/no-innerhtml
      contractRowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td class="has-width-1">${contractTimeHtml}</td>
        `
      )
    }

    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          <a class="has-text-weight-bold"
            href="${sunrise.getContractUrl(contract.contractId)}">
            ${cityssm.escapeHTML(contract.contractType)}
          </a><br />
          <span class="is-size-7">#${cityssm.escapeHTML(contract.contractNumber)}</span>
        </td>
      `
    )

    // eslint-disable-next-line browser-security/no-innerhtml
    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          ${(() => {
            const serviceTypes = contract.contractServiceTypes ?? []

            return serviceTypes.length === 0
              ? '<span class="has-text-grey-dark is-size-7">(None)</span>'
              : serviceTypes
                  .map(
                    (st) =>
                      /* html */ `<span class="tag">${cityssm.escapeHTML(st.serviceType)}</span>`
                  )
                  .join(' ')
          })()}
        </td>
      `
    )

    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          ${
            (contract.burialSiteId ?? -1) === -1
              ? '<span class="is-size-7 has-text-grey-dark">(No Burial Site)</span>'
              : /* html */ `
                <a class="${burialSiteLinkClass}"
                  href="${sunrise.getBurialSiteUrl(contract.burialSiteId ?? '')}"
                  title="${cityssm.escapeHTML(contract.burialSiteType ?? '')}"
                >
                  ${cityssm.escapeHTML(contract.burialSiteName ?? '')}
                </a>
              `
          }<br />
          <span class="is-size-7">${cityssm.escapeHTML(contract.cemeteryName ?? '')}</span>
        </td>
      `
    )

    let contractDateHtml: string

    let cellClass = ''

    if (contract.funeralDate !== null) {
      const currentDateString = cityssm.dateToString(new Date())

      if (contract.funeralDateString === currentDateString) {
        cellClass = 'has-background-success-light'
      }

      contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
          <li title="Service Date">
            <span class="fa-li"><i class="fa-solid fa-place-of-worship"></i></span>
            <span>
              ${cityssm.escapeHTML(contract.funeralDateString ?? '')}<br />
              <span class="is-size-7">${cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')}</span>
            </span>
          </li>
        </ul>`
    } else if (contract.contractIsFuture) {
      contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
          <li title="Future Contract">
            <span class="fa-li"><i class="fa-solid fa-flip-horizontal fa-clock-rotate-left"></i></span>
            <span>${cityssm.escapeHTML(contract.contractStartDateString)}</span>
          </li>
        </ul>`
    } else {
      contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
          <li title="Contract Date">
            <span class="fa-li"><i class="fa-solid fa-play"></i></span>
            <span>${cityssm.escapeHTML(contract.contractStartDateString)}</span>
          </li>
        </ul>`
    }

    // eslint-disable-next-line browser-security/no-innerhtml
    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td class="is-nowrap ${cellClass}">
          ${contractDateHtml}
        </td>
      `
    )

    // eslint-disable-next-line browser-security/no-innerhtml
    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          <ul class="fa-ul ml-5">${contactsHtml}</ul>
        </td>
      `
    )

    // eslint-disable-next-line browser-security/no-innerhtml
    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          ${feeIconHtml}
          ${openWorkOrdersIconHtml}
        </td>
      `
    )

    // eslint-disable-next-line browser-security/no-innerhtml
    contractRowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td class="is-hidden-print">
          ${
            contract.printEJS === undefined
              ? ''
              : /* html */ `
                <a
                  class="button is-small"
                  href="${sunrise.urlPrefix}/print/${contract.printEJS}/?contractId=${contract.contractId.toString()}"
                  title="Print"
                  target="_blank"
                >
                  <span class="icon"><i class="fa-solid fa-print" aria-label="Print"></i></span>
                </a>
              `
          }
        </td>
      `
    )

    return contractRowElement
  }

  function renderContracts(responseJSON: DoSearchContractsResponse): void {
    if (responseJSON.contracts.length === 0) {
      searchResultsContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">
            There are no contracts that meet the search criteria.
          </p>
        </div>
      `

      return
    }

    const resultsTbodyElement = document.createElement('tbody')

    for (const contract of responseJSON.contracts) {
      const contractRowElement = buildContractRowElement(contract)
      resultsTbodyElement.append(contractRowElement)
    }

    searchResultsContainerElement.innerHTML = /* html */ `
      <table class="table is-fullwidth is-striped is-hoverable has-sticky-header">
        <thead>
          <tr>
            ${
              exports.contractEndDateIsAvailable
                ? /* html */ `
                  <th class="has-width-1">
                    <span class="is-sr-only">Contract Time</span>
                  </th>
                `
                : ''
            }
            <th>Contract Type</th>
            <th>Service Types</th>
            <th>Burial Site</th>
            <th>Action Date</th>
            <th>Contacts</th>
            <th class="has-width-1"><span class="is-sr-only">Related</span></th>
            <th class="has-width-1 is-hidden-print"><span class="is-sr-only">Print</span></th>
          </tr>
        </thead>
      </table>
    `

    searchResultsContainerElement
      .querySelector('table')
      ?.append(resultsTbodyElement)

    searchResultsContainerElement.insertAdjacentHTML(
      'beforeend',
      sunrise.getSearchResultsPagerHtml(
        // eslint-disable-next-line unicorn/max-nested-calls
        Math.trunc(Number(limitElement.value)),
        responseJSON.offset,
        responseJSON.count
      )
    )

    searchResultsContainerElement
      .querySelector("button[data-page='previous']")
      ?.addEventListener('click', previousAndGetContracts)

    searchResultsContainerElement
      .querySelector("button[data-page='next']")
      ?.addEventListener('click', nextAndGetContracts)
  }

  function getContracts(): void {
    searchResultsContainerElement.innerHTML = sunrise.getLoadingParagraphHtml(
      'Loading Contracts...'
    )

    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doSearchContracts`,
      searchFilterFormElement,
      renderContracts
    )
  }

  function resetOffsetAndGetContracts(): void {
    offsetElement.value = '0'
    getContracts()
  }

  function previousAndGetContracts(): void {
    offsetElement.value = Math.max(
      Math.trunc(Number(offsetElement.value)) -
        Math.trunc(Number(limitElement.value)),
      0
    ).toString()
    getContracts()
  }

  function nextAndGetContracts(): void {
    offsetElement.value = (
      Math.trunc(Number(offsetElement.value)) +
      Math.trunc(Number(limitElement.value))
    ).toString()
    getContracts()
  }

  const filterElements =
    searchFilterFormElement.querySelectorAll('input, select')

  for (const filterElement of filterElements) {
    filterElement.addEventListener('change', resetOffsetAndGetContracts)
  }

  searchFilterFormElement.addEventListener('submit', (formEvent) => {
    formEvent.preventDefault()
  })

  getContracts()
}
