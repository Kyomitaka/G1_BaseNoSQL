
const API_URL = '/api/expediente-nino';

let expedientes = [];
let ninosDisponibles = [];

// ELEMENTOS DEL DOM
const tablaBody = document.getElementById('tablaBody');
const buscar = document.getElementById('buscar');
const modal = document.getElementById('modal');
const formRegistro = document.getElementById('formRegistro');
const errorFormulario = document.getElementById('errorFormulario');

// OBTENER VALOR DE UN CAMPO
function valor(id) {
    return document.getElementById(id)?.value?.trim() || '';
}

// ASIGNAR VALOR A UN CAMPO
function asignar(id, dato) {
    const campo = document.getElementById(id);
    if (campo) campo.value = dato ?? '';
}

// INICIAR PÁGINA
document.addEventListener('DOMContentLoaded', () => {
    cargarExpedientes();
    cargarNinos();
    cargarOpcionesAreas();

    document.getElementById('btnNuevo').addEventListener('click', abrirModal);

    document.getElementById('btnRecargar').addEventListener('click', () => {
        cargarExpedientes();
        cargarNinos();
    });

    document.getElementById('cerrarModal').addEventListener('click', cerrarModal);
    document.getElementById('cancelar').addEventListener('click', cerrarModal);

    formRegistro.addEventListener('submit', event => {
        event.preventDefault();
        guardarExpediente();
    });

    buscar.addEventListener('input', filtrarExpedientes);
});

// CONSULTAR EXPEDIENTES
async function cargarExpedientes() {
    try {
        const respuesta = await fetch(API_URL);
        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.message || 'No se pudieron cargar los expedientes');
        }

        expedientes = resultado.data || [];

        mostrarExpedientes(expedientes);
        actualizarEstadisticas();

    } catch (error) {
        console.error('Error al cargar expedientes:', error);

        tablaBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No se pudieron cargar los expedientes.
                </td>
            </tr>
        `;
    }
}

// CONSULTAR NIÑOS DISPONIBLES
async function cargarNinos() {
    try {
        const respuesta = await fetch(`${API_URL}/personas`);
        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.message || 'No se pudieron cargar los niños');
        }

        ninosDisponibles = resultado.data || [];
        llenarSelectNinos();

    } catch (error) {
        console.error('Error al cargar niños:', error);
    }
}

// LLENAR SELECT DE NIÑOS
function llenarSelectNinos(identificacionActual = '') {
    const select = document.getElementById('identificacion');

    if (!select) return;

    select.innerHTML = '<option value="">Seleccione un niño</option>';

    ninosDisponibles
        .filter(nino =>
            !nino.TIENE_EXPEDIENTE ||
            nino.IDENTIFICACION === identificacionActual
        )
        .forEach(nino => {
            const opcion = document.createElement('option');

            opcion.value = nino.IDENTIFICACION;

            const nombre = [
                nino.NOMBRE,
                nino.PRIMER_APELLIDO,
                nino.SEGUNDO_APELLIDO
            ].filter(Boolean).join(' ');

            opcion.textContent = `${nombre} - ${nino.IDENTIFICACION}`;
            select.appendChild(opcion);
        });
}

// MOSTRAR EXPEDIENTES
function mostrarExpedientes(lista) {
    if (!lista.length) {
        tablaBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No hay expedientes registrados.
                </td>
            </tr>
        `;
        return;
    }

    tablaBody.innerHTML = '';

    lista.forEach(expediente => {
        const persona = expediente.PERSONA || {};

        const nombre = [
            persona.NOMBRE,
            persona.PRIMER_APELLIDO,
            persona.SEGUNDO_APELLIDO
        ].filter(Boolean).join(' ') || 'Sin información';

        const fila = document.createElement('tr');

        const datos = [
            expediente.IDENTIFICACION || '',
            nombre,
            obtenerNombreArea(expediente.ID_AREA),
            formatearFecha(expediente.FECHA_REGISTRO)
        ];

        datos.forEach(valorCelda => {
            const celda = document.createElement('td');
            celda.textContent = valorCelda;
            fila.appendChild(celda);
        });

        const acciones = document.createElement('td');

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'small';
        btnEditar.textContent = 'Editar';
        btnEditar.addEventListener('click', () => {
            editarExpediente(expediente._id);
        });

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'small btn-cancelar';
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.addEventListener('click', () => {
            eliminarExpediente(expediente._id);
        });

        acciones.appendChild(btnEditar);
        acciones.appendChild(btnEliminar);
        fila.appendChild(acciones);

        tablaBody.appendChild(fila);
    });
}

