import type { FeeImportRow } from '../../helpers/feeImport.helpers.js'

import type { Sunrise } from './types.js'

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports

  const uploadForm = document.querySelector(
    '#form--feeImportUpload'
  ) as HTMLFormElement

  const previewContainer = document.querySelector(
    '#container--feeImportPreview'
  ) as HTMLElement

  const rowsElement = document.querySelector(
    '#table--feeImportRows'
  ) as HTMLTableSectionElement

  const uploadErrorElement = document.querySelector(
    '#feeImport--uploadError'
  ) as HTMLElement

  const importErrorElement = document.querySelector(
    '#feeImport--error'
  ) as HTMLElement

  let rows: FeeImportRow[] = []

  function addInput(
    containerElement: HTMLElement,
    property: keyof FeeImportRow,
    type = 'text'
  ): HTMLInputElement {
    const input = document.createElement('input')

    if (type !== 'checkbox') {
      input.className = 'input is-small'
    }

    input.type = type
    input.dataset.property = property

    containerElement.append(input)

    return input
  }

  function renderRows(): void {
    rowsElement.replaceChildren()

    for (const row of rows) {
      const tableRow = document.createElement('tr')
      if (row.errors.length > 0) {
        tableRow.classList.add('has-background-danger-light')
      }

      // Include

      const includeCell = tableRow.insertCell()
      includeCell.className = 'has-text-centered'

      const includeInput = document.createElement('input')
      includeInput.type = 'checkbox'
      includeInput.checked = !(row.skip ?? false)
      includeInput.addEventListener('change', () => {
        row.skip = !includeInput.checked
      })

      includeCell.append(includeInput)

      // Category

      const categoryCell = tableRow.insertCell()

      categoryCell.innerHTML = /* html */ `<textarea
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
        </label>`

      ;(categoryCell.querySelector('textarea') as HTMLTextAreaElement).value =
        row.feeCategory

      if (row.isGroupedFee === '1') {
        ;(
          categoryCell.querySelector(
            'input[type="checkbox"]'
          ) as HTMLInputElement
        ).checked = true
      }

      // Fee Name and Description

      const feeNameCell = tableRow.insertCell()

      feeNameCell.innerHTML = /* html */ `<textarea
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
        </div>`

      ;(feeNameCell.querySelector('textarea') as HTMLTextAreaElement).value =
        row.feeName

      ;(
        feeNameCell.querySelector(
          'input[data-property="feeDescription"]'
        ) as HTMLInputElement
      ).value = row.feeDescription

      const accountInput = addInput(tableRow.insertCell(), 'feeAccount')
      accountInput.maxLength = 20
      accountInput.value = row.feeAccount

      // Quantity

      const quantityCell = tableRow.insertCell()
      quantityCell.className = 'has-text-centered'

      const quantityInput = addInput(
        quantityCell,
        'includeQuantity',
        'checkbox'
      )
      quantityInput.checked = row.includeQuantity === '1'

      // Unit

      const unitInput = addInput(tableRow.insertCell(), 'quantityUnit')
      unitInput.value = row.quantityUnit

      // Amount

      const amountInput = addInput(tableRow.insertCell(), 'feeAmount', 'number')
      amountInput.min = '0'
      amountInput.max = '999999.99'
      amountInput.step = '0.01'
      amountInput.value = row.feeAmount

      const taxInput = addInput(
        tableRow.insertCell(),
        'taxPercentage',
        'number'
      )
      taxInput.min = '0'
      taxInput.max = '100'
      taxInput.step = '0.01'
      taxInput.value = row.taxPercentage

      const errorCell = tableRow.insertCell()
      errorCell.className = 'has-text-danger'
      errorCell.textContent = row.errors.join(' ')

      rowsElement.append(tableRow)
    }
  }

  uploadForm.addEventListener('submit', (event) => {
    event.preventDefault()
    uploadErrorElement.textContent = ''

    const formData = new FormData(uploadForm)
    void fetch(`${sunrise.urlPrefix}/admin/fees/import/preview`, {
      body: formData,
      headers: {
        'x-csrf-token':
          document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
      },
      method: 'POST'
    })
      .then(async (response) => {
        const result = (await response.json()) as {
          errorMessage?: string
          rows?: FeeImportRow[]
          success: boolean
        }

        if (!result.success) {
          uploadErrorElement.textContent =
            result.errorMessage ?? 'Unable to preview this CSV file.'
          return undefined
        }

        rows = result.rows ?? []
        renderRows()
        previewContainer.classList.remove('is-hidden')
        return undefined
      })
      .catch(() => {
        uploadErrorElement.textContent = 'Unable to preview this CSV file.'
      })
  })

  document
    .querySelector('#button--feeImport')
    ?.addEventListener('click', () => {
      importErrorElement.textContent = ''

      const rowElements = rowsElement.querySelectorAll('tr')

      rowElements.forEach((rowElement, index) => {
        rowElement
          .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
            '[data-property]'
          )
          .forEach((input) => {
            const property = input.dataset.property as keyof FeeImportRow
            let inputValue = input.value
            if (input.type === 'checkbox') {
              inputValue = (input as HTMLInputElement).checked ? '1' : ''
            }

            ;(rows[index] as unknown as Record<string, unknown>)[property] =
              inputValue
          })
      })

      const isDeleteExistingFees = (
        document.querySelector('#feeImport--deleteExisting') as HTMLInputElement
      ).checked

      void fetch(`${sunrise.urlPrefix}/admin/fees/import/doImport`, {
        body: JSON.stringify({
          deleteExistingFees: isDeleteExistingFees,
          rows
        }),
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token':
            document
              .querySelector('meta[name="csrf-token"]')
              ?.getAttribute('content') ?? ''
        },
        method: 'POST'
      })
        .then(async (response) => {
          if (response.redirected) {
            globalThis.location.assign(response.url)
            return undefined
          }

          const result = (await response.json()) as {
            errorMessage?: string
            rows?: FeeImportRow[]
          }
          if (result.rows !== undefined) {
            rows = result.rows
            renderRows()
          }

          importErrorElement.textContent =
            result.errorMessage ?? 'Unable to import the fees.'
          return undefined
        })
        .catch(() => {
          importErrorElement.textContent = 'Unable to import the fees.'
        })
    })
}
