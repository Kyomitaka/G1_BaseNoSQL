
(function () {
    'use strict';

    const API = '/api/grupos';
    const $ = id => document.getElementById(id);

    let registros = [];

    const esc = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));

    function msg(texto, error = false) {
        const mensaje = $('mensaje');

        mensaje.textContent = texto;
        mensaje.style.color = error ? '#b91c1c' : '#166534';
    }

    function pintar() {
        const busqueda = $('buscar').value.toLowerCase();

        const filtrados = registros.filter(grupo =>
            String(grupo.NOMBRE || '').toLowerCase().includes(busqueda)
        );

        $('tablaBody').innerHTML = filtrados.length
            ? filtrados.map(grupo => {

                const ocupados = Number(
                    grupo.CUPOS_OCUPADOS ?? grupo.MATRICULADOS ?? 0
                );

                const disponibles = Number(
                    grupo.CUPOS_DISPONIBLES ??
                    Math.max(0, grupo.CAPACIDAD - ocupados)
                );

                return `
                    <tr>
                        <td>${esc(grupo.NOMBRE)}</td>

                        <td>
                            ${esc(grupo.EDAD_MINIMA)} -
                            ${esc(grupo.EDAD_MAXIMA)} años
                        </td>

                        <td>${esc(grupo.CAPACIDAD)}</td>

                        <td>${ocupados}</td>

                        <td>${disponibles}</td>

                        <td>
                            <button
                                class="small"
                                data-edit="${esc(grupo._id)}"
                                type="button">
                                Editar
                            </button>

                            <button
                                class="small btn-cancelar"
                                data-delete="${esc(grupo._id)}"
                                type="button">
                                Eliminar
                            </button>
                        </td>
                    </tr>
                `;
            }).join('')
            : `
                <tr>
                    <td colspan="6">
                        <div class="empty-state">
                            <p>No hay grupos registrados.</p>
                        </div>
                    </td>
                </tr>
            `;

        // Estadísticas
        $('statTotal').textContent = registros.length;

        const ocupadosTotal = registros.reduce(
            (total, grupo) =>
                total + Number(grupo.CUPOS_OCUPADOS ?? grupo.MATRICULADOS ?? 0),
            0
        );

        const disponiblesTotal = registros.reduce(
            (total, grupo) =>
                total + Number(
                    grupo.CUPOS_DISPONIBLES ??
                    Math.max(
                        0,
                        grupo.CAPACIDAD - Number(
                            grupo.CUPOS_OCUPADOS ?? grupo.MATRICULADOS ?? 0
                        )
                    )
                ),
            0
        );

        $('statOcupados').textContent = ocupadosTotal;
        $('statDisponibles').textContent = disponiblesTotal;
    }

    async function cargar() {
        try {
            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`HTTP ${respuesta.status}`);
            }

            registros = await respuesta.json();

            pintar();

        } catch (error) {
            msg('No se pudieron cargar los grupos: ' + error.message, true);
        }
    }

    function abrir(grupo = null) {
        $('formRegistro').reset();

        $('registroId').value = grupo ? grupo._id : '';

        $('modalTitulo').textContent = grupo
            ? 'Editar grupo'
            : 'Nuevo grupo';

        $('errorFormulario').textContent = '';

        if (grupo) {
            $('nombre').value = grupo.NOMBRE || '';
            $('edadMinima').value = grupo.EDAD_MINIMA ?? '';
            $('edadMaxima').value = grupo.EDAD_MAXIMA ?? '';
            $('capacidad').value = grupo.CAPACIDAD ?? '';
        }

        $('modal').classList.add('open');
        $('modal').setAttribute('aria-hidden', 'false');
    }

    function cerrar() {
        $('modal').classList.remove('open');
        $('modal').setAttribute('aria-hidden', 'true');
    }

    // Eventos de botones
    $('btnNuevo').addEventListener('click', () => abrir());

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', pintar);

    $('cerrarModal').addEventListener('click', cerrar);

    $('cancelar').addEventListener('click', cerrar);

    // Cerrar al hacer clic fuera del formulario
    $('modal').addEventListener('click', evento => {
        if (evento.target === $('modal')) {
            cerrar();
        }
    });

    // Editar y eliminar
    $('tablaBody').addEventListener('click', async evento => {

        const idEditar = evento.target.dataset.edit;
        const idEliminar = evento.target.dataset.delete;

        if (idEditar) {
            const grupo = registros.find(
                x => String(x._id) === idEditar
            );

            if (grupo) abrir(grupo);
        }

        if (idEliminar) {

            const confirmar = confirm(
                '¿Deseas eliminar este grupo?'
            );

            if (!confirmar) return;

            try {
                const respuesta = await fetch(`${API}/${idEliminar}`, {
                    method: 'DELETE'
                });

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(datos.error || 'No se pudo eliminar el grupo.');
                }

                msg('Grupo eliminado correctamente.');

                await cargar();

            } catch (error) {
                msg(error.message, true);
            }
        }
    });

    // Registrar y actualizar
    $('formRegistro').addEventListener('submit', async evento => {

        evento.preventDefault();

        const id = $('registroId').value;

        const data = {
            NOMBRE: $('nombre').value.trim(),
            EDAD_MINIMA: Number($('edadMinima').value),
            EDAD_MAXIMA: Number($('edadMaxima').value),
            CAPACIDAD: Number($('capacidad').value)
        };

        if (
            !data.NOMBRE ||
            !Number.isInteger(data.EDAD_MINIMA) ||
            !Number.isInteger(data.EDAD_MAXIMA) ||
            !Number.isInteger(data.CAPACIDAD) ||
            data.CAPACIDAD <= 0 ||
            data.EDAD_MINIMA < 0 ||
            data.EDAD_MAXIMA < data.EDAD_MINIMA
        ) {
            $('errorFormulario').textContent =
                'Revisa los datos ingresados.';

            return;
        }

        try {
            const respuesta = await fetch(
                id ? `${API}/${id}` : API,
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
                    datos.error || 'No se pudo guardar el grupo.'
                );
            }

            cerrar();

            msg(
                id
                    ? 'Grupo actualizado correctamente.'
                    : 'Grupo registrado correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;
        }
    });

    // Carga inicial
    cargar();

})();
