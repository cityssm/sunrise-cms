{
    const { sunrise } = exports;
    const contractId = document.querySelector('#contract--contractId').value;
    const relatedContractsContainer = document.querySelector('#container--relatedContracts');
    let relatedContracts = JSON.parse(relatedContractsContainer.dataset.relatedContracts ?? '[]');
    const contractEndDateIsAvailable = (relatedContractsContainer.dataset.contractEndDateIsAvailable ??
        'false') === 'true';
    function deleteRelatedContract(clickEvent) {
        clickEvent.preventDefault();
        const targetElement = clickEvent.currentTarget;
        const contractRowElement = targetElement.closest('tr');
        const relatedContractId = contractRowElement.dataset.contractId;
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Remove Related Contract',
            message: `Are you sure you want to remove this related contract?<br />
        Note that this will not delete the contract itself, only the relationship.`,
            messageIsHtml: true,
            okButton: {
                text: 'Remove Related Contract',
                callbackFunction() {
                    cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doDeleteRelatedContract`, {
                        contractId,
                        relatedContractId
                    }, (responseJSON) => {
                        if (responseJSON.success) {
                            relatedContracts = responseJSON.relatedContracts;
                            renderRelatedContracts();
                        }
                        else {
                            bulmaJS.alert({
                                contextualColorName: 'danger',
                                title: 'Error Removing Related Contract',
                                message: responseJSON.errorMessage
                            });
                        }
                    });
                }
            }
        });
    }
    function renderRelatedContracts() {
        relatedContractsContainer.replaceChildren();
        if (relatedContracts.length === 0) {
            relatedContractsContainer.innerHTML = `
        <div class="message is-info">
          <div class="message-body">
            There are no contracts related to this contract.
          </div>
        </div>
      `;
            return;
        }
        const contractsTableElement = document.createElement('table');
        contractsTableElement.className =
            'table is-striped is-fullwidth is-hoverable';
        contractsTableElement.innerHTML = `
      <thead>
        <tr>
          <th>${cityssm.escapeHTML(i18next.t('contracts.contractType'))}</th>
          <th>${cityssm.escapeHTML(i18next.t('contracts.actionDate'))}</th>
          <th>${cityssm.escapeHTML(i18next.t('contracts.recipients'))}</th>
          <th></th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
        const contractsTbodyElement = contractsTableElement.querySelector('tbody');
        for (const relatedContract of relatedContracts) {
            let intermentsHtml = '';
            if (relatedContract.contractInterments?.length === 0) {
                intermentsHtml = '<span class="has-text-grey">(No Interments)</span>';
            }
            else {
                const contractInterments = relatedContract.contractInterments ?? [];
                for (const interment of contractInterments) {
                    intermentsHtml += `${cityssm.escapeHTML(interment.deceasedName)}<br />`;
                }
            }
            const contractRowElement = document.createElement('tr');
            contractRowElement.dataset.contractId =
                relatedContract.contractId.toString();
            let contractDateHtml;
            if (relatedContract.funeralDate !== null) {
                contractDateHtml = `<ul class="fa-ul ml-5">
            <li title="Service Date">
              <span class="fa-li"><i class="fa-solid fa-place-of-worship"></i></span>
              <span>
                ${cityssm.escapeHTML(relatedContract.funeralDateString ?? '')}<br />
                <span class="is-size-7">${cityssm.escapeHTML(relatedContract.funeralTimePeriodString ?? '')}</span>
              </span>
            </li>
          </ul>`;
            }
            else if (relatedContract.contractIsFuture) {
                contractDateHtml = `<ul class="fa-ul ml-5">
            <li title="Future Contract">
              <span class="fa-li"><i class="fa-solid fa-flip-horizontal fa-clock-rotate-left"></i></span>
              <span>${cityssm.escapeHTML(relatedContract.contractStartDateString)}</span>
            </li>
          </ul>`;
            }
            else {
                contractDateHtml = `<ul class="fa-ul ml-5">
            <li title="Contract Date">
              <span class="fa-li"><i class="fa-solid fa-play"></i></span>
              <span>${cityssm.escapeHTML(relatedContract.contractStartDateString)}</span>
            </li>
          </ul>`;
            }
            contractRowElement.innerHTML = `
        <td>
          <a class="has-text-weight-bold"
            href="${sunrise.getContractUrl(relatedContract.contractId)}">
            ${cityssm.escapeHTML(relatedContract.contractType)}
          </a><br />
          <span class="is-size-7">#${relatedContract.contractNumber}</span>
        </td>
        <td>${contractDateHtml}</td>
        ${contractEndDateIsAvailable
                ? `
              <td>
                ${relatedContract.contractEndDate
                    ? relatedContract.contractEndDateString
                    : '<span class="has-text-grey">(No End Date)</span>'}
              </td>
            `
                : ''}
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
      `;
            contractRowElement
                .querySelector('button')
                ?.addEventListener('click', deleteRelatedContract);
            contractsTbodyElement.append(contractRowElement);
        }
        relatedContractsContainer.replaceChildren(contractsTableElement);
    }
    if (i18next.isInitialized) {
        renderRelatedContracts();
    }
    else {
        i18next.on('initialized', renderRelatedContracts);
    }
    document
        .querySelector('#button--addRelatedContract')
        ?.addEventListener('click', () => {
        let modalElement;
        let formElement;
        let closeModalFunction;
        function selectContract(clickEvent) {
            clickEvent.preventDefault();
            const targetElement = clickEvent.currentTarget;
            const selectedContractId = targetElement.dataset.contractId;
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doAddRelatedContract`, {
                contractId,
                relatedContractId: selectedContractId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    relatedContracts = responseJSON.relatedContracts;
                    renderRelatedContracts();
                    closeModalFunction?.();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Adding Related Contract',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        function loadContracts(formEvent) {
            formEvent?.preventDefault();
            const containerElement = modalElement?.querySelector('#resultsContainer--relatedContractSelect');
            containerElement.innerHTML = sunrise.getLoadingParagraphHtml('Loading Contracts...');
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doGetPossibleRelatedContracts`, formElement, (responseJSON) => {
                containerElement.innerHTML = '<div class="panel"></div>';
                for (const contract of responseJSON.contracts) {
                    let intermentsHtml = '';
                    if (contract.contractInterments?.length === 0) {
                        intermentsHtml =
                            '<span class="has-text-grey">(No Interments)</span>';
                    }
                    else {
                        const contractInterments = contract.contractInterments ?? [];
                        for (const interment of contractInterments) {
                            intermentsHtml += `${cityssm.escapeHTML(interment.deceasedName)}<br />`;
                        }
                    }
                    const anchorElement = document.createElement('a');
                    anchorElement.className = 'panel-block is-block is-size-7';
                    anchorElement.dataset.contractId = contract.contractId.toString();
                    const contractEndDateHtml = `
                <br />
                ${(contract.contractEndDateString ?? '') === ''
                        ? '<span class="has-text-grey">(No End Date)</span>'
                        : cityssm.escapeHTML(contract.contractEndDateString ?? '')}
              `;
                    anchorElement.innerHTML = `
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
              `;
                    anchorElement.addEventListener('click', selectContract);
                    containerElement.querySelector('.panel')?.append(anchorElement);
                }
            });
        }
        cityssm.openHtmlModal('contract-addRelatedContract', {
            onshow(_modalElement) {
                modalElement = _modalElement;
                formElement = modalElement.querySelector('form');
                formElement.querySelector('#relatedContractSelect--notContractId').value = contractId;
                formElement.querySelector('#relatedContractSelect--notRelatedContractId').value = contractId;
                const searchValueElement = formElement.querySelector('#relatedContractSelect--searchValue');
                const burialSiteIdElement = document.querySelector('#contract--burialSiteId');
                let searchValue;
                if (burialSiteIdElement.value === '') {
                    searchValue =
                        document.querySelector('#container--contractInterments .contractInterment--deceasedName')?.textContent ?? '';
                }
                else {
                    searchValue = document.querySelector('#contract--burialSiteName').value;
                }
                searchValueElement.value = searchValue;
                searchValueElement.addEventListener('change', loadContracts);
                loadContracts();
            },
            onshown(_modalElement, _closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                closeModalFunction = _closeModalFunction;
                formElement?.addEventListener('submit', loadContracts);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    });
}
