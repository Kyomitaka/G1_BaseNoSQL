const service = require('../services/comunicacionService');

class ComunicacionController {
    async obtenerNinos(req, res) {
        try {
            res.json(await service.obtenerNinos());
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async listar(req, res) {
        try {
            res.json(await service.listar(req.query));
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async estadisticas(req, res) {
        try {
            res.json(await service.estadisticas());
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async obtener(req, res) {
        try {
            const comunicacion = await service.obtener(req.params.id);
            if (!comunicacion) {
                return res.status(404).json({ error: 'Comunicación no encontrada.' });
            }
            res.json(comunicacion);
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    async crear(req, res) {
        try {
            const comunicacion = await service.crear(req.body);
            res.status(201).json({
                mensaje: 'Comunicación registrada correctamente.',
                comunicacion
            });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    async actualizar(req, res) {
        try {
            const comunicacion = await service.actualizar(req.params.id, req.body);
            if (!comunicacion) {
                return res.status(404).json({ error: 'Comunicación no encontrada.' });
            }
            res.json({
                mensaje: 'Comunicación actualizada correctamente.',
                comunicacion
            });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    async eliminar(req, res) {
        try {
            const comunicacion = await service.eliminar(req.params.id);
            if (!comunicacion) {
                return res.status(404).json({ error: 'Comunicación no encontrada.' });
            }
            res.json({ mensaje: 'Comunicación eliminada correctamente.' });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }
}

module.exports = new ComunicacionController();
