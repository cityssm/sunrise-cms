{
    const { sunrise } = exports;
    const searchFormElement = document.querySelector('#form--searchFilters');
    const resultsContainerElement = document.querySelector('#container--transactionReport');
    const limitElement = document.querySelector('#searchFilter--limit');
    const offsetElement = document.querySelector('#searchFilter--offset');
    const receiptNumberElement = document.querySelector('#searchFilter--externalReceiptNumber');
    const blankReceiptElement = document.querySelector('#searchFilter--receiptNumberIsBlank');
    const modalElement = document.querySelector('#modal--transactionReportEdit') ??
        undefined;
    const editFormElement = document.querySelector('#form--transactionReportEdit') ??
        undefined;
    const canUpdateTransactions = resultsContainerElement.dataset.canUpdateTransactions === '1';
    let transactions = [];
    function closeEditModal() {
        const isModalActive = modalElement?.classList.contains('is-active') ?? false;
        if (!isModalActive) {
            return;
        }
        modalElement?.classList.remove('is-active');
        bulmaJS.toggleHtmlClipped();
    }
    function openEditModal(transaction) {
        if (modalElement === undefined || editFormElement === undefined) {
            return;
        }
        ;
        editFormElement.querySelector('#transactionReportEdit--contractId').value = String(transaction.contractId);
        editFormElement.querySelector('#transactionReportEdit--transactionIndex').value = transaction.transactionIndex?.toString() ?? '';
        editFormElement.querySelector('#transactionReportEdit--paymentTypeId').value = transaction.paymentTypeId?.toString() ?? '';
        editFormElement.querySelector('#transactionReportEdit--externalReceiptNumber').value = transaction.externalReceiptNumber ?? '';
        editFormElement.querySelector('#transactionReportEdit--transactionNote').value = transaction.transactionNote ?? '';
        modalElement.querySelector('#transactionReportEdit--transactionDetails').textContent =
            `${transaction.transactionDateString} ${transaction.transactionTimeString} - ${transaction.contractNumber}`;
        modalElement.classList.add('is-active');
        bulmaJS.toggleHtmlClipped();
        editFormElement
            .querySelector('#transactionReportEdit--externalReceiptNumber')
            ?.focus();
    }
    function buildTransactionRow(transaction) {
        const rowElement = document.createElement('tr');
        let recipientName = (transaction.deceasedName ?? '').trim();
        if (recipientName === '') {
            recipientName = transaction.purchaserName;
        }
        if (recipientName === '') {
            recipientName = i18next.t('contracts.noName');
        }
        const transactionAmount = transaction.transactionAmount.toLocaleString(undefined, {
            maximumFractionDigits: 2,
            minimumFractionDigits: 2
        });
        const receiptNumber = (transaction.externalReceiptNumber ?? '').trim() === ''
            ? '—'
            : transaction.externalReceiptNumber?.trim();
        rowElement.insertAdjacentHTML('beforeend', `
        <td>
          <strong>${cityssm.escapeHTML(transaction.transactionDateString ?? '')}</strong><br />
          <span class="is-size-7">${cityssm.escapeHTML(transaction.transactionTimeString ?? '')}</span>
        </td>
        <td class="has-text-right has-text-weight-semibold">
          $${cityssm.escapeHTML(transactionAmount)}
        </td>
        <td>
          <span class="tag is-light">${cityssm.escapeHTML(transaction.paymentType ?? '')}</span>
        </td>
        <td>${cityssm.escapeHTML(receiptNumber ?? '—')}</td>
        <td>
          <a class="has-text-weight-semibold" href="${cityssm.escapeHTML(sunrise.getContractUrl(transaction.contractId))}">${cityssm.escapeHTML(transaction.contractNumber)}</a><br />
          <span class="is-size-7" title="Recipient Name">
            ${cityssm.escapeHTML(recipientName)}
          </span>
        </td>
        <td class="is-size-7">
          ${cityssm.escapeHTML(transaction.transactionNote ?? '')}
        </td>
        ${canUpdateTransactions
            ? `
              <td class="is-narrow is-hidden-print">
                <button
                  class="button is-small is-edit-transaction"
                  data-contract-id="${transaction.contractId}"
                  data-transaction-index="${transaction.transactionIndex ?? ''}"
                  type="button"
                  title="${cityssm.escapeHTML(i18next.t('edit'))}"
                >
                  <span class="icon"><i class="fa-solid fa-pencil"></i></span>
                </button>
              </td>
            `
            : ''}
      `);
        rowElement
            .querySelector('.is-edit-transaction')
            ?.addEventListener('click', () => {
            openEditModal(transaction);
        });
        return rowElement;
    }
    function renderTransactions(responseJSON) {
        transactions = responseJSON.transactions;
        if (transactions.length === 0) {
            resultsContainerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">${cityssm.escapeHTML(i18next.t('noResults'))}</p>
        </div>
      `;
            return;
        }
        const tbodyElement = document.createElement('tbody');
        for (const transaction of transactions) {
            const rowElement = buildTransactionRow(transaction);
            tbodyElement.append(rowElement);
        }
        resultsContainerElement.innerHTML = `
      <table class="table is-fullwidth is-striped is-hoverable has-sticky-header">
        <thead>
          <tr>
            <th>${cityssm.escapeHTML(i18next.t('date'))}</th>
            <th class="has-text-right">
              ${cityssm.escapeHTML(i18next.t('contracts.amount'))}
            </th>
            <th>${cityssm.escapeHTML(i18next.t('contracts.paymentType'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('contracts.receiptNumber'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('contract'))}</th>
            <th>${cityssm.escapeHTML(i18next.t('note'))}</th>
            ${canUpdateTransactions
            ? '<th class="is-narrow is-hidden-print"></th>'
            : ''}
          </tr>
        </thead>
      </table>
    `;
        resultsContainerElement.querySelector('table')?.append(tbodyElement);
        const pagerHtml = sunrise.getSearchResultsPagerHtml(Math.trunc(Number(limitElement.value)), responseJSON.offset, responseJSON.count);
        resultsContainerElement.insertAdjacentHTML('beforeend', pagerHtml);
        resultsContainerElement
            .querySelector("button[data-page='previous']")
            ?.addEventListener('click', () => {
            offsetElement.value = String(Math.max(Math.trunc(Number(offsetElement.value)) -
                Math.trunc(Number(limitElement.value)), 0));
            getTransactions();
        });
        resultsContainerElement
            .querySelector("button[data-page='next']")
            ?.addEventListener('click', () => {
            offsetElement.value = String(Math.trunc(Number(offsetElement.value)) +
                Math.trunc(Number(limitElement.value)));
            getTransactions();
        });
    }
    function getTransactions() {
        resultsContainerElement.innerHTML = sunrise.getLoadingParagraphHtml(i18next.t('loading'));
        cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doSearchTransactionReport`, searchFormElement, renderTransactions);
    }
    function resetOffsetAndGetTransactions() {
        offsetElement.value = '0';
        getTransactions();
    }
    searchFormElement.addEventListener('submit', (submitEvent) => {
        submitEvent.preventDefault();
        resetOffsetAndGetTransactions();
    });
    for (const filterElement of searchFormElement.querySelectorAll('input:not([type="search"]), select')) {
        filterElement.addEventListener('change', resetOffsetAndGetTransactions);
    }
    receiptNumberElement.addEventListener('change', resetOffsetAndGetTransactions);
    blankReceiptElement.addEventListener('change', () => {
        receiptNumberElement.disabled = blankReceiptElement.checked;
        resetOffsetAndGetTransactions();
    });
    modalElement
        ?.querySelectorAll('.modal-background, .is-close-modal-button')
        .forEach((closeElement) => {
        closeElement.addEventListener('click', closeEditModal);
    });
    editFormElement?.addEventListener('submit', (submitEvent) => {
        submitEvent.preventDefault();
        cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doUpdateTransactionReport`, editFormElement, (responseJSON) => {
            if (responseJSON.success) {
                closeEditModal();
                getTransactions();
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: i18next.t('error'),
                    message: responseJSON.errorMessage
                });
            }
        });
    });
    if (i18next.isInitialized) {
        getTransactions();
    }
    else {
        i18next.on('initialized', getTransactions);
    }
}
