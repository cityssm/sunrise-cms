import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'

import type { DoSearchBurialSitesResponse } from '../../handlers/burialSitesPost/doSearchBurialSites.js'
import type { DoSearchContractsResponse } from '../../handlers/contractsPost/doSearchContracts.js'
import type { DoAddWorkOrderBurialSiteResponse } from '../../handlers/workOrdersPost/doAddWorkOrderBurialSite.js'
import type { DoAddWorkOrderContractResponse } from '../../handlers/workOrdersPost/doAddWorkOrderContract.js'
import type { DoDeleteWorkOrderBurialSiteResponse } from '../../handlers/workOrdersPost/doDeleteWorkOrderBurialSite.js'
import type { DoDeleteWorkOrderContractResponse } from '../../handlers/workOrdersPost/doDeleteWorkOrderContract.js'
import type { DoUpdateBurialSiteStatusResponse } from '../../handlers/workOrdersPost/doUpdateBurialSiteStatus.js'
import type {
  BurialSite,
  BurialSiteStatus,
  Contract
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

  const burialSitesContainerElement = document.querySelector(
    '#container--burialSites'
  ) as HTMLElement

  let workOrderBurialSites = JSON.parse(
    burialSitesContainerElement.dataset.workOrderBurialSites ?? '[]'
  ) as BurialSite[]

  const burialSiteStatuses = JSON.parse(
    burialSitesContainerElement.dataset.burialSiteStatuses ?? '[]'
  ) as BurialSiteStatus[]

  const contractsContainerElement = document.querySelector(
    '#container--contracts'
  ) as HTMLElement

  let workOrderContracts = JSON.parse(
    contractsContainerElement.dataset.workOrderContracts ?? '[]'
  ) as Contract[]

  // eslint-disable-next-line unicorn/consistent-boolean-name
  const contractEndDateIsAvailable =
    contractsContainerElement.dataset.contractEndDateIsAvailable === 'true'

  function deleteContract(clickEvent: Event): void {
    const { contractId } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--contract'
      ) as HTMLElement
    ).dataset

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderContract`,
        {
          contractId,
          workOrderId
        },
        (responseJSON: DoDeleteWorkOrderContractResponse) => {
          if (responseJSON.success) {
            workOrderContracts = responseJSON.workOrderContracts
            renderRelatedBurialSitesAndContracts()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Deleting Contract Relationship',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Contract Relationship',

      message: `Are you sure you want to remove the relationship to this contract record from this work order?
        Note that the contract will remain.`,

      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Delete Relationship'
      }
    })
  }

  function addBurialSite(
    burialSiteId: number | string,
    callbackFunction?: (success: boolean) => void
  ): void {
    cityssm.postJSON(
      `${sunrise.urlPrefix}/work-orders/doAddWorkOrderBurialSite`,
      {
        burialSiteId,
        workOrderId
      },
      (responseJSON: DoAddWorkOrderBurialSiteResponse) => {
        if (responseJSON.success) {
          workOrderBurialSites = responseJSON.workOrderBurialSites
          renderRelatedBurialSitesAndContracts()
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: 'Error Adding Burial Site',

            message: responseJSON.errorMessage
          })
        }

        if (callbackFunction !== undefined) {
          callbackFunction(responseJSON.success)
        }
      }
    )
  }

  function addContract(
    contractId: number | string,
    callbackFunction?: (success?: boolean) => void
  ): void {
    cityssm.postJSON(
      `${sunrise.urlPrefix}/work-orders/doAddWorkOrderContract`,
      {
        contractId,
        workOrderId
      },
      (responseJSON: DoAddWorkOrderContractResponse) => {
        if (responseJSON.success) {
          workOrderContracts = responseJSON.workOrderContracts
          renderRelatedBurialSitesAndContracts()
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: 'Error Adding Contract',

            message: responseJSON.errorMessage
          })
        }

        callbackFunction?.(responseJSON.success)
      }
    )
  }

  function addBurialSiteFromContract(clickEvent: Event): void {
    const burialSiteId =
      (clickEvent.currentTarget as HTMLElement).dataset.burialSiteId ?? ''
    addBurialSite(burialSiteId)
  }

  function buildRelatedContractElement(contract: Contract): HTMLElement {
    const rowElement = document.createElement('tr')

    rowElement.className = 'container--contract'
    rowElement.dataset.contractId = contract.contractId.toString()

    const hasBurialSiteRecord =
      (contract.burialSiteId ?? '') !== '' &&
      workOrderBurialSites.some(
        (burialSite) => contract.burialSiteId === burialSite.burialSiteId
      )

    let contractIcon =
      '<i class="fa-solid fa-stop" title="Previous Contract"></i>'

    if (contract.contractIsFuture) {
      contractIcon =
        '<i class="fa-solid fa-fast-forward" title="Future Contract"></i>'
    } else if (contract.contractIsActive) {
      contractIcon = '<i class="fa-solid fa-play" title="Current Contract"></i>'
    }

    // eslint-disable-next-line browser-security/no-innerhtml
    rowElement.innerHTML = /* html */ `
      ${
        contractEndDateIsAvailable
          ? /* html */ `
            <td class="is-width-1 has-text-centered">
              ${contractIcon}
            </td>
          `
          : ''
      }
      <td>
        <a class="has-text-weight-bold" href="${sunrise.getContractUrl(contract.contractId)}">
          ${cityssm.escapeHTML(contract.contractType)}
        </a><br />
        <span class="is-size-7">#${cityssm.escapeHTML(contract.contractNumber)}</span>
      </td>
    `

    if (contract.burialSiteId === null || contract.burialSiteId === undefined) {
      rowElement.insertAdjacentHTML(
        'beforeend',
        '<td><span class="has-text-grey">(No Burial Site)</span></td>'
      )
    } else {
      // eslint-disable-next-line browser-security/no-innerhtml
      rowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            ${cityssm.escapeHTML(contract.burialSiteName ?? '')}
            ${
              (contract.cemeteryName ?? '') === ''
                ? ''
                : /* html */ `<br /><span class="is-size-7 has-text-grey">${cityssm.escapeHTML(contract.cemeteryName ?? '')}</span>`
            }
            ${
              hasBurialSiteRecord
                ? ''
                : /* html */ `
                  <button
                    class="button is-small is-light is-success button--addBurialSite"
                    data-burial-site-id="${contract.burialSiteId.toString()}"
                    type="button"
                    title="Add Burial Site"
                  >
                    <span class="icon"><i class="fa-solid fa-plus"></i></span>
                  </button>
                `
            }
          </td>
        `
      )
    }

    const serviceDetailsHtml: string[] = []

    if (contract.funeralDateString) {
      serviceDetailsHtml.push(/* html */ `
        <li title="Service Date">
          <span class="fa-li"><i class="fa-regular fa-calendar-days" aria-label="Service Date"></i></span>
          ${cityssm.escapeHTML(contract.funeralDateString)}
          ${
            contract.funeralTime === null ||
            contract.funeralTime === undefined ||
            contract.funeralTime === 0
              ? ''
              : `<span class="is-nowrap">${cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')}</span>`
          }
        </li>
      `)
    }

    if ((contract.funeralHomeName ?? '') !== '') {
      serviceDetailsHtml.push(/* html */ `
        <li title="Funeral Home">
          <span class="fa-li"><i class="fa-solid fa-place-of-worship" aria-label="Funeral Home"></i></span>
          ${cityssm.escapeHTML(contract.funeralHomeName ?? '')}
        </li>
      `)
    }

    if ((contract.funeralDirectorName ?? '') !== '') {
      serviceDetailsHtml.push(/* html */ `
        <li title="Funeral Director">
          <span class="fa-li"><i class="fa-solid fa-user-tie" aria-label="Funeral Director"></i></span>
          ${cityssm.escapeHTML(contract.funeralDirectorName ?? '')}
        </li>
      `)
    }

    if ((contract.directionOfArrival ?? '') !== '') {
      serviceDetailsHtml.push(/* html */ `
        <li title="Direction of Arrival">
          <span class="fa-li"><i class="fa-solid fa-compass" aria-label="Direction of Arrival"></i></span>
          ${cityssm.escapeHTML(contract.directionOfArrivalDescription ?? '')}
          <span class="tag">${cityssm.escapeHTML(contract.directionOfArrival ?? '')}</span>
        </li>
      `)
    }

    if ((contract.committalType ?? '') !== '') {
      serviceDetailsHtml.push(/* html */ `
        <li title="Committal Type">
          <span class="fa-li"><i class="fa-solid fa-flag" aria-label="Committal Type"></i></span>
          ${cityssm.escapeHTML(contract.committalType ?? '')}
        </li>
      `)
    }

    const recipientHtml: string[] = []
    const contractInterments = contract.contractInterments ?? []

    for (const interment of contractInterments) {
      const details: string[] = []

      if (interment.intermentContainerType) {
        details.push(cityssm.escapeHTML(interment.intermentContainerType))
      }

      if (interment.intermentDepth) {
        details.push(cityssm.escapeHTML(interment.intermentDepth))
      }

      recipientHtml.push(/* html */ `
        <li title="Recipient">
          <span class="fa-li"><i class="fa-solid fa-user" aria-label="Recipient"></i></span>
          ${cityssm.escapeHTML(interment.deceasedName)}
          ${
            details.length > 0
              ? /* html */ `<br /><span class="is-size-7 has-text-grey">${details.join(' · ')}</span>`
              : ''
          }
        </li>
      `)
    }

    // eslint-disable-next-line browser-security/no-innerhtml
    rowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          ${serviceDetailsHtml.length > 0 ? `<ul class="fa-ul ml-5">${serviceDetailsHtml.join('')}</ul>` : '<span class="has-text-grey">-</span>'}
        </td>
      `
    )

    if (contractEndDateIsAvailable) {
      rowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            ${
              contract.contractEndDate === null ||
              contract.contractEndDate === undefined
                ? '<span class="has-text-grey">(No End Date)</span>'
                : cityssm.escapeHTML(contract.contractEndDateString ?? '')
            }
          </td>
        `
      )
    }

    const recipientCellHtml =
      recipientHtml.length > 0
        ? `<ul class="fa-ul ml-5">${recipientHtml.join('')}</ul>`
        : '<span class="has-text-grey">-</span>'

    // eslint-disable-next-line browser-security/no-innerhtml
    rowElement.insertAdjacentHTML(
      'beforeend',
      /* html */ `
        <td>
          ${recipientCellHtml}
        </td>
        <td>
          <button
            class="button is-small is-light is-danger button--deleteContract"
            type="button"
            title="Delete Relationship"
          >
            <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
          </button>
        </td>
      `
    )

    rowElement
      .querySelector('.button--addBurialSite')
      ?.addEventListener('click', addBurialSiteFromContract)

    rowElement
      .querySelector('.button--deleteContract')
      ?.addEventListener('click', deleteContract)

    return rowElement
  }

  function renderRelatedContracts(): void {
    ;(
      document.querySelector(
        ".tabs a[href='#relatedTab--contracts'] .tag"
      ) as HTMLElement
    ).textContent = workOrderContracts.length.toString()

    if (workOrderContracts.length === 0) {
      contractsContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">There are no contracts associated with this work order.</p>
        </div>
      `

      return
    }

    contractsContainerElement.innerHTML = /* html */ `
      <table class="table is-fullwidth is-striped is-hoverable">
        <thead>
          <tr>
            ${contractEndDateIsAvailable ? '<th class="has-width-1"></th>' : ''}
            <th>Contract Type</th>
            <th>Burial Site</th>
            <th>Service Details</th>
            ${contractEndDateIsAvailable ? '<th>End Date</th>' : ''}
            <th>Recipient</th>
            <th class="has-width-1"></th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `

    for (const contract of workOrderContracts) {
      const rowElement = buildRelatedContractElement(contract)

      contractsContainerElement.querySelector('tbody')?.append(rowElement)
    }
  }

  function openEditBurialSiteStatus(clickEvent: Event): void {
    const burialSiteId = Math.trunc(
      Number(
        (
          (clickEvent.currentTarget as HTMLElement).closest(
            '.container--burialSite'
          ) as HTMLElement
        ).dataset.burialSiteId ?? ''
      )
    )

    const burialSite = workOrderBurialSites.find(
      (potentialBurialSite) => potentialBurialSite.burialSiteId === burialSiteId
    ) as BurialSite

    let editCloseModalFunction: () => void

    function doUpdateBurialSiteStatus(submitEvent: SubmitEvent): void {
      submitEvent.preventDefault()

      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doUpdateBurialSiteStatus`,
        submitEvent.currentTarget as HTMLFormElement,
        (responseJSON: DoUpdateBurialSiteStatusResponse) => {
          if (responseJSON.success) {
            workOrderBurialSites = responseJSON.workOrderBurialSites
            renderRelatedBurialSitesAndContracts()
            editCloseModalFunction()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Deleting Relationship',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('burialSite-editBurialSiteStatus', {
      onshow(modalElement) {
        sunrise.populateAliases(modalElement)
        ;(
          modalElement.querySelector(
            '#burialSiteStatusEdit--burialSiteId'
          ) as HTMLInputElement
        ).value = burialSiteId.toString()
        ;(
          modalElement.querySelector(
            '#burialSiteStatusEdit--burialSiteName'
          ) as HTMLInputElement
        ).value = burialSite.burialSiteName

        const burialSiteStatusElement = modalElement.querySelector(
          '#burialSiteStatusEdit--burialSiteStatusId'
        ) as HTMLSelectElement

        let isStatusFound = false

        for (const burialSiteStatus of burialSiteStatuses) {
          const optionElement = document.createElement('option')
          optionElement.value = burialSiteStatus.burialSiteStatusId.toString()
          optionElement.textContent = burialSiteStatus.burialSiteStatus

          if (
            burialSiteStatus.burialSiteStatusId ===
            burialSite.burialSiteStatusId
          ) {
            isStatusFound = true
          }

          burialSiteStatusElement.append(optionElement)
        }

        if (
          !isStatusFound &&
          burialSite.burialSiteStatusId !== undefined &&
          burialSite.burialSiteStatusId !== null
        ) {
          const optionElement = document.createElement('option')
          optionElement.value = burialSite.burialSiteStatusId.toString()
          optionElement.textContent = burialSite.burialSiteStatus ?? ''
          burialSiteStatusElement.append(optionElement)
        }

        if (
          burialSite.burialSiteStatusId !== undefined &&
          burialSite.burialSiteStatusId !== null
        ) {
          burialSiteStatusElement.value =
            burialSite.burialSiteStatusId.toString()
        }

        modalElement.querySelector('form')?.insertAdjacentHTML(
          'beforeend',
          /* html */ `
            <input
              name="workOrderId"
              type="hidden"
              value="${cityssm.escapeHTML(workOrderId)}" />
          `
        )
      },
      onshown(modalElement, closeModalFunction) {
        editCloseModalFunction = closeModalFunction

        bulmaJS.toggleHtmlClipped()

        modalElement
          .querySelector('form')
          ?.addEventListener('submit', doUpdateBurialSiteStatus)
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
      }
    })
  }

  function deleteBurialSite(clickEvent: Event): void {
    const { burialSiteId } = (
      (clickEvent.currentTarget as HTMLElement).closest(
        '.container--burialSite'
      ) as HTMLElement
    ).dataset

    function doDelete(): void {
      cityssm.postJSON(
        `${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderBurialSite`,
        {
          burialSiteId,
          workOrderId
        },
        (responseJSON: DoDeleteWorkOrderBurialSiteResponse) => {
          if (responseJSON.success) {
            workOrderBurialSites = responseJSON.workOrderBurialSites
            renderRelatedBurialSitesAndContracts()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              title: 'Error Deleting Burial Site Relationship',

              message: responseJSON.errorMessage
            })
          }
        }
      )
    }

    bulmaJS.confirm({
      contextualColorName: 'warning',
      title: 'Delete Burial Site Relationship',

      message: `Are you sure you want to remove the relationship to this burial site from this work order?
        Note that the record will remain.`,

      okButton: {
        callbackFunction: doDelete,
        text: 'Yes, Delete Relationship'
      }
    })
  }

  function renderRelatedBurialSites(): void {
    ;(
      document.querySelector(
        ".tabs a[href='#relatedTab--burialSites'] .tag"
      ) as HTMLElement
    ).textContent = workOrderBurialSites.length.toString()

    if (workOrderBurialSites.length === 0) {
      burialSitesContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">There are no burial sites associated with this work order.</p>
        </div>
      `

      return
    }

    burialSitesContainerElement.innerHTML = /* html */ `
      <table class="table is-fullwidth is-striped is-hoverable">
        <thead>
          <tr>
            <th>Burial Site</th>
            <th>Cemetery</th>
            <th>Burial Site Type</th>
            <th>Status</th>
            <th class="has-width-1"></th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `

    for (const burialSite of workOrderBurialSites) {
      const rowElement = document.createElement('tr')
      rowElement.className = 'container--burialSite'

      rowElement.dataset.burialSiteId = burialSite.burialSiteId.toString()

      rowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            <a class="has-text-weight-bold" href="${sunrise.getBurialSiteUrl(burialSite.burialSiteId)}">
              ${cityssm.escapeHTML(burialSite.burialSiteName)}
            </a>
          </td>
          <td>
            ${cityssm.escapeHTML(burialSite.cemeteryName ?? '')}
          </td>
          <td>
            ${cityssm.escapeHTML(burialSite.burialSiteType ?? '')}
          </td>
        `
      )

      rowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td>
            ${
              burialSite.burialSiteStatusId === undefined ||
              burialSite.burialSiteStatusId === null
                ? '<span class="has-text-grey">(No Status)</span>'
                : cityssm.escapeHTML(burialSite.burialSiteStatus ?? '')
            }
          </td>
        `
      )

      rowElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <td class="has-text-right">
            <button
              class="button is-small mb-1 is-light is-info button--editBurialSiteStatus"
              type="button"
              title="Update Status"
            >
              <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
            </button>
            <button
              class="button is-small is-light is-danger button--deleteBurialSite"
              type="button"
              title="Delete Relationship"
            >
              <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
            </button>
          </td>
        `
      )

      rowElement
        .querySelector('.button--editBurialSiteStatus')
        ?.addEventListener('click', openEditBurialSiteStatus)

      rowElement
        .querySelector('.button--deleteBurialSite')
        ?.addEventListener('click', deleteBurialSite)

      burialSitesContainerElement.querySelector('tbody')?.append(rowElement)
    }
  }

  function renderContractMilestones(): void {
    const contractMilestonesPanelElement = document.querySelector<HTMLElement>(
      '#panel--contractMilestones'
    )

    if (contractMilestonesPanelElement === null) {
      return
    }

    for (const panelBlockElement of contractMilestonesPanelElement.querySelectorAll(
      '.panel-block'
    )) {
      panelBlockElement.remove()
    }

    const workOrderOpenDateStringElement =
      document.querySelector<HTMLInputElement>(
        '#workOrderEdit--workOrderOpenDateString'
      )
    const workOrderCloseDateStringElement =
      document.querySelector<HTMLInputElement>(
        '#workOrderEdit--workOrderCloseDateString'
      )

    const workOrderOpenDateValue = workOrderOpenDateStringElement?.value ?? ''
    const workOrderCloseDateValue = workOrderCloseDateStringElement?.value ?? ''

    const workOrderOpenDateNumber =
      workOrderOpenDateValue === ''
        ? undefined
        : Number(workOrderOpenDateValue.replaceAll('-', ''))

    const workOrderCloseDateNumber =
      workOrderCloseDateValue === ''
        ? undefined
        : Number(workOrderCloseDateValue.replaceAll('-', ''))

    let hasContractMilestones = false

    for (const contract of workOrderContracts) {
      if (
        contract.funeralDate === null ||
        contract.funeralDate === undefined ||
        (workOrderOpenDateNumber !== undefined &&
          contract.funeralDate < workOrderOpenDateNumber)
      ) {
        continue
      }

      if (
        workOrderCloseDateNumber !== undefined &&
        contract.funeralDate > workOrderCloseDateNumber
      ) {
        continue
      }

      hasContractMilestones = true

      const milestoneElement = document.createElement('div')
      milestoneElement.className = 'panel-block is-block'

      milestoneElement.innerHTML = /* html */ `<p class="mb-4">
          <strong>Service Date</strong><br />
          ${cityssm.escapeHTML(contract.funeralDateString ?? '')}
          ${
            contract.funeralTime === null ||
            contract.funeralTime === undefined ||
            contract.funeralTime === 0
              ? ''
              : cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')
          }<br />
          ${cityssm.escapeHTML(contract.funeralHomeName ?? '')}
        </p>
        ${
          (contract.directionOfArrival ?? '') === ''
            ? ''
            : /* html */ `<p class="mb-4">
                <strong>Direction of Arrival</strong><br />
                ${cityssm.escapeHTML(contract.directionOfArrivalDescription ?? '')}
                <span class="tag">${cityssm.escapeHTML(contract.directionOfArrival ?? '')}</span><br />
              </p>`
        }
        ${
          (contract.committalType ?? '') === ''
            ? ''
            : /* html */ `
              <p class="mb-4">
                <strong>Committal Type</strong><br />
                ${cityssm.escapeHTML(contract.committalType ?? '')}<br />
              </p>
            `
        }
      `

      contractMilestonesPanelElement.append(milestoneElement)
    }

    if (!hasContractMilestones) {
      contractMilestonesPanelElement.insertAdjacentHTML(
        'beforeend',
        /* html */ `
          <div class="panel-block is-block">
            <p class="has-text-grey">No relevant contract milestones available.</p>
          </div>
        `
      )
    }
  }

  function renderRelatedBurialSitesAndContracts(): void {
    renderRelatedContracts()
    renderRelatedBurialSites()
    renderContractMilestones()
  }

  renderRelatedBurialSitesAndContracts()

  function doAddContract(clickEvent: Event): void {
    const rowElement = (clickEvent.currentTarget as HTMLElement).closest(
      'tr'
    ) as HTMLTableRowElement

    const contractId = rowElement.dataset.contractId ?? ''

    addContract(contractId, (success = false) => {
      if (success) {
        rowElement.remove()
      }
    })
  }

  document
    .querySelector('#button--addContract')
    ?.addEventListener('click', (addClickEvent) => {
      addClickEvent.preventDefault()

      let searchFormElement: HTMLFormElement
      let searchResultsContainerElement: HTMLElement

      function doSearch(event?: Event): void {
        event?.preventDefault()

        searchResultsContainerElement.innerHTML =
          sunrise.getLoadingParagraphHtml('Searching...')

        cityssm.postJSON(
          `${sunrise.urlPrefix}/contracts/doSearchContracts`,
          searchFormElement,
          (responseJSON: DoSearchContractsResponse) => {
            if (responseJSON.contracts.length === 0) {
              searchResultsContainerElement.innerHTML = /* html */ `
                <div class="message is-info">
                  <p class="message-body">There are no records that meet the search criteria.</p>
                </div>
              `

              return
            }

            searchResultsContainerElement.innerHTML = /* html */ `
              <table class="table is-fullwidth is-striped is-hoverable">
                <thead>
                  <tr>
                    <th class="has-width-1"></th>
                    <th>Contract Type</th>
                    <th>Burial Site</th>
                    <th>Contract Date</th>
                    ${contractEndDateIsAvailable ? '<th>End Date</th>' : ''}
                    <th>Interments</th>
                  </tr>
                </thead>
                <tbody></tbody>
              </table>
            `

            for (const contract of responseJSON.contracts) {
              const rowElement = document.createElement('tr')
              rowElement.className = 'container--contract'
              rowElement.dataset.contractId = contract.contractId.toString()

              rowElement.innerHTML = /* html */ `
                <td class="has-text-centered">
                  <button class="button is-small is-success button--addContract" type="button" title="Add">
                    <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  </button>
                </td>
                <td class="has-text-weight-bold">
                  ${cityssm.escapeHTML(contract.contractType)}
                </td>
              `

              if (
                contract.burialSiteId === null ||
                contract.burialSiteId === undefined
              ) {
                rowElement.insertAdjacentHTML(
                  'beforeend',
                  '<td><span class="has-text-grey">(No Burial Site)</span></td>'
                )
              } else {
                rowElement.insertAdjacentHTML(
                  'beforeend',
                  /* html */ `
                    <td>
                      ${cityssm.escapeHTML(contract.burialSiteName ?? '')}
                    </td>
                  `
                )
              }

              const intermentCount = contract.contractInterments?.length ?? 0

              const intermentsHtml =
                intermentCount === 0
                  ? /* html */ `
                    <span class="has-text-grey">
                      (No Recipients)
                    </span>
                  `
                  : cityssm.escapeHTML(
                      contract.contractInterments?.[0].deceasedName ?? ''
                    ) +
                    // eslint-disable-next-line sonarjs/no-nested-conditional
                    (intermentCount > 1
                      ? ` plus ${(intermentCount - 1).toString()}`
                      : '')

              rowElement.insertAdjacentHTML(
                'beforeend',
                /* html */ `
                  <td>
                    ${cityssm.escapeHTML(contract.contractStartDateString)}
                  </td>
                `
              )

              if (contractEndDateIsAvailable) {
                rowElement.insertAdjacentHTML(
                  'beforeend',
                  /* html */ `
                    <td>
                      ${
                        contract.contractEndDate === null ||
                        contract.contractEndDate === undefined
                          ? '<span class="has-text-grey">(No End Date)</span>'
                          : cityssm.escapeHTML(
                              contract.contractEndDateString ?? ''
                            )
                      }
                    </td>
                  `
                )
              }

              // eslint-disable-next-line browser-security/no-innerhtml
              rowElement.insertAdjacentHTML(
                'beforeend',
                /* html */ `
                  <td>${intermentsHtml}</td>
                `
              )

              rowElement
                .querySelector('.button--addContract')
                ?.addEventListener('click', doAddContract)

              searchResultsContainerElement
                .querySelector('tbody')
                ?.append(rowElement)
            }
          }
        )
      }

      cityssm.openHtmlModal('workOrder-addContract', {
        onshow(modalElement) {
          sunrise.populateAliases(modalElement)

          searchFormElement = modalElement.querySelector(
            'form'
          ) as HTMLFormElement

          searchResultsContainerElement = modalElement.querySelector(
            '#resultsContainer--contractAdd'
          ) as HTMLElement
          ;(
            modalElement.querySelector(
              '#contractSearch--notWorkOrderId'
            ) as HTMLInputElement
          ).value = workOrderId
          ;(
            modalElement.querySelector(
              '#contractSearch--contractEffectiveDateString'
            ) as HTMLInputElement
          ).value = (
            document.querySelector(
              '#workOrderEdit--workOrderOpenDateString'
            ) as HTMLInputElement
          ).value

          doSearch()
        },
        onshown(modalElement) {
          bulmaJS.toggleHtmlClipped()

          const deceasedNameElement = modalElement.querySelector(
            '#contractSearch--deceasedName'
          ) as HTMLInputElement

          deceasedNameElement.addEventListener('change', doSearch)
          deceasedNameElement.focus()
          ;(
            modalElement.querySelector(
              '#contractSearch--burialSiteName'
            ) as HTMLInputElement
          ).addEventListener('change', doSearch)

          searchFormElement.addEventListener('submit', doSearch)
        },

        onremoved() {
          bulmaJS.toggleHtmlClipped()
          ;(
            document.querySelector('#button--addContract') as HTMLButtonElement
          ).focus()
        }
      })
    })

  function doAddBurialSite(clickEvent: Event): void {
    const rowElement = (clickEvent.currentTarget as HTMLElement).closest(
      'tr'
    ) as HTMLTableRowElement

    const burialSiteId = rowElement.dataset.burialSiteId ?? ''

    addBurialSite(burialSiteId, (success) => {
      if (success) {
        rowElement.remove()
      }
    })
  }

  document
    .querySelector('#button--addBurialSite')
    ?.addEventListener('click', (addClickEvent) => {
      addClickEvent.preventDefault()

      let searchFormElement: HTMLFormElement
      let searchResultsContainerElement: HTMLElement

      function doSearch(event?: Event): void {
        event?.preventDefault()

        searchResultsContainerElement.innerHTML =
          sunrise.getLoadingParagraphHtml('Searching...')

        cityssm.postJSON(
          `${sunrise.urlPrefix}/burial-sites/doSearchBurialSites`,
          searchFormElement,
          (responseJSON: DoSearchBurialSitesResponse) => {
            if (responseJSON.burialSites.length === 0) {
              searchResultsContainerElement.innerHTML = /* html */ `
                <div class="message is-info">
                  <p class="message-body">There are no records that meet the search criteria.</p>
                </div>
              `

              return
            }

            searchResultsContainerElement.innerHTML = /* html */ `
              <table class="table is-fullwidth is-striped is-hoverable">
                <thead>
                  <tr>
                    <th class="has-width-1"></th>
                    <th>Burial Site</th>
                    <th>Cemetery</th>
                    <th>Burial Site Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody></tbody>
              </table>
            `

            for (const burialSite of responseJSON.burialSites) {
              const rowElement = document.createElement('tr')
              rowElement.className = 'container--burialSite'
              rowElement.dataset.burialSiteId =
                burialSite.burialSiteId.toString()

              rowElement.innerHTML = /* html */ `
                <td class="has-text-centered">
                  <button class="button is-small is-success button--addBurialSite" type="button" title="Add">
                    <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  </button>
                </td>
                <td class="has-text-weight-bold">
                  ${cityssm.escapeHTML(burialSite.burialSiteName)}
                </td>
                <td>
                  ${cityssm.escapeHTML(burialSite.cemeteryName ?? '')}
                </td>
                <td>
                  ${cityssm.escapeHTML(burialSite.burialSiteType ?? '')}
                </td>
                <td>
                  ${cityssm.escapeHTML(burialSite.burialSiteStatus ?? '')}
                </td>
              `

              rowElement
                .querySelector('.button--addBurialSite')
                ?.addEventListener('click', doAddBurialSite)

              searchResultsContainerElement
                .querySelector('tbody')
                ?.append(rowElement)
            }
          }
        )
      }

      cityssm.openHtmlModal('workOrder-addBurialSite', {
        onshow(modalElement) {
          sunrise.populateAliases(modalElement)

          searchFormElement = modalElement.querySelector(
            'form'
          ) as HTMLFormElement

          searchResultsContainerElement = modalElement.querySelector(
            '#resultsContainer--burialSiteAdd'
          ) as HTMLElement
          ;(
            modalElement.querySelector(
              '#burialSiteSearch--notWorkOrderId'
            ) as HTMLInputElement
          ).value = workOrderId

          const burialSiteStatusElement = modalElement.querySelector(
            '#burialSiteSearch--burialSiteStatusId'
          ) as HTMLSelectElement

          for (const burialSiteStatus of burialSiteStatuses) {
            const optionElement = document.createElement('option')
            optionElement.value = burialSiteStatus.burialSiteStatusId.toString()
            optionElement.textContent = burialSiteStatus.burialSiteStatus
            burialSiteStatusElement.append(optionElement)
          }

          doSearch()
        },
        onshown(modalElement) {
          bulmaJS.toggleHtmlClipped()

          const burialSiteNameElement = modalElement.querySelector(
            '#burialSiteSearch--burialSiteName'
          ) as HTMLInputElement

          burialSiteNameElement.addEventListener('change', doSearch)
          burialSiteNameElement.focus()

          modalElement
            .querySelector('#burialSiteSearch--burialSiteStatusId')
            ?.addEventListener('change', doSearch)

          searchFormElement.addEventListener('submit', doSearch)
        },

        onremoved() {
          bulmaJS.toggleHtmlClipped()
          ;(
            document.querySelector(
              '#button--addBurialSite'
            ) as HTMLButtonElement
          ).focus()
        }
      })
    })
}
