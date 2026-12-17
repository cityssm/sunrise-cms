import { debuglog } from 'node:util';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { sunriseDatabasePath } from '../../helpers/database.helpers.js';
import { hasTableColumn } from './helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:database:upgradeToVersion9`);
export default function upgradeToVersion9(database) {
    const newVersion = 9;
    try {
        database.exec('BEGIN');
        database.exec(`
        CREATE TABLE IF NOT EXISTS CommentTypes (
          commentTypeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
          commentType VARCHAR(100) NOT NULL,
          canCommentOnBurialSites bit NOT NULL DEFAULT 0,
          canCommentOnFuneralHomes bit NOT NULL DEFAULT 0,
          canCommentOnContracts bit NOT NULL DEFAULT 0,
          canCommentOnWorkOrders bit NOT NULL DEFAULT 0,
          orderNumber smallint NOT NULL DEFAULT 0,
          recordCreate_username VARCHAR(30) NOT NULL,
          recordCreate_timeMillis INTEGER NOT NULL,
          recordUpdate_username VARCHAR(30) NOT NULL,
          recordUpdate_timeMillis INTEGER NOT NULL,
          recordDelete_username VARCHAR(30),
          recordDelete_timeMillis INTEGER
        )
      `);
        database.exec(`
        CREATE INDEX IF NOT EXISTS idx_CommentTypes_orderNumber
        ON CommentTypes (orderNumber, commentType)
      `);
        if (!hasTableColumn(database, 'BurialSiteComments', 'commentTypeId')) {
            database.exec(`
          ALTER TABLE BurialSiteComments
          ADD COLUMN commentTypeId INTEGER REFERENCES CommentTypes (commentTypeId)
        `);
        }
        if (!hasTableColumn(database, 'ContractComments', 'commentTypeId')) {
            database.exec(`
          ALTER TABLE ContractComments
          ADD COLUMN commentTypeId INTEGER REFERENCES CommentTypes (commentTypeId)
        `);
        }
        if (!hasTableColumn(database, 'WorkOrderComments', 'commentTypeId')) {
            database.exec(`
          ALTER TABLE WorkOrderComments
          ADD COLUMN commentTypeId INTEGER REFERENCES CommentTypes (commentTypeId)
        `);
        }
        database.exec(`
        CREATE TABLE IF NOT EXISTS FuneralHomeComments (
          funeralHomeCommentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
          funeralHomeId INTEGER NOT NULL,
          commentTypeId INTEGER,
          commentDate INTEGER NOT NULL CHECK (commentDate > 0),
          commentTime INTEGER NOT NULL CHECK (commentTime >= 0),
          comment TEXT NOT NULL,
          recordCreate_username VARCHAR(30) NOT NULL,
          recordCreate_timeMillis INTEGER NOT NULL,
          recordUpdate_username VARCHAR(30) NOT NULL,
          recordUpdate_timeMillis INTEGER NOT NULL,
          recordDelete_username VARCHAR(30),
          recordDelete_timeMillis INTEGER,
          FOREIGN KEY (funeralHomeId) REFERENCES FuneralHomes (funeralHomeId),
          FOREIGN KEY (commentTypeId) REFERENCES CommentTypes (commentTypeId)
        )
      `);
        database.exec(`
        CREATE INDEX IF NOT EXISTS idx_FuneralHomeComments_datetime
        ON FuneralHomeComments (funeralHomeId, commentDate, commentTime)
      `);
        database.exec(`PRAGMA user_version = ${newVersion}`);
        database.exec('COMMIT');
    }
    catch (error) {
        database.exec('ROLLBACK');
        throw error;
    }
    debug(`Updated ${sunriseDatabasePath} to database user version ${newVersion}`);
    return newVersion;
}
