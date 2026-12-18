import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'
import type { i18n } from 'i18next'

import type { DoAddContractTypeResponse } from '../../handlers/adminPost/doAddContractType.js'
import type { DoAddContractTypeFieldResponse } from '../../handlers/adminPost/doAddContractTypeField.js'
import type { DoAddContractTypePrintResponse } from '../../handlers/adminPost/doAddContractTypePrint.js'
import type { DoDeleteContractTypeFieldResponse } from '../../handlers/adminPost/doDeleteContractTypeField.js'
import type { DoUpdateContractTypeResponse } from '../../handlers/adminPost/doUpdateContractType.js'
import type { DoUpdateContractTypeFieldResponse } from '../../handlers/adminPost/doUpdateContractTypeField.js'
import type {
  ContractType,
  ContractTypeField
} from '../../types/record.types.js'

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

  const contractTypesContainerElement = document.querySelector(
    '#container--contractTypes'
  ) as HTMLElement

  const contractTypePrintsContainerElement = document.querySelector(
    '#container--contractTypePrints'
  ) as HTMLElement

  let contractTypes = JSON.parse(
    contractTypesContainerElement.dataset.contractTypes ?? '[]'
  ) as ContractType[]

  let allContractTypeFields = JSON.parse(
    contractTypesContainerElement.dataset.allContractTypeFields ?? '[]'
  ) as ContractTypeField[]

  const contractTypePrintTitles = JSON.parse(
    contractTypePrintsContainerElement.dataset.contractTypePrintTitles ?? '{}'
  ) as Record<string, string>

  const expandedContractTypes = new Set<number>()

  function toggleContractTypeFields(clickEvent: Event): void {
    const toggleButtonElement = clickEvent.currentTarget as HTMLButtonElement

    const contractTypeElement = toggleButtonElement.closest(
      '.container--contractType'
    ) as HTMLElement

    const contractTypeId = Math.trunc(
      Number(contractTypeElement.dataset.contractTypeId ?? '')
    )

    if (expandedContractTypes.has(contractTypeId)) {
      expandedContractTypes.delete(contractTypeId)
    } else {
      expandedContractTypes.add(contractTypeId)
    }

    toggleButtonElement.innerHTML = expandedContractTypes.has(contractTypeId)
      ? '<span class="icon"><i class="fa-solid fa-chevron-down"></i></span>'
      : '<span class="icon"><i class="fa-solid fa-chevron-right"></i></span>'

    const panelBlockElements =
      contractTypeElement.querySelectorAll('.panel-block')

    for (const panelBlockElement of panelBlockElements) {
      panelBlockElement.classList.toggle('is-hidden')
    }
  }

  function contractTypeResponseHandler(responseJSON: {
    allContractTypeFields: ContractTypeField[]
    contractTypes: ContractType[]
    success?: boolean
  }): void {
    if (responseJSON.success === false) {
      bulmaJS.alert({
        contextualColorName: 'danger',
        message: 'Error Updating Contract Type'
      })
    } else {
      contractTypes = responseJSON.contractTypes
      allContractTypeFields = responseJSON.allContractTypeFields
      renderContractTypes()
    }
  }

  function deleteContractType(clickEvent: Event): void {
    const contractTypeId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--contractType'
          ) as HTMLElement
        ).dataset.contractTypeId ?? ''
      )
    )

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doDeleteContractType`,
        {
          contractTypeId
        },
        contractTypeResponseHandler
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Contract Type',

      message: 'Are you sure you want to delete this contract type?',
      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Delete Contract Type'
      }
    })
  }

  function openEditContractType(clickEvent: Event): void {
    const contractTypeId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--contractType'
          ) as HTMLElement
        ).dataset.contractTypeId ?? ''
      )
    )

    const contractType = contractTypes.find(
      (currentContractType) =>
        contractTypeId === currentContractType.contractTypeId
    ) as ContractType

    let editCloseModalFunction: () => void

    function doEdit(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doUpdateContractType`,
        submitEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoUpdateContractTypeResponse) => {
          contractTypeResponseHandler(responseJSON)
          if (responseJSON.success) {
            editCloseModalFunction()
          }
        }
      )
    }

    cityssm.openHtmlModal('adminContractTypes-edit', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
        ;(
          modalElement.querySelector(
            '#contractTypeEdit--contractTypeId'
          ) as HTMLInputElement
        ).value = String(contractTypeId)
        ;(
          modalElement.querySelector(
            '#contractTypeEdit--contractType'
          ) as HTMLInputElement
        ).value = contractType.contractType

        if (contractType.isPreneed) {
          ;(
            modalElement.querySelector(
              '#contractTypeEdit--isPreneed'
            ) as HTMLInputElement
          ).checked = true
        }

        const isAvailableOnPortalSelect = modalElement.querySelector(
          '#contractTypeEdit--isAvailableOnPortal'
        ) as HTMLSelectElement

        isAvailableOnPortalSelect.value = contractType.isAvailableOnPortal
          ? '1'
          : '0'

        if (sunrise.portalIntegrationIsEnabled) {
          isAvailableOnPortalSelect
            .closest('.field')
            ?.classList.remove('is-hidden')
        }
      },
      onshown(modalElement, closeModalFunction) {
        editCloseModalFunction = closeModalFunction
        ;(
          modalElement.querySelector(
            '#contractTypeEdit--contractType'
          ) as HTMLInputElement
        ).focus()

        modalElement.querySelector('form')?.addEventListener('submit', doEdit)

        bulmaJS.toggleHtmlClipped()
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function openAddContractTypeField(clickEvent: Event): void {
    const contractTypeId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--contractType'
          ) as HTMLElement
        ).dataset.contractTypeId ?? ''
      )
    )

    let addCloseModalFunction: () => void

    function doAdd(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doAddContractTypeField`,
        submitEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoAddContractTypeFieldResponse) => {
          expandedContractTypes.add(contractTypeId)
          contractTypeResponseHandler(responseJSON)

          addCloseModalFunction()
          openEditContractTypeField(
            contractTypeId,
            responseJSON.contractTypeFieldId
          )
        }
      )
    }

    cityssm.openHtmlModal('adminContractTypes-addField', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)

        if (contractTypeId) {
          ;(
            modalElement.querySelector(
              '#contractTypeFieldAdd--contractTypeId'
            ) as HTMLInputElement
          ).value = String(contractTypeId)
        }
      },
      onshown(modalElement, closeModalFunction) {
        addCloseModalFunction = closeModalFunction
        ;(
          modalElement.querySelector(
            '#contractTypeFieldAdd--contractTypeField'
          ) as HTMLInputElement
        ).focus()

        modalElement.querySelector('form')?.addEventListener('submit', doAdd)

        bulmaJS.toggleHtmlClipped()
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function moveContractType(clickEvent: MouseEvent): void {
    const buttonElement = clickEvent.currentTarget as HTMLButtonElement

    const { contractTypeId } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--contractType'
      ) as HTMLElement
    ).dataset

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/${
        buttonElement.dataset.direction === 'up'
          ? 'doMoveContractTypeUp'
          : 'doMoveContractTypeDown'
      }`,
      {
        contractTypeId,
        moveToEnd: clickEvent.shiftKey ? '1' : '0'
      },
      contractTypeResponseHandler
    )
  }

  function openEditContractTypeField(
    contractTypeId: number,
    contractTypeFieldId: number
  ): void {
    let contractType: ContractType | undefined

    if (contractTypeId) {
      contractType = contractTypes.find(
        (currentContractType) =>
          currentContractType.contractTypeId === contractTypeId
      )
    }

    const contractTypeField = (
      contractType
        ? (contractType.contractTypeFields ?? [])
        : allContractTypeFields
    ).find(
      (currentContractTypeField) =>
        currentContractTypeField.contractTypeFieldId === contractTypeFieldId
    ) as ContractTypeField

    let fieldTypeElement: HTMLSelectElement
    let minLengthInputElement: HTMLInputElement
    let maxLengthInputElement: HTMLInputElement
    let patternElement: HTMLInputElement
    let fieldValuesElement: HTMLTextAreaElement

    let editCloseModalFunction: () => void

    function updateMaximumLengthMin(): void {
      maxLengthInputElement.min = minLengthInputElement.value
    }

    function toggleInputFields(): void {
      switch (fieldTypeElement.value) {
        case 'date': {
          minLengthInputElement.disabled = true
          maxLengthInputElement.disabled = true
          patternElement.disabled = true
          fieldValuesElement.disabled = true
          break
        }

        case 'select': {
          minLengthInputElement.disabled = true
          maxLengthInputElement.disabled = true
          patternElement.disabled = true
          fieldValuesElement.disabled = false
          break
        }

        default: {
          minLengthInputElement.disabled = false
          maxLengthInputElement.disabled = false
          patternElement.disabled = false
          fieldValuesElement.disabled = true
          break
        }
      }
    }

    function doUpdate(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doUpdateContractTypeField`,
        submitEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoUpdateContractTypeFieldResponse) => {
          contractTypeResponseHandler(responseJSON)
          if (responseJSON.success) {
            editCloseModalFunction()
          }
        }
      )
    }

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doDeleteContractTypeField`,
        {
          contractTypeFieldId
        },
        (responseJSON: DoDeleteContractTypeFieldResponse) => {
          contractTypeResponseHandler(responseJSON)
          if (responseJSON.success) {
            editCloseModalFunction()
          }
        }
      )
    }

    function confirmDoDelete(): void {
      bulmaJS.confirm({
        contextualColorName: 'warning',
        title: 'Delete Field',

        message: `Are you sure you want to delete this field?
            Note that historical records that make use of this field will not be affected.`,
        okButton: {
          callbackFunction: doDelete,
          text: 'Yes, Delete Field'
        }
      })
    }

    cityssm.openHtmlModal('adminContractTypes-editField', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
        ;(
          modalElement.querySelector(
            '#contractTypeFieldEdit--contractTypeFieldId'
          ) as HTMLInputElement
        ).value = String(contractTypeField.contractTypeFieldId)
        ;(
          modalElement.querySelector(
            '#contractTypeFieldEdit--contractTypeField'
          ) as HTMLInputElement
        ).value = contractTypeField.contractTypeField ?? ''
        ;(
          modalElement.querySelector(
            '#contractTypeFieldEdit--isRequired'
          ) as HTMLSelectElement
        ).value = (contractTypeField.isRequired ?? false) ? '1' : '0'

        fieldTypeElement = modalElement.querySelector(
          '#contractTypeFieldEdit--fieldType'
        ) as HTMLSelectElement

        fieldTypeElement.value = contractTypeField.fieldType

        minLengthInputElement = modalElement.querySelector(
          '#contractTypeFieldEdit--minLength'
        ) as HTMLInputElement

        minLengthInputElement.value =
          contractTypeField.minLength?.toString() ?? ''

        maxLengthInputElement = modalElement.querySelector(
          '#contractTypeFieldEdit--maxLength'
        ) as HTMLInputElement

        maxLengthInputElement.value =
          contractTypeField.maxLength?.toString() ?? ''

        patternElement = modalElement.querySelector(
          '#contractTypeFieldEdit--pattern'
        ) as HTMLInputElement

        patternElement.value = contractTypeField.pattern ?? ''

        fieldValuesElement = modalElement.querySelector(
          '#contractTypeFieldEdit--fieldValues'
        ) as HTMLTextAreaElement

        fieldValuesElement.value = contractTypeField.fieldValues ?? ''

        toggleInputFields()
      },
      onshown(modalElement, closeModalFunction) {
        editCloseModalFunction = closeModalFunction

        bulmaJS.init(modalElement)
        bulmaJS.toggleHtmlClipped()
        cityssm.enableNavBlocker()

        modalElement.querySelector('form')?.addEventListener('submit', doUpdate)

        minLengthInputElement.addEventListener('keyup', updateMaximumLengthMin)
        updateMaximumLengthMin()

        fieldTypeElement.addEventListener('change', toggleInputFields)

        modalElement
          .querySelector('#button--deleteContractTypeField')
          ?.addEventListener('click', confirmDoDelete)
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
        cityssm.disableNavBlocker()
      }
    })
  }

  function openEditContractTypeFieldByClick(clickEvent: Event): void {
    clickEvent.preventDefault()

    const contractTypeFieldId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--contractTypeField'
          ) as HTMLElement
        ).dataset.contractTypeFieldId ?? ''
      )
    )

    const contractTypeId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--contractType'
          ) as HTMLElement
        ).dataset.contractTypeId ?? ''
      )
    )

    openEditContractTypeField(contractTypeId, contractTypeFieldId)
  }

  function moveContractTypeField(clickEvent: MouseEvent): void {
    const buttonElement = clickEvent.currentTarget as HTMLButtonElement

    const { contractTypeFieldId } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--contractTypeField'
      ) as HTMLElement
    ).dataset

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/${
        buttonElement.dataset.direction === 'up'
          ? 'doMoveContractTypeFieldUp'
          : 'doMoveContractTypeFieldDown'
      }`,
      {
        contractTypeFieldId,
        moveToEnd: clickEvent.shiftKey ? '1' : '0'
      },
      contractTypeResponseHandler
    )
  }

  function renderContractTypeFields(
    panelElement: HTMLElement,
    contractTypeId: number | undefined,
    contractTypeFields: ContractTypeField[]
  ): void {
    if (contractTypeFields.length === 0) {
      panelElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <div class="panel-block is-block ${
            !contractTypeId || expandedContractTypes.has(contractTypeId)
              ? ''
              : ' is-hidden'
          } animate__animated animate__fadeIn animate__faster">
            <div class="message is-info">
              <p class="message-body">There are no additional fields.</p>
            </div>
          </div>
        `
      )
    } else {
      for (const contractTypeField of contractTypeFields) {
        const panelBlockElement = document.createElement('div')
        panelBlockElement.className =
          'panel-block is-block container--contractTypeField'

        if (contractTypeId && !expandedContractTypes.has(contractTypeId)) {
          panelBlockElement.classList.add('is-hidden')
        }

        panelBlockElement.dataset.contractTypeFieldId = String(
          contractTypeField.contractTypeFieldId
        )

        panelBlockElement.innerHTML = /* html */ `
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <a class="has-text-weight-bold button--editContractTypeField" href="#">
                  ${cityssm.escapeHTML(contractTypeField.contractTypeField ?? '')}
                </a>
              </div>
            </div>
            <div class="level-right">
              <div class="level-item">
                ${sunrise.getMoveUpDownButtonFieldHtml(
                  'button--moveContractTypeFieldUp',
                  'button--moveContractTypeFieldDown'
                )}
              </div>
            </div>
          </div>
        `

        panelBlockElement
          .querySelector('.button--editContractTypeField')
          ?.addEventListener('click', openEditContractTypeFieldByClick)
        ;(
          panelBlockElement.querySelector(
            '.button--moveContractTypeFieldUp'
          ) as HTMLButtonElement
        ).addEventListener('click', moveContractTypeField)
        ;(
          panelBlockElement.querySelector(
            '.button--moveContractTypeFieldDown'
          ) as HTMLButtonElement
        ).addEventListener('click', moveContractTypeField)

        panelElement.append(panelBlockElement)
      }
    }
  }

  /*
   * Prints
   */

  function openAddContractTypePrint(clickEvent: Event): void {
    const contractTypeId =
      (
        (clickEvent.currentTarget as HTMLElement).closest(
          '.container--contractTypePrintList'
        ) as HTMLElement
      ).dataset.contractTypeId ?? ''

    let closeAddModalFunction: () => void

    function doAdd(formEvent: SubmitEvent): void {
      formEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doAddContractTypePrint`,
        formEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoAddContractTypePrintResponse) => {
          if (responseJSON.success) {
            closeAddModalFunction()
          }

          contractTypeResponseHandler(responseJSON)
        }
      )
    }

    cityssm.openHtmlModal('adminContractTypes-addPrint', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
        ;(
          modalElement.querySelector(
            '#contractTypePrintAdd--contractTypeId'
          ) as HTMLInputElement
        ).value = contractTypeId

        const printSelectElement = modalElement.querySelector(
          '#contractTypePrintAdd--printEJS'
        ) as HTMLSelectElement

        for (const [printEjs, printTitle] of Object.entries(
          contractTypePrintTitles
        )) {
          const optionElement = document.createElement('option')
          optionElement.value = printEjs
          optionElement.textContent = printTitle
          printSelectElement.append(optionElement)
        }
      },
      onshown(modalElement, closeModalFunction) {
        closeAddModalFunction = closeModalFunction

        modalElement.querySelector('form')?.addEventListener('submit', doAdd)
      }
    })
  }

  function moveContractTypePrint(clickEvent: MouseEvent): void {
    const buttonElement = clickEvent.currentTarget as HTMLButtonElement

    const { printEjs } = (
      buttonElement.closest('.container--contractTypePrint') as HTMLElement
    ).dataset

    const { contractTypeId } = (
      buttonElement.closest('.container--contractTypePrintList') as HTMLElement
    ).dataset

    cityssm.postJSON(
      `${sunrise.urlPrefix}/admin/${
        buttonElement.dataset.direction === 'up'
          ? 'doMoveContractTypePrintUp'
          : 'doMoveContractTypePrintDown'
      }`,
      {
        contractTypeId,
        moveToEnd: clickEvent.shiftKey ? '1' : '0',
        printEjs
      },
      contractTypeResponseHandler
    )
  }

  function deleteContractTypePrint(clickEvent: Event): void {
    clickEvent.preventDefault()

    const { printEjs } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--contractTypePrint'
      ) as HTMLElement
    ).dataset

    const { contractTypeId } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--contractTypePrintList'
      ) as HTMLElement
    ).dataset

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/admin/doDeleteContractTypePrint`,
        {
          contractTypeId,
          printEjs
        },
        contractTypeResponseHandler
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Print',

      message: 'Are you sure you want to remove this print option?',
      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Remove Print'
      }
    })
  }

  function renderContractTypePrints(
    panelElement: HTMLElement,
    contractTypeId: number,
    contractTypePrints: string[]
  ): void {
    if (contractTypePrints.length === 0) {
      panelElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <div class="panel-block is-block">
            <div class="message is-info">
              <p class="message-body">There are no prints associated with this record.</p>
            </div>
          </div>
        `
      )
    } else {
      for (const printEjs of contractTypePrints) {
        const panelBlockElement = document.createElement('div')
        panelBlockElement.className =
          'panel-block is-block container--contractTypePrint'

        panelBlockElement.dataset.printEjs = printEjs

        const printTitle =
          printEjs === '*'
            ? '(All Available Prints)'
            : contractTypePrintTitles[printEjs]

        let printIconClass = 'fa-star'

        if (printEjs.startsWith('pdf/')) {
          printIconClass = 'fa-file-pdf'
        } else if (printEjs.startsWith('screen/')) {
          printIconClass = 'fa-file'
        }

        panelBlockElement.innerHTML = /* html */ `
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <i class="fa-solid ${cityssm.escapeHTML(printIconClass)}"></i>
              </div>
              <div class="level-item">
                ${cityssm.escapeHTML(printTitle || printEjs)}
              </div>
            </div>
            <div class="level-right is-hidden-print">
              <div class="level-item">
                ${sunrise.getMoveUpDownButtonFieldHtml(
                  'button--moveContractTypePrintUp',
                  'button--moveContractTypePrintDown'
                )}
              </div>
              <div class="level-item">
                <button
                  class="button is-small is-danger button--deleteContractTypePrint"
                  type="button"
                  title="Delete"
                >
                  <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                </button>
              </div>
            </div>
          </div>
        `
        ;(
          panelBlockElement.querySelector(
            '.button--moveContractTypePrintUp'
          ) as HTMLButtonElement
        ).addEventListener('click', moveContractTypePrint)
        ;(
          panelBlockElement.querySelector(
            '.button--moveContractTypePrintDown'
          ) as HTMLButtonElement
        ).addEventListener('click', moveContractTypePrint)

        panelBlockElement
          .querySelector('.button--deleteContractTypePrint')
          ?.addEventListener('click', deleteContractTypePrint)

        panelElement.append(panelBlockElement)
      }
    }
  }

  /*
   * Both
   */

  function renderContractTypes(): void {
    contractTypesContainerElement.innerHTML = /* html */ `
      <div class="panel container--contractType" id="container--allContractTypeFields" data-contract-type-id="">
        <div class="panel-heading">
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <h2 class="title is-5 has-text-white">(All Contract Types)</h2>
              </div>
            </div>
            <div class="level-right is-hidden-print">
              <div class="level-item">
                <button class="button is-success is-small button--addContractTypeField" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  <span>Add Field</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `

    contractTypePrintsContainerElement.replaceChildren()

    renderContractTypeFields(
      contractTypesContainerElement.querySelector(
        '#container--allContractTypeFields'
      ) as HTMLElement,
      undefined,
      allContractTypeFields
    )

    contractTypesContainerElement
      .querySelector('.button--addContractTypeField')
      ?.addEventListener('click', openAddContractTypeField)

    if (contractTypes.length === 0) {
      contractTypesContainerElement.insertAdjacentHTML(
        'afterbegin',
        /* html */ `
          <div class="message is-warning">
            <p class="message-body">There are no active contract types.</p>
          </div>
        `
      )

      contractTypePrintsContainerElement.insertAdjacentHTML(
        'afterbegin',
        /* html */ `
          <div class="message is-warning">
            <p class="message-body">There are no active contract types.</p>
          </div>
        `
      )

      return
    }

    for (const contractType of contractTypes) {
      /*
       * Types and Fields
       */

      const contractTypeContainer = document.createElement('div')

      contractTypeContainer.className = 'panel container--contractType'

      contractTypeContainer.dataset.contractTypeId = String(
        contractType.contractTypeId
      )

      contractTypeContainer.innerHTML = /* html */ `
        <div class="panel-heading">
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <button class="button is-small button--toggleContractTypeFields" type="button" title="Toggle Fields">
                  <span class="icon">
                    ${
                      expandedContractTypes.has(contractType.contractTypeId)
                        ? '<i class="fa-solid fa-chevron-down"></i>'
                        : '<i class="fa-solid fa-chevron-right"></i>'
                    }
                  </span>
                </button>
              </div>
              <div class="level-item">
                <h2 class="title is-5 has-text-white">${cityssm.escapeHTML(contractType.contractType)}</h2>
              </div>
              ${
                contractType.isPreneed
                  ? /* html */ `
                    <div class="level-item">
                      <span class="tag is-info">Preneed</span>
                    </div>
                  `
                  : ''
              }
              ${
                contractType.isAvailableOnPortal
                  ? /* html */ `
                    <div class="level-item">
                      <span class="tag">
                        <span class="icon"><i class="fa-solid fa-cloud-arrow-up"></i></span>
                        <span>${cityssm.escapeHTML(i18next.t('isAvailableOnPortal'))}</span>
                      </span>
                    </div>
                  `
                  : ''
              }
            </div>
            <div class="level-right is-hidden-print">
              <div class="level-item">
                <button class="button is-danger is-small button--deleteContractType" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                  <span>Delete</span>
                </button>
              </div>
              <div class="level-item">
                <button class="button is-primary is-small button--editContractType" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
                  <span>Edit Contract Type</span>
                </button>
              </div>
              <div class="level-item">
                <button class="button is-success is-small button--addContractTypeField" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  <span>Add Field</span>
                </button>
              </div>
              <div class="level-item">
                ${sunrise.getMoveUpDownButtonFieldHtml(
                  'button--moveContractTypeUp',
                  'button--moveContractTypeDown'
                )}
              </div>
            </div>
          </div>
        </div>
      `

      renderContractTypeFields(
        contractTypeContainer,
        contractType.contractTypeId,
        contractType.contractTypeFields ?? []
      )

      contractTypeContainer
        .querySelector('.button--toggleContractTypeFields')
        ?.addEventListener('click', toggleContractTypeFields)

      contractTypeContainer
        .querySelector('.button--deleteContractType')
        ?.addEventListener('click', deleteContractType)

      contractTypeContainer
        .querySelector('.button--editContractType')
        ?.addEventListener('click', openEditContractType)

      contractTypeContainer
        .querySelector('.button--addContractTypeField')
        ?.addEventListener('click', openAddContractTypeField)
      ;(
        contractTypeContainer.querySelector(
          '.button--moveContractTypeUp'
        ) as HTMLButtonElement
      ).addEventListener('click', moveContractType)
      ;(
        contractTypeContainer.querySelector(
          '.button--moveContractTypeDown'
        ) as HTMLButtonElement
      ).addEventListener('click', moveContractType)

      contractTypesContainerElement.append(contractTypeContainer)

      /*
       * Prints
       */

      const contractTypePrintContainer = document.createElement('div')

      contractTypePrintContainer.className =
        'panel container--contractTypePrintList'

      contractTypePrintContainer.dataset.contractTypeId = String(
        contractType.contractTypeId
      )

      contractTypePrintContainer.innerHTML = /* html */ `
        <div class="panel-heading">
          <div class="level is-mobile">
            <div class="level-left">
              <div class="level-item">
                <h2 class="title is-5 has-text-white">${cityssm.escapeHTML(contractType.contractType)}</h2>
              </div>
            </div>
            <div class="level-right is-hidden-print">
              <div class="level-item">
                <button class="button is-success is-small button--addContractTypePrint" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  <span>Add Print</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `

      renderContractTypePrints(
        contractTypePrintContainer,
        contractType.contractTypeId,
        contractType.contractTypePrints ?? []
      )

      contractTypePrintContainer
        .querySelector('.button--addContractTypePrint')
        ?.addEventListener('click', openAddContractTypePrint)

      contractTypePrintsContainerElement.append(contractTypePrintContainer)
    }
  }

  document
    .querySelector('#button--addContractType')
    ?.addEventListener('click', () => {
      let addCloseModalFunction: () => void

      function doAdd(submitEvent: SubmitEvent): void {
        submitEvent.preventDefault()

        cityssm.postJSON(
          `${sunrise.urlPrefix}/admin/doAddContractType`,
          submitEvent.currentTarget as HTMLFormElement,
          (responseJSON: DoAddContractTypeResponse) => {
            addCloseModalFunction()
            contractTypes = responseJSON.contractTypes
            renderContractTypes()
          }
        )
      }

      cityssm.openHtmlModal('adminContractTypes-add', {
        onshow(modalElement) {
          sunrise.populateAliases(modalElement)

          if (sunrise.portalIntegrationIsEnabled) {
            modalElement
              .querySelector('#contractTypeAdd--isAvailableOnPortal')
              ?.closest('.field')
              ?.classList.remove('is-hidden')
          }
        },
        onshown(modalElement, closeModalFunction) {
          addCloseModalFunction = closeModalFunction

          modalElement
            .querySelector<HTMLInputElement>('#contractTypeAdd--contractType')
            ?.focus()

          modalElement.querySelector('form')?.addEventListener('submit', doAdd)

          bulmaJS.toggleHtmlClipped()
        },

        onremoved() {
          bulmaJS.toggleHtmlClipped()
        }
      })
    })

  if (i18next.isInitialized) {
    renderContractTypes()
  } else {
    i18next.on('initialized', renderContractTypes)
  }
}
