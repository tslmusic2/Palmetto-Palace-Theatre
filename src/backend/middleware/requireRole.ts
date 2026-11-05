import type { Request, Response, NextFunction} from 'express'
import type { UserRole } from '../types/types.ts'
import { db } from '../data/database.ts'


export function requireRole(...allowedRoles:UserRole[]) {

    return async function(
        req:Request, 
        res:Response, 
        next:NextFunction):Promise<void> {

        const userId = req.session.userId

        if (userId === undefined) {
            res.status(401).json({ message: 'Please log in' })
            return
        }

        try {
            const userRole = await db.get<{role: UserRole}>(`
                SELECT role FROM users
                WHERE id = ?
                `, userId)

            if (userRole === undefined) {
                res.status(401).json({message: 'User account not found'})
                return
            }

            if (!allowedRoles.includes(userRole.role)) {
                res.status(403).json({message: 'You are not authorized to perform this action'})
                return
            }

            next()


        } catch(err) {
            console.error('Error checking user role:',err)
            res.status(500).json('Internal Server Error')
            return
        }

        
    }
}