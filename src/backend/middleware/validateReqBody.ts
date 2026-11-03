

export function validateReqBody(req:unknown):req is Record<string, unknown> {

    return (
        typeof req === 'object' &&
        !Array.isArray(req) &&
        req !== null
    )
}