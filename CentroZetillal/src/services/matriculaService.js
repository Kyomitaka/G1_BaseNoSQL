
// src/services/matriculaService.js

const mongoose = require('mongoose');

const Matricula = require('../models/matricula');
const Grupo = require('../models/grupo');
const ExpedienteNino = require('../models/expedienteNino');
const Persona = require('../models/persona');

class MatriculaService {

    isValidId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    async buscarGrupo(idGrupo) {
        const grupoService = require('./gruposService');
        await grupoService.asignarIdsGrupos();

        return Grupo.findOne({
            ID_GRUPO: Number(idGrupo)
        });
    }

    async getCuposOcupados(idGrupo, excluirMatricula = null) {
        const filtro = {
            ID_GRUPO: Number(idGrupo)
        };

        if (excluirMatricula) {
            filtro._id = { $ne: excluirMatricula };
        }

        const resultado = await Matricula.aggregate([
            { $match: filtro },
            {
                $group: {
                    _id: null,
                    total: {
                        $sum: {
                            $ifNull: ['$CUPO_ASIGNADO', 1]
                        }
                    }
                }
            }
        ]);

        return resultado.length ? resultado[0].total : 0;
    }

    async validarCapacidad(idGrupo, excluirMatricula = null) {
        const grupo = await this.buscarGrupo(idGrupo);

        if (!grupo) {
            throw new Error('El grupo seleccionado no existe.');
        }

        const ocupados = await this.getCuposOcupados(
            idGrupo,
            excluirMatricula
        );

        const disponibles = grupo.CAPACIDAD - ocupados;

        if (disponibles < 1) {
            throw new Error(
                `El grupo ${grupo.NOMBRE} no tiene cupos disponibles.`
            );
        }

        return grupo;
    }

    async validarNino(idExpediente, excluirMatricula = null) {
        if (!this.isValidId(idExpediente)) {
            throw new Error('Debe seleccionar un niño válido.');
        }

        const expediente = await ExpedienteNino.findById(idExpediente);

        if (!expediente) {
            throw new Error(
                'El niño no tiene un expediente registrado.'
            );
        }

        const existente = await Matricula.findOne({
            ID_EXPEDIENTE_NINO: idExpediente,
            ...(excluirMatricula
                ? { _id: { $ne: excluirMatricula } }
                : {})
        });

        if (existente) {
            throw new Error(
                'Este niño ya tiene una matrícula registrada.'
            );
        }

        return expediente;
    }

    async createMatricula(data) {
        const expediente = await this.validarNino(
            data.ID_EXPEDIENTE_NINO
        );

        await this.validarCapacidad(data.ID_GRUPO);

        const matricula = new Matricula({
            ID_EXPEDIENTE_NINO: expediente._id,
            IDENTIFICACION: expediente.IDENTIFICACION,
            ID_GRUPO: Number(data.ID_GRUPO),
            FECHA_MATRICULA:
                data.FECHA_MATRICULA || new Date(),
            CUPO_ASIGNADO: 1
        });

        return matricula.save();
    }

    async getAllMatriculas() {
        const matriculas = await Matricula.find()
            .sort({ _id: -1 })
            .lean();

        return Promise.all(
            matriculas.map(async matricula => {

                if (!matricula.ID_EXPEDIENTE_NINO) {
                    return {
                        ...matricula,
                        NINO: null
                    };
                }

                const expediente = await ExpedienteNino.findById(
                    matricula.ID_EXPEDIENTE_NINO
                ).lean();

                let persona = null;

                if (expediente) {
                    persona = await Persona.findOne({
                        IDENTIFICACION: expediente.IDENTIFICACION
                    }).lean();
                }

                return {
                    ...matricula,
                    NINO: expediente
                        ? {
                            ...expediente,
                            PERSONA: persona
                        }
                        : null
                };
            })
        );
    }

    async getMatricula(id) {
        if (!this.isValidId(id)) return null;

        return Matricula.findById(id);
    }

    async updateMatricula(id, data) {
        if (!this.isValidId(id)) return null;

        const actual = await Matricula.findById(id);

        if (!actual) return null;

        const idNino = data.ID_EXPEDIENTE_NINO ||
            actual.ID_EXPEDIENTE_NINO;

        const idGrupo = data.ID_GRUPO !== undefined
            ? data.ID_GRUPO
            : actual.ID_GRUPO;

        const expediente = await this.validarNino(idNino, id);

        await this.validarCapacidad(idGrupo, id);

        return Matricula.findByIdAndUpdate(
            id,
            {
                ID_EXPEDIENTE_NINO: expediente._id,
                IDENTIFICACION: expediente.IDENTIFICACION,
                ID_GRUPO: Number(idGrupo),
                FECHA_MATRICULA:
                    data.FECHA_MATRICULA || actual.FECHA_MATRICULA,
                CUPO_ASIGNADO: 1
            },
            {
                new: true,
                runValidators: true
            }
        );
    }

    async deleteMatricula(id) {
        if (!this.isValidId(id)) return null;

        return Matricula.findByIdAndDelete(id);
    }

    async getGrupos() {
        const grupoService = require('./gruposService');

        await grupoService.asignarIdsGrupos();

        const grupos = await Grupo.find().sort({
            NOMBRE: 1
        });

        const resultado = [];

        for (const grupo of grupos) {
            const ocupados = await this.getCuposOcupados(
                grupo.ID_GRUPO
            );

            resultado.push({
                ...grupo.toObject(),
                CUPOS_OCUPADOS: ocupados,
                CUPOS_DISPONIBLES: Math.max(
                    0,
                    grupo.CAPACIDAD - ocupados
                )
            });
        }

        return resultado;
    }
}

module.exports = new MatriculaService();
