{
    const { sunrise } = exports;
    const burialSiteId = document.querySelector('#burialSite--burialSiteId').value;
    const isCreate = burialSiteId === '';
    let shouldRefreshOnSave = isCreate;
    function setUnsavedChanges() {
        sunrise.setUnsavedChanges();
        document
            .querySelector("button[type='submit'][form='form--burialSite']")
            ?.classList.remove('is-light');
    }
    function clearUnsavedChanges() {
        sunrise.clearUnsavedChanges();
        document
            .querySelector("button[type='submit'][form='form--burialSite']")
            ?.classList.add('is-light');
    }
    const formElement = document.querySelector('#form--burialSite');
    function updateBurialSite(formEvent) {
        formEvent.preventDefault();
        cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/${isCreate ? 'doCreateBurialSite' : 'doUpdateBurialSite'}`, formElement, (responseJSON) => {
            if (responseJSON.success) {
                clearUnsavedChanges();
                if (isCreate || shouldRefreshOnSave) {
                    globalThis.location.assign(sunrise.getBurialSiteUrl(responseJSON.burialSiteId, true, true));
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Burial Site Updated Successfully'
                    });
                }
            }
            else {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: 'Error Updating Burial Site',
                    message: responseJSON.errorMessage
                });
            }
        });
    }
    formElement.addEventListener('submit', updateBurialSite);
    const formInputElements = formElement.querySelectorAll('input, select');
    for (const formInputElement of formInputElements) {
        formInputElement.addEventListener('change', setUnsavedChanges);
    }
    sunrise.initializeUnlockFieldButtons(formElement);
    document
        .querySelector('#button--deleteBurialSite')
        ?.addEventListener('click', (clickEvent) => {
        clickEvent.preventDefault();
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doDeleteBurialSite`, {
                burialSiteId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    clearUnsavedChanges();
                    globalThis.location.assign(sunrise.getBurialSiteUrl());
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Burial Site',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'warning',
            title: 'Delete Burial Site',
            message: 'Are you sure you want to delete this burial site?',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Delete Burial Site'
            }
        });
    });
    const cemeteryKeySpanElement = document.querySelector('#burialSite--cemeteryKey');
    if (cemeteryKeySpanElement !== null) {
        document
            .querySelector('#burialSite--cemeteryId')
            ?.addEventListener('change', (changeEvent) => {
            const cemeterySelectElement = changeEvent.currentTarget;
            const cemeteryKey = cemeterySelectElement.selectedOptions[0].dataset.cemeteryKey ?? '';
            cemeteryKeySpanElement.innerHTML = cityssm.escapeHTML(cemeteryKey);
        });
    }
    const burialSiteTypeIdElement = document.querySelector('#burialSite--burialSiteTypeId');
    function updateCapacities() {
        const { bodyCapacityMax } = burialSiteTypeIdElement.selectedOptions[0].dataset;
        const bodyCapacityElement = document.querySelector('#burialSite--bodyCapacity');
        bodyCapacityElement.max =
            bodyCapacityMax === ''
                ? exports.bodyCapacityMaxDefault
                : (bodyCapacityMax ?? '');
        bodyCapacityElement.placeholder =
            bodyCapacityMax === ''
                ? exports.bodyCapacityMaxDefault
                : (bodyCapacityMax ?? '');
        const { crematedCapacityMax } = burialSiteTypeIdElement.selectedOptions[0].dataset;
        const crematedCapacityElement = document.querySelector('#burialSite--crematedCapacity');
        crematedCapacityElement.max =
            crematedCapacityMax === ''
                ? exports.crematedCapacityMaxDefault
                : (crematedCapacityMax ?? '');
        crematedCapacityElement.placeholder =
            crematedCapacityMax === ''
                ? exports.crematedCapacityMaxDefault
                : (crematedCapacityMax ?? '');
    }
    if (isCreate) {
        const burialSiteFieldsContainerElement = document.querySelector('#container--burialSiteFields');
        burialSiteTypeIdElement.addEventListener('change', () => {
            if (burialSiteTypeIdElement.value === '') {
                burialSiteFieldsContainerElement.innerHTML = `
          <div class="message is-info">
            <p class="message-body">Select the burial site type to load the available fields.</p>
          </div>
        `;
                return;
            }
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doGetBurialSiteTypeFields`, {
                burialSiteTypeId: burialSiteTypeIdElement.value
            }, (responseJSON) => {
                if (responseJSON.burialSiteTypeFields.length === 0) {
                    burialSiteFieldsContainerElement.innerHTML = `
              <div class="message is-info">
                <p class="message-body">
                  There are no additional fields for this burial site type.
                </p>
              </div>
            `;
                    return;
                }
                burialSiteFieldsContainerElement.replaceChildren();
                let burialSiteTypeFieldIds = '';
                for (const burialSiteTypeField of responseJSON.burialSiteTypeFields) {
                    burialSiteTypeFieldIds += `,${burialSiteTypeField.burialSiteTypeFieldId.toString()}`;
                    const fieldName = `fieldValue_${burialSiteTypeField.burialSiteTypeFieldId.toString()}`;
                    const fieldId = `burialSite--${fieldName}`;
                    const fieldElement = document.createElement('div');
                    fieldElement.className = 'field';
                    fieldElement.innerHTML = `
              <label class="label" for="${cityssm.escapeHTML(fieldId)}"></label>
              <div class="control"></div>
            `;
                    fieldElement.querySelector('label').textContent = burialSiteTypeField.burialSiteTypeField ?? '';
                    if ((burialSiteTypeField.fieldValues ?? '') === '') {
                        const inputElement = document.createElement('input');
                        inputElement.className = 'input';
                        inputElement.id = fieldId;
                        inputElement.name = fieldName;
                        inputElement.type = 'text';
                        inputElement.required = burialSiteTypeField.isRequired;
                        inputElement.minLength = burialSiteTypeField.minLength;
                        inputElement.maxLength = burialSiteTypeField.maxLength;
                        if ((burialSiteTypeField.pattern ?? '') !== '') {
                            inputElement.pattern = burialSiteTypeField.pattern ?? '';
                        }
                        fieldElement.querySelector('.control')?.append(inputElement);
                    }
                    else {
                        ;
                        fieldElement.querySelector('.control').innerHTML = `
                <div class="select is-fullwidth">
                  <select id="${cityssm.escapeHTML(fieldId)}" name="${cityssm.escapeHTML(fieldName)}">
                    <option value="">(Not Set)</option>
                  </select>
                </div>
              `;
                        const selectElement = fieldElement.querySelector('select');
                        selectElement.required = burialSiteTypeField.isRequired;
                        const optionValues = burialSiteTypeField.fieldValues.split('\n');
                        for (const optionValue of optionValues) {
                            const optionElement = document.createElement('option');
                            optionElement.value = optionValue;
                            optionElement.textContent = optionValue;
                            selectElement.append(optionElement);
                        }
                    }
                    burialSiteFieldsContainerElement.append(fieldElement);
                }
                burialSiteFieldsContainerElement.insertAdjacentHTML('beforeend', `
              <input
                name="burialSiteTypeFieldIds"
                type="hidden"
                value="${cityssm.escapeHTML(burialSiteTypeFieldIds.slice(1))}"
              />
            `);
            });
        });
    }
    else {
        const originalBurialSiteTypeId = burialSiteTypeIdElement.value;
        burialSiteTypeIdElement.addEventListener('change', () => {
            if (burialSiteTypeIdElement.value !== originalBurialSiteTypeId) {
                bulmaJS.confirm({
                    contextualColorName: 'warning',
                    title: 'Confirm Change',
                    message: `Are you sure you want to change the burial site type?\n
            This change affects the additional fields associated with this record.`,
                    okButton: {
                        callbackFunction() {
                            shouldRefreshOnSave = true;
                        },
                        text: 'Yes, Keep the Change'
                    },
                    cancelButton: {
                        callbackFunction() {
                            burialSiteTypeIdElement.value = originalBurialSiteTypeId;
                            updateCapacities();
                        },
                        text: 'Revert the Change'
                    }
                });
            }
        });
    }
    burialSiteTypeIdElement.addEventListener('change', updateCapacities);
    document
        .querySelector('#button--selectCoordinate')
        ?.addEventListener('click', (clickEvent) => {
        clickEvent.preventDefault();
        sunrise.openLeafletCoordinateSelectorModal({
            latitudeElement: document.querySelector('#burialSite--burialSiteLatitude'),
            longitudeElement: document.querySelector('#burialSite--burialSiteLongitude'),
            callbackFunction() {
                setUnsavedChanges();
            }
        });
    });
    const commentsContainerElement = document.querySelector('#container--burialSiteComments');
    const commentTypes = JSON.parse(commentsContainerElement?.dataset.commentTypes ?? '[]');
    let burialSiteComments = JSON.parse(commentsContainerElement?.dataset.burialSiteComments ?? '[]');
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
    function openEditBurialSiteComment(clickEvent) {
        const burialSiteCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .burialSiteCommentId ?? ''));
        const burialSiteComment = burialSiteComments.find((currentComment) => currentComment.burialSiteCommentId === burialSiteCommentId);
        let editFormElement;
        let editCloseModalFunction;
        function editComment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doUpdateBurialSiteComment`, editFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    burialSiteComments = responseJSON.burialSiteComments;
                    editCloseModalFunction();
                    renderBurialSiteComments();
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
        cityssm.openHtmlModal('burialSite-editComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement
                    .querySelector('#burialSiteCommentEdit--burialSiteId')
                    ?.setAttribute('value', burialSiteId);
                modalElement
                    .querySelector('#burialSiteCommentEdit--burialSiteCommentId')
                    ?.setAttribute('value', burialSiteCommentId.toString());
                modalElement.querySelector('#burialSiteCommentEdit--comment').value = burialSiteComment.comment ?? '';
                const commentDateStringElement = modalElement.querySelector('#burialSiteCommentEdit--commentDateString');
                commentDateStringElement.value =
                    burialSiteComment.commentDateString ?? '';
                const currentDateString = cityssm.dateToString(new Date());
                commentDateStringElement.max =
                    (burialSiteComment.commentDateString ?? '') <= currentDateString
                        ? currentDateString
                        : (burialSiteComment.commentDateString ?? '');
                modalElement.querySelector('#burialSiteCommentEdit--commentTimeString').value = burialSiteComment.commentTimeString ?? '';
                populateCommentTypeOptions(modalElement.querySelector('#burialSiteCommentEdit--commentTypeId'), burialSiteComment.commentTypeId);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                modalElement.querySelector('#burialSiteCommentEdit--comment').focus();
                editFormElement = modalElement.querySelector('form');
                editFormElement.addEventListener('submit', editComment);
                editCloseModalFunction = closeModalFunction;
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteBurialSiteComment(clickEvent) {
        const burialSiteCommentId = Math.trunc(Number(clickEvent.currentTarget.closest('tr')?.dataset
            .burialSiteCommentId ?? ''));
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doDeleteBurialSiteComment`, {
                burialSiteCommentId,
                burialSiteId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    burialSiteComments = responseJSON.burialSiteComments;
                    renderBurialSiteComments();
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
    function renderBurialSiteComments() {
        if (commentsContainerElement === null) {
            return;
        }
        if (burialSiteComments.length === 0) {
            commentsContainerElement.innerHTML = `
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
        for (const burialSiteComment of burialSiteComments) {
            const tableRowElement = document.createElement('tr');
            tableRowElement.dataset.burialSiteCommentId =
                burialSiteComment.burialSiteCommentId?.toString();
            tableRowElement.innerHTML = `
        <td>
          ${cityssm.escapeHTML(burialSiteComment.recordCreate_username ?? '')}
        </td>
        <td>
          ${cityssm.escapeHTML(burialSiteComment.commentDateString ?? '')}
          ${cityssm.escapeHTML(burialSiteComment.commentTime === 0
                ? ''
                : ` ${burialSiteComment.commentTimePeriodString}`)}
        </td>
        <td>
          ${burialSiteComment.commentType === undefined ||
            burialSiteComment.commentType === null ||
            burialSiteComment.commentType === '' ||
            burialSiteComment.commentType === 'null'
                ? ''
                : cityssm.escapeHTML(burialSiteComment.commentType)}
        </td>
        <td>
          ${cityssm.escapeHTML(burialSiteComment.comment ?? '')}
        </td>
        <td class="is-hidden-print">
          <div class="buttons are-small is-justify-content-end">
            <button class="button is-info is-light button--edit" type="button">
              <span class="icon is-small"><i class="fa-solid fa-pencil-alt"></i></span>
              <span>Edit</span>
            </button>
            <button
              class="button is-light is-danger button--delete"
              type="button"
              title="Delete Comment"
            >
              <span class="icon is-small"><i class="fa-solid fa-trash"></i></span>
            </button>
          </div>
        </td>
      `;
            tableRowElement
                .querySelector('.button--edit')
                ?.addEventListener('click', openEditBurialSiteComment);
            tableRowElement
                .querySelector('.button--delete')
                ?.addEventListener('click', deleteBurialSiteComment);
            tableElement.querySelector('tbody')?.append(tableRowElement);
        }
        commentsContainerElement.replaceChildren(tableElement);
    }
    function openAddCommentModal() {
        let addCommentCloseModalFunction;
        function doAddComment(formEvent) {
            formEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doAddBurialSiteComment`, formEvent.currentTarget, (responseJSON) => {
                if (!responseJSON.success) {
                    return;
                }
                burialSiteComments = responseJSON.burialSiteComments;
                renderBurialSiteComments();
                addCommentCloseModalFunction();
            });
        }
        cityssm.openHtmlModal('burialSite-addComment', {
            onshow(modalElement) {
                sunrise.populateAliases(modalElement);
                modalElement
                    .querySelector('#burialSiteCommentAdd--burialSiteId')
                    ?.setAttribute('value', burialSiteId);
                populateCommentTypeOptions(modalElement.querySelector('#burialSiteCommentAdd--commentTypeId'));
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doAddComment);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                addCommentCloseModalFunction = closeModalFunction;
                modalElement.querySelector('#burialSiteCommentAdd--comment').focus();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
                document.querySelector('#burialSiteComments--add').focus();
            }
        });
    }
    if (!isCreate) {
        document
            .querySelector('#burialSiteComments--add')
            ?.addEventListener('click', openAddCommentModal);
        renderBurialSiteComments();
    }
    document
        .querySelector('#burialSite--contractsToggle')
        ?.addEventListener('click', () => {
        const tableRowElements = document.querySelectorAll('#burialSite--contractsTbody tr[data-is-active="false"]');
        for (const tableRowElement of tableRowElements) {
            tableRowElement.classList.toggle('is-hidden');
        }
    });
}
