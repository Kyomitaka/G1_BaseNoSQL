const mongoose = require('mongoose');
const Comunicacion = require('../models/comunicacion');
const Persona = require('../models/persona');

class ComunicacionService {
    validarId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    prepararDatos(data, parcial = false) {
        const salida = {};
        const camposTexto = [
            'IDENTIFICACION_NINO', 'NOMBRE_NINO', 'TIPO', 'ASUNTO',
            'MENSAJE', 'DESTINATARIO', 'NOMBRE_DESTINATARIO', 'MEDIO',
            'FUNCIONARIO_RESPONSABLE', 'ESTADO', 'OBSERVACIONES'
        ];

        for (const campo of camposTexto) {
            if (!parcial || data[campo] !== undefined) {
                salida[campo] = String(data[campo] ?? '').trim();
            }
        }

        if (!parcial || data.FECHA_COMUNICACION !== undefined) {
            const fecha = data.FECHA_COMUNICACION
                ? new Date(data.FECHA_COMUNICACION)
                : new Date();

            if (Number.isNaN(fecha.getTime())) {
                throw new Error('La fecha de comunicación no es válida.');
            }
            salida.FECHA_COMUNICACION = fecha;
        }

        if (!salida.IDENTIFICACION_NINO && !parcial) {
            throw new Error('Debe seleccionar un niño.');
        }
        if (!salida.ASUNTO && !parcial) {
            throw new Error('El asunto es obligatorio.');
        }
        if (!salida.MENSAJE && !parcial) {
            throw new Error('El mensaje es obligatorio.');
        }

        return salida;
    }

    async validarNino(identificacion) {
        const persona = await Persona.findOne({
            IDENTIFICACION: identificacion,
            TIPO_IDENTIFICACION: 'Menor de edad'
        }).lean();

        if (!persona) {
            throw new Error('No se encontró al niño seleccionado en la colección Persona.');
        }

        return persona;
    }

    nombreCompleto(persona) {
        return [
            persona.NOMBRE,
            persona.PRIMER_APELLIDO,
            persona.SEGUNDO_APELLIDO
        ].filter(Boolean).join(' ');
    }

    async obtenerNinos() {
        const personas = await Persona.find({
            IDENTIFICACION: { $exists: true, $ne: '' },
            TIPO_IDENTIFICACION: 'Menor de edad'
        })
        .select('IDENTIFICACION NOMBRE PRIMER_APELLIDO SEGUNDO_APELLIDO')
        .sort({ NOMBRE: 1 })
        .lean();

        return personas.map(p => ({
            IDENTIFICACION: p.IDENTIFICACION,
            NOMBRE_COMPLETO: this.nombreCompleto(p)
        }));
    }

    async crear(data) {
        const datos = this.prepararDatos(data);
        const nino = await this.validarNino(datos.IDENTIFICACION_NINO);
        datos.NOMBRE_NINO = this.nombreCompleto(nino);

        const nuevo = await Comunicacion.create(datos);
        return nuevo;
    }

    async listar(filtros = {}) {
        const query = {};
        if (filtros.estado) query.ESTADO = filtros.estado;
        if (filtros.nino) query.IDENTIFICACION_NINO = filtros.nino;

        if (filtros.buscar) {
            const regex = new RegExp(filtros.buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            query.$or = [
                { NOMBRE_NINO: regex },
                { IDENTIFICACION_NINO: regex },
                { ASUNTO: regex },
                { MENSAJE: regex },
                { NOMBRE_DESTINATARIO: regex }
            ];
        }

        return Comunicacion.find(query).sort({ FECHA_COMUNICACION: -1, _id: -1 }).lean();
    }

    async obtener(id) {
        if (!this.validarId(id)) return null;
        return Comunicacion.findById(id).lean();
    }

    async actualizar(id, data) {
        if (!this.validarId(id)) return null;
        const actual = await Comunicacion.findById(id);
        if (!actual) return null;

        const datos = this.prepararDatos(data, true);
        if (datos.IDENTIFICACION_NINO) {
            const nino = await this.validarNino(datos.IDENTIFICACION_NINO);
            datos.NOMBRE_NINO = this.nombreCompleto(nino);
        }

        Object.assign(actual, datos);
        await actual.save();
        return actual.toObject();
    }

    async eliminar(id) {
        if (!this.validarId(id)) return null;
        return Comunicacion.findByIdAndDelete(id).lean();
    }

    async estadisticas() {
        const [total, pendientes, enviadas, leidas] = await Promise.all([
            Comunicacion.countDocuments(),
            Comunicacion.countDocuments({ ESTADO: 'Pendiente' }),
            Comunicacion.countDocuments({ ESTADO: 'Enviada' }),
            Comunicacion.countDocuments({ ESTADO: 'Leída' })
        ]);
        return { total, pendientes, enviadas, leidas };
    }
}

module.exports = new ComunicacionService();
