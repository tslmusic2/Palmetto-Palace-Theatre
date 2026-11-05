import express from 'express'
import session from 'express-session'
import cors from 'cors'
import { authRouter } from './routers/authRoutes.ts'
import { eventsRouter } from './routers/eventsRoutes.ts'
import { ordersRouter } from './routers/ordersRoutes.ts'
import { ticketsRouter } from './routers/ticketsRoutes.ts'


const app = express()
const PORT = 8000

app.use(cors())
app.use(express.json())

const sessionSecret = process.env.SESSION_SECRET	
if (!sessionSecret) {	
    throw new Error('SESSION_SECRET is not configured')	
}	
app.use(session({	
    secret: sessionSecret,	
    resave: false,	
    saveUninitialized: false,	
    cookie: {	
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 2
    }	
}))	


app.use('/api/auth', authRouter)
app.use('/api/events', eventsRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/tickets', ticketsRouter)


app.listen(PORT, () => console.log(`Connected on port: ${PORT}`))