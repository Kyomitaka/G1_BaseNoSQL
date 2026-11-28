
(function () {
    'use strict';

    const API = '/api/presupuestos';
    const API_ENTIDADES = '/api/presupuestos/entidades-estatales';

    const $ = id => document.getElementById(id);

    let registros = [];
    let entidades = [];

    const esc = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));

    function formatoMonto(monto) {
        return '₡' + Number(monto || 0).toLocaleString('es-CR');
    }

    function mostrarMensaje(texto, error = false) {
        const elemento = $('mensaje');
        if (!elemento) return;

        elemento.textContent = texto;
        elemento.style.color = error ? '#b91c1c' : '#166534';
    }

    function actualizarEstadisticas() {
        const total = registros.length;

        const montoTotal = registros.reduce(
            (suma, p) => suma + Number(p.MONTO || 0),
            0
        );

        const estatales = registros.filter(
            p => p.TIPO_FONDO === 'Estatal'
        ).length;

        $('statTotal').textContent = total;
        $('statAsignado').textContent = formatoMonto(montoTotal);
        $('statEstatal').textContent = estatales;
    }

    function pintar() {
        const busqueda = $('buscar').value.toLowerCase().trim();

        const filtrados = registros.filter(presupuesto => {
            const entidad = presupuesto.ENTIDAD_ESTATAL || '';

            return [
                entidad,
                presupuesto.TIPO_FONDO,
                presupuesto.DESCRIPCION,
                presupuesto.MONTO,
                presupuesto.FECHA
            ].some(valor =>
                String(valor ?? '').toLowerCase().includes(busqueda)
            );
        });

        $('tablaBody').innerHTML = filtrados.length
            ? filtrados.map(p => `
                <tr>
                    <td>${esc(p.ENTIDAD_ESTATAL || 'No asociada')}</td>
                    <td>
                        <span class="tipo-fondo">
                            ${esc(p.TIPO_FONDO)}
                        </span>
                    </td>
                    <td>${esc(p.DESCRIPCION)}</td>
                    <td>${p.FECHA && !isNaN(new Date(p.FECHA).getTime())
                        ? new Date(p.FECHA).toLocaleDateString('es-CR')
                        : '-'}</td>
                    <td><strong>${formatoMonto(p.MONTO)}</strong></td>
                    <td>
                        <button class="small" data-edit="${esc(p._id)}">
                            Editar
                        </button>
                        <button class="small btn-cancelar" data-delete="${esc(p._id)}">
                            Eliminar
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="6">
                        <div class="empty-state">
                            <p>No hay presupuestos registrados.</p>
                        </div>
                    </td>
                </tr>
            `;

        actualizarEstadisticas();
    }

    async function cargarEntidades() {
        const respuesta = await fetch(API_ENTIDADES);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las entidades estatales.');
        }

        entidades = await respuesta.json();

        $('entidadEstatal').innerHTML =
            '<option value="">Sin entidad asociada</option>' +
            entidades.map(entidad => `
                <option value="${esc(entidad.NOMBRE)}">
                    ${esc(entidad.NOMBRE)}
                </option>
            `).join('');
    }

    async function cargar() {
        try {
            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`Error HTTP ${respuesta.status}`);
            }

            registros = await respuesta.json();

            if (!Array.isArray(registros)) {
                registros = [];
            }

            try {
                await cargarEntidades();
            } catch (error) {
                console.warn(error.message);
            }

            pintar();
            mostrarMensaje('Presupuestos cargados correctamente.');

        } catch (error) {
            mostrarMensaje(
                'No se pudieron cargar los presupuestos: ' + error.message,
                true
            );
        }
    }

    function abrir(presupuesto = null) {
        $('formRegistro').reset();

        $('registroId').value = presupuesto ? presupuesto._id : '';

        $('modalTitulo').textContent = presupuesto
            ? 'Editar presupuesto'
            : 'Nuevo presupuesto';

        $('errorFormulario').textContent = '';

        if (presupuesto) {
            $('monto').value = presupuesto.MONTO ?? '';
            $('tipoFondo').value = presupuesto.TIPO_FONDO || '';
            $('descripcion').value = presupuesto.DESCRIPCION || '';
            $('entidadEstatal').value = presupuesto.ENTIDAD_ESTATAL || '';

            $('fecha').value = presupuesto.FECHA
                ? String(presupuesto.FECHA).substring(0, 10)
                : '';
        }

        $('modal').classList.add('open');
        $('modal').setAttribute('aria-hidden', 'false');
    }

    function cerrar() {
        $('modal').classList.remove('open');
        $('modal').setAttribute('aria-hidden', 'true');
    }

    $('btnNuevo').addEventListener('click', () => abrir());

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', pintar);

    $('cerrarModal').addEventListener('click', cerrar);

    $('cancelar').addEventListener('click', cerrar);

    $('modal').addEventListener('click', evento => {
        if (evento.target === $('modal')) cerrar();
    });

    $('tablaBody').addEventListener('click', async evento => {
        const botonEditar = evento.target.closest('[data-edit]');
        const botonEliminar = evento.target.closest('[data-delete]');

        if (botonEditar) {
            const presupuesto = registros.find(
                p => String(p._id) === botonEditar.dataset.edit
            );

            if (presupuesto) abrir(presupuesto);
        }

        if (botonEliminar) {
            const id = botonEliminar.dataset.delete;

            if (!confirm('¿Deseas eliminar este presupuesto?')) return;

            try {
                const respuesta = await fetch(`${API}/${encodeURIComponent(id)}`, {
                    method: 'DELETE'
                });

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(datos.error || 'No se pudo eliminar el presupuesto.');
                }

                mostrarMensaje('Presupuesto eliminado correctamente.');
                await cargar();

            } catch (error) {
                mostrarMensaje(error.message, true);
            }
        }
    });

    $('formRegistro').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = $('registroId').value;

        const data = {
            MONTO: Number($('monto').value),
            TIPO_FONDO: $('tipoFondo').value,
            DESCRIPCION: $('descripcion').value.trim(),
            FECHA: $('fecha').value,
            ENTIDAD_ESTATAL: $('entidadEstatal').value
        };

        const tiposPermitidos = [
            'Estatal',
            'Donación',
            'Fondos propios'
        ];

        if (
            !Number.isFinite(data.MONTO) ||
            data.MONTO <= 0 ||
            !tiposPermitidos.includes(data.TIPO_FONDO) ||
            !data.DESCRIPCION ||
            !data.FECHA
        ) {
            $('errorFormulario').textContent =
                'Completa todos los campos correctamente.';
            return;
        }

        try {
            const respuesta = await fetch(
                id ? `${API}/${encodeURIComponent(id)}` : API,
                {
                    method: id ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || datos.message || 'No se pudo guardar el presupuesto.'
                );
            }

            cerrar();

            mostrarMensaje(
                id
                    ? 'Presupuesto actualizado correctamente.'
                    : 'Presupuesto registrado correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;
        }
    });

    cargar();

})();
