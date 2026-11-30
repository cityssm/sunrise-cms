import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoCreateBurialSiteResponse } from '../../handlers/burialSitesPost/doCreateBurialSite.js'
import type { DoSearchBurialSitesResponse } from '../../handlers/burialSitesPost/doSearchBurialSites.js'
import type { DoCopyContractResponse } from '../../handlers/contractsPost/doCopyContract.js'
import type { DoCreateContractResponse } from '../../handlers/contractsPost/doCreateContract.js'
import type { DoDeleteContractResponse } from '../../handlers/contractsPost/doDeleteContract.js'
import type { DoGetBurialSiteDirectionsOfArrivalResponse } from '../../handlers/contractsPost/doGetBurialSiteDirectionsOfArrival.js'
import type { DoGetContractTypeFieldsResponse } from '../../handlers/contractsPost/doGetContractTypeFields.js'
import type { DoUpdateContractResponse } from '../../handlers/contractsPost/doUpdateContract.js'
import type {
  BurialSiteStatus,
  BurialSiteType,
  Cemetery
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

  const contractId = (
    document.querySelector('#contract--contractId') as HTMLInputElement
  ).value
  const isCreate = contractId === ''

  /*
   * Main form
   */

  let shouldRefreshOnSave = isCreate

  function setUnsavedChanges(): void {
    sunrise.setUnsavedChanges()
    document
      .querySelector("button[type='submit'][form='form--contract']")
      ?.classList.remove('is-light')
  }

  function clearUnsavedChanges(): void {
    sunrise.clearUnsavedChanges()
    document
      .querySelector("button[type='submit'][form='form--contract']")
      ?.classList.add('is-light')
  }

  const formElement = document.querySelector(
    '#form--contract'
  ) as HTMLFormElement

  formElement.addEventListener('submit', (formEvent) => {
    formEvent.preventDefault()

    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/${isCreate ? 'doCreateContract' : 'doUpdateContract'}`,
      formElement,
      (responseJSON: DoCreateContractResponse | DoUpdateContractResponse) => {
        if (!('success' in responseJSON) || responseJSON.success) {
          clearUnsavedChanges()

          if (isCreate || shouldRefreshOnSave) {
            globalThis.location.assign(
              sunrise.getContractUrl(responseJSON.contractId, true, true)
            )
          } else {
            bulmaJS.alert({
              contextualColorName: 'success',
              message: 'Contract Updated Successfully'
            })
          }
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Error Saving Contract'
          })
        }
      }
    )
  })

  const formInputElements = formElement.querySelectorAll('input, select')

  for (const formInputElement of formInputElements) {
    formInputElement.addEventListener('change', setUnsavedChanges)
  }

  async function openSourceOrderFormModal(): Promise<void> {
    const orderFormId = (
      document.querySelector('#contract--sourceOrderFormId') as HTMLInputElement
    ).value

    const response = await fetch(
      `${sunrise.urlPrefix}/contracts/orderForms/${encodeURIComponent(orderFormId)}?modal=true&actions=false`
    )

    if (!response.ok) {
      bulmaJS.alert({
        contextualColorName: 'danger',
        message: 'Error Loading Order Form'
      })

      return
    }

    const html = await response.text()
    const modalDocument = new DOMParser().parseFromString(html, 'text/html')

    const modalElement =
      modalDocument.querySelector<HTMLElement>('#modal--orderForm')

    if (modalElement === null) {
      bulmaJS.alert({
        contextualColorName: 'danger',
        message: 'Error Loading Order Form'
      })

      return
    }

    const closeModal = (): void => {
      modalElement.remove()
      bulmaJS.toggleHtmlClipped()
    }

    modalElement
      .querySelector('.modal-background')
      ?.addEventListener('click', closeModal)
    modalElement.querySelector('.delete')?.addEventListener('click', closeModal)
    modalElement
      .querySelector('#button--closeOrderFormModal')
      ?.addEventListener('click', closeModal)

    document.body.append(modalElement)

    bulmaJS.toggleHtmlClipped()
  }

  document
    .querySelector('#button--viewOrderForm')
    ?.addEventListener('click', () => {
      void openSourceOrderFormModal()
    })

  function doCopy(): void {
    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doCopyContract`,
      {
        contractId
      },
      (responseJSON: DoCopyContractResponse) => {
        clearUnsavedChanges()

        globalThis.location.assign(
          sunrise.getContractUrl(responseJSON.contractId, true)
        )
      }
    )
  }

  document
    .querySelector('#button--copyContract')
    ?.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()

      if (sunrise.hasUnsavedChanges()) {
        bulmaJS.alert({
          contextualColorName: 'warning',
          title: 'Unsaved Changes',

          message: 'Please save all unsaved changes before continuing.'
        })
      } else {
        bulmaJS.confirm({
          contextualColorName: 'info',
          title: 'Copy Contract Record as New',

          message: 'Are you sure you want to copy this record to a new record?',

          okButton: {
            callbackFunction: doCopy,
            text: 'Yes, Copy'
          }
        })
      }
    })

  document
    .querySelector('#button--deleteContract')
    ?.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()

      function doDelete(): void {
        cityssm.postJSON(
          `${sunrise.urlPrefix}/contracts/doDeleteContract`,
          {
            contractId
          },
          (responseJSON: DoDeleteContractResponse) => {
            if (responseJSON.success) {
              clearUnsavedChanges()
              globalThis.location.assign(sunrise.getContractUrl())
            } else {
              bulmaJS.alert({
                contextualColorName: 'danger',
                title: 'Error Deleting Record',

                message: responseJSON.errorMessage
              })
            }
          }
        )
      }

      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Delete Contract Record',

        message: 'Are you sure you want to delete this record?',

        okButton: {
          callbackFunction: doDelete,
          text: 'Yes, Delete'
        }
      })
    })

  // Contract Type

  const contractTypeIdElement = document.querySelector(
    '#contract--contractTypeId'
  ) as HTMLSelectElement

  if (isCreate) {
    const contractFieldsContainerElement = document.querySelector(
      '#container--contractFields'
    ) as HTMLElement

    contractTypeIdElement.addEventListener('change', () => {
      if (contractTypeIdElement.value === '') {
        contractFieldsContainerElement.innerHTML = /* html */ `
          <div class="message is-info">
            <p class="message-body">Select the contract type to load the available fields.</p>
          </div>
        `

        return
      }

      cityssm.postJSON(
        `${sunrise.urlPrefix}/contracts/doGetContractTypeFields`,
        {
          contractTypeId: contractTypeIdElement.value
        },
        (responseJSON: DoGetContractTypeFieldsResponse) => {
          if (responseJSON.contractTypeFields.length === 0) {
            contractFieldsContainerElement.innerHTML = /* html */ `
              <div class="message is-info">
                <p class="message-body">There are no additional fields for this contract type.</p>
              </div>
            `

            return
          }

          contractFieldsContainerElement.replaceChildren()

          let contractTypeFieldIds = ''

          for (const contractTypeField of responseJSON.contractTypeFields) {
            contractTypeFieldIds += `,${contractTypeField.contractTypeFieldId.toString()}`

            const fieldName = `contractFieldValue_${contractTypeField.contractTypeFieldId.toString()}`

            const fieldId = `contract--${fieldName}`

            const fieldElement = document.createElement('div')
            fieldElement.className = 'field'
            fieldElement.innerHTML = /* html */ `
              <label class="label" for="${cityssm.escapeHTML(fieldId)}"></label>
              <div class="control"></div>
            `
            ;(
              fieldElement.querySelector('label') as HTMLLabelElement
            ).textContent = contractTypeField.contractTypeField as string

            if (
              contractTypeField.fieldType === 'select' ||
              (contractTypeField.fieldValues ?? '') !== ''
            ) {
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

              selectElement.required = contractTypeField.isRequired as boolean

              const optionValues = (
                contractTypeField.fieldValues as string
              ).split('\n')

              for (const optionValue of optionValues) {
                const optionElement = document.createElement('option')
                optionElement.value = optionValue
                optionElement.textContent = optionValue
                selectElement.append(optionElement)
              }
            } else {
              const inputElement = document.createElement('input')

              inputElement.className = 'input'

              inputElement.id = fieldId

              inputElement.name = fieldName

              inputElement.type = contractTypeField.fieldType

              inputElement.required = contractTypeField.isRequired as boolean

              inputElement.minLength = contractTypeField.minLength as number

              inputElement.maxLength = contractTypeField.maxLength as number

              if ((contractTypeField.pattern ?? '') !== '') {
                inputElement.pattern = contractTypeField.pattern as string
              }

              ;(fieldElement.querySelector('.control') as HTMLElement).append(
                inputElement
              )
            }

            contractFieldsContainerElement.append(fieldElement)
          }

          contractFieldsContainerElement.insertAdjacentHTML(
            'beforeend',
            /* html */ `
              <input
                name="contractTypeFieldIds"
                type="hidden"
                value="${cityssm.escapeHTML(contractTypeFieldIds.slice(1))}" />
            `
          )
        }
      )
    })
  } else {
    const originalContractTypeId = contractTypeIdElement.value

    contractTypeIdElement.addEventListener('change', () => {
      if (contractTypeIdElement.value !== originalContractTypeId) {
        bulmaJS.confirm({
          contextualColorName: 'warning',
          title: 'Confirm Change',

          message: `Are you sure you want to change the contract type?\n
            This change affects the additional fields associated with this record, and may also affect the available fees.`,

          okButton: {
            callbackFunction() {
              shouldRefreshOnSave = true
            },
            text: 'Yes, Keep the Change'
          },

          cancelButton: {
            callbackFunction() {
              contractTypeIdElement.value = originalContractTypeId
            },
            text: 'Revert the Change'
          }
        })
      }
    })
  }

  // Burial Site Selector

  const burialSiteIdElement = document.querySelector(
    '#contract--burialSiteId'
  ) as HTMLInputElement

  const burialSiteStatuses = JSON.parse(
    burialSiteIdElement.dataset.burialSiteStatuses ?? '[]'
  ) as BurialSiteStatus[]

  const burialSiteTypes = JSON.parse(
    burialSiteIdElement.dataset.burialSiteTypes ?? '[]'
  ) as BurialSiteType[]

  const cemeteries = JSON.parse(
    burialSiteIdElement.dataset.cemeteries ?? '[]'
  ) as Cemetery[]

  const burialSiteNameElement = document.querySelector(
    '#contract--burialSiteName'
  ) as HTMLInputElement

  const directionOfArrivalElement = document.querySelector(
    '#contract--directionOfArrival'
  ) as HTMLSelectElement

  const directionsOfArrival = JSON.parse(
    directionOfArrivalElement.dataset.directionsOfArrival ?? '[]'
  ) as string[]

  function refreshDirectionsOfArrival(): void {
    const burialSiteId = burialSiteIdElement.value

    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doGetBurialSiteDirectionsOfArrival`,
      {
        burialSiteId
      },
      (responseJSON: DoGetBurialSiteDirectionsOfArrivalResponse) => {
        const currentDirectionOfArrival = directionOfArrivalElement.value

        directionOfArrivalElement.value = ''
        directionOfArrivalElement.innerHTML =
          '<option value="">(No Direction)</option>'

        for (const direction of directionsOfArrival) {
          if (responseJSON.directionsOfArrival[direction] === undefined) {
            continue
          }

          const optionElement = document.createElement('option')

          optionElement.value = direction
          optionElement.textContent =
            direction +
            (responseJSON.directionsOfArrival[direction] === ''
              ? ''
              : ` - ${responseJSON.directionsOfArrival[direction]}`)

          if (currentDirectionOfArrival === direction) {
            optionElement.selected = true
          }

          directionOfArrivalElement.append(optionElement)
        }
      }
    )
  }

  burialSiteNameElement.addEventListener('click', (clickEvent) => {
    const currentBurialSiteName = (clickEvent.currentTarget as HTMLInputElement)
      .value

    let burialSiteSelectCloseModalFunction: () => void

    let burialSiteSelectFormElement: HTMLFormElement
    let burialSiteSelectResultsElement: HTMLElement

    let burialSiteCreateFormElement: HTMLFormElement

    function renderSelectedBurialSiteAndClose(
      burialSiteId: number | string,
      burialSiteName: string
    ): void {
      burialSiteIdElement.value = burialSiteId.toString()
      burialSiteNameElement.value = burialSiteName

      setUnsavedChanges()
      burialSiteSelectCloseModalFunction()

      refreshDirectionsOfArrival()
    }

    function selectExistingBurialSite(selectClickEvent: Event): void {
      selectClickEvent.preventDefault()

      const selectedBurialSiteElement =
        selectClickEvent.currentTarget as HTMLElement

      renderSelectedBurialSiteAndClose(
        selectedBurialSiteElement.dataset.burialSiteId ?? '',
        selectedBurialSiteElement.dataset.burialSiteName ?? ''
      )
    }

    function searchBurialSites(): void {
      burialSiteSelectResultsElement.innerHTML =
        sunrise.getLoadingParagraphHtml('Searching...')

      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doSearchBurialSites`,
        burialSiteSelectFormElement,
        (responseJSON: DoSearchBurialSitesResponse) => {
          if (responseJSON.count === 0) {
            burialSiteSelectResultsElement.innerHTML = /* html */ `
              <div class="message is-info">
                <p class="message-body">No results.</p>
              </div>
            `

            return
          }

          const panelElement = document.createElement('div')
          panelElement.className = 'panel'

          const limit = Number(
            (
              burialSiteSelectFormElement.querySelector(
                '[name="limit"]'
              ) as HTMLInputElement
            ).value
          )

          if (responseJSON.count >= limit) {
            const limitMessageElement = document.createElement('div')
            limitMessageElement.className =
              'notification is-warning is-light mb-3'
            limitMessageElement.textContent =
              'The search result limit has been reached. Please refine your search.'
            burialSiteSelectResultsElement.replaceChildren(limitMessageElement)
          }

          for (const burialSite of responseJSON.burialSites) {
            const panelBlockElement = document.createElement('div')
            panelBlockElement.className = 'panel-block is-block'

            panelBlockElement.innerHTML = /* html */ `
              <div class="columns">
                <div class="column">
                  ${cityssm.escapeHTML(burialSite.burialSiteName)}<br />
                  <span class="is-size-7">${cityssm.escapeHTML(burialSite.cemeteryName ?? '')}</span><br />
                  <span class="is-size-7">${cityssm.escapeHTML(burialSite.burialSiteType ?? '(No Type)')}</span>
                </div>
                <div class="column">
                  ${cityssm.escapeHTML(burialSite.burialSiteStatus ?? '(No Status)')}<br />
                  <span class="is-size-7">
                    ${cityssm.escapeHTML((burialSite.contractCount ?? 0) > 0 ? 'Has Current Contract' : '')}
                  </span>
                </div>
                <div class="column is-narrow">
                  <div class="buttons">
                    <button
                      class="button is-primary is-small"
                      data-burial-site-id="${cityssm.escapeHTML(burialSite.burialSiteId.toString())}"
                      data-burial-site-name="${cityssm.escapeHTML(burialSite.burialSiteName)}"
                      type="button"
                    >
                      Select
                    </button>
                    <a
                      class="button is-small"
                      href="${sunrise.getBurialSiteUrl(burialSite.burialSiteId)}"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      View
                    </a>
                  </div>
                </div>
              </div>
            `

            panelBlockElement
              .querySelector('button')
              ?.addEventListener('click', selectExistingBurialSite)

            panelElement.append(panelBlockElement)
          }

          if (responseJSON.count >= limit) {
            burialSiteSelectResultsElement.append(panelElement)
          } else {
            burialSiteSelectResultsElement.replaceChildren(panelElement)
          }
        }
      )
    }

    function createBurialSite(createEvent: Event): void {
      createEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/burial-sites/doCreateBurialSite`,
        burialSiteCreateFormElement,
        (responseJSON: DoCreateBurialSiteResponse) => {
          if (responseJSON.success) {
            setUnsavedChanges()

            renderSelectedBurialSiteAndClose(
              responseJSON.burialSiteId,
              responseJSON.burialSiteName
            )
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Creating Burial Site',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('contract-selectBurialSite', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
      },
      onshown(modalElement, closeModalFunction) {
        bulmaJS.toggleHtmlClipped()

        burialSiteSelectCloseModalFunction = closeModalFunction

        bulmaJS.init(modalElement)

        const sourceOrderFormBurialSiteInfoElement =
          document.querySelector<HTMLElement>(
            '#value--sourceOrderFormBurialSiteInfo'
          )

        const orderFormBurialSiteReferenceElement =
          modalElement.querySelector<HTMLElement>(
            '#container--orderFormBurialSiteReference'
          )

        const cemeteryName =
          sourceOrderFormBurialSiteInfoElement?.dataset.cemetery ?? ''

        const burialSiteName =
          sourceOrderFormBurialSiteInfoElement?.dataset.burialSite ?? ''

        if (orderFormBurialSiteReferenceElement !== null) {
          if (cemeteryName === '' && burialSiteName === '') {
            orderFormBurialSiteReferenceElement.classList.add('is-hidden')
            orderFormBurialSiteReferenceElement.replaceChildren()
          } else {
            orderFormBurialSiteReferenceElement.classList.remove('is-hidden')
            orderFormBurialSiteReferenceElement.innerHTML = /* html */ `
              <div class="notification is-warning is-light mb-0">
                <p>
                  <strong>Order form reference:</strong>
                  ${cityssm.escapeHTML(cemeteryName || '(No cemetery)')} / ${cityssm.escapeHTML(burialSiteName || '(No burial site)')}
                </p>
              </div>
            `
          }
        }

        // Search Tab

        const burialSiteNameFilterElement = modalElement.querySelector(
          '#burialSiteSelect--burialSiteName'
        ) as HTMLInputElement

        if (burialSiteName !== '') {
          burialSiteNameFilterElement.value = burialSiteName
        } else if (
          (
            document.querySelector(
              '#contract--burialSiteId'
            ) as HTMLInputElement
          ).value !== ''
        ) {
          burialSiteNameFilterElement.value = currentBurialSiteName
        }

        burialSiteNameFilterElement.focus()
        burialSiteNameFilterElement.addEventListener(
          'change',
          searchBurialSites
        )

        const contractStatusFilterElement = modalElement.querySelector(
          '#burialSiteSelect--contractStatus'
        ) as HTMLSelectElement
        contractStatusFilterElement.addEventListener(
          'change',
          searchBurialSites
        )

        if (currentBurialSiteName !== '') {
          contractStatusFilterElement.value = ''
        }

        burialSiteSelectFormElement = modalElement.querySelector(
          '#form--burialSiteSelect'
        ) as HTMLFormElement

        burialSiteSelectResultsElement = modalElement.querySelector(
          '#resultsContainer--burialSiteSelect'
        ) as HTMLElement

        const cemeteryFilterElement = modalElement.querySelector(
          '#burialSiteSelect--cemeteryId'
        ) as HTMLSelectElement

        for (const cemetery of cemeteries) {
          const optionElement = document.createElement('option')
          optionElement.value = cemetery.cemeteryId?.toString() ?? ''
          optionElement.textContent =
            cemetery.cemeteryName === '' ? '(No Name)' : cemetery.cemeteryName
          cemeteryFilterElement.append(optionElement)
        }

        cemeteryFilterElement.addEventListener('change', searchBurialSites)

        const burialSiteTypeFilterElement = modalElement.querySelector(
          '#burialSiteSelect--burialSiteTypeId'
        ) as HTMLSelectElement

        for (const burialSiteType of burialSiteTypes) {
          const optionElement = document.createElement('option')
          optionElement.value = burialSiteType.burialSiteTypeId.toString()
          optionElement.textContent = burialSiteType.burialSiteType
          burialSiteTypeFilterElement.append(optionElement)
        }

        burialSiteTypeFilterElement.addEventListener(
          'change',
          searchBurialSites
        )

        burialSiteSelectFormElement.addEventListener(
          'submit',
          (submitEvent) => {
            submitEvent.preventDefault()
          }
        )

        searchBurialSites()

        /*
         * New Burial Site Tab
         */

        const burialSiteNameSegmentsFieldElement = (
          document.querySelector(
            '#template--burialSiteNameSegments > div.field'
          ) as HTMLElement
        ).cloneNode(true) as HTMLElement

        burialSiteNameSegmentsFieldElement
          .querySelector('input[name="burialSiteNameSegment1"]')
          ?.setAttribute('id', 'burialSiteCreate--burialSiteNameSegment1')

        modalElement
          .querySelector(
            'label[for="burialSiteCreate--burialSiteNameSegment1"]'
          )
          ?.insertAdjacentElement(
            'afterend',
            burialSiteNameSegmentsFieldElement
          )

        const cemeterySelectElement = modalElement.querySelector(
          '#burialSiteCreate--cemeteryId'
        ) as HTMLSelectElement

        for (const cemetery of cemeteries) {
          const optionElement = document.createElement('option')

          optionElement.value = cemetery.cemeteryId?.toString() ?? ''
          optionElement.dataset.cemeteryKey = cemetery.cemeteryKey

          optionElement.textContent =
            cemetery.cemeteryName === '' ? '(No Name)' : cemetery.cemeteryName

          optionElement.selected = cemetery.cemeteryName === cemeteryName

          cemeterySelectElement.append(optionElement)
        }

        cemeterySelectElement.addEventListener('change', () => {
          const cemeteryKeySpanElement =
            modalElement.querySelector<HTMLSpanElement>(
              '#burialSiteCreate--cemeteryKey'
            )

          if (cemeteryKeySpanElement === null) {
            return
          }

          cemeteryKeySpanElement.textContent =
            cemeterySelectElement.selectedOptions[0].dataset.cemeteryKey ?? ''
        })

        if (cemeteryName !== '') {
          const selectedCemetery = cemeteries.find(
            (cemetery) => cemetery.cemeteryName === cemeteryName
          )

          cemeterySelectElement.value =
            selectedCemetery?.cemeteryId?.toString() ?? ''

          cemeterySelectElement.dispatchEvent(new Event('change'))
        }

        const burialSiteTypeSelectElement = modalElement.querySelector(
          '#burialSiteCreate--burialSiteTypeId'
        ) as HTMLSelectElement

        for (const burialSiteType of burialSiteTypes) {
          const optionElement = document.createElement('option')
          optionElement.value = burialSiteType.burialSiteTypeId.toString()
          optionElement.textContent = burialSiteType.burialSiteType
          burialSiteTypeSelectElement.append(optionElement)
        }

        const burialSiteStatusSelectElement = modalElement.querySelector(
          '#burialSiteCreate--burialSiteStatusId'
        ) as HTMLSelectElement

        for (const burialSiteStatus of burialSiteStatuses) {
          const optionElement = document.createElement('option')
          optionElement.value = burialSiteStatus.burialSiteStatusId.toString()
          optionElement.textContent = burialSiteStatus.burialSiteStatus
          burialSiteStatusSelectElement.append(optionElement)
        }

        burialSiteCreateFormElement = modalElement.querySelector(
          '#form--burialSiteCreate'
        ) as HTMLFormElement

        burialSiteCreateFormElement.addEventListener('submit', createBurialSite)
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  })

  document
    .querySelector('.is-burial-site-view-button')
    ?.addEventListener('click', () => {
      const burialSiteId = (
        document.querySelector('#contract--burialSiteId') as HTMLInputElement
      ).value

      if (burialSiteId === '') {
        bulmaJS.alert({
          contextualColorName: 'info',
          message: 'No burial site selected.'
        })
      } else {
        globalThis.open(sunrise.getBurialSiteUrl(burialSiteId))
      }
    })

  document
    .querySelector('.is-clear-burial-site-button')
    ?.addEventListener('click', () => {
      if (burialSiteNameElement.disabled) {
        bulmaJS.alert({
          contextualColorName: 'info',
          message: 'You need to unlock the field before clearing it.'
        })
      } else {
        burialSiteNameElement.value = '(No Burial Site)'
        ;(
          document.querySelector('#contract--burialSiteId') as HTMLInputElement
        ).value = ''

        refreshDirectionsOfArrival()
        setUnsavedChanges()
      }
    })

  // Start Date

  const endDateElement = document.querySelector<HTMLInputElement>(
    '#contract--contractEndDateString'
  )

  if (endDateElement !== null) {
    document
      .querySelector('#contract--contractStartDateString')
      ?.addEventListener('change', () => {
        endDateElement.min = (
          document.querySelector(
            '#contract--contractStartDateString'
          ) as HTMLInputElement
        ).value
      })

    sunrise.initializeMinDateUpdate(
      document.querySelector(
        '#contract--contractStartDateString'
      ) as HTMLInputElement,
      endDateElement
    )
  }

  sunrise.initializeUnlockFieldButtons(formElement)

  /*
   * Services
   */

  document
    .querySelector('#panelToggle--services')
    ?.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()
      ;(clickEvent.currentTarget as HTMLElement)
        .closest('.panel')
        ?.querySelector('.panel-block.is-hidden')
        ?.classList.remove('is-hidden')
    })

  if (isCreate) {
    document
      .querySelector('#contract--funeralHomeId')
      ?.addEventListener('change', (changeEvent) => {
        const funeralHomeId = (changeEvent.currentTarget as HTMLSelectElement)
          .value

        document
          .querySelector('#container--newFuneralHome')
          ?.classList.toggle('is-hidden', funeralHomeId !== 'new')
      })
  }

  const funeralHomeSelect = document.querySelector('#contract--funeralHomeId')

  const funeralDirectorDatalist = document.querySelector(
    '#datalist--funeralDirectors'
  )

  // Handle funeral home selection change
  funeralHomeSelect?.addEventListener('change', (event) => {
    const funeralHomeId = (event.currentTarget as HTMLSelectElement).value

    // Clear existing suggestions
    funeralDirectorDatalist?.replaceChildren()

    if (funeralHomeId === '') {
      return
    }

    // Make AJAX request to get suggestions
    cityssm.postJSON(
      `${sunrise.urlPrefix}/contracts/doGetFuneralDirectors`,
      {
        funeralHomeId
      },
      (rawResponseJSON) => {
        const responseJson = rawResponseJSON as {
          funeralDirectorNames: string[]
        }

        for (const funeralDirectorName of responseJson.funeralDirectorNames) {
          const option = document.createElement('option')
          option.value = funeralDirectorName
          funeralDirectorDatalist?.append(option)
        }
      }
    )
  })

  /*
   * Deceased
   */

  if (isCreate) {
    document
      .querySelector('#button--copyFromPurchaser')
      ?.addEventListener('click', () => {
        const fieldsToCopy = [
          'Name',
          'Address1',
          'Address2',
          'City',
          'Province',
          'Country',
          'PostalCode'
        ]

        for (const fieldToCopy of fieldsToCopy) {
          const purchaserFieldElement = document.querySelector(
            `#contract--purchaser${fieldToCopy}`
          ) as HTMLInputElement

          const deceasedFieldElement = document.querySelector(
            `#contract--deceased${fieldToCopy}`
          ) as HTMLInputElement

          deceasedFieldElement.value = purchaserFieldElement.value
        }

        setUnsavedChanges()
      })

    const birthYearElement = document.querySelector(
      '#contract--birthYear'
    ) as HTMLInputElement

    const deathYearElement = document.querySelector(
      '#contract--deathYear'
    ) as HTMLInputElement

    // Date part validation helpers

    const getEditDaysInMonth = (year: number, month: number): number =>
      new Date(year, month, 0).getDate()

    const initializeEditDatePartValidation = (
      yearElement: HTMLInputElement,
      monthElement: HTMLInputElement,
      dayElement: HTMLInputElement,
      shouldEnforcePast: boolean
    ): void => {
      const today = new Date()
      const currentYear = today.getFullYear()
      const currentMonth = today.getMonth() + 1
      const currentDay = today.getDate()

      const updateMaxDay = (): void => {
        const yearValue = Math.trunc(Number(yearElement.value))
        const monthValue = Math.trunc(Number(monthElement.value))

        if (monthValue === 0) {
          dayElement.max = '31'
          return
        }

        const yearForCalc = yearValue || currentYear
        let maxDay = getEditDaysInMonth(yearForCalc, monthValue)

        if (
          shouldEnforcePast &&
          yearValue === currentYear &&
          monthValue === currentMonth
        ) {
          maxDay = Math.min(maxDay, currentDay)
        }

        dayElement.max = maxDay.toString()

        if (dayElement.value !== '' && Number(dayElement.value) > maxDay) {
          dayElement.value = maxDay.toString()
        }
      }

      const updateMaxMonth = (): void => {
        const yearValue = Math.trunc(Number(yearElement.value))

        if (shouldEnforcePast && yearValue === currentYear) {
          monthElement.max = currentMonth.toString()

          if (
            monthElement.value !== '' &&
            Number(monthElement.value) > currentMonth
          ) {
            monthElement.value = currentMonth.toString()
          }
        } else {
          monthElement.max = '12'
        }

        updateMaxDay()
      }

      if (shouldEnforcePast) {
        yearElement.max = currentYear.toString()
      }

      yearElement.addEventListener('change', () => {
        if (
          shouldEnforcePast &&
          yearElement.value !== '' &&
          Number(yearElement.value) > currentYear
        ) {
          yearElement.value = currentYear.toString()
        }

        updateMaxMonth()
      })

      monthElement.addEventListener('change', updateMaxDay)

      updateMaxMonth()
    }

    const birthMonthElement = document.querySelector(
      '#contract--birthMonth'
    ) as HTMLInputElement

    const birthDayElement = document.querySelector(
      '#contract--birthDay'
    ) as HTMLInputElement

    const deathMonthElement = document.querySelector(
      '#contract--deathMonth'
    ) as HTMLInputElement

    const deathDayElement = document.querySelector(
      '#contract--deathDay'
    ) as HTMLInputElement

    initializeEditDatePartValidation(
      birthYearElement,
      birthMonthElement,
      birthDayElement,
      false
    )

    initializeEditDatePartValidation(
      deathYearElement,
      deathMonthElement,
      deathDayElement,
      true
    )

    // Birth/death ordering constraint
    const updateEditDeathMin = (): void => {
      const birthYear = Math.trunc(Number(birthYearElement.value))
      const birthMonth = Math.trunc(Number(birthMonthElement.value))
      const birthDay = Math.trunc(Number(birthDayElement.value))
      const deathYear = Math.trunc(Number(deathYearElement.value))
      const deathMonth = Math.trunc(Number(deathMonthElement.value))

      // Year constraint (NaN from empty input and year 0 both treated as "not set")
      if (birthYear === 0) {
        deathYearElement.min = '1'
      } else {
        deathYearElement.min = birthYear.toString()

        if (deathYearElement.value !== '' && deathYear < birthYear) {
          deathYearElement.value = birthYear.toString()
        }
      }

      const effectiveDeathYear = Math.trunc(Number(deathYearElement.value))

      if (
        birthYear !== 0 &&
        birthMonth !== 0 &&
        effectiveDeathYear === birthYear
      ) {
        deathMonthElement.min = birthMonth.toString()

        if (deathMonthElement.value !== '' && deathMonth < birthMonth) {
          deathMonthElement.value = birthMonth.toString()
        }
      } else {
        deathMonthElement.min = '1'
      }

      const effectiveDeathMonth = Math.trunc(Number(deathMonthElement.value))

      if (
        birthYear !== 0 &&
        birthMonth !== 0 &&
        birthDay !== 0 &&
        effectiveDeathYear === birthYear &&
        effectiveDeathMonth === birthMonth
      ) {
        deathDayElement.min = birthDay.toString()

        if (
          deathDayElement.value !== '' &&
          Math.trunc(Number(deathDayElement.value)) < birthDay
        ) {
          deathDayElement.value = birthDay.toString()
        }
      } else {
        deathDayElement.min = '1'
      }
    }

    for (const element of [
      birthYearElement,
      birthMonthElement,
      birthDayElement,
      deathYearElement,
      deathMonthElement,
      deathDayElement
    ]) {
      element.addEventListener('change', updateEditDeathMin)
    }

    updateEditDeathMin()

    const calculateDeathAgeButtonElement = document.querySelector(
      '#button--calculateDeathAge'
    ) as HTMLButtonElement

    // Avoid potential hoisting issues
    const toggleDeathAgeCalculatorButton = (): void => {
      calculateDeathAgeButtonElement.toggleAttribute(
        'disabled',
        birthYearElement.value === '' || deathYearElement.value === ''
      )
    }

    birthYearElement.addEventListener('change', toggleDeathAgeCalculatorButton)
    deathYearElement.addEventListener('change', toggleDeathAgeCalculatorButton)

    calculateDeathAgeButtonElement.addEventListener('click', (clickEvent) => {
      clickEvent.preventDefault()

      if (birthYearElement.value === '' || deathYearElement.value === '') {
        return
      }

      const birthYear = Math.trunc(Number(birthYearElement.value))
      const deathYear = Math.trunc(Number(deathYearElement.value))

      const deathAgeElement = document.querySelector(
        '#contract--deathAge'
      ) as HTMLInputElement

      const deathAgePeriodElement = document.querySelector(
        '#contract--deathAgePeriod'
      ) as HTMLInputElement

      let ageInYears: number

      if (
        birthMonthElement.value === '' ||
        birthDayElement.value === '' ||
        deathMonthElement.value === '' ||
        deathDayElement.value === ''
      ) {
        ageInYears = deathYear - birthYear
      } else {
        const birthMonth = Math.trunc(Number(birthMonthElement.value))
        const birthDay = Math.trunc(Number(birthDayElement.value))
        const deathMonth = Math.trunc(Number(deathMonthElement.value))
        const deathDay = Math.trunc(Number(deathDayElement.value))

        const birthDate = new Date(birthYear, birthMonth - 1, birthDay)
        const deathDate = new Date(deathYear, deathMonth - 1, deathDay)

        const ageInDays = Math.floor(
          (deathDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24)
        )

        if (ageInDays <= 0) {
          deathAgeElement.value = '0'
          deathAgePeriodElement.value = 'Stillborn'
          setUnsavedChanges()
          return
        }

        ageInYears = Math.floor(ageInDays / 365.25)

        if (ageInYears === 0) {
          deathAgeElement.value = ageInDays.toString()
          deathAgePeriodElement.value = 'Days'
          setUnsavedChanges()
          return
        }
      }

      if (ageInYears > 0) {
        deathAgeElement.value = ageInYears.toString()
        deathAgePeriodElement.value = 'Years'
      } else {
        deathAgeElement.value = '0'
        deathAgePeriodElement.value = 'Stillborn'
      }

      setUnsavedChanges()
    })
  }
}
