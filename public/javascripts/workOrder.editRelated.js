{
    const { sunrise } = exports;
    const workOrderId = document.querySelector('#workOrderEdit--workOrderId').value;
    const burialSitesContainerElement = document.querySelector('#container--burialSites');
    let workOrderBurialSites = JSON.parse(burialSitesContainerElement.dataset.workOrderBurialSites ?? '[]');
    const burialSiteStatuses = JSON.parse(burialSitesContainerElement.dataset.burialSiteStatuses ?? '[]');
    const contractsContainerElement = document.querySelector('#container--contracts');
    let workOrderContracts = JSON.parse(contractsContainerElement.dataset.workOrderContracts ?? '[]');
    const contractEndDateIsAvailable = contractsContainerElement.dataset.contractEndDateIsAvailable === 'true';
    function deleteContract(clickEvent) {
        const { contractId } = clickEvent.currentTarget.closest('.container--contract').dataset;
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderContract`, {
                contractId,
                workOrderId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    workOrderContracts = responseJSON.workOrderContracts;
                    renderRelatedBurialSitesAndContracts();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Contract Relationship',
                        message: responseJSON.errorMessage
                    });
                }
            });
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
        });
    }
    function addBurialSite(burialSiteId, callbackFunction) {
        cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doAddWorkOrderBurialSite`, {
            burialSiteId,
            workOrderId
        }, (responseJSON) => {
            if (responseJSON.success) {
                workOrderBurialSites = responseJSON.workOrderBurialSites;
                renderRelatedBurialSitesAndContracts();
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: 'Error Adding Burial Site',
                    message: responseJSON.errorMessage
                });
            }
            if (callbackFunction !== undefined) {
                callbackFunction(responseJSON.success);
            }
        });
    }
    function addContract(contractId, callbackFunction) {
        cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doAddWorkOrderContract`, {
            contractId,
            workOrderId
        }, (responseJSON) => {
            if (responseJSON.success) {
                workOrderContracts = responseJSON.workOrderContracts;
                renderRelatedBurialSitesAndContracts();
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: 'Error Adding Contract',
                    message: responseJSON.errorMessage
                });
            }
            callbackFunction?.(responseJSON.success);
        });
    }
    function addBurialSiteFromContract(clickEvent) {
        const burialSiteId = clickEvent.currentTarget.dataset.burialSiteId ?? '';
        addBurialSite(burialSiteId);
    }
    function buildRelatedContractElement(contract) {
        const rowElement = document.createElement('tr');
        rowElement.className = 'container--contract';
        rowElement.dataset.contractId = contract.contractId.toString();
        const hasBurialSiteRecord = (contract.burialSiteId ?? '') !== '' &&
            workOrderBurialSites.some((burialSite) => contract.burialSiteId === burialSite.burialSiteId);
        let contractIcon = '<i class="fa-solid fa-stop" title="Previous Contract"></i>';
        if (contract.contractIsFuture) {
            contractIcon =
                '<i class="fa-solid fa-fast-forward" title="Future Contract"></i>';
        }
        else if (contract.contractIsActive) {
            contractIcon = '<i class="fa-solid fa-play" title="Current Contract"></i>';
        }
        rowElement.innerHTML = `
      ${contractEndDateIsAvailable
            ? `
            <td class="is-width-1 has-text-centered">
              ${contractIcon}
            </td>
          `
            : ''}
      <td>
        <a class="has-text-weight-bold" href="${sunrise.getContractUrl(contract.contractId)}">
          ${cityssm.escapeHTML(contract.contractType)}
        </a><br />
        <span class="is-size-7">#${cityssm.escapeHTML(contract.contractNumber)}</span>
      </td>
    `;
        if (contract.burialSiteId === null || contract.burialSiteId === undefined) {
            rowElement.insertAdjacentHTML('beforeend', '<td><span class="has-text-grey">(No Burial Site)</span></td>');
        }
        else {
            rowElement.insertAdjacentHTML('beforeend', `
          <td>
            ${cityssm.escapeHTML(contract.burialSiteName ?? '')}
            ${(contract.cemeteryName ?? '') === ''
                ? ''
                : `<br /><span class="is-size-7 has-text-grey">${cityssm.escapeHTML(contract.cemeteryName ?? '')}</span>`}
            ${hasBurialSiteRecord
                ? ''
                : `
                  <button
                    class="button is-small is-light is-success button--addBurialSite"
                    data-burial-site-id="${contract.burialSiteId.toString()}"
                    type="button"
                    title="Add Burial Site"
                  >
                    <span class="icon"><i class="fa-solid fa-plus"></i></span>
                  </button>
                `}
          </td>
        `);
        }
        const serviceDetailsHtml = [];
        if (contract.funeralDateString) {
            serviceDetailsHtml.push(`
        <li title="Service Date">
          <span class="fa-li"><i class="fa-regular fa-calendar-days" aria-label="Service Date"></i></span>
          ${cityssm.escapeHTML(contract.funeralDateString)}
          ${contract.funeralTime === null ||
                contract.funeralTime === undefined ||
                contract.funeralTime === 0
                ? ''
                : `<span class="is-nowrap">${cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')}</span>`}
        </li>
      `);
        }
        if ((contract.funeralHomeName ?? '') !== '') {
            serviceDetailsHtml.push(`
        <li title="Funeral Home">
          <span class="fa-li"><i class="fa-solid fa-place-of-worship" aria-label="Funeral Home"></i></span>
          ${cityssm.escapeHTML(contract.funeralHomeName ?? '')}
        </li>
      `);
        }
        if ((contract.funeralDirectorName ?? '') !== '') {
            serviceDetailsHtml.push(`
        <li title="Funeral Director">
          <span class="fa-li"><i class="fa-solid fa-user-tie" aria-label="Funeral Director"></i></span>
          ${cityssm.escapeHTML(contract.funeralDirectorName ?? '')}
        </li>
      `);
        }
        if ((contract.directionOfArrival ?? '') !== '') {
            serviceDetailsHtml.push(`
        <li title="Direction of Arrival">
          <span class="fa-li"><i class="fa-solid fa-compass" aria-label="Direction of Arrival"></i></span>
          ${cityssm.escapeHTML(contract.directionOfArrivalDescription ?? '')}
          <span class="tag">${cityssm.escapeHTML(contract.directionOfArrival ?? '')}</span>
        </li>
      `);
        }
        if ((contract.committalType ?? '') !== '') {
            serviceDetailsHtml.push(`
        <li title="Committal Type">
          <span class="fa-li"><i class="fa-solid fa-flag" aria-label="Committal Type"></i></span>
          ${cityssm.escapeHTML(contract.committalType ?? '')}
        </li>
      `);
        }
        const recipientHtml = [];
        const contractInterments = contract.contractInterments ?? [];
        for (const interment of contractInterments) {
            const details = [];
            if (interment.intermentContainerType) {
                details.push(cityssm.escapeHTML(interment.intermentContainerType));
            }
            if (interment.intermentDepth) {
                details.push(cityssm.escapeHTML(interment.intermentDepth));
            }
            recipientHtml.push(`
        <li title="Recipient">
          <span class="fa-li"><i class="fa-solid fa-user" aria-label="Recipient"></i></span>
          ${cityssm.escapeHTML(interment.deceasedName)}
          ${details.length > 0
                ? `<br /><span class="is-size-7 has-text-grey">${details.join(' · ')}</span>`
                : ''}
        </li>
      `);
        }
        rowElement.insertAdjacentHTML('beforeend', `
        <td>
          ${serviceDetailsHtml.length > 0 ? `<ul class="fa-ul ml-5">${serviceDetailsHtml.join('')}</ul>` : '<span class="has-text-grey">-</span>'}
        </td>
      `);
        if (contractEndDateIsAvailable) {
            rowElement.insertAdjacentHTML('beforeend', `
          <td>
            ${contract.contractEndDate === null ||
                contract.contractEndDate === undefined
                ? '<span class="has-text-grey">(No End Date)</span>'
                : cityssm.escapeHTML(contract.contractEndDateString ?? '')}
          </td>
        `);
        }
        const recipientCellHtml = recipientHtml.length > 0
            ? `<ul class="fa-ul ml-5">${recipientHtml.join('')}</ul>`
            : '<span class="has-text-grey">-</span>';
        rowElement.insertAdjacentHTML('beforeend', `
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
      `);
        rowElement
            .querySelector('.button--addBurialSite')
            ?.addEventListener('click', addBurialSiteFromContract);
        rowElement
            .querySelector('.button--deleteContract')
            ?.addEventListener('click', deleteContract);
        return rowElement;
    }
    function renderRelatedContracts() {
        ;
        document.querySelector(".tabs a[href='#relatedTab--contracts'] .tag").textContent = workOrderContracts.length.toString();
        if (workOrderContracts.length === 0) {
            contractsContainerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">There are no contracts associated with this work order.</p>
        </div>
      `;
            return;
        }
        contractsContainerElement.innerHTML = `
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
    `;
        for (const contract of workOrderContracts) {
            const rowElement = buildRelatedContractElement(contract);
            contractsContainerElement.querySelector('tbody')?.append(rowElement);
        }
    }
    function openEditBurialSiteStatus(clickEvent) {
        const burialSiteId = Math.trunc(Number(clickEvent.currentTarget.closest('.container--burialSite').dataset.burialSiteId ?? ''));
        const burialSite = workOrderBurialSites.find((potentialBurialSite) => potentialBurialSite.burialSiteId === burialSiteId);
        let editCloseModalFunction;
        function doUpdateBurialSiteStatus(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doUpdateBurialSiteStatus`, submitEvent.currentTarget, (responseJSON) => {
                if (responseJSON.success) {
                    workOrderBurialSites = responseJSON.workOrderBurialSites;
                    renderRelatedBurialSitesAndContracts();
                    editCloseModalFunction();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Relationship',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        cityssm.openHtmlModal('burialSite-editBurialSiteStatus', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#burialSiteStatusEdit--burialSiteId').value = burialSiteId.toString();
                modalElement.querySelector('#burialSiteStatusEdit--burialSiteName').value = burialSite.burialSiteName;
                const burialSiteStatusElement = modalElement.querySelector('#burialSiteStatusEdit--burialSiteStatusId');
                let isStatusFound = false;
                for (const burialSiteStatus of burialSiteStatuses) {
                    const optionElement = document.createElement('option');
                    optionElement.value = burialSiteStatus.burialSiteStatusId.toString();
                    optionElement.textContent = burialSiteStatus.burialSiteStatus;
                    if (burialSiteStatus.burialSiteStatusId ===
                        burialSite.burialSiteStatusId) {
                        isStatusFound = true;
                    }
                    burialSiteStatusElement.append(optionElement);
                }
                if (!isStatusFound &&
                    burialSite.burialSiteStatusId !== undefined &&
                    burialSite.burialSiteStatusId !== null) {
                    const optionElement = document.createElement('option');
                    optionElement.value = burialSite.burialSiteStatusId.toString();
                    optionElement.textContent = burialSite.burialSiteStatus ?? '';
                    burialSiteStatusElement.append(optionElement);
                }
                if (burialSite.burialSiteStatusId !== undefined &&
                    burialSite.burialSiteStatusId !== null) {
                    burialSiteStatusElement.value =
                        burialSite.burialSiteStatusId.toString();
                }
                modalElement.querySelector('form')?.insertAdjacentHTML('beforeend', `
            <input
              name="workOrderId"
              type="hidden"
              value="${cityssm.escapeHTML(workOrderId)}" />
          `);
            },
            onshown(modalElement, closeModalFunction) {
                editCloseModalFunction = closeModalFunction;
                bulmaJS.toggleHtmlClipped();
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doUpdateBurialSiteStatus);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteBurialSite(clickEvent) {
        const { burialSiteId } = clickEvent.currentTarget.closest('.container--burialSite').dataset;
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderBurialSite`, {
                burialSiteId,
                workOrderId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    workOrderBurialSites = responseJSON.workOrderBurialSites;
                    renderRelatedBurialSitesAndContracts();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Burial Site Relationship',
                        message: responseJSON.errorMessage
                    });
                }
            });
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
        });
    }
    function renderRelatedBurialSites() {
        ;
        document.querySelector(".tabs a[href='#relatedTab--burialSites'] .tag").textContent = workOrderBurialSites.length.toString();
        if (workOrderBurialSites.length === 0) {
            burialSitesContainerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">There are no burial sites associated with this work order.</p>
        </div>
      `;
            return;
        }
        burialSitesContainerElement.innerHTML = `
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
    `;
        for (const burialSite of workOrderBurialSites) {
            const rowElement = document.createElement('tr');
            rowElement.className = 'container--burialSite';
            rowElement.dataset.burialSiteId = burialSite.burialSiteId.toString();
            rowElement.insertAdjacentHTML('beforeend', `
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
        `);
            rowElement.insertAdjacentHTML('beforeend', `
          <td>
            ${burialSite.burialSiteStatusId === undefined ||
                burialSite.burialSiteStatusId === null
                ? '<span class="has-text-grey">(No Status)</span>'
                : cityssm.escapeHTML(burialSite.burialSiteStatus ?? '')}
          </td>
        `);
            rowElement.insertAdjacentHTML('beforeend', `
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
        `);
            rowElement
                .querySelector('.button--editBurialSiteStatus')
                ?.addEventListener('click', openEditBurialSiteStatus);
            rowElement
                .querySelector('.button--deleteBurialSite')
                ?.addEventListener('click', deleteBurialSite);
            burialSitesContainerElement.querySelector('tbody')?.append(rowElement);
        }
    }
    function renderContractMilestones() {
        const contractMilestonesPanelElement = document.querySelector('#panel--contractMilestones');
        if (contractMilestonesPanelElement === null) {
            return;
        }
        for (const panelBlockElement of contractMilestonesPanelElement.querySelectorAll('.panel-block')) {
            panelBlockElement.remove();
        }
        const workOrderOpenDateStringElement = document.querySelector('#workOrderEdit--workOrderOpenDateString');
        const workOrderCloseDateStringElement = document.querySelector('#workOrderEdit--workOrderCloseDateString');
        const workOrderOpenDateValue = workOrderOpenDateStringElement?.value ?? '';
        const workOrderCloseDateValue = workOrderCloseDateStringElement?.value ?? '';
        const workOrderOpenDateNumber = workOrderOpenDateValue === ''
            ? undefined
            : Number(workOrderOpenDateValue.replaceAll('-', ''));
        const workOrderCloseDateNumber = workOrderCloseDateValue === ''
            ? undefined
            : Number(workOrderCloseDateValue.replaceAll('-', ''));
        let hasContractMilestones = false;
        for (const contract of workOrderContracts) {
            if (contract.funeralDate === null ||
                contract.funeralDate === undefined ||
                (workOrderOpenDateNumber !== undefined &&
                    contract.funeralDate < workOrderOpenDateNumber)) {
                continue;
            }
            if (workOrderCloseDateNumber !== undefined &&
                contract.funeralDate > workOrderCloseDateNumber) {
                continue;
            }
            hasContractMilestones = true;
            const milestoneElement = document.createElement('div');
            milestoneElement.className = 'panel-block is-block';
            milestoneElement.innerHTML = `<p class="mb-4">
          <strong>Service Date</strong><br />
          ${cityssm.escapeHTML(contract.funeralDateString ?? '')}
          ${contract.funeralTime === null ||
                contract.funeralTime === undefined ||
                contract.funeralTime === 0
                ? ''
                : cityssm.escapeHTML(contract.funeralTimePeriodString ?? '')}<br />
          ${cityssm.escapeHTML(contract.funeralHomeName ?? '')}
        </p>
        ${(contract.directionOfArrival ?? '') === ''
                ? ''
                : `<p class="mb-4">
                <strong>Direction of Arrival</strong><br />
                ${cityssm.escapeHTML(contract.directionOfArrivalDescription ?? '')}
                <span class="tag">${cityssm.escapeHTML(contract.directionOfArrival ?? '')}</span><br />
              </p>`}
        ${(contract.committalType ?? '') === ''
                ? ''
                : `
              <p class="mb-4">
                <strong>Committal Type</strong><br />
                ${cityssm.escapeHTML(contract.committalType ?? '')}<br />
              </p>
            `}
      `;
            contractMilestonesPanelElement.append(milestoneElement);
        }
        if (!hasContractMilestones) {
            contractMilestonesPanelElement.insertAdjacentHTML('beforeend', `
          <div class="panel-block is-block">
            <p class="has-text-grey">No relevant contract milestones available.</p>
          </div>
        `);
        }
    }
    function renderRelatedBurialSitesAndContracts() {
        renderRelatedContracts();
        renderRelatedBurialSites();
        renderContractMilestones();
    }
    renderRelatedBurialSitesAndContracts();
    function doAddContract(clickEvent) {
        const rowElement = clickEvent.currentTarget.closest('tr');
        const contractId = rowElement.dataset.contractId ?? '';
        addContract(contractId, (success = false) => {
            if (success) {
                rowElement.remove();
            }
        });
    }
    document
        .querySelector('#button--addContract')
        ?.addEventListener('click', (addClickEvent) => {
        addClickEvent.preventDefault();
        let searchFormElement;
        let searchResultsContainerElement;
        function doSearch(event) {
            event?.preventDefault();
            searchResultsContainerElement.innerHTML =
                sunrise.getLoadingParagraphHtml('Searching...');
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doSearchContracts`, searchFormElement, (responseJSON) => {
                if (responseJSON.contracts.length === 0) {
                    searchResultsContainerElement.innerHTML = `
                <div class="message is-info">
                  <p class="message-body">There are no records that meet the search criteria.</p>
                </div>
              `;
                    return;
                }
                searchResultsContainerElement.innerHTML = `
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
            `;
                for (const contract of responseJSON.contracts) {
                    const rowElement = document.createElement('tr');
                    rowElement.className = 'container--contract';
                    rowElement.dataset.contractId = contract.contractId.toString();
                    rowElement.innerHTML = `
                <td class="has-text-centered">
                  <button class="button is-small is-success button--addContract" type="button" title="Add">
                    <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                  </button>
                </td>
                <td class="has-text-weight-bold">
                  ${cityssm.escapeHTML(contract.contractType)}
                </td>
              `;
                    if (contract.burialSiteId === null ||
                        contract.burialSiteId === undefined) {
                        rowElement.insertAdjacentHTML('beforeend', '<td><span class="has-text-grey">(No Burial Site)</span></td>');
                    }
                    else {
                        rowElement.insertAdjacentHTML('beforeend', `
                    <td>
                      ${cityssm.escapeHTML(contract.burialSiteName ?? '')}
                    </td>
                  `);
                    }
                    const intermentCount = contract.contractInterments?.length ?? 0;
                    const intermentsHtml = intermentCount === 0
                        ? `
                    <span class="has-text-grey">
                      (No Recipients)
                    </span>
                  `
                        : cityssm.escapeHTML(contract.contractInterments?.[0].deceasedName ?? '') +
                            (intermentCount > 1
                                ? ` plus ${(intermentCount - 1).toString()}`
                                : '');
                    rowElement.insertAdjacentHTML('beforeend', `
                  <td>
                    ${cityssm.escapeHTML(contract.contractStartDateString)}
                  </td>
                `);
                    if (contractEndDateIsAvailable) {
                        rowElement.insertAdjacentHTML('beforeend', `
                    <td>
                      ${contract.contractEndDate === null ||
                            contract.contractEndDate === undefined
                            ? '<span class="has-text-grey">(No End Date)</span>'
                            : cityssm.escapeHTML(contract.contractEndDateString ?? '')}
                    </td>
                  `);
                    }
                    rowElement.insertAdjacentHTML('beforeend', `
                  <td>${intermentsHtml}</td>
                `);
                    rowElement
                        .querySelector('.button--addContract')
                        ?.addEventListener('click', doAddContract);
                    searchResultsContainerElement
                        .querySelector('tbody')
                        ?.append(rowElement);
                }
            });
        }
        cityssm.openHtmlModal('workOrder-addContract', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                searchFormElement = modalElement.querySelector('form');
                searchResultsContainerElement = modalElement.querySelector('#resultsContainer--contractAdd');
                modalElement.querySelector('#contractSearch--notWorkOrderId').value = workOrderId;
                modalElement.querySelector('#contractSearch--contractEffectiveDateString').value = document.querySelector('#workOrderEdit--workOrderOpenDateString').value;
                doSearch();
            },
            onshown(modalElement) {
                bulmaJS.toggleHtmlClipped();
                const deceasedNameElement = modalElement.querySelector('#contractSearch--deceasedName');
                deceasedNameElement.addEventListener('change', doSearch);
                deceasedNameElement.focus();
                modalElement.querySelector('#contractSearch--burialSiteName').addEventListener('change', doSearch);
                searchFormElement.addEventListener('submit', doSearch);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#button--addContract').focus();
            }
        });
    });
    function doAddBurialSite(clickEvent) {
        const rowElement = clickEvent.currentTarget.closest('tr');
        const burialSiteId = rowElement.dataset.burialSiteId ?? '';
        addBurialSite(burialSiteId, (success) => {
            if (success) {
                rowElement.remove();
            }
        });
    }
    document
        .querySelector('#button--addBurialSite')
        ?.addEventListener('click', (addClickEvent) => {
        addClickEvent.preventDefault();
        let searchFormElement;
        let searchResultsContainerElement;
        function doSearch(event) {
            event?.preventDefault();
            searchResultsContainerElement.innerHTML =
                sunrise.getLoadingParagraphHtml('Searching...');
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doSearchBurialSites`, searchFormElement, (responseJSON) => {
                if (responseJSON.burialSites.length === 0) {
                    searchResultsContainerElement.innerHTML = `
                <div class="message is-info">
                  <p class="message-body">There are no records that meet the search criteria.</p>
                </div>
              `;
                    return;
                }
                searchResultsContainerElement.innerHTML = `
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
            `;
                for (const burialSite of responseJSON.burialSites) {
                    const rowElement = document.createElement('tr');
                    rowElement.className = 'container--burialSite';
                    rowElement.dataset.burialSiteId =
                        burialSite.burialSiteId.toString();
                    rowElement.innerHTML = `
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
              `;
                    rowElement
                        .querySelector('.button--addBurialSite')
                        ?.addEventListener('click', doAddBurialSite);
                    searchResultsContainerElement
                        .querySelector('tbody')
                        ?.append(rowElement);
                }
            });
        }
        cityssm.openHtmlModal('workOrder-addBurialSite', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                searchFormElement = modalElement.querySelector('form');
                searchResultsContainerElement = modalElement.querySelector('#resultsContainer--burialSiteAdd');
                modalElement.querySelector('#burialSiteSearch--notWorkOrderId').value = workOrderId;
                const burialSiteStatusElement = modalElement.querySelector('#burialSiteSearch--burialSiteStatusId');
                for (const burialSiteStatus of burialSiteStatuses) {
                    const optionElement = document.createElement('option');
                    optionElement.value = burialSiteStatus.burialSiteStatusId.toString();
                    optionElement.textContent = burialSiteStatus.burialSiteStatus;
                    burialSiteStatusElement.append(optionElement);
                }
                doSearch();
            },
            onshown(modalElement) {
                bulmaJS.toggleHtmlClipped();
                const burialSiteNameElement = modalElement.querySelector('#burialSiteSearch--burialSiteName');
                burialSiteNameElement.addEventListener('change', doSearch);
                burialSiteNameElement.focus();
                modalElement
                    .querySelector('#burialSiteSearch--burialSiteStatusId')
                    ?.addEventListener('change', doSearch);
                searchFormElement.addEventListener('submit', doSearch);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#button--addBurialSite').focus();
            }
        });
    });
}
