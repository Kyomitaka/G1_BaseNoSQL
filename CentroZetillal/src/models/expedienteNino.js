
const mongoose = require('mongoose');

// Encargados legales del niño
const encargadoSchema = new mongoose.Schema({
    IDENTIFICACION: { type: String, trim: true },
    NOMBRE_COMPLETO: { type: String, trim: true },
    PARENTESCO: { type: String, trim: true },
    TELEFONO: { type: String, trim: true },
    CORREO: { type: String, trim: true },
    ES_ENCARGADO_PRINCIPAL: { type: Boolean, default: false }
}, { _id: true, strict: false });

// Personas autorizadas para retirar al niño
const personaAutorizadaSchema = new mongoose.Schema({
    IDENTIFICACION: { type: String, trim: true },
    NOMBRE_COMPLETO: { type: String, trim: true },
    PARENTESCO: { type: String, trim: true },
    TELEFONO: { type: String, trim: true }
}, { _id: true, strict: false });

// Historial de alergias
const alergiaSchema = new mongoose.Schema({
    ALERGIA: { type: String, trim: true },
    DESCRIPCION: String,
    GRAVEDAD: String,
    OBSERVACIONES: String
}, { _id: true, strict: false });

// Registro de vacunas
const vacunaSchema = new mongoose.Schema({
    NOMBRE: { type: String, trim: true },
    FECHA_APLICACION: Date,
    DOSIS: String,
    OBSERVACIONES: String
}, { _id: true, strict: false });

// Medicamentos del niño
const medicamentoSchema = new mongoose.Schema({
    NOMBRE: { type: String, trim: true },
    DOSIS: String,
    FRECUENCIA: String,
    OBSERVACIONES: String
}, { _id: true, strict: false });

// Expediente principal del niño
const expedienteNinoSchema = new mongoose.Schema({
    IDENTIFICACION: {
        type: String,
        required: true,
        trim: true,
        index: true
    },

    ID_AREA: {
        type: Number,
        default: null
    },

    FECHA_REGISTRO: {
        type: Date,
        default: Date.now
    },

    INFORMACION_ACADEMICA: {
        NIVEL: String,
        GRUPO: String,
        OBSERVACIONES: String
    },

    INFORMACION_CONTACTO: {
        TELEFONO_EMERGENCIA: String,
        DIRECCION: String,
        OBSERVACIONES: String
    },

    ENCARGADOS_LEGALES: [encargadoSchema],

    PERSONAS_AUTORIZADAS: [personaAutorizadaSchema],

    HISTORIAL_MEDICO: {
        TIPO_SANGRE: String,
        ALERGIAS: [alergiaSchema],
        VACUNAS: [vacunaSchema],
        MEDICAMENTOS: [medicamentoSchema],
        OBSERVACIONES: String
    }

}, {
    collection: 'Expediente_Nino',
    strict: true
});

module.exports = mongoose.model('ExpedienteNino', expedienteNinoSchema);
