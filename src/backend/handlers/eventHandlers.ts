import type { Request, Response } from 'express'
import { db } from '../data/database.ts'
import type { Event, EventInfo, TicketTiers } from '../types/types.ts'



//gets All shows  or all shows in a given month
export async function getAllEvents(req:Request, res:Response):Promise<void> {

    try {

        const month = req.query.month

        if (month !== undefined &&
            (typeof month !== 'string' ||
            !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
        ) {
            res.status(400).json({message: 'Month must be in YYYY-MM format'})
            return
        }

        let sql = `SELECT id, show_name, description, start_time, doors_at FROM events
            WHERE status = ?`
        const queryparams = ['on_sale']


        if (month !== undefined) {
            sql += ` AND substr(start_time, 1, 7) = ?`
            queryparams.push(month)
        }

        sql += ' ORDER BY start_time ASC'
                                    //use 
        const events = await db.all<Omit<Event, 'status'>[]>(sql, queryparams)
             
        res.json({events})

    } catch(err) {
        console.error('Error retrieving the data', err)
        res.status(500).json({message: 'Internal Server Error'})
    }
}


//get a single show and its ticket info
export async function getSingleEvent(req:Request, res:Response):Promise<void> {

    try {

        const showId = Number(req.params.id)

        if (
            !Number.isSafeInteger(showId) ||
            showId < 1
        ) {
            res.status(400).json({message: 'id must be a positive integer'})
            return
        }
        

        const eventInfo = await db.get<Event>(`
            SELECT id, show_name, description, start_time, doors_at, status  
            FROM events
            WHERE id = ?
            AND status = ?
            `, [showId, 'on_sale'])

        if (eventInfo === undefined) {
            res.status(404).json({message: 'Event not found'})
            return
        }

        const ticketTiers = await db.all<TicketTiers[]>(`
            SELECT id, tier_type, price, capacity FROM ticket_tiers
            WHERE event_id = ?
            `,[showId])


        const event:EventInfo = {
            ...eventInfo,
            ticket_tiers: ticketTiers
        }


        res.json({event})

    } catch(err) {
        console.error('Error retrieving the data', err)
        res.status(500).json({message: 'Internal Server Error'})
    }
}