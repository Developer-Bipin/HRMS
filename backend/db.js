require("dotenv").config();

const mysql = require("mysql2");

console.log("DB USER:", process.env.DB_USER);
console.log(
    "DB PASSWORD:",
    process.env.DB_PASSWORD ? "FOUND" : "EMPTY"
);
console.log("DB NAME:", process.env.DB_NAME);

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "bipin@123",
    database: process.env.DB_NAME || "hrms_db",
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = db;