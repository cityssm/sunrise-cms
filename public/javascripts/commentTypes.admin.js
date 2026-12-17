{
    const { sunrise } = exports;
    const containerElement = document.querySelector('#container--commentTypes');
    let commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
    function toCheckedString(value) {
        return value ? 'checked' : '';
    }
    function updateCommentType(submitEvent) {
        submitEvent.preventDefault();
        cityssm.postJSON(`${sunrise.urlPrefix}/admin/doUpdateCommentType`, submitEvent.currentTarget, (responseJSON) => {
            if (responseJSON.success) {
                commentTypes = responseJSON.commentTypes;
                bulmaJS.alert({
                    contextualColorName: 'success',
                    message: 'Comment Type Updated Successfully'
                });
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    message: 'Error Updating Comment Type'
                });
            }
        });
    }
    function deleteCommentType(clickEvent) {
        const tableRowElement = clickEvent.currentTarget.closest('tr');
        const { commentTypeId } = tableRowElement.dataset;
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/admin/doDeleteCommentType`, {
                commentTypeId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    commentTypes = responseJSON.commentTypes;
                    if (commentTypes.length === 0) {
                        renderCommentTypes();
                    }
                    else {
                        tableRowElement.remove();
                        document.querySelector('#tag--commentTypes').textContent =
                            commentTypes.length.toString();
                    }
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Comment Type Deleted Successfully'
                    });
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        message: 'Error Deleting Comment Type'
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Delete Comment Type',
            message: 'Are you sure you want to delete this comment type?',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Delete Comment Type'
            }
        });
    }
    function moveCommentType(clickEvent) {
        const buttonElement = clickEvent.currentTarget;
        const tableRowElement = buttonElement.closest('tr');
        const { commentTypeId } = tableRowElement.dataset;
        cityssm.postJSON(`${sunrise.urlPrefix}/admin/${buttonElement.dataset.direction === 'up'
            ? 'doMoveCommentTypeUp'
            : 'doMoveCommentTypeDown'}`, {
            commentTypeId,
            moveToEnd: clickEvent.shiftKey ? '1' : '0'
        }, (responseJSON) => {
            if (responseJSON.success) {
                commentTypes = responseJSON.commentTypes;
                renderCommentTypes();
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    message: 'Error Moving Comment Type'
                });
            }
        });
    }
    function renderCommentTypes() {
        document.querySelector('#tag--commentTypes').textContent =
            commentTypes.length.toString();
        if (commentTypes.length === 0) {
            containerElement.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="message is-warning">
              <p class="message-body">There are no active comment types.</p>
            </div>
          </td>
        </tr>
      `;
            return;
        }
        containerElement.replaceChildren();
        for (const commentType of commentTypes) {
            const tableRowElement = document.createElement('tr');
            const formId = `form--commentType-${commentType.commentTypeId.toString()}`;
            tableRowElement.dataset.commentTypeId = commentType.commentTypeId.toString();
            tableRowElement.innerHTML = `
        <td>
          <form id="${cityssm.escapeHTML(formId)}">
            <input
              name="commentTypeId"
              type="hidden"
              value="${cityssm.escapeHTML(commentType.commentTypeId.toString())}"
            />
            <input
              class="input"
              name="commentType"
              type="text"
              value="${cityssm.escapeHTML(commentType.commentType)}"
              maxlength="100"
              aria-label="Comment Type"
              required
            />
          </form>
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnBurialSites"
            type="checkbox"
            value="1"
            ${toCheckedString(commentType.canCommentOnBurialSites)}
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnFuneralHomes"
            type="checkbox"
            value="1"
            ${toCheckedString(commentType.canCommentOnFuneralHomes)}
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnContracts"
            type="checkbox"
            value="1"
            ${toCheckedString(commentType.canCommentOnContracts)}
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnWorkOrders"
            type="checkbox"
            value="1"
            ${toCheckedString(commentType.canCommentOnWorkOrders)}
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="is-nowrap">
          <div class="field is-grouped">
            <div class="control">
              <button
                class="button is-success"
                type="submit"
                aria-label="Save"
                form="${cityssm.escapeHTML(formId)}"
              >
                <span class="icon"><i class="fa-solid fa-save"></i></span>
              </button>
            </div>
            <div class="control">
              ${sunrise.getMoveUpDownButtonFieldHtml('button--moveCommentTypeUp', 'button--moveCommentTypeDown', false)}
            </div>
            <div class="control">
              <button class="button is-danger is-light button--deleteCommentType"
                type="button" title="Delete Comment Type">
                <span class="icon"><i class="fa-solid fa-trash"></i></span>
              </button>
            </div>
          </div>
        </td>
      `;
            tableRowElement
                .querySelector('form')
                ?.addEventListener('submit', updateCommentType);
            tableRowElement
                .querySelector('.button--moveCommentTypeUp')
                ?.addEventListener('click', moveCommentType);
            tableRowElement
                .querySelector('.button--moveCommentTypeDown')
                ?.addEventListener('click', moveCommentType);
            tableRowElement
                .querySelector('.button--deleteCommentType')
                ?.addEventListener('click', deleteCommentType);
            containerElement.append(tableRowElement);
        }
    }
    document
        .querySelector('#form--addCommentType')
        .addEventListener('submit', (submitEvent) => {
        submitEvent.preventDefault();
        const formElement = submitEvent.currentTarget;
        cityssm.postJSON(`${sunrise.urlPrefix}/admin/doAddCommentType`, formElement, (responseJSON) => {
            commentTypes = responseJSON.commentTypes;
            renderCommentTypes();
            formElement.reset();
            formElement.querySelector('input')?.focus();
        });
    });
    renderCommentTypes();
}
