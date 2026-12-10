{
    const { sunrise } = exports;
    const uploadForm = document.querySelector('#form--feeImportUpload');
    const previewContainer = document.querySelector('#container--feeImportPreview');
    const rowsElement = document.querySelector('#table--feeImportRows');
    const uploadErrorElement = document.querySelector('#feeImport--uploadError');
    const importErrorElement = document.querySelector('#feeImport--error');
    let rows = [];
    function addInput(containerElement, property, type = 'text') {
        const input = document.createElement('input');
        if (type !== 'checkbox') {
            input.className = 'input is-small';
        }
        input.type = type;
        input.dataset.property = property;
        containerElement.append(input);
        return input;
    }
    function renderRows() {
        rowsElement.replaceChildren();
        for (const row of rows) {
            const tableRow = document.createElement('tr');
            if (row.errors.length > 0) {
                tableRow.classList.add('has-background-danger-light');
            }
            const includeCell = tableRow.insertCell();
            includeCell.className = 'has-text-centered';
            const includeInput = document.createElement('input');
            includeInput.type = 'checkbox';
            includeInput.checked = !(row.skip ?? false);
            includeInput.addEventListener('change', () => {
                row.skip = !includeInput.checked;
            });
            includeCell.append(includeInput);
            const categoryCell = tableRow.insertCell();
            categoryCell.innerHTML = `<textarea
          class="textarea is-small"
          data-property="feeCategory"
          maxlength="100"
          placeholder="Category"
          rows="2"
          required
        ></textarea>
        <label class="checkbox is-size-7">
          <input data-property="isGroupedFee" type="checkbox" />
          Grouped Fee
        </label>`;
            categoryCell.querySelector('textarea').value =
                row.feeCategory;
            if (row.isGroupedFee === '1') {
                ;
                categoryCell.querySelector('input[type="checkbox"]').checked = true;
            }
            const feeNameCell = tableRow.insertCell();
            feeNameCell.innerHTML = `<textarea
          class="textarea is-small"
          data-property="feeName"
          maxlength="100"
          placeholder="Fee Name"
          rows="2"
          required
        ></textarea>
        <div class="field mt-1">
          <div class="control has-icons-left">
            <input
              class="input is-small"
              data-property="feeDescription"
              type="text"
              placeholder="Description"
            />
            <span class="icon is-small is-left">
              <i class="fa-solid fa-info-circle"></i>
            </span>
          </div>
        </div>`;
            feeNameCell.querySelector('textarea').value =
                row.feeName;
            feeNameCell.querySelector('input[data-property="feeDescription"]').value = row.feeDescription;
            const accountInput = addInput(tableRow.insertCell(), 'feeAccount');
            accountInput.maxLength = 20;
            accountInput.value = row.feeAccount;
            const quantityCell = tableRow.insertCell();
            quantityCell.className = 'has-text-centered';
            const quantityInput = addInput(quantityCell, 'includeQuantity', 'checkbox');
            quantityInput.checked = row.includeQuantity === '1';
            const unitInput = addInput(tableRow.insertCell(), 'quantityUnit');
            unitInput.value = row.quantityUnit;
            const amountInput = addInput(tableRow.insertCell(), 'feeAmount', 'number');
            amountInput.min = '0';
            amountInput.max = '999999.99';
            amountInput.step = '0.01';
            amountInput.value = row.feeAmount;
            const taxInput = addInput(tableRow.insertCell(), 'taxPercentage', 'number');
            taxInput.min = '0';
            taxInput.max = '100';
            taxInput.step = '0.01';
            taxInput.value = row.taxPercentage;
            const errorCell = tableRow.insertCell();
            errorCell.className = 'has-text-danger';
            errorCell.textContent = row.errors.join(' ');
            rowsElement.append(tableRow);
        }
    }
    uploadForm.addEventListener('submit', (event) => {
        event.preventDefault();
        uploadErrorElement.textContent = '';
        const formData = new FormData(uploadForm);
        void fetch(`${sunrise.urlPrefix}/admin/fees/import/preview`, {
            body: formData,
            headers: {
                'x-csrf-token': document
                    .querySelector('meta[name="csrf-token"]')
                    ?.getAttribute('content') ?? ''
            },
            method: 'POST'
        })
            .then(async (response) => {
            const result = (await response.json());
            if (!result.success) {
                uploadErrorElement.textContent =
                    result.errorMessage ?? 'Unable to preview this CSV file.';
                return undefined;
            }
            rows = result.rows ?? [];
            renderRows();
            previewContainer.classList.remove('is-hidden');
            return undefined;
        })
            .catch(() => {
            uploadErrorElement.textContent = 'Unable to preview this CSV file.';
        });
    });
    document
        .querySelector('#button--feeImport')
        ?.addEventListener('click', () => {
        importErrorElement.textContent = '';
        const rowElements = rowsElement.querySelectorAll('tr');
        rowElements.forEach((rowElement, index) => {
            rowElement
                .querySelectorAll('[data-property]')
                .forEach((input) => {
                const property = input.dataset.property;
                let inputValue = input.value;
                if (input.type === 'checkbox') {
                    inputValue = input.checked ? '1' : '';
                }
                ;
                rows[index][property] =
                    inputValue;
            });
        });
        const isDeleteExistingFees = document.querySelector('#feeImport--deleteExisting').checked;
        void fetch(`${sunrise.urlPrefix}/admin/fees/import/doImport`, {
            body: JSON.stringify({
                deleteExistingFees: isDeleteExistingFees,
                rows
            }),
            headers: {
                'Content-Type': 'application/json',
                'x-csrf-token': document
                    .querySelector('meta[name="csrf-token"]')
                    ?.getAttribute('content') ?? ''
            },
            method: 'POST'
        })
            .then(async (response) => {
            if (response.redirected) {
                globalThis.location.assign(response.url);
                return undefined;
            }
            const result = (await response.json());
            if (result.rows !== undefined) {
                rows = result.rows;
                renderRows();
            }
            importErrorElement.textContent =
                result.errorMessage ?? 'Unable to import the fees.';
            return undefined;
        })
            .catch(() => {
            importErrorElement.textContent = 'Unable to import the fees.';
        });
    });
}
