import path from 'path';
import { fileURLToPath } from 'url';
import { executeSqlFile } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../config/exam-platform-sql.sql');

export const initDatabase = async () => {
    console.log('🛠 Creating tables if not exist...');

    try {
        await executeSqlFile(schemaPath);
        console.log('Database initialized successfully');
    } catch(err) {
        console.error('Error initializing DB:', err.message);
    }
};