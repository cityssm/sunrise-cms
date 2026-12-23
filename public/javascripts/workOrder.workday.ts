/* eslint-disable sonarjs/no-nested-conditional */

import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddWorkOrderCommentResponse } from '../../handlers/workOrdersPost/doAddWorkOrderComment.js'
import type { DoCloseWorkdayWorkOrderResponse } from '../../handlers/workOrdersPost/doCloseWorkdayWorkOrder.js'
import type { DoCompleteWorkdayWorkOrderMilestoneResponse } from '../../handlers/workOrdersPost/doCompleteWorkdayWorkOrderMilestone.js'
import type { DoGetWorkdayReportResponse } from '../../handlers/workOrdersPost/doGetWorkdayReport.js'
import type { DoReopenWorkdayWorkOrderMilestoneResponse } from '../../handlers/workOrdersPost/doReopenWorkdayWorkOrderMilestone.js'
import type { DoUpdateWorkdayWorkOrderMilestoneTimeResponse } from '../../handlers/workOrdersPost/doUpdateWorkdayWorkOrderMilestoneTime.js'
import type { DoUpdateWorkOrderResponse } from '../../handlers/workOrdersPost/doUpdateWorkOrder.js'
import type {
  BurialSite,
  Contract,
  WorkOrder,
  WorkOrderMilestone,
  WorkOrderStatus
} from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const exports: {
  sunrise: Sunrise

  workdayDateString: string
}

