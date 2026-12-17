import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddWorkOrderCommentResponse } from '../../handlers/workOrdersPost/doAddWorkOrderComment.js'
import type { DoDeleteWorkOrderCommentResponse } from '../../handlers/workOrdersPost/doDeleteWorkOrderComment.js'
import type { DoUpdateWorkOrderCommentResponse } from '../../handlers/workOrdersPost/doUpdateWorkOrderComment.js'
import type {
  CommentType,
  WorkOrderComment
} from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports

  const workOrderId = (
    document.querySelector('#workOrderEdit--workOrderId') as HTMLInputElement
  ).value

  const containerElement = document.querySelector(
    '#container--workOrderComments'
  ) as HTMLElement

  const commentTypes = JSON.parse(
    containerElement.dataset.commentTypes ?? '[]'
  ) as CommentType[]

  let workOrderComments = JSON.parse(
    containerElement.dataset.workOrderComments ?? '[]'
  ) as WorkOrderComment[]

  function populateCommentTypeOptions(
    selectElement: HTMLSelectElement,
    selectedCommentTypeId: number | null | undefined = null
  ): void {
    selectElement.innerHTML = [
      '<option value="">(No Type)</option>',
      ...commentTypes.map(
        (commentType) => /* html */ `<option value="${cityssm.escapeHTML(
          commentType.commentTypeId.toString()
        )}">
          ${cityssm.escapeHTML(commentType.commentType)}
        </option>`
      )
    ].join('')

    selectElement.value =
      selectedCommentTypeId === null || selectedCommentTypeId === undefined
        ? ''
        : selectedCommentTypeId.toString()
  }

  function openEditWorkOrderComment(clickEvent: Event): void {
    const workOrderCommentId = Math.trunc(
      Number(
        (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
          .workOrderCommentId ?? ''
      )
    )

    const workOrderComment = workOrderComments.find(
      (currentComment) =>
        currentComment.workOrderCommentId === workOrderCommentId
    ) as WorkOrderComment

    let editFormElement: HTMLFormElement
    let editCloseModalFunction: () => void

    function editComment(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doUpdateWorkOrderComment`,
        editFormElement,
        (responseJSON: DoUpdateWorkOrderCommentResponse) => {
          if (responseJSON.success) {
            workOrderComments = responseJSON.workOrderComments
            editCloseModalFunction()
            renderWorkOrderComments()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Updating Comment',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('workOrder-editComment', {
      onshow(modalElement) {
        ;(
          modalElement.querySelector(
            '#workOrderCommentEdit--workOrderId'
          ) as HTMLInputElement
        ).value = workOrderId
        ;(
          modalElement.querySelector(
            '#workOrderCommentEdit--workOrderCommentId'
          ) as HTMLInputElement
        ).value = workOrderCommentId.toString()
        ;(
          modalElement.querySelector(
            '#workOrderCommentEdit--comment'
          ) as HTMLInputElement
        ).value = workOrderComment.comment ?? ''

        const workOrderCommentDateStringElement = modalElement.querySelector(
          '#workOrderCommentEdit--commentDateString'
        ) as HTMLInputElement

        workOrderCommentDateStringElement.value =
          workOrderComment.commentDateString ?? ''

        const currentDateString = cityssm.dateToString(new Date())

        workOrderCommentDateStringElement.max =
          (workOrderComment.commentDateString ?? '') <= currentDateString
            ? currentDateString
            : (workOrderComment.commentDateString ?? '')
        ;(
          modalElement.querySelector(
            '#workOrderCommentEdit--commentTimeString'
          ) as HTMLInputElement
        ).value = workOrderComment.commentTimeString ?? ''

        populateCommentTypeOptions(
          modalElement.querySelector(
            '#workOrderCommentEdit--commentTypeId'
          ) as HTMLSelectElement,
          workOrderComment.commentTypeId
        )
      },
      onshown(modalElement, closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        ;(
          modalElement.querySelector(
            '#workOrderCommentEdit--comment'
          ) as HTMLTextAreaElement
        ).focus()

        editFormElement = modalElement.querySelector('form') as HTMLFormElement
        editFormElement.addEventListener('submit', editComment)

        editCloseModalFunction = closeModalFunction
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function deleteWorkOrderComment(clickEvent: Event): void {
    const workOrderCommentId = Math.trunc(
      Number(
        (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
          .workOrderCommentId ?? ''
      )
    )

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderComment`,
        {
          workOrderCommentId,
          workOrderId
        },
        (responseJSON: DoDeleteWorkOrderCommentResponse) => {
          if (responseJSON.success) {
            workOrderComments = responseJSON.workOrderComments
            renderWorkOrderComments()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Removing Comment',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Remove Comment?',

      message: 'Are you sure you want to remove this comment?',
      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Remove Comment'
      }
    })
  }

  function renderWorkOrderComments(): void {
    if (workOrderComments.length === 0) {
      containerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">There are no comments to display.</p>
        </div>
      `
      return
    }

    const tableElement = document.createElement('table')
    tableElement.className = 'table is-fullwidth is-striped is-hoverable'
    tableElement.innerHTML = /* html */ `
      <thead>
        <tr>
          <th>Author</th>
          <th>Comment Date</th>
          <th>Comment</th>
          <th class="is-hidden-print"><span class="is-sr-only">Options</span></th>
        </tr>
      </thead>
      <tbody></tbody>
    `

    for (const workOrderComment of workOrderComments) {
      const tableRowElement = document.createElement('tr')

      tableRowElement.dataset.workOrderCommentId =
        workOrderComment.workOrderCommentId?.toString()

      tableRowElement.innerHTML = /* html */ `
        <td>
          ${cityssm.escapeHTML(workOrderComment.recordCreate_username ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(workOrderComment.commentDateString ?? '')}
          ${cityssm.escapeHTML(
            workOrderComment.commentTime === 0
              ? ''
              : ` ${workOrderComment.commentTimePeriodString ?? ''}`
          )}
        </td>
        <td>
          ${
            workOrderComment.commentType === undefined ||
            workOrderComment.commentType === null ||
            workOrderComment.commentType === '' ||
            workOrderComment.commentType === 'null'
              ? ''
              : `<span class="tag is-info is-light mb-1">${cityssm.escapeHTML(
                  workOrderComment.commentType
                )}</span><br />`
          }
          ${cityssm.escapeHTML(workOrderComment.comment ?? '')}
        </td>
        <td class="is-hidden-print">
          <div class="buttons are-small is-justify-content-end">
            <button class="button is-info is-light button--edit" type="button">
              <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
              <span>Edit</span>
            </button>
            <button class="button is-light is-danger button--delete" type="button" title="Delete Comment">
              <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
            </button>
          </div>
        </td>
      `

      tableRowElement
        .querySelector('.button--edit')
        ?.addEventListener('click', openEditWorkOrderComment)

      tableRowElement
        .querySelector('.button--delete')
        ?.addEventListener('click', deleteWorkOrderComment)

      tableElement.querySelector('tbody')?.append(tableRowElement)
    }

    containerElement.replaceChildren(tableElement)
  }

  function openAddCommentModal(): void {
    let addCommentCloseModalFunction: () => void

    function doAddComment(formEvent: SubmitEvent): void {
      formEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doAddWorkOrderComment`,
        formEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoAddWorkOrderCommentResponse) => {
          if (!responseJSON.success) {
            return
          }

          workOrderComments = responseJSON.workOrderComments
          renderWorkOrderComments()
          addCommentCloseModalFunction()
        }
      )
    }

    cityssm.openHtmlModal('workOrder-addComment', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
        ;(
          modalElement.querySelector(
            '#workOrderCommentAdd--workOrderId'
          ) as HTMLInputElement
        ).value = workOrderId

        populateCommentTypeOptions(
          modalElement.querySelector(
            '#workOrderCommentAdd--commentTypeId'
          ) as HTMLSelectElement
        )

        modalElement
          .querySelector('form')
          ?.addEventListener('submit', doAddComment)
      },
      onshown(modalElement, closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        addCommentCloseModalFunction = closeModalFunction
        ;(
          modalElement.querySelector(
            '#workOrderCommentAdd--comment'
          ) as HTMLTextAreaElement
        ).focus()
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
        ;(
          document.querySelector('#workOrderComments--add') as HTMLButtonElement
        ).focus()
      }
    })
  }

  document
    .querySelector('#workOrderComments--add')
    ?.addEventListener('click', openAddCommentModal)

  renderWorkOrderComments()
}
