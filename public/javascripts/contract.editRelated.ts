import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'
import type { i18n } from 'i18next'

import type { DoAddRelatedContractResponse } from '../../handlers/contractsPost/doAddRelatedContract.js'
import type { DoDeleteRelatedContractResponse } from '../../handlers/contractsPost/doDeleteRelatedContract.js'
import type { DoGetPossibleRelatedContractsResponse } from '../../handlers/contractsPost/doGetPossibleRelatedContracts.js'
import type { Contract } from '../../types/record.types.js'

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

  const contractId = (
    document.querySelector('#contract--contractId') as HTMLInputElement
  ).value

  const relatedContractsContainer = document.querySelector(
    '#container--relatedContracts'
  ) as HTMLDivElement

  let relatedContracts = JSON.parse(
    relatedContractsContainer.dataset.relatedContracts ?? '[]'
  ) as Contract[]

  // eslint-disable-next-line unicorn/consistent-boolean-name
  const contractEndDateIsAvailable =
    (relatedContractsContainer.dataset.contractEndDateIsAvailable ??
      'false') === 'true'

  function deleteRelatedContract(clickEvent: Event): void {
    clickEvent.preventDefault()

    const targetElement = clickEvent.currentTarget as HTMLButtonElement
    const contractRowElement = targetElement.closest(
      'tr'
    ) as HTMLTableRowElement

    const relatedContractId = contractRowElement.dataset.contractId

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Remove Related Contract',

      message: `Are you sure you want to remove this related contract?<br />
        Note that this will not delete the contract itself, only the relationship.`,
      messageIsHtml: true,

      okButton: {
        text: 'Remove Related Contract',

        callbackFunction() {
          cityssm.postJSON(
            `${sunrise.urlPrefix}/contracts/doDeleteRelatedContract`,
            {
              contractId,
              relatedContractId
            },
            (responseJSON: DoDeleteRelatedContractResponse) => {
              if (responseJSON.success) {
                relatedContracts = responseJSON.relatedContracts

                renderRelatedContracts()
              } else {
                bulmaJS.alert({
                  contextualColorName: 'danger',
                  title: 'Error Removing Related Contract',

                  message: responseJSON.errorMessage
                })
              }
            }
          )
        }
      }
    })
  }

  function renderRelatedContracts(): void {
    relatedContractsContainer.replaceChildren()

    if (relatedContracts.length === 0) {
      relatedContractsContainer.innerHTML = /* html */ `
        <div class="message is-info">
          <div class="message-body">
            There are no contracts related to this contract.
          </div>
        </div>
      `
      return
    }

    const contractsTableElement = document.createElement('table')
    contractsTableElement.className =
      'table is-striped is-fullwidth is-hoverable'

    contractsTableElement.innerHTML = /* html */ `
      <thead>
        <tr>
          <th>${cityssm.escapeHTML(i18next.t('contracts.contractType'))}</th>
          <th>${cityssm.escapeHTML(i18next.t('contracts.actionDate'))}</th>
          <th>${cityssm.escapeHTML(i18next.t('contracts.recipients'))}</th>
          <th></th>
        </tr>
      </thead>
      <tbody></tbody>
    `

    const contractsTbodyElement = contractsTableElement.querySelector(
      'tbody'
    ) as HTMLTableSectionElement

    for (const relatedContract of relatedContracts) {
      let intermentsHtml = ''

      if (relatedContract.contractInterments?.length === 0) {
        intermentsHtml = '<span class="has-text-grey">(No Interments)</span>'
      } else {
        const contractInterments = relatedContract.contractInterments ?? []
        for (const interment of contractInterments) {
          intermentsHtml += `${cityssm.escapeHTML(interment.deceasedName)}<br />`
        }
      }

      const contractRowElement = document.createElement('tr')

      contractRowElement.dataset.contractId =
        relatedContract.contractId.toString()

      let contractDateHtml: string

      if (relatedContract.funeralDate !== null) {
        contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
            <li title="Service Date">
              <span class="fa-li"><i class="fa-solid fa-place-of-worship"></i></span>
              <span>
                ${cityssm.escapeHTML(relatedContract.funeralDateString ?? '')}<br />
                <span class="is-size-7">${cityssm.escapeHTML(relatedContract.funeralTimePeriodString ?? '')}</span>
              </span>
            </li>
          </ul>`
      } else if (relatedContract.contractIsFuture) {
        contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
            <li title="Future Contract">
              <span class="fa-li"><i class="fa-solid fa-flip-horizontal fa-clock-rotate-left"></i></span>
              <span>${cityssm.escapeHTML(relatedContract.contractStartDateString)}</span>
            </li>
          </ul>`
      } else {
        contractDateHtml = /* html */ `<ul class="fa-ul ml-5">
            <li title="Contract Date">
              <span class="fa-li"><i class="fa-solid fa-play"></i></span>
              <span>${cityssm.escapeHTML(relatedContract.contractStartDateString)}</span>
            </li>
          </ul>`
      }

      // eslint-disable-next-line browser-security/no-innerhtml
      contractRowElement.innerHTML = /* html */ `
        <td>
          <a class="has-text-weight-bold"
            href="${sunrise.getContractUrl(relatedContract.contractId)}">
            ${cityssm.escapeHTML(relatedContract.contractType)}
          </a><br />
          <span class="is-size-7">#${relatedContract.contractNumber}</span>
        </td>
        <td>${contractDateHtml}</td>
        ${
          contractEndDateIsAvailable
            ? /* html */ `
              <td>
                ${
                  // eslint-disable-next-line sonarjs/no-nested-conditional
                  relatedContract.contractEndDate
                    ? relatedContract.contractEndDateString
                    : '<span class="has-text-grey">(No End Date)</span>'
                }
              </td>
            `
            : ''
        }
        <td>${intermentsHtml}</td>
        <td class="has-text-right">
          <button
            class="button is-danger is-light is-small"
            type="button"
            title="Remove Related Contract"
          >
            <span class="icon is-small">
              <i class="fa-solid fa-trash"></i>
            </span>
          </button>
        </td>
      `

      contractRowElement
        .querySelector('button')
        ?.addEventListener('click', deleteRelatedContract)

      contractsTbodyElement.append(contractRowElement)
    }

    relatedContractsContainer.replaceChildren(contractsTableElement)
  }

  if (i18next.isInitialized) {
    renderRelatedContracts()
  } else {
    i18next.on('initialized', renderRelatedContracts)
  }

  document
    .querySelector('#button--addRelatedContract')
    ?.addEventListener('click', () => {
      let modalElement: HTMLElement | undefined
      let formElement: HTMLFormElement | undefined

      let closeModalFunction: (() => void) | undefined

      function selectContract(clickEvent: Event): void {
        clickEvent.preventDefault()

        const targetElement = clickEvent.currentTarget as HTMLAnchorElement

        const selectedContractId = targetElement.dataset.contractId

        cityssm.postJSON(
          `${sunrise.urlPrefix}/contracts/doAddRelatedContract`,
          {
            contractId,
            relatedContractId: selectedContractId
          },
          (responseJSON: DoAddRelatedContractResponse) => {
            if (responseJSON.success) {
              relatedContracts = responseJSON.relatedContracts

              renderRelatedContracts()

              closeModalFunction?.()
            } else {
              bulmaJS.alert({
                contextualColorName: 'danger',
                title: 'Error Adding Related Contract',

                message: responseJSON.errorMessage
              })
            }
          }
        )
      }

      function loadContracts(formEvent?: Event): void {
        formEvent?.preventDefault()

        const containerElement = modalElement?.querySelector(
          '#resultsContainer--relatedContractSelect'
        ) as HTMLDivElement

        containerElement.innerHTML = sunrise.getLoadingParagraphHtml(
          'Loading Contracts...'
        )

        cityssm.postJSON(
          `${sunrise.urlPrefix}/contracts/doGetPossibleRelatedContracts`,
          formElement as HTMLFormElement,
          (responseJSON: DoGetPossibleRelatedContractsResponse) => {
            containerElement.innerHTML = '<div class="panel"></div>'

            for (const contract of responseJSON.contracts) {
              let intermentsHtml = ''

              if (contract.contractInterments?.length === 0) {
                intermentsHtml =
                  '<span class="has-text-grey">(No Interments)</span>'
              } else {
                const contractInterments = contract.contractInterments ?? []
                for (const interment of contractInterments) {
                  intermentsHtml += /* html */ `${cityssm.escapeHTML(interment.deceasedName)}<br />`
                }
              }

              const anchorElement = document.createElement('a')
              anchorElement.className = 'panel-block is-block is-size-7'
              anchorElement.dataset.contractId = contract.contractId.toString()

              const contractEndDateHtml = /* html */ `
                <br />
                ${
                  (contract.contractEndDateString ?? '') === ''
                    ? '<span class="has-text-grey">(No End Date)</span>'
                    : cityssm.escapeHTML(contract.contractEndDateString ?? '')
                }
              `

              // eslint-disable-next-line browser-security/no-innerhtml
              anchorElement.innerHTML = /* html */ `
                <div class="columns">
                  <div class="column is-narrow">
                    <i class="fa-solid fa-plus"></i>
                  </div>
                  <div class="column">
                    ${cityssm.escapeHTML(contract.contractType)}<br />
                    #${cityssm.escapeHTML(contract.contractNumber)}
                  </div>
                  <div class="column">
                    ${cityssm.escapeHTML(contract.burialSiteName ?? '(No Burial Site)')}
                  </div>
                  <div class="column">
                    <span title="Contract Start Date">
                      <i class="fa-solid fa-play"></i>
                      ${cityssm.escapeHTML(contract.contractStartDateString)}
                    </span>
                    ${contractEndDateIsAvailable ? contractEndDateHtml : ''}
                  </div>
                  <div class="column">
                    ${intermentsHtml}
                  </div>
                </div>
              `

              anchorElement.addEventListener('click', selectContract)

              containerElement.querySelector('.panel')?.append(anchorElement)
            }
          }
        )
      }

      cityssm.openHtmlModal('contract-addRelatedContract', {
        onshow(_modalElement) {
          modalElement = _modalElement
          formElement = modalElement.querySelector('form') as HTMLFormElement

          ;(
            formElement.querySelector(
              '#relatedContractSelect--notContractId'
            ) as HTMLInputElement
          ).value = contractId

          ;(
            formElement.querySelector(
              '#relatedContractSelect--notRelatedContractId'
            ) as HTMLInputElement
          ).value = contractId

          const searchValueElement = formElement.querySelector(
            '#relatedContractSelect--searchValue'
          ) as HTMLInputElement

          const burialSiteIdElement = document.querySelector(
            '#contract--burialSiteId'
          ) as HTMLInputElement

          let searchValue: string

          if (burialSiteIdElement.value === '') {
            searchValue =
              document.querySelector(
                '#container--contractInterments .contractInterment--deceasedName'
              )?.textContent ?? ''
          } else {
            searchValue = (
              document.querySelector(
                '#contract--burialSiteName'
              ) as HTMLInputElement
            ).value
          }

          searchValueElement.value = searchValue

          searchValueElement.addEventListener('change', loadContracts)

          loadContracts()
        },
        onshown(_modalElement, _closeModalFunction) {
          bulmaJS.toggleHtmlClipped()

          closeModalFunction = _closeModalFunction

          formElement?.addEventListener('submit', loadContracts)
        },

        onremoved() {
          bulmaJS.toggleHtmlClipped()
        }
      })
    })
}
