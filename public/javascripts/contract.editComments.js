{
    const { sunrise } = exports;
    const contractId = document.querySelector('#contract--contractId').value;
    const containerElement = document.querySelector('#container--contractComments');
    const commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
    let contractComments = JSON.parse(containerElement.dataset.contractComments ?? '[]');
    function populateCommentTypeOptions(selectElement, selectedCommentTypeId = null) {
        selectElement.innerHTML = [
            '<option value="">(No Type)</option>',
            ...commentTypes.map((commentType) => `<option value="${cityssm.escapeHTML(commentType.commentTypeId.toString())}">
          ${cityssm.escapeHTML(commentType.commentType)}
        </option>`)
        ].join('');
        selectElement.value =
            selectedCommentTypeId === null || selectedCommentTypeId === undefined
                ? ''
                : selectedCommentTypeId.toString();
    }
    function openEditContractComment(clickEvent) {
        const contractCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .contractCommentId ?? ''));
        const contractComment = contractComments.find((currentComment) => currentComment.contractCommentId === contractCommentId);
        let editFormElement;
        let editCloseModalFunction;
        function editContractComment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doUpdateContractComment`, editFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    contractComments = responseJSON.contractComments;
                    if (editCloseModalFunction !== undefined) {
                        editCloseModalFunction();
                    }
                    renderContractComments();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Updating Comment',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        cityssm.openHtmlModal('contract-editComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement
                    .querySelector('#contractCommentEdit--contractId')
                    ?.setAttribute('value', contractId);
                modalElement
                    .querySelector('#contractCommentEdit--contractCommentId')
                    ?.setAttribute('value', contractCommentId.toString());
                modalElement.querySelector('#contractCommentEdit--comment').value = contractComment.comment;
                const contractCommentDateStringElement = modalElement.querySelector('#contractCommentEdit--commentDateString');
                contractCommentDateStringElement.value =
                    contractComment.commentDateString;
                const currentDateString = cityssm.dateToString(new Date());
                contractCommentDateStringElement.max =
                    contractComment.commentDateString <= currentDateString
                        ? currentDateString
                        : contractComment.commentDateString;
                modalElement.querySelector('#contractCommentEdit--commentTimeString').value = contractComment.commentTimeString;
                populateCommentTypeOptions(modalElement.querySelector('#contractCommentEdit--commentTypeId'), contractComment.commentTypeId);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#contractCommentEdit--comment').focus();
                editFormElement = modalElement.querySelector('form');
                editFormElement.addEventListener('submit', editContractComment);
                editCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteContractComment(clickEvent) {
        const contractCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .contractCommentId ?? ''));
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doDeleteContractComment`, {
                contractCommentId,
                contractId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    contractComments = responseJSON.contractComments;
                    renderContractComments();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Removing Comment',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Remove Comment?',
            message: 'Are you sure you want to remove this comment?',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Remove Comment'
            }
        });
    }
    function renderContractComments() {
        if (contractComments.length === 0) {
            containerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">There are no comments associated with this record.</p>
        </div>
      `;
            return;
        }
        const tableElement = document.createElement('table');
        tableElement.className = 'table is-fullwidth is-striped is-hoverable';
        tableElement.innerHTML = `
      <thead>
        <tr>
          <th>Author</th>
          <th>Comment Date</th>
          <th>Comment Type</th>
          <th>Comment</th>
          <th class="is-hidden-print"><span class="is-sr-only">Options</span></th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
        for (const contractComment of contractComments) {
            const tableRowElement = document.createElement('tr');
            tableRowElement.dataset.contractCommentId =
                contractComment.contractCommentId.toString();
            tableRowElement.innerHTML = `
        <td>${cityssm.escapeHTML(contractComment.recordCreate_username ?? '')}</td>
        <td>
          ${cityssm.escapeHTML(contractComment.commentDateString)}
          <span class="is-nowrap">
            ${cityssm.escapeHTML(contractComment.commentTime === 0
                ? ''
                : contractComment.commentTimePeriodString)}
          </span>
        </td>
        <td>
          ${contractComment.commentType === undefined ||
                contractComment.commentType === null ||
                contractComment.commentType === '' ||
                contractComment.commentType === 'null'
                ? ''
                : cityssm.escapeHTML(contractComment.commentType)}
        </td>
        <td>
          ${cityssm.escapeHTML(contractComment.comment)}
        </td>
        <td class="is-hidden-print">
          <div class="buttons are-small is-justify-content-end">
            <button class="button is-info is-light button--edit" type="button">
              <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
              <span>Edit</span>
            </button>
            <button class="button is-light is-danger button--delete" type="button" title="Delete Comment">
              <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
            </button>
          </div>
        </td>
      `;
            tableRowElement
                .querySelector('.button--edit')
                ?.addEventListener('click', openEditContractComment);
            tableRowElement
                .querySelector('.button--delete')
                ?.addEventListener('click', deleteContractComment);
            tableElement.querySelector('tbody')?.append(tableRowElement);
        }
        containerElement.replaceChildren(tableElement);
    }
    document
        .querySelector('#button--addComment')
        ?.addEventListener('click', () => {
        let addFormElement;
        let addCloseModalFunction;
        function addComment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/contracts/doAddContractComment`, addFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    contractComments = responseJSON.contractComments;
                    if (addCloseModalFunction !== undefined) {
                        addCloseModalFunction();
                    }
                    renderContractComments();
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Adding Comment',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        cityssm.openHtmlModal('contract-addComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#contractCommentAdd--contractId').value = contractId;
                populateCommentTypeOptions(modalElement.querySelector('#contractCommentAdd--commentTypeId'));
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#contractCommentAdd--comment').focus();
                addFormElement = modalElement.querySelector('form');
                addFormElement.addEventListener('submit', addComment);
                addCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#button--addComment').focus();
            }
        });
    });
    renderContractComments();
}
