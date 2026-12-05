
const expedientePersonalService = require('../services/expedientePersonalService');

class ExpedientePersonalController {

    // Registrar un expediente
    async create(req, res) {
        try {
            const expediente =
                await expedientePersonalService.createExpediente(req.body);

            res.status(201).json({
                mensaje: 'Expediente registrado correctamente.',
                expediente
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    }

    // Consultar personas disponibles
    async getPersonas(req, res) {
        try {
            const personas =
                await expedientePersonalService.getPersonasDisponibles();

            res.status(200).json(personas);

        } catch (error) {
            res.status(500).json({
                error: error.message
            });
        }
    }

    // Consultar todos los expedientes
    async getAll(req, res) {
        try {
            const expedientes =
                await expedientePersonalService.getAllExpedientes();

            res.status(200).json(expedientes);

        } catch (error) {
            res.status(500).json({
                error: error.message
            });
        }
    }

    // Consultar un expediente
    async getOne(req, res) {
        try {
            const expediente =
                await expedientePersonalService.getExpediente(req.params.id);

            if (!expediente) {
                return res.status(404).json({
                    error: 'Expediente no encontrado.'
                });
            }

            res.status(200).json(expediente);

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    }

    // Actualizar un expediente
    async update(req, res) {
        try {
            const expediente =
                await expedientePersonalService.updateExpediente(
                    req.params.id,
                    req.body
                );

            if (!expediente) {
                return res.status(404).json({
                    error: 'Expediente no encontrado.'
                });
            }

            res.status(200).json({
                mensaje: 'Expediente actualizado correctamente.',
                expediente
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    }

    // Eliminar un expediente
    async delete(req, res) {
        try {
            const expediente =
                await expedientePersonalService.deleteExpediente(req.params.id);

            if (!expediente) {
                return res.status(404).json({
                    error: 'Expediente no encontrado.'
                });
            }

            res.status(200).json({
                mensaje: 'Expediente eliminado correctamente.'
            });

        } catch (error) {
            res.status(400).json({
                error: error.message
            });
        }
    }
}

module.exports = new ExpedientePersonalController();
