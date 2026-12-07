
const mongoose = require('mongoose');

const matriculaSchema = new mongoose.Schema({
    ID_EXPEDIENTE_NINO: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ExpedienteNino',
        required: false
    },

    IDENTIFICACION: {
        type: String,
        trim: true,
        default: ''
    },

    ID_GRUPO: {
        type: Number,
        required: true
    },

    FECHA_MATRICULA: {
        type: Date,
        default: Date.now
    },

    CUPO_ASIGNADO: {
        type: Number,
        default: 1,
        min: 1,
        max: 1
    }
}, {
    collection: 'Matricula'
});

module.exports = mongoose.model('Matricula', matriculaSchema);

