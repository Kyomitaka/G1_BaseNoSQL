
const mongoose = require('mongoose');

const ExpedientePersonal = require('../models/expedientePersonal');
const Persona = require('../models/persona');

class ExpedientePersonalService {

    // Validar identificador interno de MongoDB
    isValidId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    // Validar fechas
    validarFecha(valor, etiqueta, permitirVacio = true) {
        if (valor === undefined || valor === null || valor === '') {
            if (permitirVacio) return undefined;
            throw new Error(`${etiqueta} es obligatoria.`);
        }

        const fecha = new Date(valor);

        if (Number.isNaN(fecha.getTime())) {
            throw new Error(`${etiqueta} no es válida.`);
        }

        return fecha;
    }

    // Validar y preparar la información del expediente
    validarDatos(data, parcial = false) {
        const salida = {};

        if (!parcial || data.IDENTIFICACION !== undefined) {
            salida.IDENTIFICACION = String(data.IDENTIFICACION || '').trim();

            if (!salida.IDENTIFICACION) {
                throw new Error('La identificación es obligatoria.');
            }
        }

        if (!parcial || data.FECHA_REGISTRO !== undefined) {
            salida.FECHA_REGISTRO = this.validarFecha(
                data.FECHA_REGISTRO || new Date(),
                'La fecha de registro',
                false
            );
        }

        // Objetos
        const objetos = [
            'FORMACION_ACADEMICA',
            'INFORMACION_LABORAL'
        ];

        for (const campo of objetos) {
            if (data[campo] !== undefined) {
                if (
                    data[campo] === null ||
                    Array.isArray(data[campo]) ||
                    typeof data[campo] !== 'object'
                ) {
                    throw new Error(`${campo} debe ser un objeto.`);
                }

                salida[campo] = data[campo];
            }
        }

        // Listas
        const arreglos = [
            'CERTIFICACIONES_MEDICAS',
            'ANTECEDENTES',
            'REGISTROS_VACUNACION'
        ];

        for (const campo of arreglos) {
            if (data[campo] !== undefined) {
                if (!Array.isArray(data[campo])) {
                    throw new Error(`${campo} debe ser una lista.`);
                }

                salida[campo] = data[campo].map(item => {
                    if (
                        item === null ||
                        typeof item !== 'object' ||
                        Array.isArray(item)
                    ) {
                        throw new Error(`Los elementos de ${campo} deben ser objetos.`);
                    }

                    return { ...item };
                });
            }
        }

        return salida;
    }

    // Buscar persona en la colección Persona
    async validarPersona(identificacion) {
        const persona = await Persona.findOne({
            IDENTIFICACION: identificacion
        }).lean();

        if (!persona) {
            throw new Error(
                'No existe una persona registrada con esa identificación en Persona.'
            );
        }

        return persona;
    }

    // Agregar los datos personales a la respuesta sin guardarlos
    async agregarDatosPersona(expedientes) {
        const lista = Array.isArray(expedientes)
            ? expedientes
            : [expedientes];

        const identificaciones = [
            ...new Set(
                lista.map(e => e.IDENTIFICACION).filter(Boolean)
            )
        ];

        const personas = await Persona.find({
            IDENTIFICACION: { $in: identificaciones }
        }).lean();

        const personasPorIdentificacion = new Map(
            personas.map(persona => [
                String(persona.IDENTIFICACION),
                persona
            ])
        );

        return lista.map(expediente => ({
            ...expediente,
            PERSONA:
                personasPorIdentificacion.get(
                    String(expediente.IDENTIFICACION)
                ) || null
        }));
    }

    // Crear expediente
    async createExpediente(data) {
        const datos = this.validarDatos(data);

        await this.validarPersona(datos.IDENTIFICACION);

        const existente = await ExpedientePersonal.findOne({
            IDENTIFICACION: datos.IDENTIFICACION
        });

        if (existente) {
            throw new Error(
                'Ya existe un expediente para esta identificación.'
            );
        }

        const nuevoExpediente = new ExpedientePersonal(datos);

        const guardado = await nuevoExpediente.save();

        return (
            await this.agregarDatosPersona(guardado.toObject())
        )[0];
    }

    // Consultar todos los expedientes
    async getAllExpedientes() {
        const expedientes = await ExpedientePersonal
            .find()
            .sort({ _id: -1 })
            .lean();

        return await this.agregarDatosPersona(expedientes);
    }

    // Consultar personas que todavía no tienen expediente
    async getPersonasDisponibles() {
        const personas = await Persona.find({
            IDENTIFICACION: { $exists: true, $ne: '' }
        })
            .select(
                'IDENTIFICACION TIPO_IDENTIFICACION NOMBRE PRIMER_APELLIDO SEGUNDO_APELLIDO CORREO'
            )
            .sort({ NOMBRE: 1 })
            .lean();

        const expedientes = await ExpedientePersonal
            .find()
            .select('IDENTIFICACION')
            .lean();

        const identificacionesUsadas = new Set(
            expedientes.map(e => String(e.IDENTIFICACION))
        );

        return personas.map(persona => ({
            ...persona,
            TIENE_EXPEDIENTE: identificacionesUsadas.has(
                String(persona.IDENTIFICACION)
            )
        }));
    }

    // Consultar un expediente por su ID de MongoDB
    async getExpediente(id) {
        if (!this.isValidId(id)) return null;

        const expediente = await ExpedientePersonal
            .findById(id)
            .lean();

        if (!expediente) return null;

        return (
            await this.agregarDatosPersona(expediente)
        )[0];
    }

    // Actualizar expediente
    async updateExpediente(id, data) {
        if (!this.isValidId(id)) return null;

        const expediente = await ExpedientePersonal.findById(id);

        if (!expediente) return null;

        const cambios = this.validarDatos(data, true);

        const identificacion =
            cambios.IDENTIFICACION || expediente.IDENTIFICACION;

        await this.validarPersona(identificacion);

        const duplicado = await ExpedientePersonal.findOne({
            IDENTIFICACION: identificacion,
            _id: { $ne: id }
        });

        if (duplicado) {
            throw new Error(
                'Ya existe otro expediente para esta identificación.'
            );
        }

        Object.assign(expediente, cambios);

        await expediente.save();

        return await this.getExpediente(id);
    }

    // Eliminar expediente
    async deleteExpediente(id) {
        if (!this.isValidId(id)) return null;

        return await ExpedientePersonal.findByIdAndDelete(id);
    }
}

module.exports = new ExpedientePersonalService();
