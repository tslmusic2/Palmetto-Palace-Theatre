import type { EventValidationResult } from '../types/types.ts'
import { validateReqBody } from './validateReqBody.ts'
import validator from 'validator'

export function validateEventFields(data:unknown):EventValidationResult {

    if (!validateReqBody(data)) {
        return {valid: false, message: 'Request must be a valid JSON object'}
        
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
    } = data



    //'show_name', 
    if (show_name !== undefined) {
        if (typeof show_name !== 'string' || show_name.trim().length === 0) {
            return {valid: false, message: 'show_name must be a non empty string'}
        }
    }
        // 'start_time',
    if (start_time !== undefined) {
        if (typeof start_time !== 'string' || !validator.isISO8601(start_time, { strict: true })  ) {
            return {valid: false, message: 'start_time must be a valid ISO 8601 timestamp'}
        }
    }
        // 'doors_at'
    if (doors_at !== undefined) {
        if (typeof doors_at !== 'string' || !validator.isISO8601(doors_at, { strict: true })) {
            return {valid: false, message: 'doors_at must be a valid ISO 8601 timestamp'}
        }
    }

        // 'expected_end_time'
    if (expected_end_time !== undefined) {
        if (typeof expected_end_time !== 'string' || !validator.isISO8601(expected_end_time, { strict: true })) {
            return {valid: false, message: 'expected_end_time must be a valid ISO 8601 timestamp'}
        }
    }
        
    //--------------------------------------------------
    
    // 'description', 
    if (description !== undefined && description !== null) {
        if (typeof description !== 'string' || description.trim().length === 0) {
            return {valid: false, message: 'description must be a non empty string or null'} 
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
            return {valid: false, message: 'capacity must be an integer between 1 and 2000'}
        }
    }

    // 'vip_section_capacity', 
    if (vip_section_capacity !== undefined) {
        if (
            typeof vip_section_capacity !== 'number' ||
            !Number.isSafeInteger(vip_section_capacity) ||
            vip_section_capacity < 1 ||
            vip_section_capacity > 200
        ) {
            return{valid: false, message: 'vip_section_capacity must be an integer between 1 and 200'}
        }
    }


    // 'status'
    if (status !== undefined) {
        if (
            status !== 'draft' && 
            status !== 'on_sale' && 
            status !== 'cancelled' && 
            status !== 'completed'
        ) {
            return {valid: false, message: 'status must be on_sale, cancelled, or completed'}
        }
    }


    return {valid: true, data: data}
}