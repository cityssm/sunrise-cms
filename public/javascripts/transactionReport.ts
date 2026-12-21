import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'
import type { i18n } from 'i18next'

import type { ContractTransactionReportRecord } from '../../database/getContractTransactionReport.js'
import type { DoSearchTransactionReportResponse } from '../../handlers/contractsPost/doSearchTransactionReport.js'
import type { DoUpdateTransactionReportResponse } from '../../handlers/contractsPost/doUpdateTransactionReport.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const i18next: i18n

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports

  const searchFormElement = document.querySelector(
    '#form--searchFilters'
  ) as HTMLFormElement

  const resultsContainerElement = document.querySelector(
    '#container--transactionReport'
  ) as HTMLElement

  const limitElement = document.querySelector(
    '#searchFilter--limit'
  ) as HTMLSelectElement

  const offsetElement = document.querySelector(
    '#searchFilter--offset'
  ) as HTMLInputElement

  const receiptNumberElement = document.querySelector(
    '#searchFilter--externalReceiptNumber'
  ) as HTMLInputElement

  const blankReceiptElement = document.querySelector(
    '#searchFilter--receiptNumberIsBlank'
  ) as HTMLInputElement

  const modalElement =
    document.querySelector<HTMLElement>('#modal--transactionReportEdit') ??
    undefined

  const editFormElement =
    document.querySelector<HTMLFormElement>('#form--transactionReportEdit') ??
    undefined

  const canUpdateTransactions =
    resultsContainerElement.dataset.canUpdateTransactions === '1'

  let transactions: ContractTransactionReportRecord[] = []

  function closeEditModal(): void {
    const isModalActive = modalElement?.classList.contains('is-active') ?? false

    if (!isModalActive) {
      return
    }

    modalElement?.classList.remove('is-active')
    bulmaJS.toggleHtmlClipped()
  }

  function openEditModal(transaction: ContractTransactionReportRecord): void {
    if (modalElement === undefined || editFormElement === undefined) {
      return
    }

    ;(
      editFormElement.querySelector(
        '#transactionReportEdit--contractId'
      ) as HTMLInputElement
    ).value = String(transaction.contractId)
    ;(
      editFormElement.querySelector(
        '#transactionReportEdit--transactionIndex'
      ) as HTMLInputElement
    ).value = transaction.transactionIndex?.toString() ?? ''
    ;(
      editFormElement.querySelector(
        '#transactionReportEdit--paymentTypeId'
      ) as HTMLSelectElement
    ).value = transaction.paymentTypeId?.toString() ?? ''
    ;(
      editFormElement.querySelector(
        '#transactionReportEdit--externalReceiptNumber'
      ) as HTMLInputElement
    ).value = transaction.externalReceiptNumber ?? ''
    ;(
      editFormElement.querySelector(
        '#transactionReportEdit--transactionNote'
      ) as HTMLTextAreaElement
    ).value = transaction.transactionNote ?? ''

    ;(
      modalElement.querySelector(
        '#transactionReportEdit--transactionDetails'
      ) as HTMLElement
    ).textContent =
      `${transaction.transactionDateString} ${transaction.transactionTimeString} - ${transaction.contractNumber}`

    modalElement.classList.add('is-active')
    bulmaJS.toggleHtmlClipped()
    editFormElement
      .querySelector<HTMLInputElement>(
        '#transactionReportEdit--externalReceiptNumber'
      )
      ?.focus()
  }

  function buildTransactionRow(
    transaction: ContractTransactionReportRecord
  ): HTMLTableRowElement {
    const rowElement = document.createElement('tr')

    let recipientName = (transaction.deceasedName ?? '').trim()

    if (recipientName === '') {
      recipientName = transaction.purchaserName
    }

    if (recipientName === '') {
      recipientName = i18next.t('contracts.noName')
    }

    const transactionAmount = transaction.transactionAmount.toLocaleString(
      undefined,
      {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      }
    )
    const receiptNumber =
      (transaction.externalReceiptNumber ?? '').trim() === ''
        ? '—'
        : transaction.externalReceiptNumber?.trim()

    // eslint-disable-next-line browser-security/no-innerhtml
    rowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          <strong>${cityssm.escapeHTML(transaction.transactionDateString ?? '')}</strong><br />
          <span class="is-size-7">${cityssm.escapeHTML(transaction.transactionTimeString ?? '')}</span>
        </td>
        <td class="has-text-right has-text-weight-semibold">
          $${cityssm.escapeHTML(transactionAmount)}
        </td>
        <td>
          <span class="tag is-light">${cityssm.escapeHTML(transaction.paymentType ?? '')}</span>
        </td>
        <td>${cityssm.escapeHTML(receiptNumber ?? '—')}</td>
        <td>
          <a class="has-text-weight-semibold" href="${cityssm.escapeHTML(
            sunrise.getContractUrl(transaction.contractId)
          )}">${cityssm.escapeHTML(transaction.contractNumber)}</a><br />
          <span class="is-size-7" title="Recipient Name">
            ${cityssm.escapeHTML(recipientName)}
          </span>
        </td>
        <td class="is-size-7">
          ${cityssm.escapeHTML(transaction.transactionNote ?? '')}
        </td>
        ${
          canUpdateTransactions
            ? /* html */ `
              <td class="is-narrow is-hidden-print">
                <button
                  class="button is-small is-edit-transaction"
                  data-contract-id="${transaction.contractId}"
                  data-transaction-index="${transaction.transactionIndex ?? ''}"
                  type="button"
                  title="${cityssm.escapeHTML(i18next.t('edit'))}"
                >
                  <span class="icon"><i class="fa-solid fa-pencil"></i></span>
                </button>
              </td>
            `
            : ''
        }
      `
    )

    rowElement
      .querySelector('.is-edit-transaction')
      ?.addEventListener('click', () => {
        openEditModal(transaction)
      })

    return rowElement
  }

  function renderTransactions(
    responseJSON: DoSearchTransactionReportResponse
  ): void {
    transactions = responseJSON.transactions

    if (transactions.length === 0) {
      resultsContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">${cityssm.escapeHTML(
            i18next.t('noResults')
          )}</p>
        </div>
      `
      return
    }

    const tbodyElement = document.createElement('tbody')

    for (const transaction of transactions) {
      const rowElement = buildTransactionRow(transaction)
      tbodyElement.append(rowElement)
    }

    resultsContainerElement.innerHTML = /* html */ `
      <table class="table is-fullwidth is-striped is-hoverable has-sticky-header">
        <thead>
          <tr>
            <th>${cityssm.escapeHTML(i18next.t('date'))}</th>
            <th class="has-text-right">
              ${cityssm.escapeHTML(i18next.t('contracts.amount'))}
            </th>
            <th>${cityssm.escapeHTML(i18next.t('contracts.paymentType'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('contracts.receiptNumber'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('contract'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('note'))}</th>
            ${
              canUpdateTransactions
                ? /* html */ '<th class="is-narrow is-hidden-print"></th>'
                : ''
            }
          </tr>
        </thead>
      </table>
    `
    resultsContainerElement.querySelector('table')?.append(tbodyElement)

    const pagerHtml = sunrise.getSearchResultsPagerHtml(
      Math.trunc(Number(limitElement.value)),
      responseJSON.offset,
      responseJSON.count
    )

    resultsContainerElement.insertAdjacentHTML('beforeend', pagerHtml)

    resultsContainerElement
      .querySelector("button[data-page='previous']")
      ?.addEventListener('click', () => {
        offsetElement.value = String(
          Math.max(
            // eslint-disable-next-line unicorn/max-nested-calls
            Math.trunc(Number(offsetElement.value)) -
              // eslint-disable-next-line unicorn/max-nested-calls
              Math.trunc(Number(limitElement.value)),
            0
          )
        )
        getTransactions()
      })

    resultsContainerElement
      .querySelector("button[data-page='next']")
      ?.addEventListener('click', () => {
        offsetElement.value = String(
          Math.trunc(Number(offsetElement.value)) +
            Math.trunc(Number(limitElement.value))
        )
        getTransactions()
      })
  }

  function getTransactions(): void {
    resultsContainerElement.innerHTML = sunrise.getLoadingParagraphHtml(
      i18next.t('loading')
    )

    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doSearchTransactionReport`,
      searchFormElement,
      renderTransactions
    )
  }

  function resetOffsetAndGetTransactions(): void {
    offsetElement.value = '0'
    getTransactions()
  }

  searchFormElement.addEventListener('submit', (submitEvent) => {
    submitEvent.preventDefault()
    resetOffsetAndGetTransactions()
  })

  for (const filterElement of searchFormElement.querySelectorAll(
    'input:not([type="search"]), select'
  )) {
    filterElement.addEventListener('change', resetOffsetAndGetTransactions)
  }

  receiptNumberElement.addEventListener('change', resetOffsetAndGetTransactions)

  blankReceiptElement.addEventListener('change', () => {
    receiptNumberElement.disabled = blankReceiptElement.checked
    resetOffsetAndGetTransactions()
  })

  modalElement
    ?.querySelectorAll('.modal-background, .is-close-modal-button')
    .forEach((closeElement) => {
      closeElement.addEventListener('click', closeEditModal)
    })

  editFormElement?.addEventListener('submit', (submitEvent) => {
    submitEvent.preventDefault()

    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doUpdateTransactionReport`,
      editFormElement,
      (responseJSON: DoUpdateTransactionReportResponse) => {
        if (responseJSON.success) {
          closeEditModal()
          getTransactions()
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: i18next.t('error'),

            message: responseJSON.errorMessage
          })
        }
      }
    )
  })

  if (i18next.isInitialized) {
    getTransactions()
  } else {
    i18next.on('initialized', getTransactions)
  }
}
