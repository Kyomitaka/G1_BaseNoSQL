const API = '/api/comunicaciones';
const $ = id => document.getElementById(id);

let comunicaciones = [];
let ninos = [];

document.addEventListener('DOMContentLoaded', async () => {
    $('btnNueva').addEventListener('click', abrirNuevo);
    $('cerrarModal').addEventListener('click', cerrarModal);
    $('cancelar').addEventListener('click', cerrarModal);
    $('btnActualizar').addEventListener('click', cargarTodo);
    $('buscar').addEventListener('input', renderTabla);
    $('filtroEstado').addEventListener('change', renderTabla);
    $('formComunicacion').addEventListener('submit', guardar);
    $('modal').addEventListener('click', e => {
        if (e.target === $('modal')) cerrarModal();
    });
    await cargarTodo();
});

function mostrarMensaje(texto, error = false) {
    $('mensaje').textContent = texto;
    $('mensaje').style.color = error ? '#b91c1c' : '#047857';
    if (texto) setTimeout(() => { if ($('mensaje').textContent === texto) $('mensaje').textContent = ''; }, 4500);
}

async function api(url, opciones = {}) {
    const respuesta = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...opciones
    });
    const data = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(data.error || 'No fue posible completar la operación.');
    return data;
}

async function cargarTodo() {
    $('tablaBody').innerHTML = '<tr><td colspan="7"><div class="empty-state">Cargando comunicaciones...</div></td></tr>';
    try {
        const [lista, listaNinos, stats] = await Promise.all([
            api(API),
            api(`${API}/ninos`),
            api(`${API}/estadisticas`)
        ]);
        comunicaciones = lista;
        ninos = listaNinos;
        $('statTotal').textContent = stats.total;
        $('statPendientes').textContent = stats.pendientes;
        $('statFinalizadas').textContent = stats.enviadas + stats.leidas;
        llenarNinos();
        renderTabla();
    } catch (error) {
        $('tablaBody').innerHTML = `<tr><td colspan="7"><div class="empty-state">${esc(error.message)}</div></td></tr>`;
        mostrarMensaje(error.message, true);
    }
}

function llenarNinos(seleccion = '') {
    $('nino').innerHTML = '<option value="">Seleccione un niño</option>' +
        ninos.map(n => `<option value="${esc(n.IDENTIFICACION)}" ${n.IDENTIFICACION === seleccion ? 'selected' : ''}>${esc(n.NOMBRE_COMPLETO || n.IDENTIFICACION)} — ${esc(n.IDENTIFICACION)}</option>`).join('');
}

function renderTabla() {
    const buscar = $('buscar').value.trim().toLowerCase();
    const estado = $('filtroEstado').value;
    const filtradas = comunicaciones.filter(c => {
        const texto = [c.NOMBRE_NINO, c.IDENTIFICACION_NINO, c.ASUNTO, c.MENSAJE, c.NOMBRE_DESTINATARIO].join(' ').toLowerCase();
        return (!buscar || texto.includes(buscar)) && (!estado || c.ESTADO === estado);
    });

    if (!filtradas.length) {
        $('tablaBody').innerHTML = '<tr><td colspan="7"><div class="empty-state">No hay comunicaciones para mostrar.</div></td></tr>';
        return;
    }

    $('tablaBody').innerHTML = filtradas.map(c => `
        <tr>
            <td>${esc(c.NOMBRE_NINO || c.IDENTIFICACION_NINO)}</td>
            <td>${esc(c.ASUNTO)}</td>
            <td>${esc(c.TIPO)}</td>
            <td>${esc(c.MEDIO)}</td>
            <td>${formatearFecha(c.FECHA_COMUNICACION)}</td>
            <td><span class="status status-${claseEstado(c.ESTADO)}">${esc(c.ESTADO)}</span></td>
            <td>
                <button class="action-button edit-button" data-edit="${c._id}">Editar</button>
                <button class="action-button delete-button" data-delete="${c._id}">Eliminar</button>
            </td>
        </tr>
    `).join('');

    $('tablaBody').querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editar(b.dataset.edit)));
    $('tablaBody').querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => eliminar(b.dataset.delete)));
}

function claseEstado(estado) {
    return estado === 'Leída' ? 'leida' : estado === 'Enviada' ? 'enviada' : 'pendiente';
}

function formatearFecha(fecha) {
    if (!fecha) return '—';
    const d = new Date(fecha);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-CR');
}

function fechaHoy() {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

function abrirModal() {
    $('modal').classList.add('open');
    $('modal').setAttribute('aria-hidden', 'false');
}

function cerrarModal() {
    $('modal').classList.remove('open');
    $('modal').setAttribute('aria-hidden', 'true');
    $('errorFormulario').textContent = '';
}

function abrirNuevo() {
    $('formComunicacion').reset();
    $('comunicacionId').value = '';
    $('modalTitulo').textContent = 'Nueva comunicación';
    $('btnGuardar').textContent = 'Guardar comunicación';
    $('fecha').value = fechaHoy();
    $('estado').value = 'Pendiente';
    llenarNinos();
    abrirModal();
}

async function editar(id) {
    try {
        const c = await api(`${API}/${id}`);
        $('formComunicacion').reset();
        $('comunicacionId').value = c._id;
        $('modalTitulo').textContent = 'Editar comunicación';
        $('btnGuardar').textContent = 'Guardar cambios';
        llenarNinos(c.IDENTIFICACION_NINO);
        $('tipo').value = c.TIPO;
        $('fecha').value = c.FECHA_COMUNICACION ? new Date(c.FECHA_COMUNICACION).toISOString().slice(0, 10) : fechaHoy();
        $('asunto').value = c.ASUNTO || '';
        $('mensajeTexto').value = c.MENSAJE || '';
        $('destinatario').value = c.DESTINATARIO;
        $('nombreDestinatario').value = c.NOMBRE_DESTINATARIO || '';
        $('medio').value = c.MEDIO;
        $('estado').value = c.ESTADO;
        $('funcionario').value = c.FUNCIONARIO_RESPONSABLE || '';
        $('observaciones').value = c.OBSERVACIONES || '';
        abrirModal();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function guardar(evento) {
    evento.preventDefault();
    $('errorFormulario').textContent = '';

    const datos = {
        IDENTIFICACION_NINO: $('nino').value,
        TIPO: $('tipo').value,
        FECHA_COMUNICACION: $('fecha').value,
        ASUNTO: $('asunto').value.trim(),
        MENSAJE: $('mensajeTexto').value.trim(),
        DESTINATARIO: $('destinatario').value,
        NOMBRE_DESTINATARIO: $('nombreDestinatario').value.trim(),
        MEDIO: $('medio').value,
        ESTADO: $('estado').value,
        FUNCIONARIO_RESPONSABLE: $('funcionario').value.trim(),
        OBSERVACIONES: $('observaciones').value.trim()
    };

    try {
        const id = $('comunicacionId').value;
        await api(id ? `${API}/${id}` : API, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify(datos)
        });
        cerrarModal();
        mostrarMensaje(id ? 'Comunicación actualizada correctamente.' : 'Comunicación registrada correctamente.');
        await cargarTodo();
    } catch (error) {
        $('errorFormulario').textContent = error.message;
    }
}

async function eliminar(id) {
    const confirmar = confirm('¿Está seguro de eliminar esta comunicación?');
    if (!confirmar) return;
    try {
        await api(`${API}/${id}`, { method: 'DELETE' });
        mostrarMensaje('Comunicación eliminada correctamente.');
        await cargarTodo();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
}
