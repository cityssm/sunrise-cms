{
    const { sunrise } = exports;
    const workOrderId = document.querySelector('#workOrderEdit--workOrderId').value;
    const containerElement = document.querySelector('#container--workOrderComments');
    const commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
    let workOrderComments = JSON.parse(containerElement.dataset.workOrderComments ?? '[]');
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
    function openEditWorkOrderComment(clickEvent) {
        const workOrderCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .workOrderCommentId ?? ''));
        const workOrderComment = workOrderComments.find((currentComment) => currentComment.workOrderCommentId === workOrderCommentId);
        let editFormElement;
        let editCloseModalFunction;
        function editComment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doUpdateWorkOrderComment`, editFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    workOrderComments = responseJSON.workOrderComments;
                    editCloseModalFunction();
                    renderWorkOrderComments();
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
        cityssm.openHtmlModal('workOrder-editComment', {
            onshow(modalElement) {
                ;
                modalElement.querySelector('#workOrderCommentEdit--workOrderId').value = workOrderId;
                modalElement.querySelector('#workOrderCommentEdit--workOrderCommentId').value = workOrderCommentId.toString();
                modalElement.querySelector('#workOrderCommentEdit--comment').value = workOrderComment.comment ?? '';
                const workOrderCommentDateStringElement = modalElement.querySelector('#workOrderCommentEdit--commentDateString');
                workOrderCommentDateStringElement.value =
                    workOrderComment.commentDateString ?? '';
                const currentDateString = cityssm.dateToString(new Date());
                workOrderCommentDateStringElement.max =
                    (workOrderComment.commentDateString ?? '') <= currentDateString
                        ? currentDateString
                        : (workOrderComment.commentDateString ?? '');
                modalElement.querySelector('#workOrderCommentEdit--commentTimeString').value = workOrderComment.commentTimeString ?? '';
                populateCommentTypeOptions(modalElement.querySelector('#workOrderCommentEdit--commentTypeId'), workOrderComment.commentTypeId);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#workOrderCommentEdit--comment').focus();
                editFormElement = modalElement.querySelector('form');
                editFormElement.addEventListener('submit', editComment);
                editCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteWorkOrderComment(clickEvent) {
        const workOrderCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .workOrderCommentId ?? ''));
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doDeleteWorkOrderComment`, {
                workOrderCommentId,
                workOrderId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    workOrderComments = responseJSON.workOrderComments;
                    renderWorkOrderComments();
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
    function renderWorkOrderComments() {
        if (workOrderComments.length === 0) {
            containerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">There are no comments to display.</p>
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
        for (const workOrderComment of workOrderComments) {
            const tableRowElement = document.createElement('tr');
            tableRowElement.dataset.workOrderCommentId =
                workOrderComment.workOrderCommentId?.toString();
            tableRowElement.innerHTML = `
        <td>
          ${cityssm.escapeHTML(workOrderComment.recordCreate_username ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(workOrderComment.commentDateString ?? '')}
          ${cityssm.escapeHTML(workOrderComment.commentTime === 0
                ? ''
                : ` ${workOrderComment.commentTimePeriodString ?? ''}`)}
        </td>
        <td>
          ${workOrderComment.commentType === undefined ||
                workOrderComment.commentType === null ||
                workOrderComment.commentType === '' ||
                workOrderComment.commentType === 'null'
                ? ''
                : cityssm.escapeHTML(workOrderComment.commentType)}
        </td>
        <td>
          ${cityssm.escapeHTML(workOrderComment.comment ?? '')}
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
                ?.addEventListener('click', openEditWorkOrderComment);
            tableRowElement
                .querySelector('.button--delete')
                ?.addEventListener('click', deleteWorkOrderComment);
            tableElement.querySelector('tbody')?.append(tableRowElement);
        }
        containerElement.replaceChildren(tableElement);
    }
    function openAddCommentModal() {
        let addCommentCloseModalFunction;
        function doAddComment(formEvent) {
            formEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/work-orders/doAddWorkOrderComment`, formEvent.currentTarget, (responseJSON) => {
                if (!responseJSON.success) {
                    return;
                }
                workOrderComments = responseJSON.workOrderComments;
                renderWorkOrderComments();
                addCommentCloseModalFunction();
            });
        }
        cityssm.openHtmlModal('workOrder-addComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#workOrderCommentAdd--workOrderId').value = workOrderId;
                populateCommentTypeOptions(modalElement.querySelector('#workOrderCommentAdd--commentTypeId'));
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doAddComment);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                addCommentCloseModalFunction = closeModalFunction;
                modalElement.querySelector('#workOrderCommentAdd--comment').focus();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#workOrderComments--add').focus();
            }
        });
    }
    document
        .querySelector('#workOrderComments--add')
        ?.addEventListener('click', openAddCommentModal);
    renderWorkOrderComments();
}
