const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 5432;
const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'vinitools_erp';

async function runSetup() {
    console.log('==================================================');
    console.log('Iniciando configuración de la base de datos ViniTools ERP...');
    console.log('==================================================\n');

    // 1. Conectarse a la base de datos por defecto 'postgres' para crear la base de datos destino si no existe
    const clientDefault = new Client({
        host: DB_HOST,
        port: DB_PORT,
        user: DB_USER,
        password: DB_PASSWORD,
        database: 'postgres'
    });

    try {
        await clientDefault.connect();
        console.log(`Conectado al servidor PostgreSQL en ${DB_HOST}:${DB_PORT} como '${DB_USER}'`);

        // Verificar si la base de datos existe
        const dbCheckRes = await clientDefault.query(
            "SELECT 1 FROM pg_database WHERE datname = $1",
            [DB_NAME]
        );

        if (dbCheckRes.rowCount === 0) {
            console.log(`La base de datos '${DB_NAME}' no existe. Creándola...`);
            // Nota: CREATE DATABASE no puede ejecutarse dentro de un bloque de transacción
            await clientDefault.query(`CREATE DATABASE ${DB_NAME}`);
            console.log(`Base de datos '${DB_NAME}' creada con éxito.`);
        } else {
            console.log(`La base de datos '${DB_NAME}' ya existe.`);
        }
    } catch (err) {
        console.error('Error durante la verificación/creación de la base de datos:', err.message);
        process.exit(1);
    } finally {
        await clientDefault.end();
    }

    // 2. Conectarse a la base de datos 'vinitools_erp' recién creada o existente para ejecutar los scripts
    const clientDb = new Client({
        host: DB_HOST,
        port: DB_PORT,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME
    });

    try {
        await clientDb.connect();
        console.log(`Conectado a la base de datos '${DB_NAME}'.\n`);

        const sqlFiles = [
            'schema.sql',
            'procedures.sql',
            'views.sql',
            'triggers.sql',
            'indexes.sql',
            'seeds.sql'
        ];

        for (const file of sqlFiles) {
            const filePath = path.join(__dirname, file);
            console.log(`Ejecutando script: ${file}...`);

            if (!fs.existsSync(filePath)) {
                throw new Error(`El archivo SQL no existe en la ruta: ${filePath}`);
            }

            const sqlContent = fs.readFileSync(filePath, 'utf8');
            
            // Ejecutar el script SQL completo
            await clientDb.query(sqlContent);
            console.log(`✔ Script '${file}' ejecutado correctamente.\n`);
        }

        console.log('==================================================');
        console.log('¡Base de datos configurada exitosamente con todas las tablas y objetos!');
        console.log('==================================================');

    } catch (err) {
        console.error('\n❌ ERROR CRÍTICO durante la ejecución de los scripts SQL:');
        console.error(err.message);
        process.exit(1);
    } finally {
        await clientDb.end();
        console.log('Conexión cerrada.');
    }
}

runSetup();
