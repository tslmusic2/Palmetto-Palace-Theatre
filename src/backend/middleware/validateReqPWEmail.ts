import bcrypt from 'bcryptjs'
import validator from 'validator'
import type { Request, Response } from 'express'
import { validateReqBody } from '../middleware/validateReqBody.ts'
import type { ValidationResult } from '../types/types.ts'


export function validateReqPwEmail(data:unknown):ValidationResult {



    if (!validateReqBody(data)) {
        return {valid: false, message: 'request must be a valid JSON object'}
        
    }

    const {email, password} = data

    //test for allowed fields
    const requiredFields = ['email', 'password']
    for (const field of Object.keys(data)) {
        if (!requiredFields.includes(field)) {
            return {valid: false, message: `${field} is not an allowed field`}
            
        }
    }
    //test for required fields
    for (const field of requiredFields) {
        if (!Object.keys(data).includes(field)) {
            return {valid: false, message: `${field} is a required field`}
            
        }
    }


    if (typeof email !== 'string' || typeof password !== 'string') {
        return {valid: false, message: 'email and password must be strings'}
        
    }

    const normalizedEmail = email.trim().toLowerCase()

    //validate email 
    if (!validator.isEmail(normalizedEmail)) {
        return {valid: false, message: 'email must be a valid email address'}
        
    }
    
    //password, 
    if (
        bcrypt.truncates(password) || 
        password.length > 70 ||
        password.length < 8
    ) {
        return {valid: false, message: 'Password must be 8-70 characters and no more than 72 UTF-8 bytes'}
    }

    return {valid: true, email: normalizedEmail, password: password}

}