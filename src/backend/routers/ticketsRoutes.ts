import express from 'express'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'


export const ticketsRouter = express.Router()


//ticketsRouter.get('/:ticket_type')  //get ticket by type 
//ticketsRouter.post('/:ticket_type')  //post new ticket

//ticketsRouter.post('/check-in',requireAuth, requireRole('staff', 'admin'), checkInTicket)