{
  const { sunrise } = exports

  const canUpdateWorkOrders =
    document.querySelector('main')?.dataset.canUpdateWorkOrders === 'true'

  const currentDateString = cityssm.dateToString(new Date())

  let workdayDate = cityssm.dateStringToDate(exports.workdayDateString)
  let renderedWorkOrders: WorkOrder[] = []

  const cemeteryFilterElement = document.querySelector(
    '#filter--cemeteryId'
  ) as HTMLSelectElement

  const workdayContainer = document.querySelector(
    '#container--workday'
  ) as HTMLElement

  const workOrderStatuses = JSON.parse(
    workdayContainer.dataset.workOrderStatuses ?? '[]'
  ) as WorkOrderStatus[]

  let incompleteMilestoneDays:
    DoGetWorkdayReportResponse['incompleteMilestoneDays'] | undefined

  function toggleWorkOrderMilestoneCompletion(clickEvent: Event): void {
    const toggleButtonElement = clickEvent.currentTarget as HTMLElement

    const workOrderMilestoneId = Math.trunc(
      Number(toggleButtonElement.dataset.workOrderMilestoneId ?? '')
    )

    const isMilestoneCompleted = toggleButtonElement.ariaChecked === 'true'

    const isMilestoneFuture =
      cityssm.dateToString(workdayDate) > currentDateString

    function doToggleMilestone(): void {
      const workdayDateString = cityssm.dateToString(workdayDate)

      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/${isMilestoneCompleted ? 'doReopenWorkdayWorkOrderMilestone' : 'doCompleteWorkdayWorkOrderMilestone'}`,
        {
          workdayDateString,
          workOrderMilestoneId
        },
        (
          responseJSON:
            | DoCompleteWorkdayWorkOrderMilestoneResponse
            | DoReopenWorkdayWorkOrderMilestoneResponse
        ) => {
          if (responseJSON.success) {
            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Work Order Milestone updated successfully.'
            })

            renderWorkOrders(workdayDateString, responseJSON.workOrders)
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Updating Milestone',

              message: 'Please try again.'
            })
          }
        }
      )
    }

    if (isMilestoneCompleted) {
      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Reopen Work Order Milestone',

        message: 'Are you sure you want to reopen this milestone?',

        okButton: {
          text: 'Yes, Reopen this Milestone',

          callbackFunction: doToggleMilestone
        }
      })
    } else if (isMilestoneFuture) {
      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Complete Future Work Order Milestone',

        message: 'Are you sure you want to complete this future milestone?',

        okButton: {
          text: 'Yes, Complete this Milestone',

          callbackFunction: doToggleMilestone
        }
      })
    } else {
      bulmaJS.confirm({
        contextualColorName: 'info',
        title: 'Complete Work Order Milestone',

        message: 'Are you sure you want to complete this milestone?',

        okButton: {
          text: 'Yes, Complete this Milestone',

          callbackFunction: doToggleMilestone
        }
      })
    }
  }

  function updateMilestoneTime(clickEvent: Event): void {
    const buttonElement = clickEvent.currentTarget as HTMLElement

    const workOrderMilestoneId = Math.trunc(
      Number(buttonElement.dataset.workOrderMilestoneId ?? '')
    )

    const workOrderMilestoneTimeString =
      buttonElement.dataset.workOrderMilestoneTimeString ?? ''

    let closeModalFunction: (() => void) | undefined

    function doUpdateTime(submitEvent: Event): void {
      submitEvent.preventDefault()

      const formElement = submitEvent.currentTarget as HTMLFormElement

      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doUpdateWorkdayWorkOrderMilestoneTime`,
        formElement,
        (responseJSON: DoUpdateWorkdayWorkOrderMilestoneTimeResponse) => {
          if (responseJSON.success) {
            closeModalFunction?.()

            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Work Order Milestone Time updated successfully.'
            })

            renderWorkOrders(
              cityssm.dateToString(workdayDate),
              responseJSON.workOrders
            )
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Updating Milestone Time',

              message: 'Please try again.'
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('workOrderWorkday-editMilestoneTime', {
      onshow(modalElement) {
        ;(
          modalElement.querySelector(
            '#workOrderMilestoneUpdate--workdayDateString'
          ) as HTMLInputElement
        ).value = cityssm.dateToString(workdayDate)
        ;(
          modalElement.querySelector(
            '#workOrderMilestoneUpdate--workOrderMilestoneId'
          ) as HTMLInputElement
        ).value = String(workOrderMilestoneId)
        ;(
          modalElement.querySelector(
            '#workOrderMilestoneUpdate--workOrderMilestoneDateString'
          ) as HTMLInputElement
        ).value = cityssm.dateToString(workdayDate)
        ;(
          modalElement.querySelector(
            '#workOrderMilestoneUpdate--workOrderMilestoneTimeString'
          ) as HTMLInputElement
        ).value = workOrderMilestoneTimeString

        const milestoneDateString = cityssm.dateToString(workdayDate)
        const pastDateMessageElement = modalElement.querySelector(
          '#workOrderMilestoneUpdate--pastDateMessage'
        ) as HTMLElement
        pastDateMessageElement.classList.toggle(
          'is-hidden',
          milestoneDateString >= cityssm.dateToString(new Date())
        )
      },
      onshown(modalElement, _closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        closeModalFunction = _closeModalFunction

        modalElement
          .querySelector('#workOrderMilestoneUpdate--setToday')
          ?.addEventListener('click', () => {
            const dateElement = modalElement.querySelector(
              '#workOrderMilestoneUpdate--workOrderMilestoneDateString'
            ) as HTMLInputElement
            dateElement.value = cityssm.dateToString(new Date())
            dateElement.removeAttribute('readonly')
            modalElement
              .querySelector('#workOrderMilestoneUpdate--pastDateMessage')
              ?.classList.add('is-hidden')
          })

        modalElement
          .querySelector('.is-unlock-button')
          ?.addEventListener('click', (event) => {
            event.preventDefault()

            const dateElement = modalElement.querySelector(
              '#workOrderMilestoneUpdate--workOrderMilestoneDateString'
            ) as HTMLInputElement

            dateElement.removeAttribute('readonly')
            dateElement.focus()
          })

        modalElement
          .querySelector('form')
          ?.addEventListener('submit', doUpdateTime)
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function closeWorkOrder(clickEvent: Event): void {
    const closeButtonElement = clickEvent.currentTarget as HTMLElement

    const workdayDateString = cityssm.dateToString(workdayDate)

    const workOrderId = Math.trunc(
      Number(closeButtonElement.dataset.workOrderId ?? '')
    )

    function doClose(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doCloseWorkdayWorkOrder`,
        {
          workdayDateString,
          workOrderId
        },
        (responseJSON: DoCloseWorkdayWorkOrderResponse) => {
          if (responseJSON.success) {
            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Work Order closed successfully.'
            })

            renderWorkOrders(workdayDateString, responseJSON.workOrders)
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Closing Work Order',

              message: 'Please try again.'
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Close Work Order',

      message: 'Are you sure you want to close this work order?',

      okButton: {
        text: 'Yes, Close this Work Order',

        callbackFunction: doClose
      }
    })
  }

  function updateWorkOrderStatus(changeEvent: Event): void {
    const selectElement = changeEvent.currentTarget as HTMLSelectElement
    const statusWorkOrderId = Math.trunc(
      Number(selectElement.dataset.workOrderId ?? '')
    )
    const workOrder = renderedWorkOrders.find(
      (currentWorkOrder) => currentWorkOrder.workOrderId === statusWorkOrderId
    )

    if (workOrder === undefined) {
      return
    }

    cityssm.postJSON(
      `${sunrise.urlPrefix}/work-orders/doUpdateWorkOrder`,
      {
        workOrderId: statusWorkOrderId,
        workOrderNumber: workOrder.workOrderNumber ?? '',
        workOrderDescription: workOrder.workOrderDescription ?? '',
        workOrderTypeId: workOrder.workOrderTypeId ?? '',
        workOrderOpenDateString: workOrder.workOrderOpenDateString ?? '',
        workOrderStatusId: selectElement.value
      },
      (statusResponseJSON: DoUpdateWorkOrderResponse) => {
        if (statusResponseJSON.success) {
          workOrder.workOrderStatusId = Math.trunc(Number(selectElement.value))
          workOrder.workOrderStatus = workOrderStatuses.find(
            (status) =>
              status.workOrderStatusId ===
              Math.trunc(Number(selectElement.value))
          )?.workOrderStatus

          bulmaJS.alert({
            contextualColorName: 'success',
            message: 'Work Order Status updated successfully.'
          })

          renderWorkOrders(
            cityssm.dateToString(workdayDate),
            renderedWorkOrders
          )
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: 'Error Updating Work Order Status',
            message: 'Please try again.'
          })
        }
      }
    )
  }

  function openAddWorkOrderComment(commentClickEvent: Event): void {
    const buttonElement = commentClickEvent.currentTarget as HTMLElement
    const commentWorkOrderId = Math.trunc(
      Number(buttonElement.dataset.workOrderId ?? '')
    )
    let closeModalFunction: (() => void) | undefined

    cityssm.openHtmlModal('workOrder-addComment', {
      onshow(modalElement) {
        ;(
          modalElement.querySelector(
            '#workOrderCommentAdd--workOrderId'
          ) as HTMLInputElement
        ).value = String(commentWorkOrderId)

        modalElement
          .querySelector('form')
          ?.addEventListener('submit', (submitEvent: SubmitEvent) => {
            submitEvent.preventDefault()

            cityssm.postJSON(
              `${sunrise.urlPrefix}/work-orders/doAddWorkOrderComment`,
              submitEvent.currentTarget as HTMLFormElement,
              (commentResponseJSON: DoAddWorkOrderCommentResponse) => {
                if (commentResponseJSON.success) {
                  const workOrder = renderedWorkOrders.find(
                    (currentWorkOrder) =>
                      currentWorkOrder.workOrderId === commentWorkOrderId
                  )
                  if (workOrder !== undefined) {
                    workOrder.workOrderComments =
                      commentResponseJSON.workOrderComments
                  }

                  bulmaJS.alert({
                    contextualColorName: 'success',
                    message: 'Comment added successfully.'
                  })

                  renderWorkOrders(
                    cityssm.dateToString(workdayDate),
                    renderedWorkOrders
                  )
                  closeModalFunction?.()
                } else {
                  bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: 'Error Adding Comment',
                    message: commentResponseJSON.errorMessage
                  })
                }
              }
            )
          })
      },
      onshown(modalElement, _closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        closeModalFunction = _closeModalFunction
        ;(
          modalElement.querySelector(
            '#workOrderCommentAdd--comment'
          ) as HTMLTextAreaElement
        ).focus()
      },
      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function buildBurialSiteHtml(burialSite: BurialSite | Contract): string {
    return /* html */ `
      <li>
        <span class="fa-li"><i class="fa-solid fa-map-pin"></i></span>
        <a href="${sunrise.urlPrefix}/burial-sites/${burialSite.burialSiteId}" target="_blank">
          ${cityssm.escapeHTML(burialSite.burialSiteName ?? '')}
        </a><br />
        <span class="is-size-7">${cityssm.escapeHTML(burialSite.cemeteryName ?? '')}</span>
      </li>
    `
  }

  function buildMilestoneElement(
    milestone: WorkOrderMilestone,
    options: {
      canUpdateThisWorkOrder: boolean
      highlightIncomplete?: boolean
    }
  ): HTMLElement {
    const milestoneElement = document.createElement('div')
    milestoneElement.className = 'panel-block is-block'

    const isMilestoneCompleted =
      milestone.workOrderMilestoneCompletionDate !== null

    if (!isMilestoneCompleted && options.highlightIncomplete === true) {
      milestoneElement.classList.add('has-background-warning-light')
    }

    const milestoneCheckIcon = isMilestoneCompleted
      ? 'fa-solid fa-check'
      : 'fa-regular fa-square'

    const milestoneCheckHtml = options.canUpdateThisWorkOrder
      ? /* html */ `
        <button
          class="button button--toggle-milestone"
          data-work-order-milestone-id="${milestone.workOrderMilestoneId}"
          type="button"
          title="Toggle Milestone Completion"
          role="checkbox"
          aria-checked="${isMilestoneCompleted ? 'true' : 'false'}"
        >
          <span class="icon is-small">
            <i class="${milestoneCheckIcon}"></i>
          </span>
        </button>
      `
      : /* html */ `
        <span class="icon is-small">
          <i class="${milestoneCheckIcon}"></i>
        </span>
      `

    const hasMilestoneTime = milestone.workOrderMilestoneTime !== null

    const milestoneTimeString = hasMilestoneTime
      ? milestone.workOrderMilestoneTimePeriodString
      : 'Update Milestone Time'

    const milestoneTimeHtml =
      !isMilestoneCompleted && options.canUpdateThisWorkOrder
        ? /* html */ `
          <button
            class="button button--edit-milestone-time"
            data-work-order-milestone-id="${milestone.workOrderMilestoneId}"
            data-work-order-milestone-time-string="${hasMilestoneTime ? milestone.workOrderMilestoneTimeString : ''}"
            type="button"
            title="Edit Milestone Time"
          >
            ${milestoneTimeString}
          </button>
        `
        : hasMilestoneTime
          ? milestoneTimeString
          : ''

    // eslint-disable-next-line browser-security/no-innerhtml
    milestoneElement.innerHTML = /* html */ `
      <div class="columns is-mobile">
        <div class="column is-narrow">
          ${milestoneCheckHtml}
        </div>
        <div class="column">
          <div class="columns is-mobile mb-0">
            <div class="column">
              <strong>${cityssm.escapeHTML(milestone.workOrderMilestoneType ?? '')}</strong>
            </div>
            <div class="column is-narrow">
              ${milestoneTimeHtml}
            </div>
          </div>
          <p>${cityssm.escapeHTML(milestone.workOrderMilestoneDescription)}</p>
        </div>
      </div>
    `

    if (options.canUpdateThisWorkOrder) {
      milestoneElement
        .querySelector('.button--toggle-milestone')
        ?.addEventListener('click', toggleWorkOrderMilestoneCompletion)

      milestoneElement
        .querySelector('.button--edit-milestone-time')
        ?.addEventListener('click', updateMilestoneTime)
    }

    return milestoneElement
  }

  function renderContractsAndBurialSitesOnWorkOrder(
    workOrder: WorkOrder,
    workOrderElement: HTMLElement
  ): void {
    const usedBurialSiteIds = new Set<number>()

    const contactContainerElement = workOrderElement.querySelector(
      '.list--contacts'
    ) as HTMLElement

    const burialSitesContainerElement = workOrderElement.querySelector(
      '.list--burialSites'
    ) as HTMLElement

    const workOrderContracts = workOrder.workOrderContracts ?? []

    for (const contract of workOrderContracts) {
      if (
        contract.funeralDate !== null ||
        (contract.funeralHomeName ?? '') !== '' ||
        contract.funeralDirectorName !== '' ||
        (contract.directionOfArrival ?? '') !== '' ||
        (contract.committalType ?? '') !== ''
      ) {
        workOrderElement.insertAdjacentHTML(
          'beforeend',
          /* html */ `
            <div class="panel-block is-block">
              <div class="columns is-mobile">
                <div class="column is-narrow">
                  <span class="icon"><i class="fa-solid fa-place-of-worship"></i></span>
                </div>
                <div class="column">
                  <div class="columns is-mobile mb-0">
                    <div class="column">
                      ${
                        contract.funeralHomeId === null
                          ? '(No Funeral Home)'
                          : /* html */ `
                            <a href="${sunrise.getFuneralHomeUrl(contract.funeralHomeId)}" target="_blank">
                              ${cityssm.escapeHTML(contract.funeralHomeName ?? '')}
                            </a>
                          `
                      }

                    </div>
                    <div class="column is-narrow">
                      ${cityssm.escapeHTML(contract.funeralDateString ?? '')}
                      ${cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')}
                    </div>
                  </div>
                  <div class="columns">
                    <div class="column">
                      <strong>Direction of Arrival</strong><br />
                      ${cityssm.escapeHTML(contract.directionOfArrivalDescription ?? '')}
                      ${
                        (contract.directionOfArrival ?? '') === ''
                          ? ''
                          : `<span class="tag">${cityssm.escapeHTML(contract.directionOfArrival ?? '')}</span>`
                      }

                    </div>
                    <div class="column">
                      <strong>Committal Type</strong><br />
                      ${cityssm.escapeHTML(contract.committalType ?? '')}
                    </div>
                    <div class="column">
                      <strong>Funeral Director</strong><br />
                      ${cityssm.escapeHTML(contract.funeralDirectorName)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `
        )
      }

      const contractInterments = contract.contractInterments ?? []
      for (const interment of contractInterments) {
        contactContainerElement.insertAdjacentHTML(
          'beforeend',
          /* html */ `
            <li>
              <span class="fa-li"><i class="fa-solid fa-user"></i></span>
              ${cityssm.escapeHTML(interment.deceasedName)}<br />
              <a class="is-size-7" href="${sunrise.getContractUrl(contract.contractId)}" target="_blank">
                Contract #${cityssm.escapeHTML(contract.contractNumber)}
              </a>
            </li>
          `
        )
      }

      // eslint-disable-next-line unicorn/prefer-continue
      if (
        contract.burialSiteId !== undefined &&
        contract.burialSiteId !== null &&
        !usedBurialSiteIds.has(contract.burialSiteId)
      ) {
        usedBurialSiteIds.add(contract.burialSiteId)

        // eslint-disable-next-line browser-security/no-innerhtml
        burialSitesContainerElement.insertAdjacentHTML(
          'beforeend',
          buildBurialSiteHtml(contract)
        )
      }
    }

    const workOrderBurialSites = workOrder.workOrderBurialSites ?? []
    for (const burialSite of workOrderBurialSites) {
      if (usedBurialSiteIds.has(burialSite.burialSiteId)) {
        continue
      }

      // eslint-disable-next-line browser-security/no-innerhtml
      burialSitesContainerElement.insertAdjacentHTML(
        'beforeend',
        buildBurialSiteHtml(burialSite)
      )
    }
  }

  function renderMilestonesOnWorkOrder(
    workOrder: WorkOrder,
    workOrderElement: HTMLElement,
    options: {
      canUpdateThisWorkOrder: boolean
      workdayDateString: string
    }
  ): void {
    const workdayDateString = cityssm.dateToString(workdayDate)

    // eslint-disable-next-line unicorn/consistent-boolean-name
    let includesMilestones = false

    // eslint-disable-next-line unicorn/consistent-boolean-name
    let includesIncompleteMilestones = false

    const workOrderMilestones = workOrder.workOrderMilestones ?? []
    for (const milestone of workOrderMilestones) {
      if (milestone.workOrderMilestoneCompletionDate === null) {
        includesIncompleteMilestones = true
      }

      if (milestone.workOrderMilestoneDateString !== workdayDateString) {
        continue
      }

      includesMilestones = true

      const milestoneElement = buildMilestoneElement(milestone, {
        ...options,
        highlightIncomplete:
          workdayDateString < cityssm.dateToString(new Date())
      })

      workOrderElement.append(milestoneElement)
    }

    if (!includesMilestones) {
      workOrderElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <div class="panel-block is-block">
            <p class="has-text-grey">No individual milestones for this work order.</p>
          </div>
        `
      )
    }

    // eslint-disable-next-line unicorn/prefer-early-return
    if (!includesIncompleteMilestones && options.canUpdateThisWorkOrder) {
      workOrderElement
        .querySelector(':scope .panel-heading .level-right')
        ?.insertAdjacentHTML(
          'beforeend',
          /* html */ `
            <div class="level-item is-hidden-print">
              <button class="button is-small button--close-work-order"
                data-work-order-id="${cityssm.escapeHTML(String(workOrder.workOrderId))}"
                type="button">
                <span class="icon is-small">
                  <i class="fa-solid fa-stop-circle"></i>
                </span>
                <span>Close Work Order</span>
              </button>
            </div>
          `
        )

      workOrderElement
        .querySelector('.button--close-work-order')
        ?.addEventListener('click', closeWorkOrder)
    }
  }

  function renderWorkOrders(
    workdayDateString: string,
    workOrders: WorkOrder[]
  ): void {
    renderedWorkOrders = workOrders
    workdayContainer.replaceChildren()

    for (const workOrder of workOrders) {
      const isWorkOrderClosed = workOrder.workOrderCloseDate !== null

      const canUpdateThisWorkOrder = !isWorkOrderClosed && canUpdateWorkOrders // && cityssm.dateToString(workdayDate) <= currentDateString

      const workOrderElement = document.createElement('div')
      workOrderElement.className = 'panel avoid-page-break'

      let progressTagClassName = ''

      if (
        workOrder.workOrderMilestoneCompletionCount ===
        workOrder.workOrderMilestoneCount
      ) {
        progressTagClassName = 'is-success'
      } else if ((workOrder.workOrderMilestoneOverdueCount ?? 0) > 0) {
        progressTagClassName = 'is-warning'
      }

      // eslint-disable-next-line browser-security/no-innerhtml
      workOrderElement.innerHTML = /* html */ `
        <div class="panel-heading p-3">
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <h2>
                  <a
                    class="has-text-white"
                    href="${sunrise.getWorkOrderUrl(workOrder.workOrderId, canUpdateThisWorkOrder)}"
                    title="Open Work Order #${cityssm.escapeHTML(workOrder.workOrderNumber ?? '')}"
                    target="_blank"
                  >
                    #${cityssm.escapeHTML(workOrder.workOrderNumber ?? '')}
                  </a>
                  ${
                    isWorkOrderClosed
                      ? /* html */ `
                        <span class="tag is-info">
                          <span class="icon is-small"><i class="fa-solid fa-stop"></i></span>
                          <span>Closed</span>
                        </span>
                      `
                      : ''
                  }
                </h2>
              </div>
            </div>
            <div class="level-right">
              ${
                canUpdateThisWorkOrder
                  ? /* html */ `
                    <div class="level-item is-hidden-print">
                      <div class="select is-small">
                        <select
                          class="select--work-order-status"
                          data-work-order-id="${cityssm.escapeHTML(String(workOrder.workOrderId))}"
                          aria-label="Work Order Status"
                        >
                          ${workOrderStatuses
                            .map(
                              (status) => /* html */ `
                                <option
                                  value="${status.workOrderStatusId}"
                                  ${status.workOrderStatusId === workOrder.workOrderStatusId ? 'selected' : ''}
                                >${cityssm.escapeHTML(status.workOrderStatus)}</option>
                              `
                            )
                            .join('')}
                        </select>
                      </div>
                    </div>
                    <div class="level-item is-hidden-print">
                      <button
                        class="button is-small button--add-work-order-comment"
                        data-work-order-id="${cityssm.escapeHTML(String(workOrder.workOrderId))}"
                        type="button"
                      >
                        <span class="icon is-small"><i class="fa-solid fa-comment"></i></span>
                        <span>Add Comment</span>
                      </button>
                    </div>
                  `
                  : ''
              }
              <div class="level-item">
                <div class="tags has-addons">
                  <span class="tag is-dark">Progress</span>
                  <span class="tag ${progressTagClassName}">
                    ${workOrder.workOrderMilestoneCompletionCount ?? 0} / ${workOrder.workOrderMilestoneCount ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="panel-block is-block">
          <p>${cityssm.escapeHTML((workOrder.workOrderDescription ?? '') === '' ? (workOrder.workOrderType ?? '') : (workOrder.workOrderDescription ?? ''))}</p>
          ${
            (workOrder.workOrderContracts ?? []).length > 0 ||
            (workOrder.workOrderBurialSites ?? []).length > 0
              ? /* html */ `
                <div class="columns">
                  <div class="column">
                    <ul class="fa-ul list--contacts"></ul>
                  </div>
                  <div class="column column--burialSites">
                    <ul class="fa-ul list--burialSites"></ul>
                  </div>
                </div>
              `
              : ''
          }
          ${
            (workOrder.workOrderComments ?? []).length > 0
              ? /* html */ `
                <div class="mt-3">
                  <strong>Comments</strong>
                  <ul class="mt-2">
                    ${workOrder.workOrderComments
                      ?.map(
                        (comment) => /* html */ `
                          <li>
                            <span class="is-size-7 has-text-grey">
                              ${cityssm.escapeHTML(comment.commentDateString ?? '')}
                              ${cityssm.escapeHTML(comment.commentTime === 0 ? '' : (comment.commentTimePeriodString ?? ''))}
                            </span><br />
                            ${cityssm.escapeHTML(comment.comment ?? '')}
                          </li>
                        `
                      )
                      .join('')}
                  </ul>
                </div>
              `
              : ''
          }
        </div>
      `

      workOrderElement
        .querySelector('.select--work-order-status')
        ?.addEventListener('change', updateWorkOrderStatus)

      workOrderElement
        .querySelector('.button--add-work-order-comment')
        ?.addEventListener('click', openAddWorkOrderComment)

      /*
       * Contracts
       */

      renderContractsAndBurialSitesOnWorkOrder(workOrder, workOrderElement)

      /*
       * Milestones
       */

      renderMilestonesOnWorkOrder(workOrder, workOrderElement, {
        canUpdateThisWorkOrder,
        workdayDateString
      })

      workdayContainer.append(workOrderElement)
    }

    if (workOrders.length === 0) {
      workdayContainer.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <div class="message is-info">
            <p class="message-body">No work orders for this workday.</p>
          </div>
        `
      )
    }
  }

  function selectIncompleteMilestoneDay(
    workdayDateString: string,
    closeModalFunction: () => void
  ): void {
    workdayDate = cityssm.dateStringToDate(workdayDateString)
    updateFiltersAndGetReport()
    closeModalFunction()
  }

  function openIncompleteMilestoneModal(): void {
    let closeModalFunction: (() => void) | undefined

    cityssm.openHtmlModal('workOrderWorkday-incompleteMilestones', {
      onshow(modalElement) {
        const listElement = modalElement.querySelector(
          '#list--incompleteMilestoneDays'
        ) as HTMLElement

        listElement.replaceChildren()

        const days = incompleteMilestoneDays ?? []
        for (const day of days) {
          const listItemElement = document.createElement('li')
          const buttonElement = document.createElement('button')
          buttonElement.className = 'button is-white is-fullwidth'
          buttonElement.type = 'button'
          buttonElement.textContent = `${day.workdayDateString} — ${day.incompleteMilestoneCount} incomplete`

          // eslint-disable-next-line no-loop-func
          buttonElement.addEventListener('click', () => {
            if (closeModalFunction !== undefined) {
              selectIncompleteMilestoneDay(
                day.workdayDateString,
                closeModalFunction
              )
            }
          })

          listItemElement.append(buttonElement)
          listElement.append(listItemElement)
        }
      },
      onshown(_modalElement, _closeModalFunction) {
        closeModalFunction = _closeModalFunction
      }
    })
  }

  function getWorkdayReport(): void {
    workdayContainer.innerHTML = sunrise.getLoadingParagraphHtml(
      'Loading workday report...'
    )

    const workdayDateString = cityssm.dateToString(workdayDate)

    cityssm.postJSON(
      `${sunrise.urlPrefix}/work-orders/doGetWorkdayReport`,
      {
        cemeteryId: cemeteryFilterElement.value,
        workdayDateString
      },
      (responseJSON: DoGetWorkdayReportResponse) => {
        incompleteMilestoneDays = responseJSON.incompleteMilestoneDays

        const containerElement = document.querySelector(
          '#container--incompleteMilestones'
        ) as HTMLElement

        const countElement = document.querySelector(
          '#span--incompleteMilestoneCount'
        ) as HTMLElement

        const incompleteCount = incompleteMilestoneDays.reduce(
          (sum, day) => sum + day.incompleteMilestoneCount,
          0
        )
        containerElement.classList.toggle('is-hidden', incompleteCount === 0)

        countElement.textContent = `${incompleteCount} incomplete past milestone${incompleteCount === 1 ? '' : 's'}`

        renderWorkOrders(workdayDateString, responseJSON.workOrders)
      }
    )
  }

  function updateFiltersAndGetReport(): void {
    ;(
      document.querySelector('#workdayDateStringSpan') as HTMLSpanElement
    ).textContent = cityssm.dateToString(workdayDate)

    document
      .querySelector('#button--workdayToday')
      ?.classList.toggle(
        'is-hidden',
        workdayDate.toDateString() === new Date().toDateString()
      )

    getWorkdayReport()
  }

  document
    .querySelector('#button--workdayToday')
    ?.addEventListener('click', () => {
      workdayDate = new Date()
      updateFiltersAndGetReport()
    })

  document
    .querySelector('#button--workdayPreviousDay')
    ?.addEventListener('click', () => {
      workdayDate.setDate(workdayDate.getDate() - 1)
      updateFiltersAndGetReport()
    })

  document
    .querySelector('#button--workdayNextDay')
    ?.addEventListener('click', () => {
      workdayDate.setDate(workdayDate.getDate() + 1)
      updateFiltersAndGetReport()
    })

  cemeteryFilterElement.addEventListener('change', updateFiltersAndGetReport)

  document
    .querySelector('#button--incompleteMilestones')
    ?.addEventListener('click', openIncompleteMilestoneModal)

  updateFiltersAndGetReport()

  document
    .querySelector('aside.menu')
    ?.closest('.column')
    ?.classList.add('is-hidden-mobile')
}
