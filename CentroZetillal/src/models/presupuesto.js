const mongoose = require('mongoose');

const presupuestoSchema = new mongoose.Schema({
  MONTO: { type: Number, required: true, min: 0 },
  TIPO_FONDO: { type: String, required: true, enum: ['Estatal', 'Donación', 'Fondos propios'] },
  DESCRIPCION: { type: String, required: true, trim: true },
  FECHA: { type: Date, required: true, default: Date.now },
  ID_ENTIDAD_ESTATAL: { type: mongoose.Schema.Types.ObjectId, ref: 'EntidadEstatal', default: null }
}, { collection: 'Presupuesto' });

module.exports = mongoose.model('Presupuesto', presupuestoSchema);
