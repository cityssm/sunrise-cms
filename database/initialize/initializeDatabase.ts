/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable max-lines */

import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import {
  getDatabaseConnection,
  sunriseDatabasePath
} from '../../helpers/database.helpers.js'
import addBurialSiteType from '../addBurialSiteType.js'
import addCommittalType from '../addCommittalType.js'
import addContractType from '../addContractType.js'
import addFeeCategory from '../addFeeCategory.js'
import addIntermentContainerType from '../addIntermentContainerType.js'
import addIntermentDepth from '../addIntermentDepth.js'
import {
  addBurialSiteStatus,
  addPaymentType,
  addWorkOrderMilestoneType,
  addWorkOrderType
} from '../addRecord.js'
import addServiceType from '../addServiceType.js'
import addWorkOrderStatus from '../addWorkOrderStatus.js'
import getBurialSiteStatuses from '../getBurialSiteStatuses.js'
import getBurialSiteTypes from '../getBurialSiteTypes.js'
import getCommittalTypes from '../getCommittalTypes.js'
import getContractTypes from '../getContractTypes.js'
import getFeeCategories from '../getFeeCategories.js'
import getIntermentContainerTypes from '../getIntermentContainerTypes.js'
import getIntermentDepths from '../getIntermentDepths.js'
import getPaymentTypes from '../getPaymentTypes.js'
import getServiceTypes from '../getServiceTypes.js'
import getWorkOrderMilestoneTypes from '../getWorkOrderMilestoneTypes.js'
import getWorkOrderStatuses from '../getWorkOrderStatuses.js'
import getWorkOrderTypes from '../getWorkOrderTypes.js'

import { currentUserVersion, getCurrentUserVersion } from './helpers.js'
import upgradeDatabase from './upgradeDatabase.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:initializeDatabase`)

const recordColumns = /* sql */ `
  recordCreate_username VARCHAR(30) NOT NULL,
  recordCreate_timeMillis INTEGER NOT NULL,
  recordUpdate_username VARCHAR(30) NOT NULL,
  recordUpdate_timeMillis INTEGER NOT NULL,
  recordDelete_username VARCHAR(30),
  recordDelete_timeMillis INTEGER
`

