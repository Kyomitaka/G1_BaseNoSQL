const mongoose = require('mongoose');
const Asistencia = require('../models/asistencia');

class AsistenciaService {

    isValidId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    async createAsistencia(data) {
        if (data.ESTADO === "Ausente") {
            data.HORA_ENTRADA = null;
        }

        if (data.ESTADO === "Presente" && !data.HORA_ENTRADA) {
            throw new Error("Debe ingresar la hora de entrada.");
        }

        const asistencias = new Asistencia(data);
        return await asistencias.save();
    }

    async getAllAsistencias() {
        return await Asistencia.find().sort({_id: -1});
    }

    async getAsistencia(identificacion) {
        return await Asistencia.aggregate([
            {
                $match: {
                    IDENTIFICACION: identificacion
                }
            }
        ]);
    }

    async updateAsistencias(id, data) {
        if (!this.isValidId(id)) return null;

        const asistencia = await Asistencia.findById(id);

        if (!asistencia) return null;

        const estado = data.ESTADO ?? asistencia.ESTADO;
        const horaEntrada = data.HORA_ENTRADA !== undefined
            ? data.HORA_ENTRADA
            : asistencia.HORA_ENTRADA;

        if (estado === "Ausente") {
            data.HORA_ENTRADA = null;
        }

        if (estado === "Presente" && !horaEntrada) {
            throw new Error("Debe ingresar la hora de entrada.");
        }

        return await Asistencia.findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true
        });
    }

    async deleteAsistencias(id) {
        if (!this.isValidId(id)) return null;
        return await Asistencia.findByIdAndDelete(id);
    }

    async getAsistenciasMensuales(mes, anio) {
        return await Asistencia.aggregate([
            {
                $match: {
                    $expr: {
                        $and: [
                            {$eq: [{$month: "$FECHA"}, Number(mes)]},
                            {$eq: [{$year: "$FECHA"}, Number(anio)]}
                        ]
                    }
                }
            },
            {
                $sort: {
                    FECHA: 1
                }
            }
        ]);
    }

    async getAsistenciasNinoMensual(identificacion, mes, anio) {
        return await Asistencia.aggregate([
            {
                $match: {
                    IDENTIFICACION: identificacion,
                    $expr: {
                        $and: [
                            {$eq: [{$month: "$FECHA"}, Number(mes)]},
                            {$eq: [{$year: "$FECHA"}, Number(anio)]}
                        ]
                    }
                }
            },
            {
                $sort: {
                    FECHA: 1
                }
            }
        ]);
    }

    async getEstadisticasNino(identificacion, mes, anio) {
        return await Asistencia.aggregate([
            {
                $match: {
                    IDENTIFICACION: identificacion,
                    ESTADO: {$in: ["Presente", "Ausente"]},
                    $expr: {
                        $and: [
                            {$eq: [{$month: "$FECHA"}, Number(mes)]},
                            {$eq: [{$year: "$FECHA"}, Number(anio)]}
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: "$IDENTIFICACION",
                    TOTAL_DIAS: {$sum: 1},
                    ASISTENCIAS: {
                        $sum: {
                            $cond: [{$eq: ["$ESTADO", "Presente"]}, 1, 0]
                        }
                    },
                    INASISTENCIAS: {
                        $sum: {
                            $cond: [{$eq: ["$ESTADO", "Ausente"]}, 1, 0]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    IDENTIFICACION: "$_id",
                    MES: {$literal: Number(mes)},
                    ANIO: {$literal: Number(anio)},
                    TOTAL_DIAS: 1,
                    ASISTENCIAS: 1,
                    INASISTENCIAS: 1,
                    PORCENTAJE_ASISTENCIA: {
                        $round: [
                            {
                                $multiply: [
                                    {$divide: ["$ASISTENCIAS", "$TOTAL_DIAS"]},
                                    100
                                ]
                            }, 2
                        ]
                    },
                    PORCENTAJE_INASISTENCIA: {
                        $round: [
                            {
                                $multiply: [
                                    {$divide: ["$INASISTENCIAS", "$TOTAL_DIAS"]},
                                    100
                                ]
                            }, 2
                        ]
                    }
                }
            }
        ]);
    }

    async getEstadisticasMensuales(mes, anio) {
        return await Asistencia.aggregate([
            {
                $match: {
                    ESTADO: {$in: ["Presente", "Ausente"]},
                    $expr: {
                        $and: [
                            {$eq: [{$month: "$FECHA"}, Number(mes)]},
                            {$eq: [{$year: "$FECHA"}, Number(anio)]}
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    NINOS: {$addToSet: "$IDENTIFICACION"},
                    TOTAL_REGISTROS: {$sum: 1},
                    ASISTENCIAS: {
                        $sum: {
                            $cond: [{$eq: ["$ESTADO", "Presente"]}, 1, 0]
                        }
                    },
                    INASISTENCIAS: {
                        $sum: {
                            $cond: [{$eq: ["$ESTADO", "Ausente"]}, 1, 0]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    MES: {$literal: Number(mes)},
                    ANIO: {$literal: Number(anio)},
                    TOTAL_NINOS: {$size: "$NINOS"},
                    TOTAL_REGISTROS: 1,
                    ASISTENCIAS: 1,
                    INASISTENCIAS: 1,
                    PORCENTAJE_ASISTENCIA: {
                        $round: [
                            {
                                $multiply: [
                                    {$divide: ["$ASISTENCIAS", "$TOTAL_REGISTROS"]},
                                    100
                                ]
                            }, 2
                        ]
                    },
                    PORCENTAJE_INASISTENCIA: {
                        $round: [
                            {
                                $multiply: [
                                    {$divide: ["$INASISTENCIAS", "$TOTAL_REGISTROS"]},
                                    100
                                ]
                            }, 2
                        ]
                    }
                }
            }
        ]);
    }
}

module.exports = new AsistenciaService();