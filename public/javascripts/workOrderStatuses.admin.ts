import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddWorkOrderStatusResponse } from '../../handlers/adminPost/doAddWorkOrderStatus.js'
import type { DoDeleteWorkOrderStatusResponse } from '../../handlers/adminPost/doDeleteWorkOrderStatus.js'
import type { DoMoveWorkOrderStatusDownResponse } from '../../handlers/adminPost/doMoveWorkOrderStatusDown.js'
import type { DoMoveWorkOrderStatusUpResponse } from '../../handlers/adminPost/doMoveWorkOrderStatusUp.js'
import type { DoUpdateWorkOrderStatusResponse } from '../../handlers/adminPost/doUpdateWorkOrderStatus.js'
import type { WorkOrderStatus } from '../../types/record.types.js'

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
    '#container--workOrderStatuses'
  ) as HTMLTableSectionElement

  let workOrderStatuses = JSON.parse(
    containerElement.dataset.workOrderStatuses ?? '[]'
  ) as WorkOrderStatus[]

  function getSafeIconClass(iconClassString: string): string {
    const iconClass = iconClassString
      .split(/\s+/)
      .filter((token) => /^fa-[-0-9A-Za-z]+$/.test(token))
      .join(' ')

    return iconClass === '' ? 'fa-circle' : iconClass
  }

  function getSafeColorValue(colorString: string): string {
    const color = colorString.trim().replace(/^#/, '')
    return /^[0-9a-f]{6}$/i.test(color) ? color : '000000'
  }

  function setStatusPreview(
    iconContainerElement: HTMLElement,
    iconClassInput: HTMLInputElement,
    colorInput: HTMLInputElement
  ): void {
    const color = getSafeColorValue(colorInput.value)
    const iconElement = document.createElement('i')
    iconElement.className = `fa-solid ${getSafeIconClass(iconClassInput.value)}`
    iconElement.style.color = `#${color}`
    iconElement.setAttribute('aria-hidden', 'true')

    iconContainerElement.replaceChildren(iconElement)
  }

  function wireStatusPreview(tableRowElement: ParentNode): void {
    const iconClassInput = tableRowElement.querySelector<HTMLInputElement>(
      "input[name='workOrderStatusIconClass']"
    )
    const colorInput = tableRowElement.querySelector<HTMLInputElement>(
      "input[name='workOrderStatusColor']"
    )
    const iconContainerElement = tableRowElement.querySelector<HTMLElement>(
      '.iconPreview--workOrderStatus'
    )

    if (
      iconClassInput === null ||
      colorInput === null ||
      iconContainerElement === null
    ) {
      return
    }

    const updatePreview = (): void => {
      setStatusPreview(iconContainerElement, iconClassInput, colorInput)
    }

    iconClassInput.addEventListener('input', updatePreview, { passive: true })
    colorInput.addEventListener('input', updatePreview, { passive: true })

    updatePreview()
  }

  function refreshStatusPreview(tableRowElement: ParentNode): void {
    const iconClassInput = tableRowElement.querySelector<HTMLInputElement>(
      "input[name='workOrderStatusIconClass']"
    )
    const colorInput = tableRowElement.querySelector<HTMLInputElement>(
      "input[name='workOrderStatusColor']"
    )
    const iconContainerElement = tableRowElement.querySelector<HTMLElement>(
      '.iconPreview--workOrderStatus'
    )

    if (
      iconClassInput === null ||
      colorInput === null ||
      iconContainerElement === null
    ) {
      return
    }

    setStatusPreview(iconContainerElement, iconClassInput, colorInput)
  }

  function updateWorkOrderStatus(submitEvent: SubmitEvent): void {
    submitEvent.preventDefault()

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/doUpdateWorkOrderStatus`,
      submitEvent.currentTarget as HTMLFormElement,
      (responseJSON: DoUpdateWorkOrderStatusResponse) => {
        if (responseJSON.success) {
          workOrderStatuses = responseJSON.workOrderStatuses

          bulmaJS.alert({
            contextualColorName: 'success',
            message: 'Work Order Status Updated Successfully'
          })
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Error Updating Work Order Status'
          })
        }
      }
    )
  }

  function deleteWorkOrderStatus(clickEvent: Event): void {
    const tableRowElement = (clickEvent.currentTarget as HTMLElement).closest(
      'tr'
    ) as HTMLTableRowElement

    const { workOrderStatusId } = tableRowElement.dataset

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doDeleteWorkOrderStatus`,
        {
          workOrderStatusId
        },
        (responseJSON: DoDeleteWorkOrderStatusResponse) => {
          if (responseJSON.success) {
            workOrderStatuses = responseJSON.workOrderStatuses

            if (workOrderStatuses.length === 0) {
              renderWorkOrderStatuses()
            } else {
              tableRowElement.remove()
              ;(
                document.querySelector('#tag--workOrderStatuses') as HTMLElement
              ).textContent = workOrderStatuses.length.toString()
            }

            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Work Order Status Deleted Successfully'
            })
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              message: 'Error Deleting Work Order Status'
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Work Order Status',

      message: `Are you sure you want to delete this work order status?<br />
          Note that no work orders will be removed.`,
      messageIsHtml: true,

      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Delete Work Order Status'
      }
    })
  }

  function moveWorkOrderStatus(clickEvent: MouseEvent): void {
    const buttonElement = clickEvent.currentTarget as HTMLButtonElement

    const tableRowElement = buttonElement.closest('tr') as HTMLTableRowElement

    const { workOrderStatusId } = tableRowElement.dataset

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/${
        buttonElement.dataset.direction === 'up'
          ? 'doMoveWorkOrderStatusUp'
          : 'doMoveWorkOrderStatusDown'
      }`,
      {
        workOrderStatusId,

        moveToEnd: clickEvent.shiftKey ? '1' : '0'
      },
      (
        responseJSON:
          DoMoveWorkOrderStatusDownResponse | DoMoveWorkOrderStatusUpResponse
      ) => {
        if (responseJSON.success) {
          workOrderStatuses = responseJSON.workOrderStatuses
          renderWorkOrderStatuses()
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Error Moving Work Order Status'
          })
        }
      }
    )
  }

  function renderWorkOrderStatuses(): void {
    ;(
      document.querySelector('#tag--workOrderStatuses') as HTMLElement
    ).textContent = workOrderStatuses.length.toString()

    if (workOrderStatuses.length === 0) {
      containerElement.innerHTML = /* html */ `
        <tr>
          <td colspan="5">
            <div class="message is-warning">
              <p class="message-body">There are no active work order statuses.</p>
            </div>
          </td>
        </tr>
      `

      return
    }

    containerElement.replaceChildren()

    for (const workOrderStatus of workOrderStatuses) {
      const tableRowElement = document.createElement('tr')
      const formId = `form--workOrderStatus-${workOrderStatus.workOrderStatusId.toString()}`

      tableRowElement.dataset.workOrderStatusId =
        workOrderStatus.workOrderStatusId.toString()

      tableRowElement.innerHTML = /* html */ `
        <td>
          <form id="${cityssm.escapeHTML(formId)}">
            <input
              name="workOrderStatusId"
              type="hidden"
              value="${cityssm.escapeHTML(workOrderStatus.workOrderStatusId.toString())}"
            />
            <input
              class="input"
              name="workOrderStatus"
              type="text"
              value="${cityssm.escapeHTML(workOrderStatus.workOrderStatus)}"
              maxlength="100"
              aria-label="Work Order Status"
              required
            />
          </form>
        </td>
        <td>
          <input
            class="input"
            name="workOrderStatusIconClass"
            type="text"
            value="${cityssm.escapeHTML(workOrderStatus.workOrderStatusIconClass)}"
            maxlength="100"
            placeholder="fa-circle"
            aria-label="Work Order Status Icon Class"
            required
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td>
          <input
            class="input"
            name="workOrderStatusColor"
            type="color"
            value="#${cityssm.escapeHTML(getSafeColorValue(workOrderStatus.workOrderStatusColor))}"
            aria-label="Work Order Status Color"
            required
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <span class="icon iconPreview--workOrderStatus">
            <i class="fa-solid fa-circle" aria-hidden="true"></i>
          </span>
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
                'button--moveWorkOrderStatusUp',
                'button--moveWorkOrderStatusDown',
                false
              )}
            </div>
            <div class="control">
              <button class="button is-danger is-light button--deleteWorkOrderStatus"
                type="button" title="Delete Work Order Status">
                <span class="icon"><i class="fa-solid fa-trash"></i></span>
              </button>
            </div>
          </div>
        </td>
      `

      tableRowElement
        .querySelector('form')
        ?.addEventListener('submit', updateWorkOrderStatus)

      tableRowElement
        .querySelector<HTMLButtonElement>('.button--moveWorkOrderStatusUp')
        ?.addEventListener('click', moveWorkOrderStatus)

      tableRowElement
        .querySelector<HTMLButtonElement>('.button--moveWorkOrderStatusDown')
        ?.addEventListener('click', moveWorkOrderStatus)

      tableRowElement
        .querySelector('.button--deleteWorkOrderStatus')
        ?.addEventListener('click', deleteWorkOrderStatus)

      wireStatusPreview(tableRowElement)

      containerElement.append(tableRowElement)
    }
  }

  const addWorkOrderStatusFormElement = document.querySelector(
    '#form--addWorkOrderStatus'
  ) as HTMLFormElement

  addWorkOrderStatusFormElement.addEventListener('submit', (submitEvent) => {
    submitEvent.preventDefault()

    const formElement = submitEvent.currentTarget as HTMLFormElement

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/doAddWorkOrderStatus`,
      formElement,
      (responseJSON: DoAddWorkOrderStatusResponse) => {
        workOrderStatuses = responseJSON.workOrderStatuses

        renderWorkOrderStatuses()

        formElement.reset()
        formElement.querySelector('input')?.focus()
        refreshStatusPreview(formElement.closest('tr') as HTMLTableRowElement)
      }
    )
  })

  wireStatusPreview(
    addWorkOrderStatusFormElement.closest('tr') as HTMLTableRowElement
  )

  renderWorkOrderStatuses()
}
