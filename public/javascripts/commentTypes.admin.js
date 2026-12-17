{
    const { sunrise } = exports;
    const containerElement = document.querySelector('#container--commentTypes');
    let commentTypes = JSON.parse(containerElement.dataset.commentTypes ?? '[]');
    function checked(value) {
        return value ? 'checked' : '';
    }
    function refresh() {
        ;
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
        </tr>`;
            return;
        }
        containerElement.replaceChildren();
        for (const commentType of commentTypes) {
            const rowElement = document.createElement('tr');
            const formId = `form--commentType-${commentType.commentTypeId.toString()}`;
            rowElement.dataset.commentTypeId = commentType.commentTypeId.toString();
            rowElement.innerHTML = `
        <td>
          <form id="${cityssm.escapeHTML(formId)}">
            <input name="commentTypeId" type="hidden"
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
            ${checked(commentType.canCommentOnBurialSites)}
            aria-label="Include in burial site comments"
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnFuneralHomes"
            type="checkbox"
            value="1"
            ${checked(commentType.canCommentOnFuneralHomes)}
            aria-label="Include in funeral home comments"
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnContracts"
            type="checkbox"
            value="1"
            ${checked(commentType.canCommentOnContracts)}
            aria-label="Include in contract comments"
            form="${cityssm.escapeHTML(formId)}"
          />
        </td>
        <td class="has-text-centered">
          <input
            name="canCommentOnWorkOrders"
            type="checkbox"
            value="1"
            ${checked(commentType.canCommentOnWorkOrders)}
            aria-label="Include in work order comments"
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
        </td>`;
            rowElement
                .querySelector('form')
                ?.addEventListener('submit', updateCommentType);
            rowElement
                .querySelector('.button--moveCommentTypeUp')
                ?.addEventListener('click', moveCommentType);
            rowElement
                .querySelector('.button--moveCommentTypeDown')
                ?.addEventListener('click', moveCommentType);
            rowElement
                .querySelector('.button--deleteCommentType')
                ?.addEventListener('click', deleteCommentType);
            containerElement.append(rowElement);
        }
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
    function moveCommentType(clickEvent) {
        const mouseEvent = clickEvent;
        const buttonElement = mouseEvent.currentTarget;
        const { commentTypeId } = buttonElement.closest('tr')
            .dataset;
        cityssm.postJSON(`${sunrise.urlPrefix}/admin/${buttonElement.dataset.direction === 'up'
            ? 'doMoveCommentTypeUp'
            : 'doMoveCommentTypeDown'}`, { commentTypeId, moveToEnd: mouseEvent.shiftKey ? '1' : '0' }, (responseJSON) => {
            if (!responseJSON.success) {
                return;
            }
            commentTypes = responseJSON.commentTypes;
            refresh();
        });
    }
    function deleteCommentType(clickEvent) {
        const rowElement = clickEvent.currentTarget.closest('tr');
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Delete Comment Type',
            message: 'Are you sure you want to delete this comment type?',
            okButton: {
                callbackFunction() {
                    cityssm.postJSON(`${sunrise.urlPrefix}/admin/doDeleteCommentType`, { commentTypeId: rowElement.dataset.commentTypeId }, (responseJSON) => {
                        if (!responseJSON.success) {
                            return;
                        }
                        commentTypes = responseJSON.commentTypes;
                        refresh();
                    });
                },
                text: 'Yes, Delete Comment Type'
            }
        });
    }
    ;
    document.querySelector('#form--addCommentType').addEventListener('submit', (submitEvent) => {
        submitEvent.preventDefault();
        const formElement = submitEvent.currentTarget;
        cityssm.postJSON(`${sunrise.urlPrefix}/admin/doAddCommentType`, formElement, (responseJSON) => {
            commentTypes = responseJSON.commentTypes;
            refresh();
            formElement.reset();
            formElement.querySelector('input')?.focus();
        });
    });
    refresh();
}
