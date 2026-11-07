import type { Request, Response } from 'express'
import { db } from '../data/database.ts'
import { openDatabase } from '../data/database.ts'
import type { Event, EventInfo, TicketTiers, CompleteEvent } from '../types/types.ts'
import { validateReqBody } from '../middleware/validateReqBody.ts'
import { validateEventFields } from '../middleware/validateEventFields.ts'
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
    const allowedFields = [
        'show_name', 
        'description', 
        'start_time', 
        'doors_at', 
        'expected_end_time', 
        'capacity', 
        'vip_section_capacity', 
        'status' 
    ]
           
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

//===================================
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
    
//===========THIS STAYS HERE========================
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

    //-----------THIS STAYS HERE---------------------
    const finalCapacity = capacity === undefined ? 2000 : capacity
    const finalVipCapacity = vip_section_capacity === undefined ? 200 : vip_section_capacity

    if (finalVipCapacity !== null && finalCapacity !== null && (finalVipCapacity > finalCapacity)) {
        res.status(400).json({message: 'vip_section_capacity must be less than or equal to the capacity'})
        return
    }
    //----------------------------------------------------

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
 //================================  
    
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
    
    const eventId = Number(req.params.id)
    const body:unknown = req.body


    //validations   eventId
    if (!Number.isSafeInteger(eventId) || eventId < 1) {
        res.status(400).json({message: 'eventId must be an integer greater than 0'})
        return
    }

    


    const validationResult = validateEventFields(body)
    if (validationResult.valid === false) {
        res.status(400).json({message: validationResult.message})
        return
    }
    const validatedBody = validationResult.data

    const bodyKeys = Object.keys(validatedBody)
    const allowedFields = [
        'show_name', 
        'description', 
        'start_time', 
        'doors_at', 
        'expected_end_time', 
        'capacity', 
        'vip_section_capacity', 
        'status' 
    ]

    //check req only includes valid allowed fields
    for (const field of bodyKeys) {
        if (!allowedFields.includes(field)) {
            res.status(400).json({message: `${field} is not an allowed field`})
            return
        }
    }

    //checks that req has at least 1 valid field 
    if (bodyKeys.length === 0) {
        res.status(400).json({message: 'at least 1 allowed field must be supplied'})
        return
    }


    const queryFields = bodyKeys.map(field => `${field} = ?`)
    const values = Object.values(validatedBody)

    const connection = await openDatabase()
    let transactionStarted = false

    try {

        await connection.exec('BEGIN IMMEDIATE')
        transactionStarted = true

        const event = await connection.get<CompleteEvent>(
            `SELECT * FROM events
            WHERE id = ?
            `, [eventId])

        if (event === undefined) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(404).json({message: 'event not found'})
            return
        }
         
        if (event.status === 'completed' || event.status === 'cancelled') {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'A completed or cancelled event cannot be modified'})
            return
        }



        const newEvent = {...event, ...validatedBody}
        
        if (event.status === 'draft') {
            if (newEvent.status === 'completed') {
                await connection.exec('ROLLBACK')
                transactionStarted = false
                res.status(409).json({message: 'A draft event cannot be marked as completed'})
                return
            }
        }

        if (event.status === 'on_sale') {
            if (newEvent.status === 'draft') {
                await connection.exec('ROLLBACK')
                transactionStarted = false
                res.status(409).json({message: 'An on_sale event cannot return to draft'})
                return
            }
        }

        if (
            newEvent.doors_at >= newEvent.start_time || 
            newEvent.start_time >= newEvent.expected_end_time
        ) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'doors_at must be prior to start_time and start_time must be prior to expected_end_time'})
            return
        }

        if (newEvent.vip_section_capacity > newEvent.capacity) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'vip_section_capacity cannot exceed capacity'})
            return
        }

    
        const conflictingEvent = await connection.get<{id:number}>(`
            SELECT id FROM events
            WHERE id != ?
            AND status != 'cancelled'
            AND doors_at < ?
            AND expected_end_time > ?
            LIMIT 1;
            `, [eventId, newEvent.expected_end_time, newEvent.doors_at])

        if (conflictingEvent !== undefined) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'An event is already scheduled for that time'})
            return
        }
//======================WORKING ON THIS SECTION==================================================
    //I need totelTicketsSold  && vipTicketsSold
        const ticketsSold = await connection.get<{
            totalTicketsSold:number, vipTicketsSold:number}>(`
            SELECT COALESCE(SUM(OI.quantity), 0) AS totalTicketsSold,

                COALESCE(SUM(
                    CASE
                        WHEN TT.tier_type IN ('vip', 'backstage_vip')
                        THEN OI.quantity
                        ELSE 0
                    END
                ), 0) AS vipTicketsSold

            FROM order_items OI
            JOIN ticket_tiers TT ON OI.ticket_tier_id = TT.id
            WHERE TT.event_id = ?;
            `, [eventId])

        if (ticketsSold === undefined) {
            throw new Error('Failed to retrieve ticket sales')
        }


        if (ticketsSold.totalTicketsSold > newEvent.capacity) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'Tickets already sold exceeds new capacity'})
            return
        }

        if (ticketsSold.vipTicketsSold > newEvent.vip_section_capacity) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'Tickets already sold exceeds new vip_section_capacity'})
            return
        }

        const tierCapacities = await connection.get<{
            totalAllocated: number
            vipAllocated: number
            tierCount: number
        }>(`
            SELECT COALESCE(SUM(capacity), 0) AS totalAllocated,
                COALESCE(SUM(
                    CASE
                        WHEN tier_type IN ('vip', 'backstage_vip')
                        THEN capacity
                        ELSE 0
                    END
                ), 0) AS vipAllocated,
                COUNT(*) AS tierCount
            FROM ticket_tiers
            WHERE event_id = ?
        `, [eventId])

        if (tierCapacities === undefined) {
            throw new Error('Failed to retrieve ticket tier capacities')
        }

        if (tierCapacities.totalAllocated > newEvent.capacity) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'Tickets allocation is more than the event capacity'})
            return
        }

        if (tierCapacities.vipAllocated > newEvent.vip_section_capacity) {
            await connection.exec('ROLLBACK')
            transactionStarted = false
            res.status(409).json({message: 'vip ticket allocation is more than the capacity '})
            return
        }


        //==============-----================---------=============------------===========-------=========

        const updatedEvent = await connection.run(`
            UPDATE events
            SET ${queryFields.join(', ')}
            WHERE id = ?
            `, [...values,  eventId])

        if (updatedEvent.changes !== 1) {
            throw new Error('Failed to update event')
        }

            await connection.exec('COMMIT')
            transactionStarted = false
            res.json({message: 'Update was successful'})  


    } catch(err) {
       console.error('Error updating event:',err)
       
        if (transactionStarted) {
            try {
                await connection.exec('ROLLBACK')
                transactionStarted = false
            } catch(rollbackErr) {
                console.error('Rollback failed:', rollbackErr)
            }

        }

        res.status(500).json({message: 'Internal Server Error'})

    } finally {
        try {
            await connection.close()
        } catch(closeError) {
            console.error('failed to close connection', closeError)
        }
    }

}


//-----------------Patch Event---------------------------------
export async function deleteEvent(req:Request, res:Response):Promise<void> {
    
}