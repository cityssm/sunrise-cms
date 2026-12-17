import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoAddBurialSiteCommentResponse } from '../../handlers/burialSitesPost/doAddBurialSiteComment.js'
import type { DoCreateBurialSiteResponse } from '../../handlers/burialSitesPost/doCreateBurialSite.js'
import type { DoDeleteBurialSiteResponse } from '../../handlers/burialSitesPost/doDeleteBurialSite.js'
import type { DoDeleteBurialSiteCommentResponse } from '../../handlers/burialSitesPost/doDeleteBurialSiteComment.js'
import type { DoGetBurialSiteTypeFieldsResponse } from '../../handlers/burialSitesPost/doGetBurialSiteTypeFields.js'
import type { DoUpdateBurialSiteResponse } from '../../handlers/burialSitesPost/doUpdateBurialSite.js'
import type { DoUpdateBurialSiteCommentResponse } from '../../handlers/burialSitesPost/doUpdateBurialSiteComment.js'
import type {
  BurialSiteComment,
  CommentType
} from '../../types/record.types.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const exports: {
  sunrise: Sunrise

  bodyCapacityMaxDefault: string
  crematedCapacityMaxDefault: string
}

{
  const { sunrise } = exports

  const burialSiteId = (
    document.querySelector('#burialSite--burialSiteId') as HTMLInputElement
  ).value

  const isCreate = burialSiteId === ''

  // Main form

  let shouldRefreshOnSave = isCreate

  function setUnsavedChanges(): void {
    sunrise.setUnsavedChanges()
    document
      .querySelector("button[type='submit'][form='form--burialSite']")
      ?.classList.remove('is-light')
  }

  function clearUnsavedChanges(): void {
    sunrise.clearUnsavedChanges()
    document
      .querySelector("button[type='submit'][form='form--burialSite']")
      ?.classList.add('is-light')
  }

  const formElement = document.querySelector(
    '#form--burialSite'
  ) as HTMLFormElement

  function updateBurialSite(formEvent: SubmitEvent): void {
    formEvent.preventDefault()

    cityssm.postJSON(
      `${sunrise.urlPrefix}/burial-sites/${isCreate ? 'doCreateBurialSite' : 'doUpdateBurialSite'}`,
      formElement,
      (
        responseJSON: DoCreateBurialSiteResponse | DoUpdateBurialSiteResponse
      ) => {
        if (responseJSON.success) {
          clearUnsavedChanges()

          if (isCreate || shouldRefreshOnSave) {
            globalThis.location.assign(
              sunrise.getBurialSiteUrl(responseJSON.burialSiteId, true, true)
            )
          } else {
            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Burial Site Updated Successfully'
            })
          }
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: 'Error Updating Burial Site',

            message: responseJSON.errorMessage
          })
        }
      }
    )
  }

  formElement.addEventListener('submit', updateBurialSite)

  const formInputElements = formElement.querySelectorAll('input, select')

  for (const formInputElement of formInputElements) {
    formInputElement.addEventListener('change', setUnsavedChanges)
  }

  sunrise.initializeUnlockFieldButtons(formElement)

  document
    .querySelector('#button--deleteBurialSite')
    ?.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()

      function doDelete(): void {
        cityssm.postJSON(
          `${sunrise.urlPrefix}/burial-sites/doDeleteBurialSite`,
          {
            burialSiteId
          },
          (responseJSON: DoDeleteBurialSiteResponse) => {
            if (responseJSON.success) {
              clearUnsavedChanges()
              globalThis.location.assign(sunrise.getBurialSiteUrl())
            } else {
              bulmaJS.alert({
                contextualColorName: 'danger',
                title: 'Error Deleting Burial Site',

                message: responseJSON.errorMessage
              })
            }
          }
        )
      }

      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Delete Burial Site',

        message: 'Are you sure you want to delete this burial site?',

        okButton: {
          callbackFunction: doDelete,
          text: 'Yes, Delete Burial Site'
        }
      })
    })

  // Cemetery

  const cemeteryKeySpanElement = document.querySelector(
    '#burialSite--cemeteryKey'
  )

  if (cemeteryKeySpanElement !== null) {
    document
      .querySelector('#burialSite--cemeteryId')
      ?.addEventListener('change', (changeEvent) => {
        const cemeterySelectElement =
          changeEvent.currentTarget as HTMLSelectElement

        const cemeteryKey =
          cemeterySelectElement.selectedOptions[0].dataset.cemeteryKey ?? ''

        cemeteryKeySpanElement.innerHTML = cityssm.escapeHTML(cemeteryKey)
      })
  }

  // Burial Site Type

  const burialSiteTypeIdElement = document.querySelector(
    '#burialSite--burialSiteTypeId'
  ) as HTMLSelectElement

  function updateCapacities(): void {
    const { bodyCapacityMax } =
      burialSiteTypeIdElement.selectedOptions[0].dataset

    const bodyCapacityElement = document.querySelector(
      '#burialSite--bodyCapacity'
    ) as HTMLInputElement

    bodyCapacityElement.max =
      bodyCapacityMax === ''
        ? exports.bodyCapacityMaxDefault
        : (bodyCapacityMax ?? '')

    bodyCapacityElement.placeholder =
      bodyCapacityMax === ''
        ? exports.bodyCapacityMaxDefault
        : (bodyCapacityMax ?? '')

    const { crematedCapacityMax } =
      burialSiteTypeIdElement.selectedOptions[0].dataset

    const crematedCapacityElement = document.querySelector(
      '#burialSite--crematedCapacity'
    ) as HTMLInputElement

    crematedCapacityElement.max =
      crematedCapacityMax === ''
        ? exports.crematedCapacityMaxDefault
        : (crematedCapacityMax ?? '')

    crematedCapacityElement.placeholder =
      crematedCapacityMax === ''
        ? exports.crematedCapacityMaxDefault
        : (crematedCapacityMax ?? '')
  }

  if (isCreate) {
    const burialSiteFieldsContainerElement = document.querySelector(
      '#container--burialSiteFields'
    ) as HTMLElement

    burialSiteTypeIdElement.addEventListener('change', () => {
      if (burialSiteTypeIdElement.value === '') {
        burialSiteFieldsContainerElement.innerHTML = /* html */ `
          <div class="message is-info">
            <p class="message-body">Select the burial site type to load the available fields.</p>
          </div>
        `

        return
      }

      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doGetBurialSiteTypeFields`,
        {
          burialSiteTypeId: burialSiteTypeIdElement.value
        },
        (responseJSON: DoGetBurialSiteTypeFieldsResponse) => {
          if (responseJSON.burialSiteTypeFields.length === 0) {
            burialSiteFieldsContainerElement.innerHTML = /* html */ `
              <div class="message is-info">
                <p class="message-body">
                  There are no additional fields for this burial site type.
                </p>
              </div>
            `

            return
          }

          burialSiteFieldsContainerElement.replaceChildren()

          let burialSiteTypeFieldIds = ''

          for (const burialSiteTypeField of responseJSON.burialSiteTypeFields) {
            burialSiteTypeFieldIds += `,${burialSiteTypeField.burialSiteTypeFieldId.toString()}`

            const fieldName = `fieldValue_${burialSiteTypeField.burialSiteTypeFieldId.toString()}`

            const fieldId = `burialSite--${fieldName}`

            const fieldElement = document.createElement('div')
            fieldElement.className = 'field'

            fieldElement.innerHTML = /* html */ `
              <label class="label" for="${cityssm.escapeHTML(fieldId)}"></label>
              <div class="control"></div>
            `
            ;(
              fieldElement.querySelector('label') as HTMLLabelElement
            ).textContent = burialSiteTypeField.burialSiteTypeField ?? ''

            if ((burialSiteTypeField.fieldValues ?? '') === '') {
              const inputElement = document.createElement('input')

              inputElement.className = 'input'

              inputElement.id = fieldId

              inputElement.name = fieldName

              inputElement.type = 'text'

              inputElement.required = burialSiteTypeField.isRequired as boolean
              inputElement.minLength = burialSiteTypeField.minLength as number
              inputElement.maxLength = burialSiteTypeField.maxLength as number

              if ((burialSiteTypeField.pattern ?? '') !== '') {
                inputElement.pattern = burialSiteTypeField.pattern ?? ''
              }

              fieldElement.querySelector('.control')?.append(inputElement)
            } else {
              ;(
                fieldElement.querySelector('.control') as HTMLElement
              ).innerHTML = /* html */ `
                <div class="select is-fullwidth">
                  <select id="${cityssm.escapeHTML(fieldId)}" name="${cityssm.escapeHTML(fieldName)}">
                    <option value="">(Not Set)</option>
                  </select>
                </div>
              `

              const selectElement = fieldElement.querySelector(
                'select'
              ) as HTMLSelectElement

              selectElement.required = burialSiteTypeField.isRequired as boolean

              const optionValues = (
                burialSiteTypeField.fieldValues as string
              ).split('\n')

              for (const optionValue of optionValues) {
                const optionElement = document.createElement('option')
                optionElement.value = optionValue
                optionElement.textContent = optionValue
                selectElement.append(optionElement)
              }
            }

            burialSiteFieldsContainerElement.append(fieldElement)
          }

          burialSiteFieldsContainerElement.insertAdjacentHTML(
            'beforeend',
            /* html */ `
              <input
                name="burialSiteTypeFieldIds"
                type="hidden"
                value="${cityssm.escapeHTML(burialSiteTypeFieldIds.slice(1))}"
              />
            `
          )
        }
      )
    })
  } else {
    const originalBurialSiteTypeId = burialSiteTypeIdElement.value

    burialSiteTypeIdElement.addEventListener('change', () => {
      if (burialSiteTypeIdElement.value !== originalBurialSiteTypeId) {
        bulmaJS.confirm({
          contextualColorName: 'warning',
          title: 'Confirm Change',

          message: `Are you sure you want to change the burial site type?\n
            This change affects the additional fields associated with this record.`,

          okButton: {
            callbackFunction() {
              shouldRefreshOnSave = true
            },
            text: 'Yes, Keep the Change'
          },

          cancelButton: {
            callbackFunction() {
              burialSiteTypeIdElement.value = originalBurialSiteTypeId
              updateCapacities()
            },
            text: 'Revert the Change'
          }
        })
      }
    })
  }

  burialSiteTypeIdElement.addEventListener('change', updateCapacities)

  // Leaflet Map

  document
    .querySelector('#button--selectCoordinate')
    ?.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()

      sunrise.openLeafletCoordinateSelectorModal({
        latitudeElement: document.querySelector(
          '#burialSite--burialSiteLatitude'
        ) as HTMLInputElement,
        longitudeElement: document.querySelector(
          '#burialSite--burialSiteLongitude'
        ) as HTMLInputElement,

        callbackFunction() {
          setUnsavedChanges()
        }
      })
    })

  // Comments

  const commentsContainerElement = document.querySelector<HTMLElement>(
    '#container--burialSiteComments'
  )

  const commentTypes = JSON.parse(
    commentsContainerElement?.dataset.commentTypes ?? '[]'
  ) as CommentType[]

  let burialSiteComments = JSON.parse(
    commentsContainerElement?.dataset.burialSiteComments ?? '[]'
  ) as BurialSiteComment[]

  function populateCommentTypeOptions(
    selectElement: HTMLSelectElement,
    selectedCommentTypeId: number | null | undefined = null
  ): void {
    const optionsHtml = [
      '<option value="">(No Type)</option>',
      ...commentTypes.map(
        (commentType) => /* html */ `<option value="${cityssm.escapeHTML(
          commentType.commentTypeId.toString()
        )}">
          ${cityssm.escapeHTML(commentType.commentType)}
        </option>`
      )
    ]

    selectElement.innerHTML = optionsHtml.join('')
    selectElement.value =
      selectedCommentTypeId === null || selectedCommentTypeId === undefined
        ? ''
        : selectedCommentTypeId.toString()
  }

  function openEditBurialSiteComment(clickEvent: Event): void {
    const burialSiteCommentId = Math.trunc(
      Number(
        (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
          .burialSiteCommentId ?? ''
      )
    )

    const burialSiteComment = burialSiteComments.find(
      (currentComment) =>
        currentComment.burialSiteCommentId === burialSiteCommentId
    ) as BurialSiteComment

    let editFormElement: HTMLFormElement
    let editCloseModalFunction: () => void

    function editComment(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doUpdateBurialSiteComment`,
        editFormElement,
        (responseJSON: DoUpdateBurialSiteCommentResponse) => {
          if (responseJSON.success) {
            burialSiteComments = responseJSON.burialSiteComments
            editCloseModalFunction()
            renderBurialSiteComments()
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

    cityssm.openHtmlModal('burialSite-editComment', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)

        modalElement
          .querySelector('#burialSiteCommentEdit--burialSiteId')
          ?.setAttribute('value', burialSiteId)

        modalElement
          .querySelector('#burialSiteCommentEdit--burialSiteCommentId')
          ?.setAttribute('value', burialSiteCommentId.toString())
        ;(
          modalElement.querySelector(
            '#burialSiteCommentEdit--comment'
          ) as HTMLTextAreaElement
        ).value = burialSiteComment.comment ?? ''

        const commentDateStringElement = modalElement.querySelector(
          '#burialSiteCommentEdit--commentDateString'
        ) as HTMLInputElement

        commentDateStringElement.value =
          burialSiteComment.commentDateString ?? ''

        const currentDateString = cityssm.dateToString(new Date())

        commentDateStringElement.max =
          (burialSiteComment.commentDateString ?? '') <= currentDateString
            ? currentDateString
            : (burialSiteComment.commentDateString ?? '')
        ;(
          modalElement.querySelector(
            '#burialSiteCommentEdit--commentTimeString'
          ) as HTMLInputElement
        ).value = burialSiteComment.commentTimeString ?? ''

        populateCommentTypeOptions(
          modalElement.querySelector(
            '#burialSiteCommentEdit--commentTypeId'
          ) as HTMLSelectElement,
          burialSiteComment.commentTypeId
        )
      },
      onshown(modalElement, closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        ;(
          modalElement.querySelector(
            '#burialSiteCommentEdit--comment'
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

  function deleteBurialSiteComment(clickEvent: Event): void {
    const burialSiteCommentId = Math.trunc(
      Number(
        (clickEvent.currentTarget as HTMLElement).closest('tr')?.dataset
          .burialSiteCommentId ?? ''
      )
    )

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doDeleteBurialSiteComment`,
        {
          burialSiteCommentId,
          burialSiteId
        },
        (responseJSON: DoDeleteBurialSiteCommentResponse) => {
          if (responseJSON.success) {
            burialSiteComments = responseJSON.burialSiteComments
            renderBurialSiteComments()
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

  function renderBurialSiteComments(): void {
    if (commentsContainerElement === null) {
      return
    }

    if (burialSiteComments.length === 0) {
      commentsContainerElement.innerHTML = /* html */ `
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

    for (const burialSiteComment of burialSiteComments) {
      const tableRowElement = document.createElement('tr')
      tableRowElement.dataset.burialSiteCommentId =
        burialSiteComment.burialSiteCommentId?.toString()

      tableRowElement.innerHTML = /* html */ `
        <td>
          ${cityssm.escapeHTML(burialSiteComment.recordCreate_username ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(burialSiteComment.commentDateString ?? '')}
          ${cityssm.escapeHTML(
            burialSiteComment.commentTime === 0
              ? ''
              : ` ${burialSiteComment.commentTimePeriodString}`
          )}
        </td>
        <td>
          ${
            burialSiteComment.commentType === undefined ||
            burialSiteComment.commentType === null ||
            burialSiteComment.commentType === '' ||
            burialSiteComment.commentType === 'null'
              ? ''
              : `<span class="tag is-info is-light mb-1">${cityssm.escapeHTML(
                  burialSiteComment.commentType
                )}</span><br />`
          }
          ${cityssm.escapeHTML(burialSiteComment.comment ?? '')}
        </td>
        <td class="is-hidden-print">
          <div class="buttons are-small is-justify-content-end">
            <button class="button is-info is-light button--edit" type="button">
              <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
              <span>Edit</span>
            </button>
            <button
              class="button is-light is-danger button--delete"
              type="button"
              title="Delete Comment"
            >
              <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
            </button>
          </div>
        </td>
      `

      tableRowElement
        .querySelector('.button--edit')
        ?.addEventListener('click', openEditBurialSiteComment)

      tableRowElement
        .querySelector('.button--delete')
        ?.addEventListener('click', deleteBurialSiteComment)

      tableElement.querySelector('tbody')?.append(tableRowElement)
    }

    commentsContainerElement.replaceChildren(tableElement)
  }

  function openAddCommentModal(): void {
    let addCommentCloseModalFunction: () => void

    function doAddComment(formEvent: SubmitEvent): void {
      formEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doAddBurialSiteComment`,
        formEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoAddBurialSiteCommentResponse) => {
          if (!responseJSON.success) {
            return
          }

          burialSiteComments = responseJSON.burialSiteComments
          renderBurialSiteComments()
          addCommentCloseModalFunction()
        }
      )
    }

    cityssm.openHtmlModal('burialSite-addComment', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)

        modalElement
          .querySelector('#burialSiteCommentAdd--burialSiteId')
          ?.setAttribute('value', burialSiteId)

        populateCommentTypeOptions(
          modalElement.querySelector(
            '#burialSiteCommentAdd--commentTypeId'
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
            '#burialSiteCommentAdd--comment'
          ) as HTMLTextAreaElement
        ).focus()
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
        ;(
          document.querySelector(
            '#burialSiteComments--add'
          ) as HTMLButtonElement
        ).focus()
      }
    })
  }

  if (!isCreate) {
    document
      .querySelector('#burialSiteComments--add')
      ?.addEventListener('click', openAddCommentModal)

    renderBurialSiteComments()
  }

  /*
   * Contracts
   */

  document
    .querySelector('#burialSite--contractsToggle')
    ?.addEventListener('click', () => {
      const tableRowElements = document.querySelectorAll(
        '#burialSite--contractsTbody tr[data-is-active="false"]'
      )

      for (const tableRowElement of tableRowElements) {
        tableRowElement.classList.toggle('is-hidden')
      }
    })
}
