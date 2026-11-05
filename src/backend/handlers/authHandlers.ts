import session from 'express-session'
import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import type { UserInfo } from '../types/types.ts'
import { db } from '../data/database.ts'
import { validateReqBody } from '../middleware/validateReqBody.ts'
import { validateReqPwEmail } from '../middleware/validateReqPWEmail.ts'


export async function registerUser(req:Request, res:Response):Promise<void> {

    const validData = validateReqPwEmail(req.body) 
    
    if (validData.valid === false){
        res.status(400).json({message: validData.message})
        return
    }
    
    
    const {email, password} = validData


    try {
        const passwordHash = await bcrypt.hash(password, 10)

        await db.run(`
            INSERT INTO users (email, password_hash)
            VALUES (?, ?)  
            `, [email, passwordHash])

        res.status(201).json({message: 'Registration was successful', userEmail: email})

    } catch(err) {

    console.error('Registration error:', err)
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



export async function loginUser(req:Request, res:Response):Promise<void> {
    

    const validationData = validateReqPwEmail(req.body)
    if (validationData.valid === false) {
        res.status(400).json({message: validationData.message})
        return
    }

    const {email, password} = validationData


    try {

        const userInfo = await db.get<UserInfo>(`
            SELECT * FROM users
            WHERE email = ?  
            `, [email])

        if (!userInfo) {
            res.status(401).json({message: 'Invalid Credentials'})
            return
        }

        const userPassword = await bcrypt.compare(password, userInfo.password_hash)

        if (!userPassword) {
            res.status(401).json({message: 'Invalid Credentials'})
            return
        }

        req.session.regenerate((err) => {

            if (err) {
                console.error(err)
                res.status(500).json({message: 'Failed to regenerate session'})
                return
            }

            req.session.userId = userInfo.id
            req.session.role = userInfo.role

            req.session.save((err) => {
                if (err) {
                    console.error(err)
                    res.status(500).json({message: 'Failed to save session'})
                    return   
                }

                res.json({message: 'You are Logged In'})
            })
        })

        
    } catch(err) {
        console.error(err)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }
}



export function logoutUser(req:Request, res:Response):void {
    
    req.session.destroy((err) => {
        if (err) {
            res.status(500).json({message: 'Failed to end session'})
            return
        }

        res.clearCookie('connect.sid')
        res.json({message: 'You are now logged out'})
    }) 

    

}