import express from 'express'
import { getAllEvents, getSingleEvent, addEvent, updateEvent, deleteEvent } from '../handlers/eventHandlers.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'


export const eventsRouter = express.Router()



eventsRouter.get('/', getAllEvents)  //all events
eventsRouter.get('/:id', getSingleEvent)  //1 event
eventsRouter.post('/', requireAuth, requireRole('admin'),  addEvent)  //add new event  ADMIN ONLY
eventsRouter.patch('/:id', requireAuth, requireRole('admin'), updateEvent)  //update event  ADMIN ONLY
//eventsRouter.delete('/', requireAuth, requireRole('admin'), deleteEvent)  //delete event  ADMIN ONLY


//sort events by month.  GET events in _month_