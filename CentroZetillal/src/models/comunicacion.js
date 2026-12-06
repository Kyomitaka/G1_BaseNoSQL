const mongoose = require('mongoose');

const comunicacionSchema = new mongoose.Schema({
    IDENTIFICACION_NINO: { type: String, required: true, trim: true, index: true },
    NOMBRE_NINO: { type: String, trim: true, default: '' },
    TIPO: {
        type: String,
        required: true,
        enum: ['Aviso', 'Circular', 'Reunión', 'Actividad', 'Incidente', 'Otro']
    },
    ASUNTO: { type: String, required: true, trim: true, maxlength: 150 },
    MENSAJE: { type: String, required: true, trim: true, maxlength: 3000 },
    DESTINATARIO: {
        type: String,
        required: true,
        enum: ['Encargado principal', 'Todos los encargados', 'Personalizado']
    },
    NOMBRE_DESTINATARIO: { type: String, trim: true, default: '' },
    MEDIO: {
        type: String,
        required: true,
        enum: ['Presencial', 'Teléfono', 'Correo electrónico', 'WhatsApp']
    },
    FECHA_COMUNICACION: { type: Date, required: true, default: Date.now },
    ESTADO: {
        type: String,
        enum: ['Pendiente', 'Enviada', 'Leída'],
        default: 'Pendiente'
    },
    FUNCIONARIO_RESPONSABLE: { type: String, trim: true, default: '' },
    OBSERVACIONES: { type: String, trim: true, default: '', maxlength: 1000 }
}, {
    collection: 'Comunicacion_Con_Padres',
    timestamps: true
});

comunicacionSchema.index({ FECHA_COMUNICACION: -1 });
comunicacionSchema.index({ ESTADO: 1 });

module.exports = mongoose.model('Comunicacion', comunicacionSchema);
