import express from 'express'
import cors from 'cors'
import { authRouter } from './routers/authRoutes.ts'
import { eventRouter } from './routers/eventRoutes.ts'
import { orderRouter } from './routers/orderRoutes.ts'
import { ticketRouter } from './routers/ticketRoutes.ts'


const app = express()
const PORT = 8000

app.use(cors())
app.use(express.json())


app.use('/api/auth', authRouter)
app.use('/api/event', eventRouter)
app.use('/api/order', orderRouter)
app.use('/api/ticket', ticketRouter)


app.listen(PORT, () => console.log(`Connected on port: ${PORT}`))