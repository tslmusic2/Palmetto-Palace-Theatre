import express from 'express'
import { registerUser, loginUser, logoutUser } from '../handlers/authHandlers.ts'

export const authRouter = express.Router()

authRouter.post('/register', registerUser) 
authRouter.post('/login', loginUser)    
authRouter.post('/logout', logoutUser)   