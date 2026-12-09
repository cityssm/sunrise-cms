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
    cell: HTMLTableCellElement,
    property: keyof FeeImportRow,
    type = 'text'
  ): HTMLInputElement {
    const input = document.createElement('input')
    input.className = 'input is-small'
    input.type = type
    input.dataset.property = property
    cell.append(input)
    return input
  }

  function renderRows(): void {
    rowsElement.replaceChildren()

    for (const row of rows) {
      const tableRow = document.createElement('tr')
      if (row.errors.length > 0) {
        tableRow.classList.add('has-background-danger-light')
      }

      const includeCell = tableRow.insertCell()
      const includeInput = document.createElement('input')
      includeInput.type = 'checkbox'
      includeInput.checked = !(row.skip ?? false)
      includeInput.addEventListener('change', () => {
        row.skip = !includeInput.checked
      })
      includeCell.append(includeInput)

      const categoryInput = addInput(tableRow.insertCell(), 'feeCategory')
      categoryInput.value = row.feeCategory

      const groupedInput = addInput(
        tableRow.insertCell(),
        'isGroupedFee',
        'checkbox'
      )
      groupedInput.checked = row.isGroupedFee === '1'

      const nameInput = addInput(tableRow.insertCell(), 'feeName')
      nameInput.value = row.feeName

      const descriptionInput = addInput(tableRow.insertCell(), 'feeDescription')
      descriptionInput.value = row.feeDescription

      const accountInput = addInput(tableRow.insertCell(), 'feeAccount')
      accountInput.value = row.feeAccount

      const quantityInput = addInput(
        tableRow.insertCell(),
        'includeQuantity',
        'checkbox'
      )
      quantityInput.checked = row.includeQuantity === '1'

      const unitInput = addInput(tableRow.insertCell(), 'quantityUnit')
      unitInput.value = row.quantityUnit

      const amountInput = addInput(tableRow.insertCell(), 'feeAmount', 'number')
      amountInput.step = '0.01'
      amountInput.value = row.feeAmount

      const taxInput = addInput(
        tableRow.insertCell(),
        'taxPercentage',
        'number'
      )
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

  ;(
    document.querySelector('#button--feeImport') as HTMLButtonElement
  ).addEventListener('click', () => {
    importErrorElement.textContent = ''

    const rowElements = rowsElement.querySelectorAll('tr')

    rowElements.forEach((rowElement, index) => {
      rowElement
        .querySelectorAll<HTMLInputElement>('[data-property]')
        .forEach((input) => {
          const property = input.dataset.property as keyof FeeImportRow
          let inputValue = input.value
          if (input.type === 'checkbox') {
            inputValue = input.checked ? '1' : ''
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
