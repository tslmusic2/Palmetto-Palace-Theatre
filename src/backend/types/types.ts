
export type Event = {
    id: number
    show_name: string
    description: string | null
    start_time: string
    doors_at: string
    expected_end_time: string
    status: 'draft' | 'on_sale' | 'cancelled' | 'completed'
}

export type NewEvent = {
    show_name: string
    description?: string | null
    start_time: string
    doors_at: string
    expected_end_time: string
    status?: 'draft' | 'on_sale' | 'cancelled' | 'completed'
    capacity?: number
    vip_section_capacity?: number
    
}

export type CompleteEvent = {
    id: number
    show_name: string
    description: string | null
    start_time: string
    doors_at: string
    expected_end_time: string
    status: 'draft' | 'on_sale' | 'cancelled' | 'completed'
    capacity: number
    vip_section_capacity: number
    
}

//'show_name', 'description', 'start_time', 'doors_at', 'capacity', 'vip_section_capacity', 'status'

export type TicketTiers = {
        id: number
        tier_type: 'general_admission' | 'vip' | 'backstage_vip'
        price: number
        capacity: number
}

export type EventInfo = Event & {
    ticket_tiers: TicketTiers[]
}


export type UserInfo = {
    id: number
    email: string
    password_hash: string
    role: 'admin' | 'staff' | 'customer'
}

export type UserRole = 'admin' | 'staff' | 'customer'

export type ValidateEmailPwResult = 
    {valid: true, email:string, password: string} |
    {valid: false, message: string}

export type EventValidationResult = 
    {valid: true, data: Record<string, unknown>} |
    {valid: false, message: string}