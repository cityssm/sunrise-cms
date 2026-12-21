import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { minutesToMillis } from '@cityssm/to-millis';
export const sessionDatabasePath = path.join('data', 'sessions.db');
export const abusePointsExpiryMillis = minutesToMillis(5);
export function getSessionSecret() {
    const secretFilePath = 'data/session-secret.txt';
    if (!fs.existsSync(secretFilePath)) {
        const secret = crypto.randomBytes(128).toString('hex');
        fs.writeFileSync(secretFilePath, secret);
    }
    return fs.readFileSync(secretFilePath, 'utf8');
}
