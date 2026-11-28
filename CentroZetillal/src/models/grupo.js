const mongoose = require('mongoose');

const grupoSchema = new mongoose.Schema({
  ID_GRUPO: { type: Number, unique: true, sparse: true },
  NOMBRE: { type: String, required: true, trim: true },
  CAPACIDAD: { type: Number, required: true, min: 1 },
  EDAD_MINIMA: { type: Number, required: true, min: 0 },
  EDAD_MAXIMA: { type: Number, required: true, min: 0 },
  FECHA_REGISTRO: { type: Date, default: Date.now }
}, { collection: 'Grupo' });

grupoSchema.pre('validate', function () {
  if (this.EDAD_MAXIMA < this.EDAD_MINIMA) {
    this.invalidate('EDAD_MAXIMA', 'La edad máxima debe ser mayor o igual a la edad mínima.');
  }
});

module.exports = mongoose.model('Grupo', grupoSchema);
