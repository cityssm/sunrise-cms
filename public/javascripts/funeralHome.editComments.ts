import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddFuneralHomeCommentResponse } from '../../handlers/funeralHomesPost/doAddFuneralHomeComment.js'
import type { DoDeleteFuneralHomeCommentResponse } from '../../handlers/funeralHomesPost/doDeleteFuneralHomeComment.js'
import type { DoUpdateFuneralHomeCommentResponse } from '../../handlers/funeralHomesPost/doUpdateFuneralHomeComment.js'
import type {
  CommentType,
  FuneralHomeComment
} from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal
// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS
declare const exports: { sunrise: Sunrise }

{
  const { sunrise } = exports
  const containerElement = document.querySelector<HTMLElement>(
    '#container--funeralHomeComments'
  )

  if (containerElement !== null) {
    const funeralHomeId = containerElement.dataset.funeralHomeId ?? ''
    const canUpdateComments =
      containerElement.dataset.canUpdateComments === '1'
    const commentTypes = JSON.parse(
      containerElement.dataset.commentTypes ?? '[]'
    ) as CommentType[]
    const commentsContainerElement = containerElement

    let comments = JSON.parse(
      containerElement.dataset.funeralHomeComments ?? '[]'
    ) as FuneralHomeComment[]

    function populateCommentTypes(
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

    function openEdit(clickEvent: Event): void {
      const commentId = Math.trunc(
        Number(
          (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
            .funeralHomeCommentId ?? ''
        )
      )
      const comment = comments.find(
        (currentComment) =>
          currentComment.funeralHomeCommentId === commentId
      ) as FuneralHomeComment

      let formElement: HTMLFormElement
      let closeModal: () => void

      cityssm.openHtmlModal('funeralHome-editComment', {
        onshow(modalElement) {
          sunrise.populateAliases(modalElement)
          ;(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--funeralHomeId'
            ) as HTMLInputElement
          ).value = funeralHomeId
          ;(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--funeralHomeCommentId'
            ) as HTMLInputElement
          ).value = commentId.toString()
          ;(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--comment'
            ) as HTMLTextAreaElement
          ).value = comment.comment ?? ''

          const dateElement = modalElement.querySelector(
            '#funeralHomeCommentEdit--commentDateString'
          ) as HTMLInputElement
          dateElement.value = comment.commentDateString ?? ''
          dateElement.max = cityssm.dateToString(new Date())
          ;(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--commentTimeString'
            ) as HTMLInputElement
          ).value = comment.commentTimeString ?? ''

          populateCommentTypes(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--commentTypeId'
            ) as HTMLSelectElement,
            comment.commentTypeId
          )
        },
        onshown(modalElement, closeModalFunction) {
          bulmaJS.toggleHtmlClipped()
          formElement = modalElement.querySelector('form') as HTMLFormElement
          closeModal = closeModalFunction
          formElement.addEventListener('submit', (submitEvent) => {
            submitEvent.preventDefault()
            cityssm.postJSON(
              `${sunrise.urlPrefix}/funeral-homes/doUpdateFuneralHomeComment`,
              formElement,
              (responseJSON: DoUpdateFuneralHomeCommentResponse) => {
                if (responseJSON.success) {
                  comments = responseJSON.funeralHomeComments
                  closeModal()
                  render()
                }
              }
            )
          })
          ;(
            modalElement.querySelector(
              '#funeralHomeCommentEdit--comment'
            ) as HTMLTextAreaElement
          ).focus()
        },
        onremoved() {
          bulmaJS.toggleHtmlClipped()
        }
      })
    }

    function removeComment(clickEvent: Event): void {
      const commentId = Math.trunc(
        Number(
          (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
            .funeralHomeCommentId ?? ''
        )
      )

      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Remove Comment?',
        message: 'Are you sure you want to remove this comment?',
        okButton: {
          callbackFunction() {
            cityssm.postJSON(
              `${sunrise.urlPrefix}/funeral-homes/doDeleteFuneralHomeComment`,
              { funeralHomeCommentId: commentId, funeralHomeId },
              (responseJSON: DoDeleteFuneralHomeCommentResponse) => {
                if (responseJSON.success) {
                  comments = responseJSON.funeralHomeComments
                  render()
                }
              }
            )
          },
          text: 'Yes, Remove Comment'
        }
      })
    }

    function render(): void {
      if (comments.length === 0) {
        commentsContainerElement.innerHTML = /* html */ `
          <div class="message is-info">
            <p class="message-body">There are no comments to display.</p>
          </div>`
        return
      }

      const tableElement = document.createElement('table')
      tableElement.className = 'table is-fullwidth is-striped is-hoverable'
      tableElement.innerHTML = /* html */ `
        <thead><tr>
          <th>Author</th><th>Comment Date</th><th>Comment</th>
          ${
            canUpdateComments
              ? '<th class="is-hidden-print"><span class="is-sr-only">Options</span></th>'
              : ''
          }
        </tr></thead><tbody></tbody>`

      for (const comment of comments) {
        const rowElement = document.createElement('tr')
        rowElement.dataset.funeralHomeCommentId =
          comment.funeralHomeCommentId?.toString()
        rowElement.innerHTML = /* html */ `
          <td>${cityssm.escapeHTML(comment.recordCreate_username ?? '')}</td>
          <td>${cityssm.escapeHTML(comment.commentDateString ?? '')}
            ${cityssm.escapeHTML(
              comment.commentTime === 0
                ? ''
                : ` ${comment.commentTimePeriodString ?? ''}`
            )}</td>
          <td>
            ${
              comment.commentType === undefined ||
              comment.commentType === null ||
              comment.commentType === '' ||
              comment.commentType === 'null'
                ? ''
                : `<span class="tag is-info is-light mb-1">${cityssm.escapeHTML(
                    comment.commentType
                  )}</span><br />`
            }
            ${cityssm.escapeHTML(comment.comment ?? '')}
          </td>
          ${
            canUpdateComments
              ? `<td class="is-hidden-print">
                  <div class="buttons are-small is-justify-content-end">
                    <button class="button is-info is-light button--edit" type="button">
                      <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
                      <span>Edit</span>
                    </button>
                    <button class="button is-light is-danger button--delete"
                      type="button" title="Delete Comment">
                      <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                    </button>
                  </div>
                </td>`
              : ''
          }`

        rowElement
          .querySelector('.button--edit')
          ?.addEventListener('click', openEdit)
        rowElement
          .querySelector('.button--delete')
          ?.addEventListener('click', removeComment)
        tableElement.querySelector('tbody')?.append(rowElement)
      }

      commentsContainerElement.replaceChildren(tableElement)
    }

    document
      .querySelector('#funeralHomeComments--add')
      ?.addEventListener('click', () => {
        cityssm.openHtmlModal('funeralHome-addComment', {
          onshow(modalElement) {
            ;(
              modalElement.querySelector(
                '#funeralHomeCommentAdd--funeralHomeId'
              ) as HTMLInputElement
            ).value = funeralHomeId
            populateCommentTypes(
              modalElement.querySelector(
                '#funeralHomeCommentAdd--commentTypeId'
              ) as HTMLSelectElement
            )

            modalElement.querySelector('form')?.addEventListener(
              'submit',
              (submitEvent) => {
                submitEvent.preventDefault()
                cityssm.postJSON(
                  `${sunrise.urlPrefix}/funeral-homes/doAddFuneralHomeComment`,
                  submitEvent.currentTarget as HTMLFormElement,
                  (responseJSON: DoAddFuneralHomeCommentResponse) => {
                    if (responseJSON.success) {
                      comments = responseJSON.funeralHomeComments
                      render()
                      modalElement.querySelector<HTMLElement>(
                        '.is-close-modal-button'
                      )?.click()
                    }
                  }
                )
              }
            )
          },
          onshown(modalElement) {
            bulmaJS.toggleHtmlClipped()
            ;(
              modalElement.querySelector(
                '#funeralHomeCommentAdd--comment'
              ) as HTMLTextAreaElement
            ).focus()
          },
          onremoved() {
            bulmaJS.toggleHtmlClipped()
          }
        })
      })

    render()
  }
}
