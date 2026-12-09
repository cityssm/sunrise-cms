import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddWorkOrderMilestoneTypeResponse } from '../../handlers/adminPost/doAddWorkOrderMilestoneType.js'
import type { DoDeleteWorkOrderMilestoneTypeResponse } from '../../handlers/adminPost/doDeleteWorkOrderMilestoneType.js'
import type { DoMoveWorkOrderMilestoneTypeDownResponse } from '../../handlers/adminPost/doMoveWorkOrderMilestoneTypeDown.js'
import type { DoMoveWorkOrderMilestoneTypeUpResponse } from '../../handlers/adminPost/doMoveWorkOrderMilestoneTypeUp.js'
import type { DoUpdateWorkOrderMilestoneTypeResponse } from '../../handlers/adminPost/doUpdateWorkOrderMilestoneType.js'
import type { WorkOrderMilestoneType } from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports

  const containerElement = document.querySelector(
    '#container--workOrderMilestoneTypes'
  ) as HTMLTableSectionElement

  let workOrderMilestoneTypes = JSON.parse(
    containerElement.dataset.workOrderMilestoneTypes ?? '[]'
  ) as WorkOrderMilestoneType[]

  function updateWorkOrderMilestoneType(submitEvent: SubmitEvent): void {
    submitEvent.preventDefault()

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/doUpdateWorkOrderMilestoneType`,
      submitEvent.currentTarget as HTMLFormElement,
      (responseJSON: DoUpdateWorkOrderMilestoneTypeResponse) => {
        if (responseJSON.success) {
          workOrderMilestoneTypes = responseJSON.workOrderMilestoneTypes

          bulmaJS.alert({
            contextualColorName: 'success',
            message: 'Work Order Milestone Type Updated Successfully'
          })
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Error Updating Work Order Milestone Type'
          })
        }
      }
    )
  }

  function deleteWorkOrderMilestoneType(clickEvent: Event): void {
    const tableRowElement = (clickEvent.currentTarget as HTMLElement).closest(
      'tr'
    ) as HTMLTableRowElement

    const { workOrderMilestoneTypeId } = tableRowElement.dataset

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doDeleteWorkOrderMilestoneType`,
        {
          workOrderMilestoneTypeId
        },
        (responseJSON: DoDeleteWorkOrderMilestoneTypeResponse) => {
          if (responseJSON.success) {
            workOrderMilestoneTypes = responseJSON.workOrderMilestoneTypes

            if (workOrderMilestoneTypes.length === 0) {
              renderWorkOrderMilestoneTypes()
            } else {
              tableRowElement.remove()
              ;(
                document.querySelector(
                  '#tag--workOrderMilestoneTypes'
                ) as HTMLElement
              ).textContent = workOrderMilestoneTypes.length.toString()
            }

            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Work Order Milestone Type Deleted Successfully'
            })
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              message: 'Error Deleting Work Order Milestone Type'
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Work Order Milestone Type',

      message: `Are you sure you want to delete this work order milestone type?<br />
          Note that no work orders will be removed.`,
      messageIsHtml: true,
      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Delete Work Order Milestone Type'
      }
    })
  }

  function moveWorkOrderMilestoneType(clickEvent: MouseEvent): void {
    const buttonElement = clickEvent.currentTarget as HTMLButtonElement

    const tableRowElement = buttonElement.closest('tr') as HTMLTableRowElement

    const { workOrderMilestoneTypeId } = tableRowElement.dataset

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/${
        buttonElement.dataset.direction === 'up'
          ? 'doMoveWorkOrderMilestoneTypeUp'
          : 'doMoveWorkOrderMilestoneTypeDown'
      }`,
      {
        workOrderMilestoneTypeId,

        moveToEnd: clickEvent.shiftKey ? '1' : '0'
      },
      (
        responseJSON:
          | DoMoveWorkOrderMilestoneTypeDownResponse
          | DoMoveWorkOrderMilestoneTypeUpResponse
      ) => {
        if (responseJSON.success) {
          workOrderMilestoneTypes = responseJSON.workOrderMilestoneTypes
          renderWorkOrderMilestoneTypes()
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Error Moving Work Order Milestone Type'
          })
        }
      }
    )
  }

  function renderWorkOrderMilestoneTypes(): void {
    ;(
      document.querySelector('#tag--workOrderMilestoneTypes') as HTMLElement
    ).textContent = workOrderMilestoneTypes.length.toString()

    if (workOrderMilestoneTypes.length === 0) {
      containerElement.innerHTML = /* html */ `
        <tr>
          <td colspan="2">
            <div class="message is-warning">
              <p class="message-body">There are no active work order milestone types.</p>
            </div>
          </td>
        </tr>
      `

      return
    }

    containerElement.replaceChildren()

    for (const workOrderMilestoneType of workOrderMilestoneTypes) {
      const tableRowElement = document.createElement('tr')
      const formId = `form--workOrderMilestoneType-${workOrderMilestoneType.workOrderMilestoneTypeId.toString()}`

      tableRowElement.dataset.workOrderMilestoneTypeId =
        workOrderMilestoneType.workOrderMilestoneTypeId.toString()

      tableRowElement.innerHTML = /* html */ `
        <td>
          <form id="${cityssm.escapeHTML(formId)}">
            <input name="workOrderMilestoneTypeId" type="hidden"
              value="${cityssm.escapeHTML(workOrderMilestoneType.workOrderMilestoneTypeId.toString())}" />
            <input
              class="input"
              name="workOrderMilestoneType"
              type="text"
              value="${cityssm.escapeHTML(workOrderMilestoneType.workOrderMilestoneType)}"
              maxlength="100"
              aria-label="Work Order Milestone Type"
              required
            />
          </form>
        </td>
        <td class="is-nowrap">
          <div class="field is-grouped">
            <div class="control">
              <button
                class="button is-success"
                type="submit"
                aria-label="Save"
                form="${cityssm.escapeHTML(formId)}"
              >
                <span class="icon"><i class="fa-solid fa-save"></i></span>
              </button>
            </div>
            <div class="control">
              ${sunrise.getMoveUpDownButtonFieldHtml(
                'button--moveWorkOrderMilestoneTypeUp',
                'button--moveWorkOrderMilestoneTypeDown',
                false
              )}
            </div>
            <div class="control">
              <button
                class="button is-danger is-light button--deleteWorkOrderMilestoneType"
                type="button"
                title="Delete Milestone Type"
              >
                <span class="icon"><i class="fa-solid fa-trash"></i></span>
              </button>
            </div>
          </div>
        </td>
      `

      tableRowElement
        .querySelector('form')
        ?.addEventListener('submit', updateWorkOrderMilestoneType)

      tableRowElement
        .querySelector<HTMLButtonElement>(
          '.button--moveWorkOrderMilestoneTypeUp'
        )
        ?.addEventListener('click', moveWorkOrderMilestoneType)

      tableRowElement
        .querySelector<HTMLButtonElement>(
          '.button--moveWorkOrderMilestoneTypeDown'
        )
        ?.addEventListener('click', moveWorkOrderMilestoneType)

      tableRowElement
        .querySelector('.button--deleteWorkOrderMilestoneType')
        ?.addEventListener('click', deleteWorkOrderMilestoneType)

      containerElement.append(tableRowElement)
    }
  }

  document
    .querySelector<HTMLFormElement>('#form--addWorkOrderMilestoneType')
    ?.addEventListener('submit', (submitEvent: SubmitEvent) => {
      submitEvent.preventDefault()

      const formElement = submitEvent.currentTarget as HTMLFormElement

      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doAddWorkOrderMilestoneType`,
        formElement,
        (responseJSON: DoAddWorkOrderMilestoneTypeResponse) => {
          workOrderMilestoneTypes = responseJSON.workOrderMilestoneTypes
          renderWorkOrderMilestoneTypes()
          formElement.reset()
          formElement.querySelector('input')?.focus()
        }
      )
    })

  renderWorkOrderMilestoneTypes()
}
