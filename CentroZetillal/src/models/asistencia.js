const mongoose = require('mongoose');

const asistenciaSchema = new mongoose.Schema({
    IDENTIFICACION: String,
    FECHA: Date,
    HORA_ENTRADA: String,
    ESTADO: {type: String, enum: ['Presente', 'Ausente'], required: true}
}, {collection: 'Asistencia'});

module.exports = mongoose.model('Asistencia', asistenciaSchema);