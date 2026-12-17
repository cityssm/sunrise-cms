{
    const { sunrise } = exports;
    const containerElement = document.querySelector('#container--funeralHomeComments');
    if (containerElement !== null) {
        const funeralHomeId = containerElement.dataset.funeralHomeId ?? '';
        const canUpdateComments = containerElement.dataset.canUpdateComments === '1';
        const commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
        let funeralHomeComments = JSON.parse(containerElement.dataset.funeralHomeComments ?? '[]');
    function populateCommentTypeOptions(selectElement, selectedCommentTypeId = null) {
        const optionsHtml = [
            '<option value="">(No Type)</option>',
            ...commentTypes.map((commentType) => `<option value="${cityssm.escapeHTML(commentType.commentTypeId.toString())}">
          ${cityssm.escapeHTML(commentType.commentType)}
        </option>`)
        ];
        selectElement.innerHTML = optionsHtml.join('');
        selectElement.value =
            selectedCommentTypeId === null || selectedCommentTypeId === undefined
                ? ''
                : selectedCommentTypeId.toString();
    }
    function openEditFuneralHomeComment(clickEvent) {
        const funeralHomeCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .funeralHomeCommentId ?? ''));
        const funeralHomeComment = funeralHomeComments.find((currentComment) => currentComment.funeralHomeCommentId === funeralHomeCommentId);
        let editFormElement;
        let editCloseModalFunction;
        function editComment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doUpdateFuneralHomeComment`, editFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    funeralHomeComments = responseJSON.funeralHomeComments;
                    editCloseModalFunction();
                    renderFuneralHomeComments();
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
        cityssm.openHtmlModal('funeralHome-editComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#funeralHomeCommentEdit--funeralHomeId').value = funeralHomeId;
                modalElement.querySelector('#funeralHomeCommentEdit--funeralHomeCommentId').value = funeralHomeCommentId.toString();
                modalElement.querySelector('#funeralHomeCommentEdit--comment').value = funeralHomeComment.comment ?? '';
                const commentDateStringElement = modalElement.querySelector('#funeralHomeCommentEdit--commentDateString');
                commentDateStringElement.value = funeralHomeComment.commentDateString ?? '';
                const currentDateString = cityssm.dateToString(new Date());
                commentDateStringElement.max =
                    (funeralHomeComment.commentDateString ?? '') <= currentDateString
                        ? currentDateString
                        : (funeralHomeComment.commentDateString ?? '');
                modalElement.querySelector('#funeralHomeCommentEdit--commentTimeString').value = funeralHomeComment.commentTimeString ?? '';
                populateCommentTypeOptions(modalElement.querySelector('#funeralHomeCommentEdit--commentTypeId'), funeralHomeComment.commentTypeId);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#funeralHomeCommentEdit--comment').focus();
                editFormElement = modalElement.querySelector('form');
                editFormElement.addEventListener('submit', editComment);
                editCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteFuneralHomeComment(clickEvent) {
        const funeralHomeCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .funeralHomeCommentId ?? ''));
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doDeleteFuneralHomeComment`, {
                funeralHomeCommentId,
                funeralHomeId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    funeralHomeComments = responseJSON.funeralHomeComments;
                    renderFuneralHomeComments();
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
    function renderFuneralHomeComments() {
        if (funeralHomeComments.length === 0) {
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
          <th>Comment</th>
          ${canUpdateComments
            ? '<th class="is-hidden-print"><span class="is-sr-only">Options</span></th>'
            : ''}
        </tr>
      </thead>
      <tbody></tbody>
    `;
        for (const funeralHomeComment of funeralHomeComments) {
            const tableRowElement = document.createElement('tr');
            tableRowElement.dataset.funeralHomeCommentId =
                funeralHomeComment.funeralHomeCommentId?.toString();
            tableRowElement.innerHTML = `
        <td>
          ${cityssm.escapeHTML(funeralHomeComment.recordCreate_username ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(funeralHomeComment.commentDateString ?? '')}
          ${cityssm.escapeHTML(funeralHomeComment.commentTime === 0
                ? ''
                : ` ${funeralHomeComment.commentTimePeriodString}`)}
        </td>
        <td>
          ${funeralHomeComment.commentType
                ? `<span class="tag is-info is-light mb-1">${cityssm.escapeHTML(funeralHomeComment.commentType)}</span><br />`
                : ''}
          ${cityssm.escapeHTML(funeralHomeComment.comment ?? '')}
        </td>
        ${canUpdateComments
                ? `<td class="is-hidden-print">
              <div class="buttons are-small is-justify-content-end">
                <button class="button is-info is-light button--edit" type="button">
                  <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
                  <span>Edit</span>
                </button>
                <button class="button is-light is-danger button--delete" type="button" title="Delete Comment">
                  <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                </button>
              </div>
            </td>`
                : ''}
      `;
            if (canUpdateComments) {
                tableRowElement
                    .querySelector('.button--edit')
                    ?.addEventListener('click', openEditFuneralHomeComment);
                tableRowElement
                    .querySelector('.button--delete')
                    ?.addEventListener('click', deleteFuneralHomeComment);
            }
            tableElement.querySelector('tbody')?.append(tableRowElement);
        }
        containerElement.replaceChildren(tableElement);
    }
    function openAddCommentModal() {
        let addCommentCloseModalFunction;
        function doAddComment(formEvent) {
            formEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doAddFuneralHomeComment`, formEvent.currentTarget, (responseJSON) => {
                if (!responseJSON.success) {
                    return;
                }
                funeralHomeComments = responseJSON.funeralHomeComments;
                renderFuneralHomeComments();
                addCommentCloseModalFunction();
            });
        }
        cityssm.openHtmlModal('funeralHome-addComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement.querySelector('#funeralHomeCommentAdd--funeralHomeId').value = funeralHomeId;
                populateCommentTypeOptions(modalElement.querySelector('#funeralHomeCommentAdd--commentTypeId'));
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doAddComment);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                addCommentCloseModalFunction = closeModalFunction;
                modalElement.querySelector('#funeralHomeCommentAdd--comment').focus();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#funeralHomeComments--add')?.focus();
            }
        });
    }
        document
            .querySelector('#funeralHomeComments--add')
            ?.addEventListener('click', openAddCommentModal);
        renderFuneralHomeComments();
    }
}