// BUSCADOR
function filtrarExpedientes() {
    const texto = buscar.value.toLowerCase().trim();

    const filtrados = expedientes.filter(expediente => {
        const persona = expediente.PERSONA || {};

        const nombre = [
            persona.NOMBRE,
            persona.PRIMER_APELLIDO,
            persona.SEGUNDO_APELLIDO
        ].filter(Boolean).join(' ').toLowerCase();

        return (
            String(expediente.IDENTIFICACION || '').toLowerCase().includes(texto) ||
            nombre.includes(texto)
        );
    });

    mostrarExpedientes(filtrados);
}

// ESTADÍSTICAS
function actualizarEstadisticas() {
    document.getElementById('statTotal').textContent = expedientes.length;

    const ahora = new Date();

    const registradosEsteMes = expedientes.filter(expediente => {
        if (!expediente.FECHA_REGISTRO) return false;

        const fecha = new Date(expediente.FECHA_REGISTRO);

        return fecha.getMonth() === ahora.getMonth() &&
            fecha.getFullYear() === ahora.getFullYear();
    });

    document.getElementById('statMes').textContent =
        registradosEsteMes.length;

    const ultimo = [...expedientes]
        .filter(e => e.FECHA_REGISTRO)
        .sort((a, b) =>
            new Date(b.FECHA_REGISTRO) - new Date(a.FECHA_REGISTRO)
        )[0];

    document.getElementById('statUltimo').textContent =
        ultimo ? formatearFecha(ultimo.FECHA_REGISTRO) : 'N/A';
}

// ABRIR MODAL
function abrirModal() {
    formRegistro.reset();

    asignar('registroId', '');
    asignar('modalTitulo', 'Registrar expediente del niño');

    document.getElementById('modalTitulo').textContent =
        'Registrar expediente del niño';

    errorFormulario.textContent = '';

    llenarSelectNinos();

    modal.classList.add('open');
}

// CERRAR MODAL
function cerrarModal() {
    modal.classList.remove('open');
    errorFormulario.textContent = '';
    formRegistro.reset();
}

