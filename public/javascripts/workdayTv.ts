/* eslint-disable runtime-cleanup/no-floating-timers */
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type {
  TvWorkOrderMilestone,
  WorkdayTvDataResponse
} from '../../handlers/apiGet/workdayTvData.js'

declare const cityssm: CityssmGlobal

{
  const apiUrl = globalThis.location.pathname.replace(
    /\/workdayTv\/?$/,
    '/workdayTvData'
  )

  const dateLabelElement = document.querySelector('#dateLabel') as HTMLElement
  const pastMilestonesMessageElement = document.querySelector(
    '#pastMilestonesMessage'
  ) as HTMLElement
  const workOrdersElement = document.querySelector('#workOrders') as HTMLElement
  const emptyMessageElement = document.querySelector(
    '#emptyMessage'
  ) as HTMLElement
  const clockElement = document.querySelector('#clock') as HTMLElement
  let autoScrollIndex = 0

  function escapeHtml(value: string): string {
    return value.replaceAll(/[&<>"']/g, (character) => {
      switch (character) {
        case '"': {
          return '&quot;'
        }

        case '&': {
          return '&amp;'
        }

        case "'": {
          return '&#39;'
        }

        case '<': {
          return '&lt;'
        }

        case '>': {
          return '&gt;'
        }

        default: {
          return character
        }
      }
    })
  }

  function getMilestoneHeading(milestone: TvWorkOrderMilestone) {
    const timeText = (
      milestone.workOrderMilestoneTimePeriodString ??
      milestone.workOrderMilestoneTimeString ??
      ''
    ).trim()

    const milestoneType = milestone.workOrderMilestoneType
      ? `<span class="milestone-type">${escapeHtml(milestone.workOrderMilestoneType)}</span>`
      : ''

    if (milestoneType !== '' && timeText !== '') {
      return `${milestoneType} · <span class="milestone-time">${escapeHtml(timeText)}</span>`
    }

    if (milestoneType !== '') {
      return milestoneType
    }

    if (timeText !== '') {
      return `<span class="milestone-time">${escapeHtml(timeText)}</span>`
    }

    return ''
  }

  function getMilestoneIconHtml(milestone: TvWorkOrderMilestone): string {
    let iconClass = 'fa-regular fa-square'
    let iconStatusClass = ''

    if (milestone.isCompleted) {
      iconClass = 'fa-solid fa-check'
      iconStatusClass = 'is-completed'
    } else if (milestone.isOverdue) {
      iconClass = 'fa-solid fa-triangle-exclamation'
      iconStatusClass = 'is-overdue'
    }

    return `<span class="milestone-status-icon ${iconStatusClass}"><i class="${iconClass}"></i></span>`
  }

  function renderContractDetail(iconClass, title, value) {
    const safeValue = (value ?? '').trim()

    return safeValue === ''
      ? ''
      : `
          <div class="contract-detail" title="${escapeHtml(title)}">
            <span class="contract-detail-icon"><i class="${iconClass}" aria-label="${escapeHtml(title)}"></i></span>
            <span class="contract-detail-value">${escapeHtml(safeValue)}</span>
          </div>
        `
  }

  function renderContract(contract) {
    const deceasedNames = (contract.deceasedNames ?? [])
      .filter((name) => name.trim() !== '')
      .join(', ')

    const burialSite =
      (contract.burialSiteName ?? '').trim() === ''
        ? ''
        : `${contract.burialSiteName ?? ''}${(contract.cemeteryName ?? '').trim() === '' ? '' : ` (${contract.cemeteryName ?? ''})`}`

    const direction =
      (contract.directionOfArrivalDescription ?? '').trim() === ''
        ? (contract.directionOfArrival ?? '')
        : `${contract.directionOfArrivalDescription}${(contract.directionOfArrival ?? '').trim() === '' ? '' : ` (${contract.directionOfArrival})`}`

    const funeralDateTime =
      `${contract.funeralDateString ?? ''} ${contract.funeralTimePeriodString ?? ''}`.trim()

    return `
            <li class="contract">
              <div><strong>Contract #${escapeHtml(contract.contractNumber ?? '')}</strong></div>
              ${renderContractDetail(
                'fa-solid fa-map-pin',
                'Burial Site',
                burialSite
              )}
              ${renderContractDetail(
                'fa-solid fa-user',
                'Deceased',
                deceasedNames
              )}
              ${renderContractDetail(
                'fa-solid fa-place-of-worship',
                'Funeral Home',
                contract.funeralHomeName ?? ''
              )}
              ${renderContractDetail(
                'fa-solid fa-user-tie',
                'Funeral Director',
                contract.funeralDirectorName ?? ''
              )}
              ${renderContractDetail(
                'fa-solid fa-compass',
                'Direction of Arrival',
                direction
              )}
              ${renderContractDetail(
                'fa-regular fa-calendar-days',
                'Service Date',
                funeralDateTime
              )}
              ${renderContractDetail(
                'fa-solid fa-flag',
                'Committal Type',
                contract.committalType ?? ''
              )}
            </li>
          `
  }

  function renderWorkOrders(workOrders: WorkdayTvDataResponse['workOrders']) {
    workOrdersElement.replaceChildren()

    for (const [workOrderIndex, workOrder] of workOrders.entries()) {
      const workOrderElement = document.createElement('article')
      workOrderElement.className = `work-order${workOrder.isRecentlyUpdated && workOrder.hasOutstandingMilestones ? ' is-updated' : ''}`

      const title = (workOrder.workOrderNumber ?? '').trim()
      const workOrderIndexBadge = workOrder.isCompleteAndClosed
        ? '<span class="work-order-complete-icon" title="Complete and Closed"><i class="fa-solid fa-check"></i></span>'
        : `<span class="work-order-index">#${workOrderIndex + 1}</span>`

      const milestoneItems = workOrder.workOrderMilestones
        .map(
          (milestone) => /* html */ `
            <li class="milestone${milestone.isOverdue ? ' is-overdue' : ''}${milestone.isCompleted ? ' is-completed' : ''}">
              <div class="milestone-status-column">${getMilestoneIconHtml(milestone)}</div>
              <div class="milestone-content">
                <div class="milestone-heading">${getMilestoneHeading(milestone)}</div>
                <div>${escapeHtml(milestone.workOrderMilestoneDescription)}</div>
              </div>
            </li>
          `
        )
        .join('')

      const contractItems = (workOrder.contracts ?? [])
        .map((contract) => renderContract(contract))
        .join('')

      workOrderElement.innerHTML = /* html */ `
              <div class="work-order-heading">
                <h3 class="work-order-title">${escapeHtml(title === '' ? `Work Order #${workOrder.workOrderId}` : title)}</h3>
                ${workOrderIndexBadge}
              </div>
              <p class="work-order-status">${escapeHtml(workOrder.workOrderStatus ?? '')}</p>
              <p class="work-order-description">${escapeHtml(workOrder.workOrderDescription ?? '')}</p>
              ${
                contractItems === ''
                  ? ''
                  : `<ul class="contracts">${contractItems}</ul>`
              }
              ${
                workOrder.workOrderMilestones.length > 0
                  ? `<ul class="milestones">${milestoneItems}</ul>`
                  : '<p class="work-order-description">No individual milestones.</p>'
              }
            `

      workOrdersElement.append(workOrderElement)
    }
  }

  function autoScrollWorkOrders() {
    const workOrderElements = workOrdersElement.querySelectorAll('.work-order')

    if (workOrderElements.length <= 2) {
      workOrdersElement.scrollTo({ left: 0, behavior: 'auto' })
      autoScrollIndex = 0
      return
    }

    const scrollableWidth =
      workOrdersElement.scrollWidth - workOrdersElement.clientWidth

    if (scrollableWidth <= 0) {
      workOrdersElement.scrollTo({ left: 0, behavior: 'auto' })
      autoScrollIndex = 0
      return
    }

    autoScrollIndex = (autoScrollIndex + 1) % workOrderElements.length

    if (autoScrollIndex === 0) {
      workOrdersElement.scrollTo({ left: 0, behavior: 'auto' })
      return
    }

    const targetElement = workOrderElements[autoScrollIndex] as HTMLElement
    workOrdersElement.scrollTo({
      left: targetElement.offsetLeft - workOrdersElement.offsetLeft,
      behavior: 'smooth'
    })
  }

  async function refreshData() {
    cityssm.postJSON(apiUrl, {}, (responseJson: WorkdayTvDataResponse) => {
      dateLabelElement.textContent = `${responseJson.workdayDateLabel} · ${responseJson.workdayDateString}`
      dateLabelElement.classList.toggle(
        'is-not-today',
        !responseJson.hasTodayWorkdayDate
      )

      pastMilestonesMessageElement.hidden =
        responseJson.incompletePastMilestonesCount === 0
      pastMilestonesMessageElement.textContent =
        responseJson.incompletePastMilestonesCount === 1
          ? '1 incomplete milestone from a previous day.'
          : `${responseJson.incompletePastMilestonesCount.toString()} incomplete milestones from previous days.`

      renderWorkOrders(responseJson.workOrders)
      emptyMessageElement.hidden = responseJson.workOrders.length > 0
    })
  }

  function updateClock() {
    clockElement.textContent = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  updateClock()
  void refreshData()

  setInterval(updateClock, 1000)

  setInterval(() => {
    void refreshData()
  }, 60_000)

  setInterval(autoScrollWorkOrders, 9000)
}
