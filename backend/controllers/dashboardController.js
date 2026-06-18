const pool = require('../config/db');

// GET /api/dashboard/stats — Obtener estadísticas y KPIs para el dashboard
const getDashboardStats = async (req, res) => {
    try {
        // Ejecutar consultas en paralelo para optimizar rendimiento
        const [
            productosRes,
            clientesRes,
            ventasHoyRes,
            ventasMesRes,
            bajoStockRes,
            ventasMensualesRes,
            masVendidosRes,
            comprasRecientesRes
        ] = await Promise.all([
            // 1. Total de productos activos
            pool.query('SELECT COUNT(*)::INTEGER AS total FROM producto WHERE estado = TRUE'),
            
            // 2. Total de clientes activos
            pool.query('SELECT COUNT(*)::INTEGER AS total FROM cliente WHERE estado = TRUE'),
            
            // 3. Ventas del día de hoy
            pool.query(
                `SELECT COALESCE(SUM(total), 0.00)::DECIMAL AS total 
                 FROM venta 
                 WHERE DATE(fecha_hora) = CURRENT_DATE 
                   AND estado != 'Anulada'`
            ),
            
            // 4. Ventas del mes actual
            pool.query(
                `SELECT COALESCE(SUM(total), 0.00)::DECIMAL AS total 
                 FROM venta 
                 WHERE EXTRACT(MONTH FROM fecha_hora) = EXTRACT(MONTH FROM CURRENT_DATE) 
                   AND EXTRACT(YEAR FROM fecha_hora) = EXTRACT(YEAR FROM CURRENT_DATE) 
                   AND estado != 'Anulada'`
            ),
            
            // 5. Total de productos con bajo stock (<10) usando la vista vw_productos_bajo_stock
            pool.query('SELECT COUNT(*)::INTEGER AS total FROM vw_productos_bajo_stock'),
            
            // 6. Ventas mensuales agrupadas por mes del año actual (para gráficas)
            pool.query(
                `SELECT EXTRACT(MONTH FROM fecha_hora)::INTEGER AS mes, 
                        COALESCE(SUM(total), 0.00)::DECIMAL AS total
                 FROM venta
                 WHERE EXTRACT(YEAR FROM fecha_hora) = EXTRACT(YEAR FROM CURRENT_DATE) 
                   AND estado != 'Anulada'
                 GROUP BY EXTRACT(MONTH FROM fecha_hora)
                 ORDER BY mes`
            ),
            
            // 7. Top 5 productos más vendidos por cantidad
            pool.query(
                `SELECT p.nombre, SUM(dv.cantidad)::INTEGER AS total_vendido
                 FROM detalle_venta dv
                 INNER JOIN producto p ON dv.id_producto = p.id_producto
                 INNER JOIN venta v ON dv.id_venta = v.id_venta
                 WHERE v.estado != 'Anulada'
                 GROUP BY p.nombre
                 ORDER BY total_vendido DESC
                 LIMIT 5`
            ),
            
            // 8. Últimas 5 compras (abastecimientos) realizadas
            pool.query(
                `SELECT c.id_compra, c.fecha_orden, c.total_orden::DECIMAL, c.estado, 
                        p.nombre AS nombre_proveedor
                 FROM compra c
                 INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
                 ORDER BY c.fecha_orden DESC
                 LIMIT 5`
            )
        ]);

        return res.status(200).json({
            success: true,
            data: {
                kpis: {
                    total_productos: productosRes.rows[0].total,
                    total_clientes: clientesRes.rows[0].total,
                    ventas_hoy: ventasHoyRes.rows[0].total,
                    ventas_mes: ventasMesRes.rows[0].total,
                    bajo_stock_count: bajoStockRes.rows[0].total
                },
                ventas_mensuales: ventasMensualesRes.rows,
                productos_mas_vendidos: masVendidosRes.rows,
                compras_recientes: comprasRecientesRes.rows
            }
        });

    } catch (error) {
        console.error('Error en getDashboardStats:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener las estadísticas del dashboard.',
            error: error.message
        });
    }
};

module.exports = {
    getDashboardStats
};