// EDITAR EXPEDIENTE
async function editarExpediente(id) {
    try {
        const respuesta = await fetch(`${API_URL}/${id}`);
        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.message || 'No se pudo consultar el expediente');
        }

        const expediente = resultado.data;

        formRegistro.reset();

        asignar('registroId', expediente._id);

        llenarSelectNinos(expediente.IDENTIFICACION);
        asignar('identificacion', expediente.IDENTIFICACION);
        asignar('area', expediente.ID_AREA);
        asignar('fechaRegistro', convertirFechaInput(expediente.FECHA_REGISTRO));

        // INFORMACIÓN ACADÉMICA
        asignar('nivel', expediente.INFORMACION_ACADEMICA?.NIVEL);
        asignar('grupo', expediente.INFORMACION_ACADEMICA?.GRUPO);
        asignar('observacionesAcademicas',
            expediente.INFORMACION_ACADEMICA?.OBSERVACIONES);

        // INFORMACIÓN DE CONTACTO
        asignar('telefonoEmergencia',
            expediente.INFORMACION_CONTACTO?.TELEFONO_EMERGENCIA);
        asignar('direccion', expediente.INFORMACION_CONTACTO?.DIRECCION);
        asignar('observacionesContacto',
            expediente.INFORMACION_CONTACTO?.OBSERVACIONES);

        // ENCARGADO LEGAL
        const encargado = expediente.ENCARGADOS_LEGALES?.[0] || {};

        asignar('encargadoIdentificacion', encargado.IDENTIFICACION);
        asignar('encargadoNombre', encargado.NOMBRE_COMPLETO);
        asignar('encargadoParentesco', encargado.PARENTESCO);
        asignar('encargadoTelefono', encargado.TELEFONO);
        asignar('encargadoCorreo', encargado.CORREO);

        const principal = document.getElementById('encargadoPrincipal');
        if (principal) {
            principal.checked = encargado.ES_ENCARGADO_PRINCIPAL || false;
        }

        // PERSONA AUTORIZADA
        const autorizado = expediente.PERSONAS_AUTORIZADAS?.[0] || {};

        asignar('autorizadoIdentificacion', autorizado.IDENTIFICACION);
        asignar('autorizadoNombre', autorizado.NOMBRE_COMPLETO);
        asignar('autorizadoParentesco', autorizado.PARENTESCO);
        asignar('autorizadoTelefono', autorizado.TELEFONO);

        // HISTORIAL MÉDICO
        const historial = expediente.HISTORIAL_MEDICO || {};

        asignar('tipoSangre', historial.TIPO_SANGRE);

        const alergia = historial.ALERGIAS?.[0] || {};
        asignar('alergiaNombre', alergia.ALERGIA);
        asignar('alergiaGravedad', alergia.GRAVEDAD);
        asignar('alergiaDescripcion', alergia.DESCRIPCION);
        asignar('alergiaObservaciones', alergia.OBSERVACIONES);

        const vacuna = historial.VACUNAS?.[0] || {};
        asignar('vacunaNombre', vacuna.NOMBRE);
        asignar('vacunaFecha', convertirFechaInput(vacuna.FECHA_APLICACION));
        asignar('vacunaDosis', vacuna.DOSIS);
        asignar('vacunaObservaciones', vacuna.OBSERVACIONES);

        const medicamento = historial.MEDICAMENTOS?.[0] || {};
        asignar('medicamentoNombre', medicamento.NOMBRE);
        asignar('medicamentoDosis', medicamento.DOSIS);
        asignar('medicamentoFrecuencia', medicamento.FRECUENCIA);
        asignar('medicamentoObservaciones', medicamento.OBSERVACIONES);

        asignar('observacionesMedicas', historial.OBSERVACIONES);

        document.getElementById('modalTitulo').textContent =
            'Editar expediente del niño';

        errorFormulario.textContent = '';
        modal.classList.add('open');

    } catch (error) {
        console.error('Error al editar expediente:', error);
        alert(error.message);
    }
}

