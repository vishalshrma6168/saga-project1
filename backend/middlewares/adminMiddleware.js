const User = require('../models/User');

const adminMiddleware = async (req, res, next) => {
    try {
        const user = await User.findById(req.user).select('role');
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }
        req.admin = user;
        return next();
    } catch (err) {
        return res.status(500).json({ message: 'Could not verify admin access' });
    }
};

module.exports = adminMiddleware;
