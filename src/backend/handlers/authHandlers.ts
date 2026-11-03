import session from 'express-session'
import bcrypt from 'bcryptjs'
import validator from 'validator'
import type { Request, Response } from 'express'
import isEmail from 'validator/lib/isEmail.js'
import { db } from '../data/database.ts'
import { validateReqBody } from '../middleware/validateReqBody.ts'


export async function registerUser(req:Request, res:Response):Promise<void> {

    const body:unknown = req.body

    if (!validateReqBody(body)) {
        res.status(400).json({message: 'request must be a valid JSON object'})
        return
    }


    const {email, password} = body

    //test for allowed fields

    if (typeof email !== 'string' && typeof password !== 'string') {
        res.status(400).json({message: 'email and password must be strings'})
        return
    }

    const normalizedEmail = email.trim().toLowerCase()

    //validate email 
    if (!validator.isEmail(normalizedEmail)) {
        res.status(400).json({message: 'email must be a valid email address'})
        return
    }
    
    //password, 
    if (
        bcrypt.truncates(password) || 
        password.length > 70 ||
        password.length < 8
    ) {
        res.status(400).json({message: 'Password must be 8-70 characters and no more than 72 UTF-8 bytes'})
        return
    }


    const passwordHash = bcrypt.hash(password, 10)


    //add to database.  if it violates the unique constraint throw error
    try {

        await db.run(`
            INSERT INTO users (email, password_hash)
            VALUES (?, ?)  
            `, [email, passwordHash])

        res.status(201).json({message: 'Registration was successful', userEmail: normalizedEmail})

    } catch(err) {

        if (err instanceof Error &&
            'code' in err &&
            err.code === 'SQLITE_CONSTRAINT' &&
            err.message.includes('UNIQUE constraint failed: users.email')
        ) {
            res.status(409).json({message: 'Email is already registered'})
            return
        }


        console.error(err)
        res.status(500).json({message: 'Internal Server Error'})
        return

    }
}



export async function loginUser() {
    
}



export async function logoutUser() {
    
}