// GUARDAR EXPEDIENTE
async function guardarExpediente() {
    try {
        errorFormulario.textContent = '';

        const id = valor('registroId');

        const identificacionEncargado = valor('encargadoIdentificacion');
        const nombreEncargado = valor('encargadoNombre');

        const identificacionAutorizado = valor('autorizadoIdentificacion');
        const nombreAutorizado = valor('autorizadoNombre');

        const nombreAlergia = valor('alergiaNombre');
        const nombreVacuna = valor('vacunaNombre');
        const nombreMedicamento = valor('medicamentoNombre');

        // DATOS PRINCIPALES
        const datos = {
            IDENTIFICACION: valor('identificacion'),

            ID_AREA: valor('area') ? Number(valor('area')) : null,

            FECHA_REGISTRO: valor('fechaRegistro')
                ? new Date(valor('fechaRegistro') + 'T12:00:00')
                : new Date(),

            // INFORMACIÓN ACADÉMICA
            INFORMACION_ACADEMICA: {
                NIVEL: valor('nivel'),
                GRUPO: valor('grupo'),
                OBSERVACIONES: valor('observacionesAcademicas')
            },

            // INFORMACIÓN DE CONTACTO
            INFORMACION_CONTACTO: {
                TELEFONO_EMERGENCIA: valor('telefonoEmergencia'),
                DIRECCION: valor('direccion'),
                OBSERVACIONES: valor('observacionesContacto')
            },

            // UN ENCARGADO LEGAL
            ENCARGADOS_LEGALES: nombreEncargado ? [{
                IDENTIFICACION: identificacionEncargado,
                NOMBRE_COMPLETO: nombreEncargado,
                PARENTESCO: valor('encargadoParentesco'),
                TELEFONO: valor('encargadoTelefono'),
                CORREO: valor('encargadoCorreo'),
                ES_ENCARGADO_PRINCIPAL:
                    document.getElementById('encargadoPrincipal')?.checked || false
            }] : [],

            // UNA PERSONA AUTORIZADA
            PERSONAS_AUTORIZADAS: nombreAutorizado ? [{
                IDENTIFICACION: identificacionAutorizado,
                NOMBRE_COMPLETO: nombreAutorizado,
                PARENTESCO: valor('autorizadoParentesco'),
                TELEFONO: valor('autorizadoTelefono')
            }] : [],

            // HISTORIAL MÉDICO
            HISTORIAL_MEDICO: {
                TIPO_SANGRE: valor('tipoSangre'),

                ALERGIAS: nombreAlergia ? [{
                    ALERGIA: nombreAlergia,
                    DESCRIPCION: valor('alergiaDescripcion'),
                    GRAVEDAD: valor('alergiaGravedad'),
                    OBSERVACIONES: valor('alergiaObservaciones')
                }] : [],

                VACUNAS: nombreVacuna ? [{
                    NOMBRE: nombreVacuna,
                    FECHA_APLICACION: valor('vacunaFecha') || null,
                    DOSIS: valor('vacunaDosis'),
                    OBSERVACIONES: valor('vacunaObservaciones')
                }] : [],

                MEDICAMENTOS: nombreMedicamento ? [{
                    NOMBRE: nombreMedicamento,
                    DOSIS: valor('medicamentoDosis'),
                    FRECUENCIA: valor('medicamentoFrecuencia'),
                    OBSERVACIONES: valor('medicamentoObservaciones')
                }] : [],

                OBSERVACIONES: valor('observacionesMedicas')
            }
        };

        if (!datos.IDENTIFICACION) {
            throw new Error('Debe seleccionar un niño.');
        }

        const metodo = id ? 'PUT' : 'POST';
        const url = id ? `${API_URL}/${id}` : API_URL;

        const respuesta = await fetch(url, {
            method: metodo,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.message || 'No se pudo guardar el expediente');
        }

        alert(id
            ? 'Expediente actualizado correctamente.'
            : 'Expediente registrado correctamente.'
        );

        cerrarModal();

        await cargarExpedientes();
        await cargarNinos();

    } catch (error) {
        console.error('Error al guardar expediente:', error);
        errorFormulario.textContent = error.message;
    }
}

// ELIMINAR EXPEDIENTE
async function eliminarExpediente(id) {
    const confirmar = confirm(
        '¿Está seguro de que desea eliminar este expediente?'
    );

    if (!confirmar) return;

    try {
        const respuesta = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.message || 'No se pudo eliminar el expediente');
        }

        alert('Expediente eliminado correctamente.');

        await cargarExpedientes();
        await cargarNinos();

    } catch (error) {
        console.error('Error al eliminar:', error);
        alert(error.message);
    }
}

// OBTENER NOMBRE DEL ÁREA
function obtenerNombreArea(id) {
    const areas = {
        1: 'Maternal',
        2: 'Preescolar',
        3: 'Estimulación temprana'
    };

    return areas[id] || 'Sin asignar';
}

// FORMATEAR FECHA
function formatearFecha(fecha) {
    if (!fecha) return 'N/A';

    return new Date(fecha).toLocaleDateString('es-CR');
}

// CONVERTIR FECHA PARA INPUT DATE
function convertirFechaInput(fecha) {
    if (!fecha) return '';

    const fechaObjeto = new Date(fecha);

    const anio = fechaObjeto.getFullYear();
    const mes = String(fechaObjeto.getMonth() + 1).padStart(2, '0');
    const dia = String(fechaObjeto.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
}

// CARGAR OPCIONES DE ÁREAS
function cargarOpcionesAreas() {
    const select = document.getElementById('area');
    if (!select) return;
}

// DISPONIBILIZAR FUNCIÓN
window.abrirModal = abrirModal;
