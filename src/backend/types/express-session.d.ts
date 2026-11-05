import 'express-session'

declare module 'express-session' {
    interface SessionData {
        userId?: number
        role?: 'customer' | 'staff' | 'admin'
    }
}