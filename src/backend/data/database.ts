import { open } from 'sqlite'
import sqlite3 from 'sqlite3'
import path from 'node:path'

const dbPath = path.join(import.meta.dirname, 'ticketing.db')

export const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
})

await db.exec('PRAGMA foreign_keys = ON')


export async function openDatabase() {
    const connection = await open({
        filename: path.join(import.meta.dirname, 'ticketing.db'),
        driver: sqlite3.Database
    })

    await db.exec('PRAGMA foreign_keys = ON')

    return connection
}