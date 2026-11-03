
export type Event = {
    id: number
    show_name: string
    description: string | null
    start_time: string
    doors_at: string
    status: 'draft' | 'on_sale' | 'cancelled' | 'completed'
}


export type TicketTiers = {
        id: number
        tier_type: 'general_admission' | 'vip' | 'backstage_vip'
        price: number
        capacity: number
}

export type EventInfo = Event & {
    ticket_tiers: TicketTiers[]
}