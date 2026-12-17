{
    const { sunrise } = exports;
    const containerElement = document.querySelector('#container--funeralHomeComments');
    if (containerElement !== null) {
        const funeralHomeId = containerElement.dataset.funeralHomeId ?? '';
        const canUpdateComments = containerElement.dataset.canUpdateComments === '1';
        const commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
        const commentsContainerElement = containerElement;
        let comments = JSON.parse(containerElement.dataset.funeralHomeComments ?? '[]');
        function populateCommentTypes(selectElement, selectedCommentTypeId) {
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
        function openEdit(clickEvent) {
            const commentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
                .funeralHomeCommentId ?? ''));
            const comment = comments.find((currentComment) => currentComment.funeralHomeCommentId === commentId);
            let formElement;
            let closeModal;
            cityssm.openHtmlModal('funeralHome-editComment', {
                onshow(modalElement) {
                    sunrise.populateAliases(modalElement);
                    modalElement.querySelector('#funeralHomeCommentEdit--funeralHomeId').value = funeralHomeId;
                    modalElement.querySelector('#funeralHomeCommentEdit--funeralHomeCommentId').value = commentId.toString();
                    modalElement.querySelector('#funeralHomeCommentEdit--comment').value = comment.comment ?? '';
                    const dateElement = modalElement.querySelector('#funeralHomeCommentEdit--commentDateString');
                    dateElement.value = comment.commentDateString ?? '';
                    dateElement.max = cityssm.dateToString(new Date());
                    modalElement.querySelector('#funeralHomeCommentEdit--commentTimeString').value = comment.commentTimeString ?? '';
                    populateCommentTypes(modalElement.querySelector('#funeralHomeCommentEdit--commentTypeId'), comment.commentTypeId);
                },
                onshown(modalElement, closeModalFunction) {
                    bulmaJS.toggleHtmlClipped();
                    formElement = modalElement.querySelector('form');
                    closeModal = closeModalFunction;
                    formElement.addEventListener('submit', (submitEvent) => {
                        submitEvent.preventDefault();
                        cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doUpdateFuneralHomeComment`, formElement, (responseJSON) => {
                            if (!responseJSON.success) {
                                return;
                            }
                            comments = responseJSON.funeralHomeComments;
                            closeModal();
                            render();
                        });
                    });
                    modalElement.querySelector('#funeralHomeCommentEdit--comment').focus();
                },
                onremoved() {
                    bulmaJS.toggleHtmlClipped();
                }
            });
        }
        function removeComment(clickEvent) {
            const commentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
                .funeralHomeCommentId ?? ''));
            bulmaJS.confirm({
                contextualColorName: 'warning',
                title: 'Remove Comment?',
                message: 'Are you sure you want to remove this comment?',
                okButton: {
                    callbackFunction() {
                        cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doDeleteFuneralHomeComment`, { funeralHomeCommentId: commentId, funeralHomeId }, (responseJSON) => {
                            if (!responseJSON.success) {
                                return;
                            }
                            comments = responseJSON.funeralHomeComments;
                            render();
                        });
                    },
                    text: 'Yes, Remove Comment'
                }
            });
        }
        function render() {
            if (comments.length === 0) {
                commentsContainerElement.innerHTML = `
          <div class="message is-info">
            <p class="message-body">There are no comments to display.</p>
          </div>`;
                return;
            }
            const tableElement = document.createElement('table');
            tableElement.className = 'table is-fullwidth is-striped is-hoverable';
            tableElement.innerHTML = `
        <thead><tr>
            <th>Author</th><th>Comment Date</th><th>Comment Type</th><th>Comment</th>
            ${canUpdateComments
                ? '<th class="is-hidden-print"><span class="is-sr-only">Options</span></th>'
                : ''}
          </tr></thead><tbody></tbody>`;
            for (const comment of comments) {
                const rowElement = document.createElement('tr');
                rowElement.dataset.funeralHomeCommentId =
                    comment.funeralHomeCommentId?.toString();
                rowElement.innerHTML = `
          <td>${cityssm.escapeHTML(comment.recordCreate_username ?? '')}</td>
          <td>${cityssm.escapeHTML(comment.commentDateString ?? '')}
            ${cityssm.escapeHTML(comment.commentTime === 0
                    ? ''
                    : ` ${comment.commentTimePeriodString ?? ''}`)}</td>
          <td>
            ${(comment.commentType ?? '') === ''
                    ? ''
                    : cityssm.escapeHTML(comment.commentType ?? '')}
          </td>
          <td>
            ${cityssm.escapeHTML(comment.comment ?? '')}
          </td>
          ${canUpdateComments
                    ? `<td class="is-hidden-print">
                  <div class="buttons are-small is-justify-content-end">
                    <button class="button is-info is-light button--edit" type="button">
                      <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
                      <span>Edit</span>
                    </button>
                    <button class="button is-light is-danger button--delete"
                      type="button" title="Delete Comment">
                      <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
                    </button>
                  </div>
                </td>`
                    : ''}`;
                rowElement
                    .querySelector('.button--edit')
                    ?.addEventListener('click', openEdit);
                rowElement
                    .querySelector('.button--delete')
                    ?.addEventListener('click', removeComment);
                tableElement.querySelector('tbody')?.append(rowElement);
            }
            commentsContainerElement.replaceChildren(tableElement);
        }
        document
            .querySelector('#funeralHomeComments--add')
            ?.addEventListener('click', () => {
            cityssm.openHtmlModal('funeralHome-addComment', {
                onshow(modalElement) {
                    ;
                    modalElement.querySelector('#funeralHomeCommentAdd--funeralHomeId').value = funeralHomeId;
                    populateCommentTypes(modalElement.querySelector('#funeralHomeCommentAdd--commentTypeId'));
                    modalElement
                        .querySelector('form')
                        ?.addEventListener('submit', (submitEvent) => {
                        submitEvent.preventDefault();
                        cityssm.postJSON(`${sunrise.urlPrefix}/funeral-homes/doAddFuneralHomeComment`, submitEvent.currentTarget, (responseJSON) => {
                            if (!responseJSON.success) {
                                return;
                            }
                            comments = responseJSON.funeralHomeComments;
                            render();
                            modalElement
                                .querySelector('.is-close-modal-button')
                                ?.click();
                        });
                    });
                },
                onshown(modalElement) {
                    bulmaJS.toggleHtmlClipped();
                    modalElement.querySelector('#funeralHomeCommentAdd--comment').focus();
                },
                onremoved() {
                    bulmaJS.toggleHtmlClipped();
                }
            });
        });
        render();
    }
}
