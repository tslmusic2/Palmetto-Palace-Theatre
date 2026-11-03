import express from 'express'
import { getAllEvents, getSingleEvent } from '../handlers/eventHandlers.ts'
import { requireAuth } from '../middleware/requireAuth.ts'


export const eventsRouter = express.Router()



eventsRouter.get('/', getAllEvents)  //all events
eventsRouter.get('/:id', getSingleEvent)  //1 event
//eventsRouter.post('/', requireAuth, ??)  //add new event  ADMIN ONLY
//eventsRouter.patch('/', requireAuth, ??)  //update event  ADMIN ONLY
//eventsRouter.delete('/', requireAuth, ??)  //delete event  ADMIN ONLY


//sort events by month.  GET events in _month_