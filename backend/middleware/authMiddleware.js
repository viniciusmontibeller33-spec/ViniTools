const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Acceso denegado. Token no proporcionado.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expirado. Por favor inicie sesión nuevamente.'
            });
        }
        return res.status(401).json({
            success: false,
            message: 'Token inválido.'
        });
    }
};

const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'No autenticado.'
            });
        }

        if (!roles.includes(req.user.nombre_rol)) {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado. No tiene los permisos necesarios.'
            });
        }

        next();
    };
};

module.exports = { authMiddleware, requireRole };
