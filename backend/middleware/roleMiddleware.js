import { ApiError } from '../utils/ApiError.js'

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required'))
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'))
  }
  next()
}

export const requireVerifiedProvider = (req, _res, next) => {
  if (
    req.user?.role === 'Provider' &&
    req.user.providerVerificationStatus &&
    req.user.providerVerificationStatus !== 'approved'
  ) {
    return next(new ApiError(403, 'Provider account approval is required'))
  }
  next()
}