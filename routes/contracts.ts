import hasPackage from '@cityssm/has-package'
import { Router } from 'express'
import multer from 'multer'

import handler_doGetRecordAuditLog from '../handlers/commonPost/doGetRecordAuditLog.js'
import handler_attachment from '../handlers/contractsGet/attachment.js'
import handler_edit from '../handlers/contractsGet/edit.js'
import handler_new from '../handlers/contractsGet/new.js'
import handler_next from '../handlers/contractsGet/next.js'
import handler_orderForm from '../handlers/contractsGet/orderForm.js'
import handler_orderForms from '../handlers/contractsGet/orderForms.js'
import handler_previous from '../handlers/contractsGet/previous.js'
import handler_search from '../handlers/contractsGet/search.js'
import handler_transactionReport from '../handlers/contractsGet/transactionReport.js'
import handler_view from '../handlers/contractsGet/view.js'
import handler_doAddContractComment from '../handlers/contractsPost/doAddContractComment.js'
import handler_doAddContractFee from '../handlers/contractsPost/doAddContractFee.js'
import handler_doAddContractFeeCategory from '../handlers/contractsPost/doAddContractFeeCategory.js'
import handler_doAddContractInterment from '../handlers/contractsPost/doAddContractInterment.js'
import handler_doAddContractServiceType from '../handlers/contractsPost/doAddContractServiceType.js'
import handler_doAddContractTransaction from '../handlers/contractsPost/doAddContractTransaction.js'
import handler_doAddRelatedContract from '../handlers/contractsPost/doAddRelatedContract.js'
import handler_doCopyContract from '../handlers/contractsPost/doCopyContract.js'
import handler_doCreateContract from '../handlers/contractsPost/doCreateContract.js'
import handler_doDeleteContract from '../handlers/contractsPost/doDeleteContract.js'
import handler_doDeleteContractAttachment from '../handlers/contractsPost/doDeleteContractAttachment.js'
import handler_doDeleteContractComment from '../handlers/contractsPost/doDeleteContractComment.js'
import handler_doDeleteContractFee from '../handlers/contractsPost/doDeleteContractFee.js'
import handler_doDeleteContractInterment from '../handlers/contractsPost/doDeleteContractInterment.js'
import handler_doDeleteContractServiceType from '../handlers/contractsPost/doDeleteContractServiceType.js'
import handler_doDeleteContractTransaction from '../handlers/contractsPost/doDeleteContractTransaction.js'
import handler_doDeleteOrderForm from '../handlers/contractsPost/doDeleteOrderForm.js'
import handler_doDeleteRelatedContract from '../handlers/contractsPost/doDeleteRelatedContract.js'
import handler_doGetBurialSiteDirectionsOfArrival from '../handlers/contractsPost/doGetBurialSiteDirectionsOfArrival.js'
import handler_doGetContractTypeFields from '../handlers/contractsPost/doGetContractTypeFields.js'
import handler_doGetFees from '../handlers/contractsPost/doGetFees.js'
import handler_doGetFuneralDirectors from '../handlers/contractsPost/doGetFuneralDirectors.js'
import handler_doGetPossibleRelatedContracts from '../handlers/contractsPost/doGetPossibleRelatedContracts.js'
import handler_doProcessOrderForm from '../handlers/contractsPost/doProcessOrderForm.js'
import handler_doSearchContracts from '../handlers/contractsPost/doSearchContracts.js'
import handler_doSearchOrderForms from '../handlers/contractsPost/doSearchOrderForms.js'
import handler_doSearchTransactionReport from '../handlers/contractsPost/doSearchTransactionReport.js'
import handler_doUpdateContract from '../handlers/contractsPost/doUpdateContract.js'
import handler_doUpdateContractAttachment from '../handlers/contractsPost/doUpdateContractAttachment.js'
import handler_doUpdateContractComment from '../handlers/contractsPost/doUpdateContractComment.js'
import handler_doUpdateContractFeeQuantity from '../handlers/contractsPost/doUpdateContractFeeQuantity.js'
import handler_doUpdateContractInterment from '../handlers/contractsPost/doUpdateContractInterment.js'
import handler_doUpdateContractServiceType from '../handlers/contractsPost/doUpdateContractServiceType.js'
import handler_doUpdateContractTransaction from '../handlers/contractsPost/doUpdateContractTransaction.js'
import handler_doUpdateTransactionReport from '../handlers/contractsPost/doUpdateTransactionReport.js'
import handler_doUploadContractAttachment from '../handlers/contractsPost/doUploadContractAttachment.js'
import {
  updateContractsGetHandler,
  updateContractsPostHandler,
  updateContractTransactionsPostHandler
} from '../handlers/permissions.js'
import { getConfigProperty } from '../helpers/config.helpers.js'

