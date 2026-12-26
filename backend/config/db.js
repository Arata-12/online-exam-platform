// MySQL connection setup
import mysql from 'mysql2';
import fs from 'fs';
import path from 'path';


const dbName = (process.env.DB_NAME || 'platform_exam').trim();

const db = mysql.createConnection({
  host: process.env.DB_HOST,      
  user: process.env.DB_USER,     
  password: process.env.DB_PASSWORD,
  database: dbName,
  multipleStatements: true
});

export function executeSqlFile(filePath) {
  return new Promise((resolve, reject) => {
    const fullPath = path.resolve(filePath);
    let sql = fs.readFileSync(fullPath, 'utf8');
    if (/^[a-zA-Z0-9_]+$/.test(dbName) && dbName !== 'platform_exam') {
      sql = sql.replace(/\bplatform_exam\b/g, dbName);
    }
    
    db.query(sql, (err, results) => {
      if (err) {
        console.error('SQL execution error:', err.message);
        console.error('Failed statement:', err.sql);
        return reject(err);
      }
      console.log('SQL file executed successfully');
      resolve(results);
    });
  });
}

db.connect((err) => {
  if (err) {
    console.error(' Database connection failed:', err.message);
    process.exit(1);
  } else {
    console.log(' Connected to MySQL database .');
  }
});

export default db;