const sqlCreateStatements = [
  /*
   * Burial Site Types
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteTypes (
      burialSiteTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteType VARCHAR(100) NOT NULL,
      bodyCapacityMax smallint,
      crematedCapacityMax smallint,
      orderNumber smallint NOT NULL DEFAULT 0,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_BurialSiteTypes_orderNumber ON BurialSiteTypes (orderNumber, burialSiteType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteTypeFields (
      burialSiteTypeFieldId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteTypeId INTEGER NOT NULL,
      burialSiteTypeField VARCHAR(100) NOT NULL,
      fieldType VARCHAR(15) NOT NULL DEFAULT 'text',
      fieldValues TEXT,
      isRequired bit NOT NULL DEFAULT 0,
      pattern VARCHAR(100),
      minLength smallint NOT NULL DEFAULT 1 CHECK (minLength >= 0),
      maxLength smallint NOT NULL DEFAULT 100 CHECK (maxLength >= 0),
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns},
      FOREIGN KEY (burialSiteTypeId) REFERENCES BurialSiteTypes (burialSiteTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_BurialSiteTypeFields_orderNumber ON BurialSiteTypeFields (
      burialSiteTypeId,
      orderNumber,
      burialSiteTypeField
    )
  `,

  /*
   * Burial Site Statuses
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteStatuses (
      burialSiteStatusId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteStatus VARCHAR(100) NOT NULL,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_BurialSiteStatuses_orderNumber ON BurialSiteStatuses (orderNumber, burialSiteStatus)
  `,

  /*
   * Cemeteries
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS Cemeteries (
      cemeteryId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      cemeteryName VARCHAR(200) NOT NULL,
      cemeteryKey VARCHAR(20) NOT NULL,
      cemeteryDescription TEXT,
      cemeteryLatitude DECIMAL(10, 8) CHECK (cemeteryLatitude BETWEEN -90 AND 90),
      cemeteryLongitude DECIMAL(11, 8) CHECK (cemeteryLongitude BETWEEN -180 AND 180),
      cemeterySvg VARCHAR(50),
      cemeteryAddress1 VARCHAR(50),
      cemeteryAddress2 VARCHAR(50),
      cemeteryCity VARCHAR(20),
      cemeteryProvince VARCHAR(3),
      cemeteryPostalCode VARCHAR(7),
      cemeteryPhoneNumber VARCHAR(30),
      parentCemeteryId INTEGER,
      findagraveCemeteryId INTEGER,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      ${recordColumns},
      FOREIGN KEY (parentCemeteryId) REFERENCES Cemeteries (cemeteryId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_Cemeteries_parentCemeteryId ON Cemeteries (parentCemeteryId, recordDelete_timeMillis)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS CemeteryDirectionsOfArrival (
      cemeteryId INTEGER NOT NULL,
      directionOfArrival VARCHAR(2) NOT NULL,
      directionOfArrivalDescription VARCHAR(100) NOT NULL,
      PRIMARY KEY (cemeteryId, directionOfArrival),
      FOREIGN KEY (cemeteryId) REFERENCES Cemeteries (cemeteryId)
    ) WITHOUT rowid
  `,

  /*
   * Burial Sites
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSites (
      burialSiteId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteTypeId INTEGER NOT NULL,
      burialSiteNameSegment1 VARCHAR(20) NOT NULL,
      burialSiteNameSegment2 VARCHAR(20) NOT NULL,
      burialSiteNameSegment3 VARCHAR(20) NOT NULL,
      burialSiteNameSegment4 VARCHAR(20) NOT NULL,
      burialSiteNameSegment5 VARCHAR(20) NOT NULL,
      burialSiteName VARCHAR(200) NOT NULL,
      bodyCapacity smallint,
      crematedCapacity smallint,
      cemeteryId INTEGER,
      cemeterySvgId VARCHAR(100),
      burialSiteLatitude DECIMAL(10, 8) CHECK (burialSiteLatitude BETWEEN -90 AND 90),
      burialSiteLongitude DECIMAL(11, 8) CHECK (burialSiteLongitude BETWEEN -180 AND 180),
      burialSiteStatusId INTEGER,
      ${recordColumns},
      FOREIGN KEY (burialSiteTypeId) REFERENCES BurialSiteTypes (burialSiteTypeId),
      FOREIGN KEY (cemeteryId) REFERENCES Cemeteries (cemeteryId),
      FOREIGN KEY (burialSiteStatusId) REFERENCES BurialSiteStatuses (burialSiteStatusId),
      UNIQUE (
        cemeteryId,
        burialSiteNameSegment1,
        burialSiteNameSegment2,
        burialSiteNameSegment3,
        burialSiteNameSegment4,
        burialSiteNameSegment5
      )
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_BurialSites_cemeteryId_parentId ON BurialSites (cemeteryId, recordDelete_timeMillis)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteFields (
      burialSiteId INTEGER NOT NULL,
      burialSiteTypeFieldId INTEGER NOT NULL,
      fieldValue TEXT NOT NULL,
      ${recordColumns},
      PRIMARY KEY (burialSiteId, burialSiteTypeFieldId),
      FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId),
      FOREIGN KEY (burialSiteTypeFieldId) REFERENCES BurialSiteTypeFields (burialSiteTypeFieldId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteComments (
      burialSiteCommentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteId INTEGER NOT NULL,
      commentTypeId INTEGER,
      commentDate INTEGER NOT NULL CHECK (commentDate > 0),
      commentTime INTEGER NOT NULL CHECK (commentTime >= 0),
      comment TEXT NOT NULL,
      ${recordColumns},
      FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId),
      FOREIGN KEY (commentTypeId) REFERENCES CommentTypes (commentTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_BurialSiteComments_datetime ON BurialSiteComments (burialSiteId, commentDate, commentTime)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS BurialSiteAttachments (
      burialSiteAttachmentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      burialSiteId INTEGER NOT NULL,
      attachmentTitle VARCHAR(100) NOT NULL,
      attachmentDetails TEXT,
      fileName VARCHAR(100) NOT NULL,
      filePath VARCHAR(500) NOT NULL,
      isThumbnail bit NOT NULL DEFAULT 0,
      ${recordColumns},
      FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId)
    )
  `,

  /*
   * Funeral Homes
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS FuneralHomes (
      funeralHomeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      funeralHomeName VARCHAR(200) NOT NULL,
      funeralHomeKey VARCHAR(20) NOT NULL DEFAULT '',
      funeralHomeAddress1 VARCHAR(50),
      funeralHomeAddress2 VARCHAR(50),
      funeralHomeCity VARCHAR(20),
      funeralHomeProvince VARCHAR(3),
      funeralHomePostalCode VARCHAR(7),
      funeralHomePhoneNumber VARCHAR(30),
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS FuneralHomeComments (
      funeralHomeCommentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      funeralHomeId INTEGER NOT NULL,
      commentTypeId INTEGER,
      commentDate INTEGER NOT NULL CHECK (commentDate > 0),
      commentTime INTEGER NOT NULL CHECK (commentTime >= 0),
      comment TEXT NOT NULL,
      ${recordColumns},
      FOREIGN KEY (funeralHomeId) REFERENCES FuneralHomes (funeralHomeId),
      FOREIGN KEY (commentTypeId) REFERENCES CommentTypes (commentTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_FuneralHomeComments_datetime ON FuneralHomeComments (funeralHomeId, commentDate, commentTime)
  `,

  /*
   * Order Forms (from Portal)
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS OrderForms (
      orderFormId INTEGER PRIMARY KEY,
      orderFormKey CHAR(10) NOT NULL UNIQUE,
      orderFormData TEXT NOT NULL,
      recordCreate_ipAddress VARCHAR(45) NOT NULL,
      recordCreate_timeMillis INTEGER NOT NULL,
      recordSync_timeMillis INTEGER NOT NULL,
      isOrderFormProcessed bit NOT NULL DEFAULT 0,
      recordDelete_username VARCHAR(30),
      recordDelete_timeMillis INTEGER
    )
  `,

  /*
   * Contracts
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractTypes (
      contractTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      contractType VARCHAR(100) NOT NULL,
      isPreneed bit NOT NULL DEFAULT 0,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ContractTypes_orderNumber ON ContractTypes (orderNumber, contractType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractTypeFields (
      contractTypeFieldId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      contractTypeId INTEGER,
      contractTypeField VARCHAR(100) NOT NULL,
      fieldType VARCHAR(15) NOT NULL DEFAULT 'text',
      fieldValues TEXT,
      isRequired bit NOT NULL DEFAULT 0,
      pattern VARCHAR(100),
      minLength smallint NOT NULL DEFAULT 1 CHECK (minLength >= 0),
      maxLength smallint NOT NULL DEFAULT 100 CHECK (maxLength >= 0),
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns},
      FOREIGN KEY (contractTypeId) REFERENCES ContractTypes (contractTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ContractTypeFields_orderNumber ON ContractTypeFields (contractTypeId, orderNumber, contractTypeField)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractTypePrints (
      contractTypeId INTEGER NOT NULL,
      printEJS VARCHAR(100) NOT NULL,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns},
      PRIMARY KEY (contractTypeId, printEJS),
      FOREIGN KEY (contractTypeId) REFERENCES ContractTypes (contractTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ContractTypePrints_orderNumber ON ContractTypePrints (contractTypeId, orderNumber, printEJS)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS CommittalTypes (
      committalTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      committalTypeKey VARCHAR(20) NOT NULL DEFAULT '',
      committalType VARCHAR(100) NOT NULL,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_CommittalType_orderNumber ON CommittalTypes (orderNumber, committalType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS Contracts (
      contractId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      contractNumber VARCHAR(50) NOT NULL DEFAULT '',
      contractTypeId INTEGER NOT NULL,
      burialSiteId INTEGER,
      contractStartDate INTEGER NOT NULL CHECK (contractStartDate > 0),
      contractEndDate INTEGER CHECK (contractEndDate > 0),
      purchaserName VARCHAR(100) NOT NULL,
      purchaserAddress1 VARCHAR(50),
      purchaserAddress2 VARCHAR(50),
      purchaserCity VARCHAR(20),
      purchaserProvince VARCHAR(3),
      purchaserCountry VARCHAR(50),
      purchaserPostalCode VARCHAR(7),
      purchaserPhoneNumber VARCHAR(30),
      purchaserEmail VARCHAR(100),
      purchaserRelationship VARCHAR(50),
      funeralHomeId INTEGER,
      funeralDirectorName VARCHAR(100),
      funeralDate INTEGER CHECK (funeralDate > 0),
      funeralTime INTEGER CHECK (funeralTime >= 0),
      committalTypeId INTEGER,
      directionOfArrival VARCHAR(2),
      ${recordColumns},
      FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId),
      FOREIGN KEY (contractTypeId) REFERENCES ContractTypes (contractTypeId),
      FOREIGN KEY (funeralHomeId) REFERENCES FuneralHomes (funeralHomeId),
      FOREIGN KEY (committalTypeId) REFERENCES CommittalTypes (committalTypeId)
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractFields (
      contractId INTEGER NOT NULL,
      contractTypeFieldId INTEGER NOT NULL,
      fieldValue TEXT NOT NULL,
      ${recordColumns},
      PRIMARY KEY (contractId, contractTypeFieldId),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (contractTypeFieldId) REFERENCES ContractTypeFields (contractTypeFieldId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractMetadata (
      contractId INTEGER NOT NULL,
      metadataKey VARCHAR(100) NOT NULL,
      metadataValue TEXT NOT NULL,
      ${recordColumns},
      PRIMARY KEY (contractId, metadataKey),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ServiceTypes (
      serviceTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      serviceType VARCHAR(100) NOT NULL,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ServiceTypes_orderNumber ON ServiceTypes (orderNumber, serviceType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractServiceTypes (
      contractId INTEGER NOT NULL,
      serviceTypeId INTEGER NOT NULL,
      contractServiceDetails TEXT,
      ${recordColumns},
      PRIMARY KEY (contractId, serviceTypeId),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (serviceTypeId) REFERENCES ServiceTypes (serviceTypeId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractAttachments (
      contractAttachmentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      contractId INTEGER NOT NULL,
      attachmentTitle VARCHAR(100) NOT NULL,
      attachmentDetails TEXT,
      fileName VARCHAR(100) NOT NULL,
      filePath VARCHAR(500) NOT NULL,
      ${recordColumns},
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId)
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractComments (
      contractCommentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      contractId INTEGER NOT NULL,
      commentTypeId INTEGER,
      commentDate INTEGER NOT NULL CHECK (commentDate > 0),
      commentTime INTEGER NOT NULL CHECK (commentTime >= 0),
      comment TEXT NOT NULL,
      ${recordColumns},
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (commentTypeId) REFERENCES CommentTypes (commentTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ContractComments_datetime ON ContractComments (contractId, commentDate, commentTime)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS RelatedContracts (
      contractIdA INTEGER NOT NULL,
      contractIdB INTEGER NOT NULL CHECK (contractIdA < contractIdB),
      PRIMARY KEY (contractIdA, contractIdB),
      FOREIGN KEY (contractIdA) REFERENCES Contracts (contractId),
      FOREIGN KEY (contractIdB) REFERENCES Contracts (contractId)
    ) WITHOUT rowid
  `,

  /*
   * Interments
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS IntermentContainerTypes (
      intermentContainerTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      intermentContainerType VARCHAR(100) NOT NULL,
      intermentContainerTypeKey VARCHAR(20) NOT NULL DEFAULT '',
      isCremationType bit NOT NULL DEFAULT 0,
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_IntermentContainerTypes_orderNumber ON IntermentContainerTypes (orderNumber, intermentContainerType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS IntermentDepths (
      intermentDepthId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      intermentDepth VARCHAR(100) NOT NULL,
      intermentDepthKey VARCHAR(20) NOT NULL DEFAULT '',
      isAvailableOnPortal bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_IntermentDepths_orderNumber ON IntermentDepths (orderNumber, intermentDepth)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractInterments (
      contractId INTEGER NOT NULL,
      intermentNumber INTEGER NOT NULL,
      deceasedName VARCHAR(200) NOT NULL,
      isCremated bit NOT NULL DEFAULT 0,
      deceasedAddress1 VARCHAR(50) NOT NULL,
      deceasedAddress2 VARCHAR(50) NOT NULL,
      deceasedCity VARCHAR(20) NOT NULL,
      deceasedProvince VARCHAR(3) NOT NULL,
      deceasedCountry VARCHAR(50) NOT NULL,
      deceasedPostalCode VARCHAR(7) NOT NULL,
      birthDate INTEGER,
      birthPlace VARCHAR(100),
      deathDate INTEGER,
      deathPlace VARCHAR(100),
      deathAge INTEGER,
      deathAgePeriod VARCHAR(10),
      intermentContainerTypeId INTEGER,
      intermentDepthId INTEGER,
      findagraveMemorialId INTEGER,
      ${recordColumns},
      PRIMARY KEY (contractId, intermentNumber),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (intermentContainerTypeId) REFERENCES IntermentContainerTypes (intermentContainerTypeId),
      FOREIGN KEY (intermentDepthId) REFERENCES IntermentDepths (intermentDepthId)
    ) WITHOUT rowid
  `,

  /*
   * Fees and Transactions
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS FeeCategories (
      feeCategoryId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      feeCategory VARCHAR(100) NOT NULL,
      isGroupedFee bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS Fees (
      feeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      feeCategoryId INTEGER NOT NULL,
      feeName VARCHAR(100) NOT NULL,
      feeDescription TEXT,
      feeAccount VARCHAR(20),
      contractTypeId INTEGER,
      burialSiteTypeId INTEGER,
      includeQuantity boolean NOT NULL DEFAULT 0,
      quantityUnit VARCHAR(30),
      feeAmount DECIMAL(8, 2),
      feeFunction VARCHAR(100),
      taxAmount DECIMAL(6, 2),
      taxPercentage DECIMAL(5, 2),
      isRequired bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns},
      FOREIGN KEY (feeCategoryId) REFERENCES FeeCategories (feeCategoryId),
      FOREIGN KEY (contractTypeId) REFERENCES ContractTypes (contractTypeId),
      FOREIGN KEY (burialSiteTypeId) REFERENCES BurialSiteTypes (burialSiteTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_Fees_orderNumber ON Fees (orderNumber, feeName)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractFees (
      contractId INTEGER NOT NULL,
      feeId INTEGER NOT NULL,
      quantity DECIMAL(4, 1) NOT NULL DEFAULT 1,
      feeAmount DECIMAL(8, 2) NOT NULL,
      taxAmount DECIMAL(8, 2) NOT NULL,
      ${recordColumns},
      PRIMARY KEY (contractId, feeId),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (feeId) REFERENCES Fees (feeId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS PaymentTypes (
      paymentTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      paymentType VARCHAR(100) NOT NULL,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_PaymentTypes_orderNumber ON PaymentTypes (orderNumber, paymentType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS CommentTypes (
      commentTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      commentType VARCHAR(100) NOT NULL,
      canCommentOnBurialSites bit NOT NULL DEFAULT 0,
      canCommentOnFuneralHomes bit NOT NULL DEFAULT 0,
      canCommentOnContracts bit NOT NULL DEFAULT 0,
      canCommentOnWorkOrders bit NOT NULL DEFAULT 0,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_CommentTypes_orderNumber ON CommentTypes (orderNumber, commentType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS ContractTransactions (
      contractId INTEGER NOT NULL,
      transactionIndex INTEGER NOT NULL,
      transactionDate INTEGER NOT NULL CHECK (transactionDate > 0),
      transactionTime INTEGER NOT NULL CHECK (transactionTime >= 0),
      transactionAmount DECIMAL(8, 2) NOT NULL,
      paymentTypeId INTEGER NOT NULL DEFAULT 1,
      externalReceiptNumber VARCHAR(100),
      transactionNote TEXT,
      ${recordColumns},
      PRIMARY KEY (contractId, transactionIndex),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
      FOREIGN KEY (paymentTypeId) REFERENCES PaymentTypes (paymentTypeId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_ContractTransactions_orderNumber ON ContractTransactions (contractId, transactionDate, transactionTime)
  `,

  /*
   * Work Orders
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderTypes (
      workOrderTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderType VARCHAR(100) NOT NULL,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderTypes_orderNumber ON WorkOrderTypes (orderNumber, workOrderType)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderStatuses (
      workOrderStatusId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderStatus VARCHAR(100) NOT NULL,
      workOrderStatusIconClass VARCHAR(100) NOT NULL DEFAULT 'fa-circle',
      workOrderStatusColor CHAR(6) NOT NULL DEFAULT '000000',
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderStatuses_orderNumber ON WorkOrderStatuses (orderNumber, workOrderStatus)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrders (
      workOrderId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderTypeId INTEGER NOT NULL,
      workOrderNumber VARCHAR(50) NOT NULL,
      workOrderDescription TEXT,
      workOrderStatusId INTEGER NOT NULL,
      workOrderOpenDate INTEGER CHECK (workOrderOpenDate > 0),
      workOrderCloseDate INTEGER CHECK (workOrderCloseDate > 0),
      ${recordColumns},
      FOREIGN KEY (workOrderTypeId) REFERENCES WorkOrderTypes (workOrderTypeId),
      FOREIGN KEY (workOrderStatusId) REFERENCES WorkOrderStatuses (workOrderStatusId)
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderBurialSites (
      workOrderId INTEGER NOT NULL,
      burialSiteId INTEGER NOT NULL,
      ${recordColumns},
      PRIMARY KEY (workOrderId, burialSiteId),
      FOREIGN KEY (workOrderId) REFERENCES WorkOrders (workOrderId),
      FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderBurialSites_workOrderId ON WorkOrderBurialSites (workOrderId, recordDelete_timeMillis)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderContracts (
      workOrderId INTEGER NOT NULL,
      contractId INTEGER NOT NULL,
      ${recordColumns},
      PRIMARY KEY (workOrderId, contractId),
      FOREIGN KEY (workOrderId) REFERENCES WorkOrders (workOrderId),
      FOREIGN KEY (contractId) REFERENCES Contracts (contractId)
    ) WITHOUT rowid
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderContracts_workOrderId ON WorkOrderContracts (workOrderId, recordDelete_timeMillis)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderComments (
      workOrderCommentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderId INTEGER NOT NULL,
      commentTypeId INTEGER,
      commentDate INTEGER NOT NULL CHECK (commentDate > 0),
      commentTime INTEGER NOT NULL CHECK (commentTime >= 0),
      comment TEXT NOT NULL,
      ${recordColumns},
      FOREIGN KEY (workOrderId) REFERENCES WorkOrders (workOrderId),
      FOREIGN KEY (commentTypeId) REFERENCES CommentTypes (commentTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderComments_datetime ON WorkOrderComments (workOrderId, commentDate, commentTime)
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderMilestoneTypes (
      workOrderMilestoneTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderMilestoneType VARCHAR(100) NOT NULL,
      orderNumber smallint NOT NULL DEFAULT 0,
      ${recordColumns}
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS WorkOrderMilestones (
      workOrderMilestoneId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      workOrderId INTEGER NOT NULL,
      workOrderMilestoneTypeId INTEGER,
      workOrderMilestoneDate INTEGER NOT NULL CHECK (workOrderMilestoneDate >= 0),
      workOrderMilestoneTime INTEGER CHECK (workOrderMilestoneTime >= 0),
      workOrderMilestoneDescription TEXT NOT NULL,
      workOrderMilestoneCompletionDate INTEGER CHECK (workOrderMilestoneCompletionDate > 0),
      workOrderMilestoneCompletionTime INTEGER CHECK (workOrderMilestoneCompletionTime >= 0),
      ${recordColumns},
      FOREIGN KEY (workOrderId) REFERENCES WorkOrders (workOrderId),
      FOREIGN KEY (workOrderMilestoneTypeId) REFERENCES WorkOrderMilestoneTypes (workOrderMilestoneTypeId)
    )
  `,

  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderMilestones_workOrderId ON WorkOrderMilestones (workOrderId, recordDelete_timeMillis)
  `,
  /* sql */ `
    CREATE INDEX IF NOT EXISTS idx_WorkOrderMilestones_date ON WorkOrderMilestones (workOrderMilestoneDate, recordDelete_timeMillis)
  `,

  /*
   * Settings
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS SunriseSettings (
      settingKey VARCHAR(100) NOT NULL PRIMARY KEY,
      settingValue VARCHAR(500),
      previousSettingValue VARCHAR(500),
      recordUpdate_timeMillis INTEGER NOT NULL
    )
  `,

  /* sql */ `
    CREATE TABLE IF NOT EXISTS UserSettings (
      username VARCHAR(30) NOT NULL,
      settingKey VARCHAR(100) NOT NULL,
      settingValue VARCHAR(500),
      previousSettingValue VARCHAR(500),
      recordUpdate_timeMillis INTEGER NOT NULL,
      PRIMARY KEY (username, settingKey)
    ) WITHOUT rowid
  `,

  /*
   * Users
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS Users (
      username VARCHAR(30) NOT NULL PRIMARY KEY,
      isActive bit NOT NULL DEFAULT 1,
      canUpdateCemeteries bit NOT NULL DEFAULT 0,
      canUpdateContracts bit NOT NULL DEFAULT 0,
      canUpdateTransactions bit NOT NULL DEFAULT 0,
      canUpdateWorkOrders bit NOT NULL DEFAULT 0,
      isAdmin bit NOT NULL DEFAULT 0,
      ${recordColumns}
    ) WITHOUT rowid
  `,

  /*
   * Audit Log
   */

  /* sql */ `
    CREATE TABLE IF NOT EXISTS AuditLog (
      logMillis INTEGER NOT NULL,
      logDate INTEGER NOT NULL,
      logTime INTEGER NOT NULL,
      mainRecordType VARCHAR(50) NOT NULL,
      mainRecordId VARCHAR(50) NOT NULL,
      updateTable VARCHAR(50) NOT NULL,
      recordIndex VARCHAR(20),
      updateField VARCHAR(50) NOT NULL,
      updateType VARCHAR(20) NOT NULL,
      updateUsername VARCHAR(30) NOT NULL,
      fromValue TEXT,
      toValue TEXT
    )
  `,

  /* sql */ 'CREATE INDEX IF NOT EXISTS idx_AuditLog ON AuditLog (logMillis)',

  /* sql */ 'CREATE INDEX IF NOT EXISTS idx_AuditLog_recordTypeId ON AuditLog (mainRecordType, mainRecordId, logMillis)'
]

