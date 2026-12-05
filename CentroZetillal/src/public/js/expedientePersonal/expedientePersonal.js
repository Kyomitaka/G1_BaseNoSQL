
(function () {
    'use strict';

    const API = '/api/expediente-personal';

    const $ = id => document.getElementById(id);

    let registros = [];
    let personas = [];

    // Evitar que los datos ingresados alteren el HTML
    function escapar(valor) {
        return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[caracter]));
    }

    // Mostrar mensajes
    function mensaje(texto, error = false) {
        $('mensaje').textContent = texto;
        $('mensaje').style.color = error ? '#b91c1c' : '#166534';
    }

    // Formatear fechas
    function fechaLocal(fecha) {
        if (!fecha) return '—';

        const valor = new Date(fecha);

        return Number.isNaN(valor.getTime())
            ? '—'
            : valor.toLocaleDateString('es-CR');
    }

    // Obtener nombre completo desde Persona
    function nombrePersona(persona) {
        if (!persona) return 'Persona no encontrada';

        return [
            persona.NOMBRE,
            persona.PRIMER_APELLIDO,
            persona.SEGUNDO_APELLIDO
        ].filter(Boolean).join(' ') || persona.IDENTIFICACION;
    }

    // Realizar solicitudes a la API
    async function solicitar(url, opciones = {}) {
        const respuesta = await fetch(url, {
            ...opciones,
            headers: {
                'Content-Type': 'application/json',
                ...(opciones.headers || {})
            }
        });

        const datos = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            throw new Error(
                datos.error || `Error HTTP ${respuesta.status}`
            );
        }

        return datos;
    }

    // Mostrar expedientes en la tabla
    function pintarTabla() {
        const consulta = $('buscar').value.trim().toLowerCase();

        const filtrados = registros.filter(registro => {
            const persona = registro.PERSONA || {};

            const contenido = [
                registro.IDENTIFICACION,
                nombrePersona(persona)
            ].join(' ').toLowerCase();

            return contenido.includes(consulta);
        });

        $('tablaBody').innerHTML = filtrados.length
            ? filtrados.map(registro => `
                <tr>
                    <td>${escapar(nombrePersona(registro.PERSONA))}</td>

                    <td>${escapar(registro.IDENTIFICACION)}</td>

                    <td>${escapar(fechaLocal(registro.FECHA_REGISTRO))}</td>

                    <td>
                        <button
                            class="small"
                            type="button"
                            data-edit="${escapar(registro._id)}">
                            Editar
                        </button>

                        <button
                            class="small btn-cancelar"
                            type="button"
                            data-delete="${escapar(registro._id)}">
                            Eliminar
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="4">
                        <div class="empty-state">
                            <p>
                                ${consulta
                                    ? 'No se encontraron expedientes.'
                                    : 'No hay expedientes registrados.'}
                            </p>
                        </div>
                    </td>
                </tr>
            `;

        actualizarEstadisticas();
    }

    // Actualizar estadísticas
    function actualizarEstadisticas() {
        $('statTotal').textContent = registros.length;

        const ahora = new Date();

        const registrosMes = registros.filter(registro => {
            const fecha = new Date(registro.FECHA_REGISTRO);

            return fecha.getMonth() === ahora.getMonth()
                && fecha.getFullYear() === ahora.getFullYear();
        });

        $('statMes').textContent = registrosMes.length;

        $('statUltimo').textContent = registros.length
            ? fechaLocal(registros[0].FECHA_REGISTRO)
            : '—';
    }

    // Consultar personas registradas
    async function cargarPersonas() {
        personas = await solicitar(`${API}/personas`);

        $('identificacion').innerHTML =
            '<option value="">Seleccione un funcionario</option>' +

            personas.map(persona => `
                <option value="${escapar(persona.IDENTIFICACION)}">
                    ${escapar(nombrePersona(persona))}
                    — ${escapar(persona.IDENTIFICACION)}
                    ${persona.TIENE_EXPEDIENTE ? ' (ya tiene expediente)' : ''}
                </option>
            `).join('');
    }

    // Cargar todos los expedientes
    async function cargar() {
        try {
            const resultado = await Promise.all([
                solicitar(API),
                cargarPersonas()
            ]);

            registros = resultado[0];

            if (!Array.isArray(registros)) {
                throw new Error('La respuesta de expedientes no es válida.');
            }

            pintarTabla();

            mensaje('Expedientes cargados correctamente.');

        } catch (error) {
            mensaje(
                'No se pudieron cargar los expedientes: ' + error.message,
                true
            );
        }
    }

    // Preparar campos JSON al editar
    function textoJSON(id, valor) {
        $(id).value = valor && valor.length
            ? JSON.stringify(valor, null, 2)
            : '';
    }

    // Abrir formulario
    function abrirFormulario(registro = null) {
        $('formRegistro').reset();

        $('registroId').value = registro ? registro._id : '';

        $('modalTitulo').textContent = registro
            ? 'Editar expediente'
            : 'Nuevo expediente';

        $('identificacion').value = registro
            ? registro.IDENTIFICACION
            : '';

        $('identificacion').disabled = Boolean(registro);

        $('fechaRegistro').value =
            registro && registro.FECHA_REGISTRO
                ? String(registro.FECHA_REGISTRO).substring(0, 10)
                : new Date().toISOString().substring(0, 10);

        const academica = registro?.FORMACION_ACADEMICA || {};
        const laboral = registro?.INFORMACION_LABORAL || {};

        // Formación académica
        $('nivelAcademico').value = academica.NIVEL_ACADEMICO || '';
        $('titulo').value = academica.TITULO || '';
        $('institucion').value = academica.INSTITUCION || '';
        $('especialidad').value = academica.ESPECIALIDAD || '';

        // Información laboral
        $('puesto').value = laboral.PUESTO || '';
        $('area').value = laboral.AREA || '';

        $('fechaIngreso').value = laboral.FECHA_INGRESO
            ? String(laboral.FECHA_INGRESO).substring(0, 10)
            : '';

        $('experiencia').value = laboral.EXPERIENCIA || '';

        // Registros múltiples
        textoJSON(
            'certificaciones',
            registro?.CERTIFICACIONES_MEDICAS
        );

        textoJSON(
            'antecedentes',
            registro?.ANTECEDENTES
        );

        textoJSON(
            'vacunacion',
            registro?.REGISTROS_VACUNACION
        );

        $('errorFormulario').textContent = '';

        $('modal').classList.add('open');
        $('modal').setAttribute('aria-hidden', 'false');
    }

    // Cerrar formulario
    function cerrarFormulario() {
        $('modal').classList.remove('open');
        $('modal').setAttribute('aria-hidden', 'true');

        $('identificacion').disabled = false;
    }

    // Leer listas JSON
    function leerArregloJSON(id, etiqueta) {
        const valor = $(id).value.trim();

        if (!valor) return [];

        let resultado;

        try {
            resultado = JSON.parse(valor);
        } catch {
            throw new Error(
                `${etiqueta}: el JSON no tiene un formato válido.`
            );
        }

        if (!Array.isArray(resultado)) {
            throw new Error(
                `${etiqueta}: debe ingresar una lista entre corchetes [].`
            );
        }

        return resultado;
    }

    // Eventos de botones
    $('btnNuevo').addEventListener('click', () => {
        abrirFormulario();
    });

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', pintarTabla);

    $('cerrarModal').addEventListener('click', cerrarFormulario);

    $('cancelar').addEventListener('click', cerrarFormulario);

    $('modal').addEventListener('click', evento => {
        if (evento.target === $('modal')) {
            cerrarFormulario();
        }
    });

    // Editar y eliminar expedientes
    $('tablaBody').addEventListener('click', async evento => {
        const boton = evento.target.closest('button');

        if (!boton) return;

        // Editar
        if (boton.dataset.edit) {
            const registro = registros.find(item =>
                String(item._id) === boton.dataset.edit
            );

            if (registro) {
                abrirFormulario(registro);
            }
        }

        // Eliminar
        if (
            boton.dataset.delete &&
            confirm('¿Deseas eliminar este expediente?')
        ) {
            try {
                await solicitar(
                    `${API}/${encodeURIComponent(boton.dataset.delete)}`,
                    { method: 'DELETE' }
                );

                mensaje('Expediente eliminado correctamente.');

                await cargar();

            } catch (error) {
                mensaje(error.message, true);
            }
        }
    });

    // Guardar o actualizar expediente
    $('formRegistro').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = $('registroId').value;

        const datos = {
            IDENTIFICACION: $('identificacion').value,

            FECHA_REGISTRO: $('fechaRegistro').value,

            FORMACION_ACADEMICA: {
                NIVEL_ACADEMICO: $('nivelAcademico').value.trim(),
                TITULO: $('titulo').value.trim(),
                INSTITUCION: $('institucion').value.trim(),
                ESPECIALIDAD: $('especialidad').value.trim()
            },

            INFORMACION_LABORAL: {
                PUESTO: $('puesto').value.trim(),
                AREA: $('area').value.trim(),
                FECHA_INGRESO: $('fechaIngreso').value || null,
                EXPERIENCIA: $('experiencia').value.trim()
            }
        };

        const boton = $('btnGuardar');

        boton.disabled = true;

        $('errorFormulario').textContent = '';

        try {
            datos.CERTIFICACIONES_MEDICAS = leerArregloJSON(
                'certificaciones',
                'Certificaciones médicas'
            );

            datos.ANTECEDENTES = leerArregloJSON(
                'antecedentes',
                'Antecedentes'
            );

            datos.REGISTROS_VACUNACION = leerArregloJSON(
                'vacunacion',
                'Registros de vacunación'
            );

            await solicitar(
                id
                    ? `${API}/${encodeURIComponent(id)}`
                    : API,
                {
                    method: id ? 'PUT' : 'POST',
                    body: JSON.stringify(datos)
                }
            );

            cerrarFormulario();

            mensaje(
                id
                    ? 'Expediente actualizado correctamente.'
                    : 'Expediente registrado correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;

        } finally {
            boton.disabled = false;
        }
    });

    // Inicio del módulo
    cargar();

})();
