const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const generateToken = require('../utils/generateToken');

// POST /api/auth/login
const login = async (req, res) => {
    const { username, password } = req.body;

    // Validar campos requeridos
    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'El nombre de usuario y la contraseña son requeridos.'
        });
    }

    try {
        // Buscar usuario activo junto con el nombre de su rol
        const result = await pool.query(
            `SELECT u.id_usuario, u.nombre, u.username, u.password, u.estado,
                    u.id_rol, r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.username = $1`,
            [username]
        );

        if (result.rowCount === 0) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas.'
            });
        }

        const user = result.rows[0];

        // Verificar si la cuenta está activa
        if (!user.estado) {
            return res.status(403).json({
                success: false,
                message: 'La cuenta está desactivada. Contacte al administrador.'
            });
        }

        // Comparar contraseña
        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas.'
            });
        }

        // Obtener permisos del rol
        const permisosResult = await pool.query(
            `SELECT p.nombre
             FROM permisos p
             INNER JOIN rol_permisos rp ON p.id_permiso = rp.id_permiso
             WHERE rp.id_rol = $1 AND p.estado = TRUE`,
            [user.id_rol]
        );

        const permisos = permisosResult.rows.map(p => p.nombre);

        // Generar JWT
        const token = generateToken({
            id_usuario: user.id_usuario,
            username: user.username,
            id_rol: user.id_rol,
            nombre_rol: user.nombre_rol
        });

        return res.status(200).json({
            success: true,
            message: 'Inicio de sesión exitoso.',
            token,
            user: {
                id_usuario: user.id_usuario,
                nombre: user.nombre,
                username: user.username,
                id_rol: user.id_rol,
                nombre_rol: user.nombre_rol,
                permisos
            }
        });

    } catch (error) {
        console.error('Error en login:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor.',
            error: error.message
        });
    }
};

// GET /api/auth/profile  (ruta protegida)
const getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.id_usuario, u.nombre, u.username, u.estado,
                    u.id_rol, r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = $1`,
            [req.user.id_usuario]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado.'
            });
        }

        const user = result.rows[0];

        return res.status(200).json({
            success: true,
            user: {
                id_usuario: user.id_usuario,
                nombre: user.nombre,
                username: user.username,
                id_rol: user.id_rol,
                nombre_rol: user.nombre_rol
            }
        });

    } catch (error) {
        console.error('Error en getProfile:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor.',
            error: error.message
        });
    }
};

// POST /api/auth/change-password  (ruta protegida)
const changePassword = async (req, res) => {
    const { password_actual, password_nuevo } = req.body;

    if (!password_actual || !password_nuevo) {
        return res.status(400).json({
            success: false,
            message: 'La contraseña actual y la nueva contraseña son requeridas.'
        });
    }

    if (password_nuevo.length < 6) {
        return res.status(400).json({
            success: false,
            message: 'La nueva contraseña debe tener al menos 6 caracteres.'
        });
    }

    try {
        const result = await pool.query(
            'SELECT password FROM usuario WHERE id_usuario = $1',
            [req.user.id_usuario]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado.'
            });
        }

        const passwordMatch = await bcrypt.compare(password_actual, result.rows[0].password);

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'La contraseña actual es incorrecta.'
            });
        }

        const hashedPassword = await bcrypt.hash(password_nuevo, 10);

        await pool.query(
            'UPDATE usuario SET password = $1 WHERE id_usuario = $2',
            [hashedPassword, req.user.id_usuario]
        );

        return res.status(200).json({
            success: true,
            message: 'Contraseña actualizada correctamente.'
        });

    } catch (error) {
        console.error('Error en changePassword:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor.',
            error: error.message
        });
    }
};

module.exports = { login, getProfile, changePassword };