export default async function getContractsRouter(): Promise<Router> {
  // eslint-disable-next-line new-cap
  const router = Router()

  // Search

  router
    .get('/', handler_search)
    .post('/doSearchContracts', handler_doSearchContracts)

  // Transaction Report

  router
    .get('/transaction-report', handler_transactionReport)
    .post('/doSearchTransactionReport', handler_doSearchTransactionReport)
    .post(
      '/doUpdateTransactionReport',
      updateContractTransactionsPostHandler,
      handler_doUpdateTransactionReport
    )

  // Create

  router
    .get('/new', updateContractsGetHandler, handler_new)
    .post(
      '/doGetContractTypeFields',
      updateContractsPostHandler,
      handler_doGetContractTypeFields
    )
    .post(
      '/doCreateContract',
      updateContractsPostHandler,
      handler_doCreateContract
    )

  if (getConfigProperty('integrations.portal.integrationIsEnabled')) {
    router
      .get('/orderForms', handler_orderForms)
      .get('/orderForms/:orderFormId', handler_orderForm)
      .post('/orderForms/doSearchOrderForms', handler_doSearchOrderForms)
      .post(
        '/orderForms/:orderFormId/doDeleteOrderForm',
        updateContractsPostHandler,
        handler_doDeleteOrderForm
      )
      .post(
        '/orderForms/:orderFormId/doProcessOrderForm',
        updateContractsPostHandler,
        handler_doProcessOrderForm
      )
  }

  // View

  router
    .get('/:contractId', handler_view)
    .get('/:contractId/next', handler_next)
    .get('/:contractId/previous', handler_previous)

  // Edit

  router
    .get('/:contractId/edit', updateContractsGetHandler, handler_edit)
    .post(
      '/doUpdateContract',
      updateContractsPostHandler,
      handler_doUpdateContract
    )
    .post('/doCopyContract', updateContractsPostHandler, handler_doCopyContract)
    .post(
      '/doDeleteContract',
      updateContractsPostHandler,
      handler_doDeleteContract
    )
    .post(
      '/doGetBurialSiteDirectionsOfArrival',
      updateContractsPostHandler,
      handler_doGetBurialSiteDirectionsOfArrival
    )
    .post(
      '/doGetFuneralDirectors',
      updateContractsPostHandler,
      handler_doGetFuneralDirectors
    )

  // Interments

  router
    .post(
      '/doAddContractInterment',
      updateContractsPostHandler,
      handler_doAddContractInterment
    )
    .post(
      '/doUpdateContractInterment',
      updateContractsPostHandler,
      handler_doUpdateContractInterment
    )
    .post(
      '/doDeleteContractInterment',
      updateContractsPostHandler,
      handler_doDeleteContractInterment
    )

  // Service Types

  router
    .post(
      '/doAddContractServiceType',
      updateContractsPostHandler,
      handler_doAddContractServiceType
    )
    .post(
      '/doUpdateContractServiceType',
      updateContractsPostHandler,
      handler_doUpdateContractServiceType
    )
    .post(
      '/doDeleteContractServiceType',
      updateContractsPostHandler,
      handler_doDeleteContractServiceType
    )

  // Comments

  router
    .post(
      '/doAddContractComment',
      updateContractsPostHandler,
      handler_doAddContractComment
    )
    .post(
      '/doUpdateContractComment',
      updateContractsPostHandler,
      handler_doUpdateContractComment
    )
    .post(
      '/doDeleteContractComment',
      updateContractsPostHandler,
      handler_doDeleteContractComment
    )

  // Fees

  router
    .post('/doGetFees', updateContractsPostHandler, handler_doGetFees)
    .post(
      '/doAddContractFee',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doAddContractFee
    )
    .post(
      '/doAddContractFeeCategory',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doAddContractFeeCategory
    )
    .post(
      '/doUpdateContractFeeQuantity',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doUpdateContractFeeQuantity
    )
    .post(
      '/doDeleteContractFee',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doDeleteContractFee
    )

  // Transactions

  if (getConfigProperty('integrations.dynamicsGp.integrationIsEnabled')) {
    const doGetDynamicsGpDocument =
      await import('../handlers/contractsPost/doGetDynamicsGpDocument.js')

    router.post(
      '/doGetDynamicsGpDocument',
      updateContractsPostHandler,
      doGetDynamicsGpDocument.default
    )
  }

  router
    .post(
      '/doAddContractTransaction',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doAddContractTransaction
    )
    .post(
      '/doUpdateContractTransaction',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doUpdateContractTransaction
    )
    .post(
      '/doDeleteContractTransaction',
      updateContractsPostHandler,
      updateContractTransactionsPostHandler,
      handler_doDeleteContractTransaction
    )

  // Consigno Cloud

  if (
    getConfigProperty('integrations.consignoCloud.integrationIsEnabled') &&
    (await hasPackage('@cityssm/consigno-cloud-api'))
  ) {
    const doGetContractDetailsForConsignoCloudHandler =
      await import('../handlers/contractsPost/doGetContractDetailsForConsignoCloud.js')

    const doStartConsignoCloudWorkflowHandler =
      await import('../handlers/contractsPost/doStartConsignoCloudWorkflow.js')

    router
      .post(
        '/doGetContractDetailsForConsignoCloud',
        updateContractsPostHandler,
        doGetContractDetailsForConsignoCloudHandler.default
      )
      .post(
        '/doStartConsignoCloudWorkflow',
        updateContractsPostHandler,
        doStartConsignoCloudWorkflowHandler.default
      )
  }

  // Attachments

  // Configure multer for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
      fileSize:
        // eslint-disable-next-line @typescript-eslint/no-magic-numbers
        getConfigProperty('application.maxAttachmentFileSize') * 1024 * 1024
    }
  })

  router
    .get('/attachment/:attachmentId', handler_attachment)
    .post(
      '/doUploadContractAttachment',
      updateContractsPostHandler,
      upload.single('file'),
      handler_doUploadContractAttachment
    )
    .post(
      '/doUpdateContractAttachment',
      updateContractsPostHandler,
      handler_doUpdateContractAttachment
    )
    .post(
      '/doDeleteContractAttachment',
      updateContractsPostHandler,
      handler_doDeleteContractAttachment
    )

  // Related Contracts

  router
    .post(
      '/doGetPossibleRelatedContracts',
      updateContractsPostHandler,
      handler_doGetPossibleRelatedContracts
    )
    .post(
      '/doAddRelatedContract',
      updateContractsPostHandler,
      handler_doAddRelatedContract
    )
    .post(
      '/doDeleteRelatedContract',
      updateContractsPostHandler,
      handler_doDeleteRelatedContract
    )

  // Audit Log

  if (getConfigProperty('settings.auditLog.enabled')) {
    router
      .post(
        '/doGetRecordAuditLog',
        updateContractsPostHandler,
        handler_doGetRecordAuditLog('contract')
      )
      .post(
        '/orderForms/:orderFormId/doGetRecordAuditLog',
        updateContractsPostHandler,
        handler_doGetRecordAuditLog('orderForm')
      )
  }

  return router
}
