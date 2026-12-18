import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoSearchWorkOrdersResponse } from '../../handlers/workOrdersPost/doSearchWorkOrders.js'
import type { WorkOrder } from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports

  const searchResultsContainerElement = document.querySelector(
    '#container--searchResults'
  ) as HTMLElement

  const workOrderPrints = JSON.parse(
    searchResultsContainerElement.dataset.workOrderPrints ?? '[]'
  ) as string[]

  const workOrderStatuses = JSON.parse(
    searchResultsContainerElement.dataset.workOrderStatuses ?? '[]'
  ) as Array<{
    workOrderStatusColor: string
    workOrderStatusIconClass: string
    workOrderStatusId: number
  }>

  const searchFilterFormElement = document.querySelector(
    '#form--searchFilters'
  ) as HTMLFormElement

  const limitElement = document.querySelector(
    '#searchFilter--limit'
  ) as HTMLSelectElement

  const offsetElement = document.querySelector(
    '#searchFilter--offset'
  ) as HTMLInputElement

  const hasWorkOrderTypeFilter =
    document.querySelector('#searchFilter--workOrderTypeId') !== null

  function getWorkOrderStatusIconHtml(
    workOrder: WorkOrder,
    workOrderCloseDate: number | undefined
  ): string {
    if (workOrderCloseDate !== undefined) {
      return /* html */ `
        <span class="icon is-small has-text-grey-dark" title="Closed">
          <i class="fa-solid fa-stop"></i>
        </span>
      `
    }

    const workOrderStatus = workOrderStatuses.find(
      (status) => status.workOrderStatusId === workOrder.workOrderStatusId
    )

    const iconClass = (workOrderStatus?.workOrderStatusIconClass ?? '')
      .split(/\s+/)
      .filter((token) => /^fa-[-0-9A-Za-z]+$/.test(token))
      .join(' ')

    const statusColor = /^[0-9a-f]{6}$/i.test(
      workOrderStatus?.workOrderStatusColor ?? ''
    )
      ? (workOrderStatus?.workOrderStatusColor ?? '000000')
      : '000000'

    return /* html */ `
      <span class="icon is-small" title="${cityssm.escapeHTML(workOrder.workOrderStatus ?? '')}" style="color:#${cityssm.escapeHTML(statusColor)}">
        <i class="fa-solid ${cityssm.escapeHTML(iconClass === '' ? 'fa-circle' : iconClass)}"></i>
      </span>
    `
  }

  function buildRelatedLiHtml(workOrder: WorkOrder): string {
    let relatedHtml = ''

    const workOrderBurialSites = workOrder.workOrderBurialSites ?? []
    for (const burialSite of workOrderBurialSites) {
      relatedHtml += /* html */ `
        <li title="${cityssm.escapeHTML(burialSite.cemeteryName ?? '')}">
          <span class="fa-li">
            <i class="fa-solid fa-map-pin"></i>
          </span>
          ${cityssm.escapeHTML(
            burialSite.burialSiteName === ''
              ? '(No Burial Site Name)'
              : burialSite.burialSiteName
          )}
        </li>
      `
    }

    const workOrderContracts = workOrder.workOrderContracts ?? []
    for (const contract of workOrderContracts) {
      const contractInterments = contract.contractInterments ?? []
      for (const interment of contractInterments) {
        relatedHtml += /* html */ `
          <li
            title="Recipient">
            <span class="fa-li">
              <i class="fa-solid fa-user"></i>
            </span>
            ${cityssm.escapeHTML(interment.deceasedName)}
          </li>
        `
      }

      if (contract.funeralHomeName !== null) {
        relatedHtml += /* html */ `
          <li title="Funeral Home">
            <span class="fa-li">
              <i class="fa-solid fa-place-of-worship"></i>
            </span>
            ${cityssm.escapeHTML(contract.funeralHomeName)}
          </li>
        `
      }
    }

    if (relatedHtml !== '') {
      relatedHtml = /* html */ `
        <ul class="fa-ul ml-5 is-size-7">
          ${relatedHtml}
        </ul>
      `
    }

    return relatedHtml
  }

  function renderWorkOrders(responseJSON: DoSearchWorkOrdersResponse): void {
    if (responseJSON.workOrders.length === 0) {
      searchResultsContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">There are no work orders that meet the search criteria.</p>
        </div>
      `

      return
    }

    const resultsTbodyElement = document.createElement('tbody')

    for (const workOrder of responseJSON.workOrders) {
      const relatedHtml = buildRelatedLiHtml(workOrder)

      const resultsRowElement = document.createElement('tr')
      resultsRowElement.classList.add('avoid-page-break')

      // eslint-disable-next-line browser-security/no-innerhtml
      resultsRowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td class="has-text-centered">
            ${getWorkOrderStatusIconHtml(workOrder, workOrder.workOrderCloseDate ?? undefined)}<br />
            <span class="is-size-7" title="Work Order Status">
              ${cityssm.escapeHTML(workOrder.workOrderStatus ?? '')}
            </span>
          </td>
        `
      )

      const milestoneTagClass =
        (workOrder.workOrderMilestoneOverdueCount ?? 0) > 0
          ? 'is-warning is-light'
          : ''

      resultsRowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            <div class="columns is-mobile is-vcentered mb-0">
              <div class="column pb-0">
                <a class="has-text-weight-bold ${workOrder.workOrderCloseDate === null ? '' : 'has-text-grey-dark'}" href="${sunrise.getWorkOrderUrl(workOrder.workOrderId)}">
                  ${
                    workOrder.workOrderNumber?.trim() === ''
                      ? '(No Number)'
                      : cityssm.escapeHTML(workOrder.workOrderNumber ?? '')
                  }
                </a>
              </div>
              ${
                workOrder.workOrderMilestoneCount === 0
                  ? ''
                  : /* html */ `
                    <div class="column is-narrow pb-0">
                      <span class="tag ${milestoneTagClass}" title="Progress">
                        ${cityssm.escapeHTML(
                          String(
                            workOrder.workOrderMilestoneCompletionCount ?? 0
                          )
                        )}
                        /
                        ${cityssm.escapeHTML(String(workOrder.workOrderMilestoneCount ?? 0))}
                      </span>
                    </div>
                  `
              }
            </div>
            ${
              hasWorkOrderTypeFilter
                ? `${cityssm.escapeHTML(workOrder.workOrderType ?? '')}<br />`
                : ''
            }
            <span class="is-size-7">
              ${cityssm.escapeHTML(workOrder.workOrderDescription ?? '')}
            </span>
          </td>
        `
      )

      // eslint-disable-next-line browser-security/no-innerhtml
      resultsRowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>${relatedHtml}</td>
        `
      )

      // eslint-disable-next-line browser-security/no-innerhtml
      resultsRowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            <ul class="fa-ul ml-5 is-size-7">
              <li title="${sunrise.escapedAliases.WorkOrderOpenDate}">
                <span class="fa-li">
                  <i class="fa-solid fa-play"></i>
                </span>
                ${workOrder.workOrderOpenDateString}
              </li>
              ${
                workOrder.workOrderCloseDate === null
                  ? ''
                  : /* html */ `
                    <li title="${sunrise.escapedAliases.WorkOrderCloseDate}">
                      <span class="fa-li">
                        <i class="fa-solid fa-stop"></i>
                      </span>
                      ${workOrder.workOrderCloseDateString}
                    </li>
                  `
              }
            </ul>
          </td>
        `
      )

      if (workOrderPrints.length > 0) {
        // eslint-disable-next-line browser-security/no-innerhtml
        resultsRowElement.insertAdjacentHTML(
          'beforeend',
          /* html */ `
            <td>
              <a
                class="button is-small"
                href="${sunrise.urlPrefix}/print/${workOrderPrints[0]}/?workOrderId=${String(workOrder.workOrderId)}"
                title="Print"
                target="_blank"
              >
                <span class="icon"><i class="fa-solid fa-print" aria-label="Print"></i></span>
              </a>
            </td>
          `
        )
      }

      resultsTbodyElement.append(resultsRowElement)
    }

    searchResultsContainerElement.innerHTML = /* html */ `
      <table class="table is-fullwidth is-striped is-hoverable has-sticky-header">
        <thead>
          <tr>
            <th class="has-width-1"><span class="is-sr-only">Status</span></th>
            <th>Work Order</th>
            <th>Related</th>
            <th>Date</th>
            ${workOrderPrints.length > 0 ? '<th class="has-width-1"><span class="is-sr-only">Print</span></th>' : ''}
          </tr>
        </thead>
      </table>
    `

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
      .querySelector('table')
      ?.append(resultsTbodyElement)

    searchResultsContainerElement
      .querySelector("button[data-page='previous']")
      ?.addEventListener('click', previousAndGetWorkOrders)

    searchResultsContainerElement
      .querySelector("button[data-page='next']")
      ?.addEventListener('click', nextAndGetWorkOrders)
  }

  function getWorkOrders(): void {
    searchResultsContainerElement.innerHTML = sunrise.getLoadingParagraphHtml(
      'Loading Work Orders...'
    )

    cityssm.postJSON(
      `${sunrise.urlPrefix}/work-orders/doSearchWorkOrders`,
      searchFilterFormElement,
      renderWorkOrders
    )
  }

  function resetOffsetAndGetWorkOrders(): void {
    offsetElement.value = '0'
    getWorkOrders()
  }

  function previousAndGetWorkOrders(): void {
    offsetElement.value = String(
      Math.max(
        // eslint-disable-next-line unicorn/max-nested-calls
        Math.trunc(Number(offsetElement.value)) -
          // eslint-disable-next-line unicorn/max-nested-calls
          Math.trunc(Number(limitElement.value)),
        0
      )
    )
    getWorkOrders()
  }

  function nextAndGetWorkOrders(): void {
    offsetElement.value = String(
      Math.trunc(Number(offsetElement.value)) +
        Math.trunc(Number(limitElement.value))
    )
    getWorkOrders()
  }

  const filterElements =
    searchFilterFormElement.querySelectorAll('input, select')

  for (const filterElement of filterElements) {
    filterElement.addEventListener('change', resetOffsetAndGetWorkOrders)
  }

  searchFilterFormElement.addEventListener('submit', (formEvent) => {
    formEvent.preventDefault()
  })

  getWorkOrders()
}