const initializingUser: User = {
  username: 'databaseInit',
  userProperties: {
    canUpdateCemeteries: true,
    canUpdateContracts: true,
    canUpdateTransactions: true,
    canUpdateWorkOrders: true,
    isAdmin: true
  },
  userSettings: {}
}

export async function initializeDatabase(
  connectedDatabase?: DatabaseSync
): Promise<boolean> {
  const database = connectedDatabase ?? getDatabaseConnection()

  database.exec('pragma journal_mode = WAL')
  database.exec('pragma busy_timeout = 5000')

  const userVersion = getCurrentUserVersion(database)

  const tableRow = database
    .prepare(/* sql */ `
      SELECT
        name
      FROM
        sqlite_master
      WHERE
        type = 'table'
        AND name NOT LIKE 'sqlite_%'
      LIMIT
        1
    `)
    .get()

  if (tableRow !== undefined && userVersion >= currentUserVersion) {
    if (connectedDatabase === undefined) {
      database.close()
    }

    return false
  }

  if (userVersion === 0 && tableRow === undefined) {
    debug(`Creating ${sunriseDatabasePath} tables...`)

    for (const sql of sqlCreateStatements) {
      database.prepare(sql).run()
    }

    debug(`Finished creating tables in ${sunriseDatabasePath}`)

    initializeData(connectedDatabase)
  } else if (userVersion < currentUserVersion) {
    debug(
      `Upgrading ${sunriseDatabasePath} from user version ${userVersion} to ${currentUserVersion}...`
    )

    await upgradeDatabase(database)
  }

  database.exec(`PRAGMA user_version = ${currentUserVersion}`)

  if (connectedDatabase === undefined) {
    database.close()
  }

  return true
}

