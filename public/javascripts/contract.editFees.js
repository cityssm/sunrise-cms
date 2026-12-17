{
    const { sunrise } = exports;
    const contractId = document.querySelector('#contract--contractId').value;
    const contractFeesContainerElement = document.querySelector('#container--contractFees');
    const canUpdateTransactions = contractFeesContainerElement.dataset.canUpdateTransactions === '1';
    let contractFees = JSON.parse(contractFeesContainerElement.dataset.contractFees ?? '[]');
    function getFeeGrandTotal() {
        let feeGrandTotal = 0;
        for (const contractFee of contractFees) {
            feeGrandTotal +=
                ((contractFee.feeAmount ?? 0) + (contractFee.taxAmount ?? 0)) *
                    (contractFee.quantity ?? 0);
        }
        return feeGrandTotal;
    }
    function editContractFeeQuantity(clickEvent) {
        const feeId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .feeId ?? ''));
        const fee = contractFees.find((possibleFee) => possibleFee.feeId === feeId);
        let updateCloseModalFunction;
        function doUpdateQuantity(formEvent) {
            formEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doUpdateContractFeeQuantity`, formEvent.currentTarget, (responseJSON) => {
                if (responseJSON.success) {
                    contractFees = responseJSON.contractFees;
                    renderContractFees();
                    updateCloseModalFunction();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Updating Quantity',
                        message: 'Please try again.'
                    });
                }
            });
        }
        cityssm.openHtmlModal('contract-editFeeQuantity', {
            onshow(modalElement) {
                ;
                modalElement.querySelector('#contractFeeQuantity--contractId').value = contractId;
                modalElement.querySelector('#contractFeeQuantity--feeId').value = fee.feeId.toString();
                modalElement.querySelector('#contractFeeQuantity--quantity').valueAsNumber = fee.quantity ?? 0;
                modalElement.querySelector('#contractFeeQuantity--quantityUnit').textContent = fee.quantityUnit ?? '';
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                updateCloseModalFunction = closeModalFunction;
                modalElement.querySelector('#contractFeeQuantity--quantity').focus();
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doUpdateQuantity);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteContractFee(clickEvent) {
        const { feeId } = clickEvent.currentTarget.closest('.container--contractFee').dataset;
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doDeleteContractFee`, {
                contractId,
                feeId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    contractFees = responseJSON.contractFees;
                    renderContractFees();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Fee',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Delete Fee',
            message: 'Are you sure you want to delete this fee?',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Delete Fee'
            }
        });
    }
    function renderContractFees() {
        if (contractFees.length === 0) {
            contractFeesContainerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">There are no fees associated with this contract.</p>
        </div>
      `;
            renderContractTransactions();
            return;
        }
        contractFeesContainerElement.innerHTML = `
      <table class="table is-fullwidth is-striped is-hoverable">
        <thead>
          <tr>
            <th>Fee</th>
            <th><span class="is-sr-only">Unit Cost</span></th>
            <th class="has-width-1"><span class="is-sr-only">&times;</span></th>
            <th class="has-width-1"><span class="is-sr-only">Quantity</span></th>
            <th class="has-width-1"><span class="is-sr-only">equals</span></th>
            <th class="has-width-1 has-text-right">Total</th>
            <th class="has-width-1 is-hidden-print">${canUpdateTransactions
            ? '<span class="is-sr-only">Options</span>'
            : ''}</th>
          </tr>
        </thead>
        <tbody></tbody>
        <tfoot>
          <tr>
            <th colspan="5">Subtotal</th>
            <td class="has-text-weight-bold has-text-right" id="contractFees--feeAmountTotal"></td>
            <td class="is-hidden-print"></td>
          </tr>
          <tr>
            <th colspan="5">Tax</th>
            <td class="has-text-right" id="contractFees--taxAmountTotal"></td>
            <td class="is-hidden-print"></td>
          </tr>
          <tr>
            <th colspan="5">Grand Total</th>
            <td class="has-text-weight-bold has-text-right" id="contractFees--grandTotal"></td>
            <td class="is-hidden-print"></td>
          </tr>
        </tfoot>
      </table>
    `;
        let feeAmountTotal = 0;
        let taxAmountTotal = 0;
        for (const contractFee of contractFees) {
            const tableRowElement = document.createElement('tr');
            tableRowElement.className = 'container--contractFee';
            tableRowElement.dataset.feeId = contractFee.feeId.toString();
            tableRowElement.dataset.includeQuantity = contractFee.includeQuantity
                ? '1'
                : '0';
            tableRowElement.innerHTML = `
        <td colspan="${contractFee.quantity === 1 ? '5' : '1'}">
          ${cityssm.escapeHTML(contractFee.feeName)}<br />
          <span class="tag">${cityssm.escapeHTML(contractFee.feeCategory ?? '')}</span>
        </td>
        ${contractFee.quantity === 1
                ? ''
                : `
              <td class="has-text-right">
                $${contractFee.feeAmount?.toFixed(2)}
              </td>
              <td>&times;</td>
              <td class="has-text-right">${contractFee.quantity?.toString()}</td>
              <td>=</td>
            `}
        <td class="has-text-right">
          $${((contractFee.feeAmount ?? 0) * (contractFee.quantity ?? 0)).toFixed(2)}
        </td>
        <td class="is-hidden-print">
          ${canUpdateTransactions
                ? `
                <div class="buttons are-small is-flex-wrap-nowrap is-justify-content-end">
                  ${contractFee.includeQuantity
                    ? `
                          <button class="button is-info is-light button--editQuantity" type="button">
                            <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
                            <span>Edit</span>
                          </button>
                        `
                    : ''}
                  <button class="button is-danger is-light button--delete" type="button" title="Delete Fee">
                    <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                  </button>
                </div>
                  `
                : ''}
        </td>
      `;
            tableRowElement
                .querySelector('.button--editQuantity')
                ?.addEventListener('click', editContractFeeQuantity);
            tableRowElement
                .querySelector('.button--delete')
                ?.addEventListener('click', deleteContractFee);
            contractFeesContainerElement
                .querySelector('tbody')
                ?.append(tableRowElement);
            feeAmountTotal +=
                (contractFee.feeAmount ?? 0) * (contractFee.quantity ?? 0);
            taxAmountTotal +=
                (contractFee.taxAmount ?? 0) * (contractFee.quantity ?? 0);
        }
        ;
        contractFeesContainerElement.querySelector('#contractFees--feeAmountTotal').textContent = `$${feeAmountTotal.toFixed(2)}`;
        contractFeesContainerElement.querySelector('#contractFees--taxAmountTotal').textContent = `$${taxAmountTotal.toFixed(2)}`;
        contractFeesContainerElement.querySelector('#contractFees--grandTotal').textContent = `$${(feeAmountTotal + taxAmountTotal).toFixed(2)}`;
        renderContractTransactions();
    }
    const addFeeButtonElement = document.querySelector('#button--addFee');
    addFeeButtonElement?.addEventListener('click', () => {
        if (sunrise.hasUnsavedChanges()) {
            bulmaJS.alert({
                contextualColorName: 'warning',
                message: 'Please save all unsaved changes before adding fees.'
            });
            return;
        }
        let feeCategories;
        let feeFilterElement;
        let feeFilterResultsElement;
        function doAddFeeCategory(clickEvent) {
            clickEvent.preventDefault();
            const feeCategoryId = Math.trunc(Number(clickEvent.currentTarget.dataset.feeCategoryId ?? ''));
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doAddContractFeeCategory`, {
                contractId,
                feeCategoryId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    contractFees = responseJSON.contractFees;
                    renderContractFees();
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Fee Group Added Successfully'
                    });
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Adding Fee',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        function doAddFee(feeId, quantity = 1, feeAmount) {
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doAddContractFee`, {
                contractId,
                feeId,
                quantity,
                ...(feeAmount !== undefined && { feeAmount })
            }, (responseJSON) => {
                if (responseJSON.success) {
                    contractFees = responseJSON.contractFees;
                    renderContractFees();
                    filterFees();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Adding Fee',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        function doSetQuantityAndAddFee(fee, feeAmount) {
            let quantityElement;
            let quantityCloseModalFunction;
            function doSetQuantity(submitEvent) {
                submitEvent.preventDefault();
                doAddFee(fee.feeId, quantityElement.value, feeAmount);
                quantityCloseModalFunction();
            }
            cityssm.openHtmlModal('contract-setFeeQuantity', {
                onshow(modalElement) {
                    ;
                    modalElement.querySelector('#contractFeeQuantity--quantityUnit').textContent = fee.quantityUnit ?? '';
                },
                onshown(modalElement, closeModalFunction) {
                    quantityCloseModalFunction = closeModalFunction;
                    quantityElement = modalElement.querySelector('#contractFeeQuantity--quantity');
                    modalElement
                        .querySelector('form')
                        ?.addEventListener('submit', doSetQuantity);
                }
            });
        }
        function doSetFeeAmountAndAddFee(fee) {
            let feeAmountElement;
            let feeAmountCloseModalFunction;
            function doSetFeeAmount(submitEvent) {
                submitEvent.preventDefault();
                if (fee.includeQuantity) {
                    doSetQuantityAndAddFee(fee, feeAmountElement.value);
                }
                else {
                    doAddFee(fee.feeId, 1, feeAmountElement.value);
                }
                feeAmountCloseModalFunction();
            }
            cityssm.openHtmlModal('contract-setFeeAmount', {
                onshown(modalElement, closeModalFunction) {
                    feeAmountCloseModalFunction = closeModalFunction;
                    feeAmountElement = modalElement.querySelector('#contractFeeAmount--feeAmount');
                    feeAmountElement.focus();
                    modalElement
                        .querySelector('form')
                        ?.addEventListener('submit', doSetFeeAmount);
                }
            });
        }
        function tryAddFee(clickEvent) {
            clickEvent.preventDefault();
            const feeId = Math.trunc(Number(clickEvent.currentTarget.dataset.feeId ?? ''));
            const feeCategoryId = Math.trunc(Number(clickEvent.currentTarget.dataset.feeCategoryId ?? ''));
            const feeCategory = feeCategories.find((currentFeeCategory) => currentFeeCategory.feeCategoryId === feeCategoryId);
            const fee = feeCategory.fees.find((currentFee) => currentFee.feeId === feeId);
            if (!fee.feeFunction && fee.feeAmount === null) {
                doSetFeeAmountAndAddFee(fee);
            }
            else if (fee.includeQuantity) {
                doSetQuantityAndAddFee(fee);
            }
            else {
                doAddFee(feeId);
            }
        }
        function filterFees() {
            const filterStringPieces = feeFilterElement.value
                .trim()
                .toLowerCase()
                .split(' ');
            feeFilterResultsElement.replaceChildren();
            for (const feeCategory of feeCategories) {
                const categoryContainerElement = document.createElement('div');
                categoryContainerElement.className = 'container--feeCategory';
                categoryContainerElement.dataset.feeCategoryId =
                    feeCategory.feeCategoryId.toString();
                categoryContainerElement.innerHTML = `
          <div class="columns is-vcentered">
            <div class="column">
              <h4 class="title is-5">
                ${cityssm.escapeHTML(feeCategory.feeCategory)}
              </h4>
            </div>
          </div>
          <div class="panel mb-5"></div>
        `;
                if (feeCategory.isGroupedFee) {
                    categoryContainerElement
                        .querySelector('.columns')
                        ?.insertAdjacentHTML('beforeend', `
                <div class="column is-narrow has-text-right">
                  <button
                    class="button is-small is-success"
                    data-fee-category-id="${cityssm.escapeHTML(feeCategory.feeCategoryId.toString())}"
                    type="button"
                  >
                    <span class="icon is-small"><i class="fa-solid fa-plus"></i></span>
                    <span>Add Fee Group</span>
                  </button>
                </div>
              `);
                    categoryContainerElement
                        .querySelector('button')
                        ?.addEventListener('click', doAddFeeCategory);
                }
                let hasFees = false;
                for (const fee of feeCategory.fees) {
                    if (contractFeesContainerElement.querySelector(`.container--contractFee[data-fee-id='${CSS.escape(fee.feeId.toString())}'][data-include-quantity='0']`) !== null) {
                        continue;
                    }
                    let isFeeIncluded = true;
                    const feeSearchString = `${feeCategory.feeCategory} ${fee.feeName} ${fee.feeDescription}`.toLowerCase();
                    for (const filterStringPiece of filterStringPieces) {
                        if (!feeSearchString.includes(filterStringPiece)) {
                            isFeeIncluded = false;
                            break;
                        }
                    }
                    if (!isFeeIncluded) {
                        continue;
                    }
                    hasFees = true;
                    const panelBlockElement = document.createElement(feeCategory.isGroupedFee ? 'div' : 'a');
                    panelBlockElement.className = 'panel-block is-block container--fee';
                    panelBlockElement.dataset.feeId = fee.feeId.toString();
                    panelBlockElement.dataset.feeCategoryId =
                        feeCategory.feeCategoryId.toString();
                    panelBlockElement.innerHTML = `
            <strong>${cityssm.escapeHTML(fee.feeName)}</strong><br />
            <small>
              ${cityssm
                        .escapeHTML(fee.feeDescription)
                        .replaceAll('\n', '<br />')}
            </small>
          `;
                    if (!feeCategory.isGroupedFee) {
                        ;
                        panelBlockElement.href = '#';
                        panelBlockElement.addEventListener('click', tryAddFee);
                    }
                    ;
                    categoryContainerElement.querySelector('.panel').append(panelBlockElement);
                }
                if (hasFees) {
                    feeFilterResultsElement.append(categoryContainerElement);
                }
            }
        }
        cityssm.openHtmlModal('contract-addFee', {
            onshow(modalElement) {
                feeFilterElement = modalElement.querySelector('#feeSelect--feeName');
                feeFilterResultsElement = modalElement.querySelector('#resultsContainer--feeSelect');
                cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doGetFees`, {
                    contractId
                }, (responseJSON) => {
                    if (!('feeCategories' in responseJSON)) {
                        return;
                    }
                    feeCategories = responseJSON.feeCategories;
                    feeFilterElement.disabled = false;
                    feeFilterElement.addEventListener('keyup', filterFees);
                    feeFilterElement.focus();
                    filterFees();
                });
            },
            onshown() {
                bulmaJS.toggleHtmlClipped();
            },
            onhidden() {
                renderContractFees();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                addFeeButtonElement?.focus();
            }
        });
    });
    const contractTransactionsContainerElement = document.querySelector('#container--contractTransactions');
    let contractTransactions = JSON.parse(contractTransactionsContainerElement.dataset.contractTransactions ?? '[]');
    const paymentTypes = JSON.parse(contractTransactionsContainerElement.dataset.paymentTypes ?? '[]');
    function setPaymentTypeSelectOptions(selectElement, paymentTypeId) {
        if (paymentTypes.length === 0) {
            selectElement.replaceChildren();
            return;
        }
        let paymentTypeIdToUse = paymentTypeId;
        if (paymentTypeIdToUse === undefined ||
            paymentTypes.every((possiblePaymentType) => possiblePaymentType.paymentTypeId !== paymentTypeIdToUse)) {
            paymentTypeIdToUse = paymentTypes[0].paymentTypeId;
        }
        const paymentTypeOptionsHtml = paymentTypes
            .map((paymentType) => `
          <option
            value="${cityssm.escapeHTML(paymentType.paymentTypeId.toString())}"
            ${paymentType.paymentTypeId === paymentTypeIdToUse ? 'selected' : ''}
          >
            ${cityssm.escapeHTML(paymentType.paymentType)}
          </option>
        `)
            .join('');
        selectElement.innerHTML = paymentTypeOptionsHtml;
    }
    function getTransactionGrandTotal() {
        let transactionGrandTotal = 0;
        for (const contractTransaction of contractTransactions) {
            transactionGrandTotal += contractTransaction.transactionAmount;
        }
        return transactionGrandTotal;
    }
    function editContractTransaction(clickEvent) {
        const transactionIndex = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .transactionIndex ?? ''));
        const transaction = contractTransactions.find((possibleTransaction) => possibleTransaction.transactionIndex === transactionIndex);
        let editCloseModalFunction;
        function doEdit(formEvent) {
            formEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doUpdateContractTransaction`, formEvent.currentTarget, (responseJSON) => {
                if (responseJSON.success) {
                    contractTransactions = responseJSON.contractTransactions;
                    renderContractTransactions();
                    editCloseModalFunction();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Updating Transaction',
                        message: 'Please try again.'
                    });
                }
            });
        }
        cityssm.openHtmlModal('contract-editTransaction', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#contractTransactionEdit--contractId').value = contractId;
                modalElement.querySelector('#contractTransactionEdit--transactionIndex').value = transaction.transactionIndex?.toString() ?? '';
                modalElement.querySelector('#contractTransactionEdit--transactionAmount').value = transaction.transactionAmount.toFixed(2);
                setPaymentTypeSelectOptions(modalElement.querySelector('#contractTransactionEdit--paymentTypeId'), transaction.paymentTypeId);
                modalElement.querySelector('#contractTransactionEdit--externalReceiptNumber').value = transaction.externalReceiptNumber ?? '';
                modalElement.querySelector('#contractTransactionEdit--transactionNote').value = transaction.transactionNote ?? '';
                modalElement.querySelector('#contractTransactionEdit--transactionDateString').value = transaction.transactionDateString ?? '';
                modalElement.querySelector('#contractTransactionEdit--transactionTimeString').value = transaction.transactionTimeString ?? '';
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#contractTransactionEdit--transactionAmount').focus();
                modalElement.querySelector('form')?.addEventListener('submit', doEdit);
                editCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteContractTransaction(clickEvent) {
        const { transactionIndex } = clickEvent.currentTarget.closest('.container--contractTransaction').dataset;
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doDeleteContractTransaction`, {
                contractId,
                transactionIndex
            }, (responseJSON) => {
                if (responseJSON.success) {
                    contractTransactions = responseJSON.contractTransactions;
                    renderContractTransactions();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Transaction',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Delete Transaction',
            message: 'Are you sure you want to delete this transaction?',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Delete Transaction'
            }
        });
    }
    function renderContractTransactions() {
        if (contractTransactions.length === 0) {
            contractTransactionsContainerElement.innerHTML = `
        <div class="message ${contractFees.length === 0 ? 'is-info' : 'is-warning'}">
          <p class="message-body">There are no transactions associated with this contract.</p>
        </div>
      `;
            return;
        }
        contractTransactionsContainerElement.innerHTML = `
      <table class="table is-fullwidth is-striped is-hoverable">
        <thead>
          <tr>
            <th class="has-width-1">Date</th>
            <th>Payment Type</th>
            <th>${cityssm.escapeHTML(sunrise.escapedAliases.ExternalReceiptNumber)}</th>
            <th class="has-text-right has-width-1">Amount</th>
            <th class="has-width-1 is-hidden-print">${canUpdateTransactions
            ? '<span class="is-sr-only">Options</span>'
            : ''}</th>
          </tr>
        </thead>
        <tbody></tbody>
        <tfoot>
          <tr>
            <th colspan="3">Transaction Total</th>
            <td class="has-text-weight-bold has-text-right" id="contractTransactions--grandTotal"></td>
            <td class="is-hidden-print"></td>
          </tr>
        </tfoot>
      </table>
    `;
        let transactionGrandTotal = 0;
        for (const contractTransaction of contractTransactions) {
            transactionGrandTotal += contractTransaction.transactionAmount;
            const tableRowElement = document.createElement('tr');
            tableRowElement.className = 'container--contractTransaction';
            tableRowElement.dataset.transactionIndex =
                contractTransaction.transactionIndex?.toString();
            let externalReceiptNumberHtml = '';
            if (contractTransaction.externalReceiptNumber !== '') {
                externalReceiptNumberHtml = cityssm.escapeHTML(contractTransaction.externalReceiptNumber ?? '');
                if (sunrise.dynamicsGpIntegrationIsEnabled) {
                    if (contractTransaction.dynamicsGpDocument === undefined) {
                        externalReceiptNumberHtml += ` <span title="No Matching Document Found">
                <i class="fa-solid fa-times-circle has-text-danger"></i>
              </span>`;
                    }
                    else if (contractTransaction.dynamicsGpDocument.documentTotal.toFixed(2) ===
                        contractTransaction.transactionAmount.toFixed(2)) {
                        externalReceiptNumberHtml += ` <span title="Matching Document Found">
                <i class="fa-solid fa-check-circle has-text-success"></i>
              </span>`;
                    }
                    else {
                        externalReceiptNumberHtml += ` <span title="Matching Document: $${contractTransaction.dynamicsGpDocument.documentTotal.toFixed(2)}">
            <i class="fa-solid fa-check-circle has-text-warning"></i>
            </span>`;
                    }
                }
                externalReceiptNumberHtml += '<br />';
            }
            const transactionAmountHtml = contractTransaction.transactionAmount < 0
                ? `<span class="has-text-danger-dark">- $${Math.abs(contractTransaction.transactionAmount).toFixed(2)}</span>`
                : `$${contractTransaction.transactionAmount.toFixed(2)}`;
            tableRowElement.innerHTML = `
        <td>
          ${cityssm.escapeHTML(contractTransaction.transactionDateString ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(contractTransaction.paymentType ?? '')}
        </td>
        <td>
          ${externalReceiptNumberHtml}
          <small>${cityssm.escapeHTML(contractTransaction.transactionNote ?? '')}</small>
        </td>
        <td class="has-text-right">
          ${transactionAmountHtml}
        </td>
        <td class="is-hidden-print">
          ${!canUpdateTransactions
                ? ''
                : `
                <div class="buttons are-small is-flex-wrap-nowrap is-justify-content-end">
                  <button class="button is-info is-light button--edit" type="button" title="Edit Transaction">
                    <span class="icon"><i class="fa-solid fa-pencil-alt"></i></span>
                  </button>
                  <button class="button is-danger is-light button--delete" type="button" title="Delete Transaction">
                    <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                  </button>
                </div>
          `}
        </td>
      `;
            tableRowElement
                .querySelector('.button--edit')
                ?.addEventListener('click', editContractTransaction);
            tableRowElement
                .querySelector('.button--delete')
                ?.addEventListener('click', deleteContractTransaction);
            contractTransactionsContainerElement
                .querySelector('tbody')
                ?.append(tableRowElement);
        }
        ;
        contractTransactionsContainerElement.querySelector('#contractTransactions--grandTotal').textContent = `$${transactionGrandTotal.toFixed(2)}`;
        const feeGrandTotal = getFeeGrandTotal();
        if (feeGrandTotal.toFixed(2) === transactionGrandTotal.toFixed(2)) {
            return;
        }
        const difference = feeGrandTotal - transactionGrandTotal;
        const differenceClassName = difference < 0 ? 'is-danger' : 'is-warning';
        contractTransactionsContainerElement.insertAdjacentHTML('afterbegin', `
        <div class="message ${differenceClassName}">
          <div class="message-body">
            <div class="level">
              <div class="level-left">
                <div class="level-item">
                  ${difference < 0 ? 'Overpayment' : 'Outstanding Balance'}
                </div>
              </div>
              <div class="level-right">
                <div class="level-item">
                  $${cityssm.escapeHTML(Math.abs(difference).toFixed(2))}
                </div>
              </div>
            </div>
          </div>
        </div>
      `);
    }
    const addTransactionButtonElement = document.querySelector('#button--addTransaction');
    addTransactionButtonElement?.addEventListener('click', () => {
        let transactionAmountElement;
        let externalReceiptNumberElement;
        let addCloseModalFunction;
        function doAddTransaction(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doAddContractTransaction`, submitEvent.currentTarget, (responseJSON) => {
                if (responseJSON.success) {
                    contractTransactions = responseJSON.contractTransactions;
                    addCloseModalFunction();
                    renderContractTransactions();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Adding Transaction',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        function refreshDynamicsGpExternalReceiptNumberIcon() {
            const externalReceiptNumber = externalReceiptNumberElement.value;
            const iconElement = externalReceiptNumberElement
                .closest('.control')
                ?.querySelector('.icon');
            const helpTextElement = externalReceiptNumberElement
                .closest('.field')
                ?.querySelector('.help');
            if (externalReceiptNumber === '') {
                helpTextElement.innerHTML = '&nbsp;';
                iconElement.innerHTML = '<i class="fa-solid fa-minus"></i>';
                return;
            }
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doGetDynamicsGpDocument`, {
                externalReceiptNumber
            }, (responseJSON) => {
                if (!responseJSON.success) {
                    helpTextElement.textContent = 'No Matching Document Found';
                    iconElement.innerHTML = '<i class="fa-solid fa-times-circle"></i>';
                }
                else if (transactionAmountElement.valueAsNumber ===
                    responseJSON.dynamicsGpDocument.documentTotal) {
                    helpTextElement.textContent = 'Matching Document Found';
                    iconElement.innerHTML = '<i class="fa-solid fa-check-circle"></i>';
                }
                else {
                    helpTextElement.textContent = `Matching Document: $${responseJSON.dynamicsGpDocument.documentTotal.toFixed(2)}`;
                    iconElement.innerHTML =
                        '<i class="fa-solid fa-exclamation-triangle"></i>';
                }
            });
        }
        cityssm.openHtmlModal('contract-addTransaction', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#contractTransactionAdd--contractId').value = contractId;
                setPaymentTypeSelectOptions(modalElement.querySelector('#contractTransactionAdd--paymentTypeId'));
                const feeGrandTotal = getFeeGrandTotal();
                const transactionGrandTotal = getTransactionGrandTotal();
                transactionAmountElement = modalElement.querySelector('#contractTransactionAdd--transactionAmount');
                transactionAmountElement.min = (-transactionGrandTotal).toFixed(2);
                const maximumTransactionAmount = Math.max(feeGrandTotal - transactionGrandTotal, 0).toFixed(2);
                transactionAmountElement.max = maximumTransactionAmount;
                transactionAmountElement.value = maximumTransactionAmount;
                if (maximumTransactionAmount === '0.00') {
                    modalElement.querySelector('form')?.insertAdjacentHTML('beforebegin', `
              <div class="message is-warning">
                <div class="message-body">There are no fees owing on this contract.</div>
              </div>
            `);
                }
                if (sunrise.dynamicsGpIntegrationIsEnabled) {
                    externalReceiptNumberElement = modalElement.querySelector('#contractTransactionAdd--externalReceiptNumber');
                    const externalReceiptNumberControlElement = externalReceiptNumberElement.closest('.control');
                    externalReceiptNumberControlElement.classList.add('has-icons-right');
                    externalReceiptNumberControlElement.insertAdjacentHTML('beforeend', '<span class="icon is-small is-right"></span>');
                    externalReceiptNumberControlElement.insertAdjacentHTML('afterend', '<p class="help has-text-right"></p>');
                    externalReceiptNumberElement.addEventListener('change', refreshDynamicsGpExternalReceiptNumberIcon);
                    transactionAmountElement.addEventListener('change', refreshDynamicsGpExternalReceiptNumberIcon);
                    refreshDynamicsGpExternalReceiptNumberIcon();
                }
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                transactionAmountElement.focus();
                addCloseModalFunction = closeModalFunction;
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doAddTransaction);
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                addTransactionButtonElement?.focus();
            }
        });
    });
    renderContractFees();
}
