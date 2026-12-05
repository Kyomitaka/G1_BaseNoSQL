
const mongoose = require('mongoose');

// Certificaciones médicas
const certificacionMedicaSchema = new mongoose.Schema({
    NOMBRE: {
        type: String,
        trim: true
    },
    FECHA_EMISION: Date,
    OBSERVACIONES: String
}, { _id: false });

// Antecedentes
const antecedenteSchema = new mongoose.Schema({
    TIPO: {
        type: String,
        trim: true
    },
    DESCRIPCION: String,
    FECHA: Date
}, { _id: false });

// Registros de vacunación
const vacunacionSchema = new mongoose.Schema({
    VACUNA: {
        type: String,
        trim: true
    },
    FECHA: Date,
    OBSERVACIONES: String
}, { _id: false });

// Expediente del personal
const expedientePersonalSchema = new mongoose.Schema({

    IDENTIFICACION: {
        type: String,
        required: true,
        trim: true
    },

    FECHA_REGISTRO: {
        type: Date,
        default: Date.now
    },

    FORMACION_ACADEMICA: {
        NIVEL_ACADEMICO: String,
        TITULO: String,
        INSTITUCION: String,
        ESPECIALIDAD: String
    },

    INFORMACION_LABORAL: {
        PUESTO: String,
        AREA: String,
        FECHA_INGRESO: Date,
        EXPERIENCIA: String
    },

    CERTIFICACIONES_MEDICAS: [certificacionMedicaSchema],

    ANTECEDENTES: [antecedenteSchema],

    REGISTROS_VACUNACION: [vacunacionSchema]

}, {
    collection: 'Expediente_Personal',
    strict: true
});

module.exports = mongoose.model(
    'ExpedientePersonal',
    expedientePersonalSchema
);