export function initializeData(connectedDatabase?: DatabaseSync): void {
  debug('Initializing data...')

  // Burial Site Types

  const burialSiteTypes = getBurialSiteTypes(false, connectedDatabase)

  if (burialSiteTypes.length === 0) {
    debug('No burial site types found, adding default types.')

    addBurialSiteType(
      {
        burialSiteType: 'In-Ground Grave',

        bodyCapacityMax: 2,
        crematedCapacityMax: 6,
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addBurialSiteType(
      {
        burialSiteType: 'Columbarium',

        bodyCapacityMax: 0,
        crematedCapacityMax: '',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addBurialSiteType(
      {
        burialSiteType: 'Mausoleum',

        bodyCapacityMax: 2,
        crematedCapacityMax: 0,
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addBurialSiteType(
      {
        burialSiteType: 'Niche Wall',

        bodyCapacityMax: 0,
        crematedCapacityMax: 1,
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addBurialSiteType(
      {
        burialSiteType: 'Urn Garden',

        bodyCapacityMax: 0,
        crematedCapacityMax: 1,
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addBurialSiteType(
      {
        burialSiteType: 'Crematorium',

        bodyCapacityMax: 0,
        crematedCapacityMax: 1,
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Burial Site Statuses

  const burialSiteStatuses = getBurialSiteStatuses(false, connectedDatabase)

  if (burialSiteStatuses.length === 0) {
    debug('No burial site statuses found, adding default statuses.')

    addBurialSiteStatus('Available', 1, initializingUser, connectedDatabase)
    addBurialSiteStatus('Reserved', 2, initializingUser, connectedDatabase)
    addBurialSiteStatus('Occupied', 3, initializingUser, connectedDatabase)
  }

  // Contract Types

  const contractTypes = getContractTypes(false, connectedDatabase)

  if (contractTypes.length === 0) {
    debug('No contract types found, adding default types.')

    addContractType(
      {
        contractType: 'Preneed',
        isAvailableOnPortal: '1',
        isPreneed: '1',
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addContractType(
      {
        contractType: 'At Need',
        isAvailableOnPortal: '1',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addContractType(
      {
        contractType: 'Permit Only',
        isAvailableOnPortal: '1',
        orderNumber: 3
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Service Types

  const serviceTypes = getServiceTypes(false, connectedDatabase)

  if (serviceTypes.length === 0) {
    debug('No service types found, adding default types.')

    addServiceType(
      {
        serviceType: 'Interment',

        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addServiceType(
      {
        serviceType: 'Cremation',

        isAvailableOnPortal: '1',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addServiceType(
      {
        serviceType: 'Entombment',

        orderNumber: 3
      },
      initializingUser,
      connectedDatabase
    )

    addServiceType(
      {
        serviceType: 'Niche',

        isAvailableOnPortal: '1',
        orderNumber: 4
      },
      initializingUser,
      connectedDatabase
    )

    addServiceType(
      {
        serviceType: 'Disinterment',

        orderNumber: 5
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Interment Container Types

  const intermentContainerTypes = getIntermentContainerTypes(
    false,
    connectedDatabase
  )

  if (intermentContainerTypes.length === 0) {
    debug('No interment container types found, adding default types.')

    addIntermentContainerType(
      {
        intermentContainerType: 'No Shell',
        intermentContainerTypeKey: 'NS',
        isAvailableOnPortal: '1',
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Concrete Liner',
        intermentContainerTypeKey: 'CL',
        isAvailableOnPortal: '1',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Unpainted Vault',
        intermentContainerTypeKey: 'UV',
        isAvailableOnPortal: '1',
        orderNumber: 3
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Concrete Vault',
        intermentContainerTypeKey: 'CV',
        isAvailableOnPortal: '1',
        orderNumber: 4
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Wooden Shell',
        intermentContainerTypeKey: 'WS',
        isAvailableOnPortal: '1',
        orderNumber: 5
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Steel Vault',
        intermentContainerTypeKey: 'SV',
        isAvailableOnPortal: '1',
        orderNumber: 6
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Shroud',
        intermentContainerTypeKey: 'SH',
        orderNumber: 7
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentContainerType(
      {
        intermentContainerType: 'Urn',
        intermentContainerTypeKey: 'U',
        isCremationType: '1',
        orderNumber: 8
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Interment Depths

  const intermentDepths = getIntermentDepths(false, connectedDatabase)

  if (intermentDepths.length === 0) {
    debug('No interment depths found, adding default depths.')

    addIntermentDepth(
      {
        intermentDepth: 'Single',
        intermentDepthKey: 'S',
        isAvailableOnPortal: '1',
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addIntermentDepth(
      {
        intermentDepth: 'Double',
        intermentDepthKey: 'D',
        isAvailableOnPortal: '1',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Committal Types

  const committalTypes = getCommittalTypes(false, connectedDatabase)

  if (committalTypes.length === 0) {
    debug('No committal types found, adding default types.')

    addCommittalType(
      {
        committalType: 'Graveside',
        committalTypeKey: 'GS',
        isAvailableOnPortal: '1',
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addCommittalType(
      {
        committalType: 'Non-Graveside',
        committalTypeKey: 'NS',
        isAvailableOnPortal: '1',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addCommittalType(
      {
        committalType: 'Chapel',
        committalTypeKey: 'CS',
        orderNumber: 3
      },
      initializingUser,
      connectedDatabase
    )

    addCommittalType(
      {
        committalType: 'Church',
        committalTypeKey: 'CH',
        orderNumber: 4
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Fee Categories

  const feeCategories = getFeeCategories({}, {}, connectedDatabase)

  if (feeCategories.length === 0) {
    debug('No fee categories found, adding default categories.')

    addFeeCategory(
      {
        feeCategory: 'Interment Rights',
        orderNumber: 1
      },
      initializingUser,
      connectedDatabase
    )

    addFeeCategory(
      {
        feeCategory: 'Cremation Services',
        orderNumber: 2
      },
      initializingUser,
      connectedDatabase
    )

    addFeeCategory(
      {
        feeCategory: 'Burial Charges',
        orderNumber: 3
      },
      initializingUser,
      connectedDatabase
    )

    addFeeCategory(
      {
        feeCategory: 'Disinterment of Human Remains',
        orderNumber: 4
      },
      initializingUser,
      connectedDatabase
    )

    addFeeCategory(
      {
        feeCategory: 'Additional Services',
        orderNumber: 5
      },
      initializingUser,
      connectedDatabase
    )
  }

  // Payment Types

  const paymentTypes = getPaymentTypes(false, connectedDatabase)

  if (paymentTypes.length === 0) {
    debug('No payment types found, adding default types.')

    addPaymentType('Payment Taken', 1, initializingUser, connectedDatabase)

    addPaymentType('Preneed Balance', 2, initializingUser, connectedDatabase)
    addPaymentType('Preneed Interest', 3, initializingUser, connectedDatabase)
    addPaymentType('Preneed Refund', 4, initializingUser, connectedDatabase)

    addPaymentType('Invoiced', 5, initializingUser, connectedDatabase)
  }

  // Work Order Types

  const workOrderTypes = getWorkOrderTypes(connectedDatabase)

  if (workOrderTypes.length === 0) {
    debug('No work order types found, adding default types.')
    addWorkOrderType('General', 1, initializingUser, connectedDatabase)
  }

  // Work Order Statuses

  const workOrderStatuses = getWorkOrderStatuses(connectedDatabase)

  if (workOrderStatuses.length === 0) {
    debug('No work order statuses found, adding default statuses.')

    addWorkOrderStatus(
      'Entered',
      1,
      'fa-star',
      'ff8040',
      initializingUser,
      connectedDatabase
    )

    addWorkOrderStatus(
      'Scheduled',
      2,
      'fa-calendar-check',
      '00aa00',
      initializingUser,
      connectedDatabase
    )

    addWorkOrderStatus(
      'Revised',
      3,
      'fa-pencil',
      '0080ff',
      initializingUser,
      connectedDatabase
    )

    addWorkOrderStatus(
      'No Show',
      4,
      'fa-hand',
      'e10000',
      initializingUser,
      connectedDatabase
    )

    addWorkOrderStatus(
      'Cancelled',
      5,
      'fa-ban',
      'e10000',
      initializingUser,
      connectedDatabase
    )
  }

  // Work Order Milestone Types

  const workOrderMilestoneTypes = getWorkOrderMilestoneTypes(
    false,
    connectedDatabase
  )

  // eslint-disable-next-line unicorn/prefer-early-return
  if (workOrderMilestoneTypes.length === 0) {
    debug('No work order milestone types found, adding default types.')
    addWorkOrderMilestoneType('Funeral', 1, initializingUser, connectedDatabase)

    addWorkOrderMilestoneType(
      'Cremation',
      2,
      initializingUser,
      connectedDatabase
    )

    addWorkOrderMilestoneType(
      'Interment',
      3,
      initializingUser,
      connectedDatabase
    )

    addWorkOrderMilestoneType(
      'Disinterment',
      4,
      initializingUser,
      connectedDatabase
    )
  }
}
