{
    const { sunrise } = exports;
    const burialSiteId = document.querySelector('#burialSite--burialSiteId').value;
    const attachmentsContainerElement = document.querySelector('#container--burialSiteAttachments');
    function renderAttachments(attachments) {
        if (attachments.length === 0) {
            attachmentsContainerElement.innerHTML = `
        <div class="message is-info">
          <p class="message-body">No attachments have been uploaded.</p>
        </div>
      `;
            return;
        }
        const tableElement = document.createElement('table');
        tableElement.className = 'table is-striped is-hoverable is-fullwidth';
        tableElement.innerHTML = `
      <thead>
        <tr>
          <th>Title</th>
          <th>Details</th>
          <th>Uploaded</th>
          <th class="has-text-right">Actions</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
        for (const attachment of attachments) {
            const burialSiteAttachmentId = attachment.burialSiteAttachmentId.toString();
            const attachmentDate = new Date(attachment.recordCreate_timeMillis ?? 0);
            const rowElement = document.createElement('tr');
            const thumbnailTag = attachment.isThumbnail
                ? `<span class="tag is-info is-light ml-1">
            <span class="icon is-small">
              <i class="fa-solid fa-image"></i>
            </span>
            <span>Thumbnail</span>
          </span>`
                : '';
            rowElement.insertAdjacentHTML('beforeend', `
          <td>
            <a
              class="has-text-weight-bold"
              href="${sunrise.urlPrefix}/burial-sites/attachment/${cityssm.escapeHTML(burialSiteAttachmentId)}"
              download
              target="_blank"
            >
              ${cityssm.escapeHTML(attachment.attachmentTitle === '' ? attachment.fileName : attachment.attachmentTitle)}
            </a>
            ${thumbnailTag}<br />
            <small class="has-text-grey">${cityssm.escapeHTML(attachment.fileName)}</small>
          </td>
        `);
            rowElement.insertAdjacentHTML('beforeend', `
          <td>
            ${cityssm.escapeHTML(attachment.attachmentDetails)}
          </td>
          <td>
            ${cityssm.escapeHTML(cityssm.dateToString(attachmentDate))}
            ${cityssm.escapeHTML(cityssm.dateToTimeString(attachmentDate))}
          </td>
          <td class="has-text-right">
            <div class="buttons is-right">
              <button
                class="button is-small is-info is-light"
                data-attachment-id="${cityssm.escapeHTML(burialSiteAttachmentId)}"
                data-cy="edit-attachment"
                type="button"
                title="Edit Attachment"
              >
                <span class="icon is-small">
                  <i class="fa-solid fa-pencil-alt"></i>
                </span>
              </button>
              <button
                class="button is-small is-danger is-light"
                data-attachment-id="${cityssm.escapeHTML(burialSiteAttachmentId)}"
                data-cy="delete-attachment"
                type="button"
                title="Delete Attachment"
              >
                <span class="icon is-small">
                  <i class="fa-solid fa-trash"></i>
                </span>
              </button>
            </div>
          </td>
        `);
            rowElement
                .querySelector('[data-cy="edit-attachment"]')
                ?.addEventListener('click', () => {
                openEditAttachmentModal(attachment);
            });
            rowElement
                .querySelector('[data-cy="delete-attachment"]')
                ?.addEventListener('click', () => {
                deleteAttachment(attachment.burialSiteAttachmentId);
            });
            tableElement.querySelector('tbody')?.append(rowElement);
        }
        attachmentsContainerElement.replaceChildren(tableElement);
    }
    const initialBurialSiteAttachments = JSON.parse(attachmentsContainerElement.dataset.burialSiteAttachments ?? '[]');
    renderAttachments(initialBurialSiteAttachments);
    const maxAttachmentFileSize = Math.trunc(Number(attachmentsContainerElement.dataset.maxAttachmentFileSize ?? '0'));
    document
        .querySelector('#button--uploadAttachment')
        ?.addEventListener('click', (clickEvent) => {
        clickEvent.preventDefault();
        let uploadModalElement;
        let uploadFormElement;
        let uploadCloseModalFunction;
        function uploadAttachment(submitEvent) {
            submitEvent.preventDefault();
            const formData = new FormData(uploadFormElement);
            formData.set('burialSiteId', burialSiteId);
            const submitButton = uploadModalElement.querySelector('button[type="submit"]');
            const originalText = submitButton.querySelector('span:last-child').textContent;
            submitButton.disabled = true;
            submitButton.querySelector('span:last-child').textContent = 'Uploading...';
            fetch(`${sunrise.urlPrefix}/burial-sites/doUploadBurialSiteAttachment`, {
                method: 'POST',
                body: formData,
                headers: {
                    'x-csrf-token': document
                        .querySelector('meta[name="csrf-token"]')
                        ?.getAttribute('content') ?? ''
                }
            })
                .then(async (response) => response.json())
                .then((responseJSON) => {
                if (responseJSON.success) {
                    uploadCloseModalFunction?.();
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Attachment uploaded successfully.'
                    });
                    renderAttachments(responseJSON.burialSiteAttachments);
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Uploading Attachment',
                        message: responseJSON.errorMessage
                    });
                }
            })
                .catch(() => {
                bulmaJS.alert({
                    contextualColorName: 'danger',
                    title: 'Error Uploading Attachment',
                    message: 'An error occurred while uploading the file.'
                });
            })
                .finally(() => {
                submitButton.disabled = false;
                submitButton.querySelector('span:last-child').textContent = originalText;
            });
        }
        cityssm.openHtmlModal('burialSite-uploadAttachment', {
            onshow(modalElement) {
                uploadModalElement = modalElement;
                modalElement
                    .querySelector('#burialSiteAttachmentUpload--burialSiteId')
                    ?.setAttribute('value', burialSiteId);
                modalElement.querySelector('#burialSiteAttachmentUpload--maxAttachmentFileSize').textContent = String(maxAttachmentFileSize);
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                uploadCloseModalFunction = closeModalFunction;
                uploadFormElement = modalElement.querySelector('#form--burialSiteAttachmentUpload');
                uploadFormElement.addEventListener('submit', uploadAttachment);
                const fileInputElement = modalElement.querySelector('#burialSiteAttachmentUpload--file');
                fileInputElement.focus();
                fileInputElement.addEventListener('change', () => {
                    const fileSize = fileInputElement.files?.[0]?.size ?? 0;
                    if (fileSize <= maxAttachmentFileSize * 1024 * 1024) {
                        return;
                    }
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        message: 'File exceeds the maximum size limit.'
                    });
                    fileInputElement.value = '';
                });
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    });
    function openEditAttachmentModal(attachment) {
        let editFormElement;
        let editCloseModalFunction;
        function editAttachment(submitEvent) {
            submitEvent.preventDefault();
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doUpdateBurialSiteAttachment`, editFormElement, (responseJSON) => {
                if (responseJSON.success) {
                    editCloseModalFunction?.();
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Attachment updated successfully.'
                    });
                    renderAttachments(responseJSON.burialSiteAttachments);
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Updating Attachment',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        cityssm.openHtmlModal('burialSite-editAttachment', {
            onshow(modalElement) {
                modalElement
                    .querySelector('#burialSiteAttachmentEdit--burialSiteAttachmentId')
                    ?.setAttribute('value', String(attachment.burialSiteAttachmentId));
                modalElement.querySelector('#burialSiteAttachmentEdit--attachmentTitle').value = attachment.attachmentTitle;
                modalElement.querySelector('#burialSiteAttachmentEdit--attachmentDetails').value = attachment.attachmentDetails;
                modalElement.querySelector('#burialSiteAttachmentEdit--isThumbnail').checked = attachment.isThumbnail;
            },
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                editCloseModalFunction = closeModalFunction;
                editFormElement = modalElement.querySelector('#form--burialSiteAttachmentEdit');
                editFormElement.addEventListener('submit', editAttachment);
                const titleInputElement = modalElement.querySelector('#burialSiteAttachmentEdit--attachmentTitle');
                titleInputElement.focus();
                titleInputElement.select();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteAttachment(burialSiteAttachmentId) {
        function doDelete() {
            cityssm.postJSON(`${sunrise.urlPrefix}/burial-sites/doDeleteBurialSiteAttachment`, {
                burialSiteAttachmentId
            }, (responseJSON) => {
                if (responseJSON.success) {
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: 'Attachment deleted successfully.'
                    });
                    renderAttachments(responseJSON.burialSiteAttachments);
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: 'Error Deleting Attachment',
                        message: responseJSON.errorMessage
                    });
                }
            });
        }
        bulmaJS.confirm({
            contextualColorName: 'danger',
            title: 'Delete Attachment',
            message: 'Are you sure you want to delete this attachment? This action cannot be undone.',
            okButton: {
                callbackFunction: doDelete,
                text: 'Yes, Delete Attachment'
            }
        });
    }
}
