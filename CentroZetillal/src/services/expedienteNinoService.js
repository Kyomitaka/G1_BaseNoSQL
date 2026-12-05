
const ExpedienteNino = require('../models/expedienteNino');
const Persona = require('../models/persona');

// Obtener todos los expedientes
const obtenerExpedientes = async () => {
    const expedientes = await ExpedienteNino.find().lean();

    const expedientesCompletos = await Promise.all(
        expedientes.map(async (expediente) => {
            const persona = await Persona.findOne({
                IDENTIFICACION: expediente.IDENTIFICACION
            }).lean();

            return {
                ...expediente,
                PERSONA: persona || null
            };
        })
    );

    return expedientesCompletos;
};

// Obtener un expediente por su ID
const obtenerExpedientePorId = async (id) => {
    const expediente = await ExpedienteNino.findById(id).lean();

    if (!expediente) {
        throw new Error('Expediente no encontrado');
    }

    const persona = await Persona.findOne({
        IDENTIFICACION: expediente.IDENTIFICACION
    }).lean();

    return {
        ...expediente,
        PERSONA: persona || null
    };
};

// Obtener niños disponibles para crear expedientes
const obtenerNinosDisponibles = async () => {
    const personas = await Persona.find({
        TIPO_IDENTIFICACION: 'Menor de edad'
    }).lean();

    const expedientes = await ExpedienteNino.find(
        {},
        { IDENTIFICACION: 1 }
    ).lean();

    const identificacionesRegistradas = expedientes.map(
        expediente => expediente.IDENTIFICACION
    );

    return personas.map(persona => ({
        ...persona,
        TIENE_EXPEDIENTE: identificacionesRegistradas.includes(
            persona.IDENTIFICACION
        )
    }));
};

// Crear un expediente
const crearExpediente = async (datos) => {
    if (!datos.IDENTIFICACION) {
        throw new Error('Debe seleccionar un niño');
    }

    const persona = await Persona.findOne({
        IDENTIFICACION: datos.IDENTIFICACION,
        TIPO_IDENTIFICACION: 'Menor de edad'
    });

    if (!persona) {
        throw new Error('El niño seleccionado no existe');
    }

    const existente = await ExpedienteNino.findOne({
        IDENTIFICACION: datos.IDENTIFICACION
    });

    if (existente) {
        throw new Error('El niño ya tiene un expediente registrado');
    }

    const nuevoExpediente = new ExpedienteNino(datos);

    return await nuevoExpediente.save();
};

// Actualizar un expediente
const actualizarExpediente = async (id, datos) => {
    if (datos.IDENTIFICACION) {
        throw new Error('No se puede cambiar el niño de un expediente existente');
    }

    const expediente = await ExpedienteNino.findByIdAndUpdate(
        id,
        { $set: datos },
        {
            new: true,
            runValidators: true
        }
    );

    if (!expediente) {
        throw new Error('Expediente no encontrado');
    }

    return expediente;
};

// Eliminar un expediente
const eliminarExpediente = async (id) => {
    const expediente = await ExpedienteNino.findByIdAndDelete(id);

    if (!expediente) {
        throw new Error('Expediente no encontrado');
    }

    return expediente;
};

module.exports = {
    obtenerExpedientes,
    obtenerExpedientePorId,
    obtenerNinosDisponibles,
    crearExpediente,
    actualizarExpediente,
    eliminarExpediente
};
