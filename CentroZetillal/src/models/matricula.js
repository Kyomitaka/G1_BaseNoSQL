const mongoose = require('mongoose');

const matriculaSchema = new mongoose.Schema({
  ID_GRUPO: { type: Number, required: true },
  FECHA_MATRICULA: { type: Date, default: Date.now },
  CUPO_ASIGNADO: { type: Number, required: true, min: 1 },
  IDENTIFICACION: { type: String, trim: true, default: '' }
}, { collection: 'Matricula' });

module.exports = mongoose.model('Matricula', matriculaSchema);
