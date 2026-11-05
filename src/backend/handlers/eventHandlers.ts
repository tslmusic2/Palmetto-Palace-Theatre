import type { Request, Response } from 'express'
import { db } from '../data/database.ts'
import { openDatabase } from '../data/database.ts'
import type { Event, EventInfo, TicketTiers, NewEvent } from '../types/types.ts'
import { validateReqBody } from '../middleware/validateReqBody.ts'
import validator from 'validator'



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



//-----------------Add Event---------------------------------
export async function addEvent(req:Request, res:Response):Promise<void> {

    const body:unknown = req.body
    const validReqBody = validateReqBody(body)
    if (!validReqBody) {
        res.status(400).json({message: 'Request must be a valid JSON object'})
        return
    }

    const {
        show_name, 
        description, 
        start_time, 
        doors_at, 
        expected_end_time,
        capacity, 
        vip_section_capacity, 
        status
        
    } = body

    const keys = Object.keys(body)
    const values = Object.values(body)
    let sqlParams:string[] = []
    values.map(field => sqlParams.push(` ?`))

    //validate each item in body 
    const requiredFields = ['show_name', 'start_time', 'doors_at', 'expected_end_time']
    const allowedFields = ['show_name', 'description', 'start_time', 'doors_at', 'expected_end_time', 'capacity', 'vip_section_capacity', 'status' ]
           
            //checks required fields
    for (const field of requiredFields) {
        if (!keys.includes(field)) {
            res.status(400).json({message: `${field} is a required field`})
            return
        }
    }
            //checks allowed fields
    for (const field of keys) {
        if (!allowedFields.includes(field)) {
            res.status(400).json({message: `${field} is a not an allowed field`})
            return
        }
    }


    //'show_name', 
    if (!show_name || typeof show_name !== 'string' || show_name.trim().length === 0) {
        res.status(400).json({message: 'show_name must be a non empty string'})
        return
    }
    // 'start_time',
    if (typeof start_time !== 'string' || !validator.isISO8601(start_time)  ) {
        res.status(400).json({message: 'show_name must be a string containing a valid TIMESTAMP'})
        return
    }
    // 'doors_at'
    if (typeof doors_at !== 'string' || !validator.isISO8601(doors_at)) {
        res.status(400).json({message: 'doors_at must be a string containing a valid TIMESTAMP'})
        return
    }

    // 'expected_end_time'
    if (typeof expected_end_time !== 'string' || !validator.isISO8601(expected_end_time)) {
        res.status(400).json({message: 'expected_end_time must be a string containing a valid TIMESTAMP'})
        return
    }
    

    if (doors_at >= start_time || start_time >= expected_end_time) {
        res.status(400).json({message: 'doors_at must be before start_time and start_time must be before expected_time'})
        return
    }
    //--------------------------------------------------
    
    // 'description', 
    if (description !== undefined && description !== null) {
        if (typeof description !== 'string' || description.length === 0) {
            res.status(400).json({message: 'description must be a non empty string or null'})
            return
        }
    }
    // 'capacity', 
    if (capacity !== undefined) {
        if (
            typeof capacity !== 'number' ||
            !Number.isSafeInteger(capacity) ||
            capacity > 2000 ||
            capacity < 1
        ) {
            res.status(400).json({message: 'capacity must be an integer between 1 and 2000'})
            return
        }
    }

    // 'vip_section_capacity', 
    if (vip_section_capacity !== undefined) {
        if (
            typeof vip_section_capacity !== 'number' ||
            vip_section_capacity !== null &&
            (!Number.isSafeInteger(vip_section_capacity) ||
            vip_section_capacity > 200 ||
            vip_section_capacity < 1)
        ) {
            res.status(400).json({message: 'capacity must be an integer between 1 and 200'})
            return
        }
    }

    const finalCapacity = capacity === undefined ? 2000 : capacity
    const finalVipCapacity = vip_section_capacity === undefined ? 200 : vip_section_capacity

    if (finalVipCapacity !== null && finalCapacity !== null && (finalVipCapacity > finalCapacity)) {
        res.status(400).json({message: 'vip_section_capacity must be less than or equal to the capacity'})
        return
    }

    // 'status'
    if (status !== undefined) {
        if (
            status !== 'draft' && 
            status !== 'on_sale' && 
            status !== 'cancelled' && 
            status !== 'completed'
        ) {
            res.status(400).json({message: 'status must be on_sale, cancelled, or completed'})
            return
        }
    }
   
    
    const addEventDb = await openDatabase()
    let transactionStarted = false
    try {

            await addEventDb.exec('BEGIN IMMEDIATE')
            transactionStarted = true

            const knownEvents = await addEventDb.get<{id:number}>(`
                SELECT id FROM events
                WHERE status != 'cancelled'
                AND doors_at < ?
                AND expected_end_time > ?
                LIMIT 1
                `, [expected_end_time, doors_at])

            if (knownEvents !== undefined) {
                await addEventDb.exec('ROLLBACK')
                transactionStarted = false
                res.status(409).json({message: 'Another event is already scheduled during this time'})
                return
            }

        const newEvent = await addEventDb.run(`
            INSERT INTO events (
                ${keys}
            ) VALUES (${sqlParams})
            `, values)

        if (newEvent.lastID === undefined) {
            throw new Error('Failed to insert event')
        }

        await addEventDb.exec('COMMIT')
        transactionStarted = false

        res.status(201).json({message: 'The event was created successfully', eventId: newEvent.lastID})

    } catch(err) {
        if (transactionStarted) {

            try {
                await addEventDb.exec('ROLLBACK') 
                transactionStarted = false
            } catch(rollbackError) {
                console.error('failed to rollback', rollbackError)
            }
        }
        
        
        console.error(err)
        res.status(500).json({message: 'Internal server error'})
        return

    } finally {
        try {
            await addEventDb.close()
        } catch(closeError) {
            console.error('failed to close connection', closeError)
        }
    }
}


//-----------------Update Event---------------------------------
export async function updateEvent(req:Request, res:Response):Promise<void> {
    
}


//-----------------Patch Event---------------------------------
export async function deleteEvent(req:Request, res:Response):Promise<void> {
    
}