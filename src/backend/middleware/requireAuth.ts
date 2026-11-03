import session from 'express-session'
import type { Request, Response, NextFunction} from 'express'
import { db } from '../data/database.ts'


export async function requireAuth(req:Request, res:Response, next:NextFunction):Promise<void> {

    const userId = Number(req.session.id)

    //is this validation missing anything??????????
    if (
        userId === undefined ||
        !Number.isSafeInteger(userId)
    ) {
        res.status(400).json('UserId must be a valid integer')
        return
    }

    const role = await db.get<string|undefined>(`
        SELECT role FROM users
        WHERE id = ?
        `, userId)

        //do i need this to be role.role????????????
    if (role !== 'admin') {
        res.status(403).json('You are not authorized to perform this action')
        return
    }

    next()
}