export const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }) }
export const route = (fn) => async (req, res, next) => {
  try {
    const out = await fn(req, res, next)
    if (out !== undefined && !res.headersSent) res.json(out)
  } catch (e) { next(e) }
}
