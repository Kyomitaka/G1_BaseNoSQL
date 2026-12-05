
const expedienteNinoService = require('../services/expedienteNinoService');

// Listar todos los expedientes
const obtenerExpedientes = async (req, res) => {
    try {
        const expedientes = await expedienteNinoService.obtenerExpedientes();

        res.status(200).json({
            success: true,
            data: expedientes
        });
    } catch (error) {
        console.error('Error al obtener expedientes:', error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Obtener un expediente por ID
const obtenerExpedientePorId = async (req, res) => {
    try {
        const expediente = await expedienteNinoService.obtenerExpedientePorId(
            req.params.id
        );

        res.status(200).json({
            success: true,
            data: expediente
        });
    } catch (error) {
        console.error('Error al obtener expediente:', error);

        res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

// Obtener niños disponibles
const obtenerNinosDisponibles = async (req, res) => {
    try {
        const ninos = await expedienteNinoService.obtenerNinosDisponibles();

        res.status(200).json({
            success: true,
            data: ninos
        });
    } catch (error) {
        console.error('Error al obtener niños:', error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Crear expediente
const crearExpediente = async (req, res) => {
    try {
        const expediente = await expedienteNinoService.crearExpediente(
            req.body
        );

        res.status(201).json({
            success: true,
            message: 'Expediente creado correctamente',
            data: expediente
        });
    } catch (error) {
        console.error('Error al crear expediente:', error);

        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Actualizar expediente
const actualizarExpediente = async (req, res) => {
    try {
        const expediente = await expedienteNinoService.actualizarExpediente(
            req.params.id,
            req.body
        );

        res.status(200).json({
            success: true,
            message: 'Expediente actualizado correctamente',
            data: expediente
        });
    } catch (error) {
        console.error('Error al actualizar expediente:', error);

        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Eliminar expediente
const eliminarExpediente = async (req, res) => {
    try {
        await expedienteNinoService.eliminarExpediente(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Expediente eliminado correctamente'
        });
    } catch (error) {
        console.error('Error al eliminar expediente:', error);

        res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    obtenerExpedientes,
    obtenerExpedientePorId,
    obtenerNinosDisponibles,
    crearExpediente,
    actualizarExpediente,
    eliminarExpediente
};
