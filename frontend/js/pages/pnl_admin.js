
// Panel administrativo ArenaGG: consultas y modificaciones persistidas en MySQL.
(() => {
  'use strict';

  const tabs = [...document.querySelectorAll('[data-admin-tab]')];
  const panels = [...document.querySelectorAll('[data-admin-panel]')];
  const mensaje = document.getElementById('mensaje-admin');

  const numero = v => new Intl.NumberFormat('es-CO').format(Number(v || 0));
  const fecha = v => v ? new Date(String(v).replace(' ', 'T')).toLocaleDateString('es-CO') : '—';

  const seguro = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  let datos = {
    usuarios: [],
    torneos: [],
    equipos: []
  };

  function mostrarMensaje(t, error = false) {
    mensaje.hidden = !t;
    mensaje.textContent = t || '';
    mensaje.classList.toggle('mensaje-error', error);
  }

  function activar(tab) {
    tabs.forEach(x => {
      const a = x === tab;
      x.classList.toggle('activa', a);
      x.setAttribute('aria-selected', String(a));
    });

    panels.forEach(p => {
      p.hidden = p.dataset.adminPanel !== tab.dataset.adminTab;
    });
  }

  tabs.forEach(t => t.addEventListener('click', () => activar(t)));

  function filaVacia(tb, n, t) {
    tb.innerHTML = '';

    const tr = document.createElement('tr');
    tr.className = 'admin-fila-vacia';

    const td = document.createElement('td');
    td.colSpan = n;
    td.textContent = t;

    tr.append(td);
    tb.append(tr);
  }

  function pintarResumen(r) {
    const vals = {
      'stat-usuarios': r.usuarios,
      'stat-equipos': r.equipos,
      'stat-torneos': r.torneos,
      'stat-solicitudes': r.solicitudes,
      'estadistica-jugadores': r.jugadores,
      'estadistica-organizadores': r.organizadores,
      'estadistica-admins': r.administradores,
      'estadistica-miembros': r.miembros,
      'estadistica-inscripciones': r.inscripciones,
      'estadistica-atendidas': r.solicitudes_atendidas,
      'contador-solicitudes': r.solicitudes
    };

    Object.entries(vals).forEach(([id, v]) => {
      const n = document.getElementById(id);

      if (n) n.textContent = numero(v);
    });
  }

  function pintarUsuarios(lista = datos.usuarios) {
    const tb = document.getElementById('tabla-usuarios');
    const tpl = document.getElementById('plantilla-fila-usuario');

    tb.innerHTML = '';

    if (!lista.length) {
      return filaVacia(tb, 6, 'No hay usuarios que coincidan con los filtros.');
    }

    lista.forEach(u => {
      const tr = tpl.content.firstElementChild.cloneNode(true);
      const img = tr.querySelector('[data-usuario-avatar]');

      if (typeof pintarAvatar === 'function') {
        pintarAvatar(img, {
          nick: u.nombre_usuario,
          foto: u.foto || ''
        });
      } else {
        img.textContent = (u.nombre_usuario || '?').charAt(0).toUpperCase();
      }

      tr.querySelector('[data-usuario-nombre]').textContent = u.nombre_usuario;
      tr.querySelector('[data-usuario-correo]').textContent = u.correo;
      tr.querySelector('[data-usuario-rol]').textContent = u.rol;
      tr.querySelector('[data-usuario-estado]').textContent = Number(u.activo) ? 'Activo' : 'Inactivo';
      tr.querySelector('[data-usuario-fecha]').textContent = fecha(u.creado_en);

      tr.querySelector('[data-usuario-accion]').onclick = () => alert(
        `Usuario: ${u.nombre_usuario}\nCorreo: ${u.correo}\nRol: ${u.rol}\nEstado: ${Number(u.activo) ? 'Activo' : 'Inactivo'}`
      );

      tr.querySelector('[data-usuario-editar]').onclick = () => editarUsuario(u);

      tr.dataset.rol = u.rol;
      tr.dataset.estado = String(u.activo);

      tb.append(tr);
    });

    aplicarFiltros('usuarios');
  }

  function editarUsuario(u) {
    abrirEditor('usuario', u);
  }

  const modalEditor = document.getElementById('modal-editor-admin');
  const formularioEditor = document.getElementById('formulario-editor-admin');
  const camposEditor = document.getElementById('campos-editor-admin');

  let editorActual = null;

  const valorFecha = v => v ? String(v).replace(' ', 'T').slice(0, 16) : '';

  function campoEditor(label, name, value, type = 'text', extra = '') {
    return `
      <label class="admin-editor-campo">
        <span>${label}</span>
        <input name="${name}" type="${type}" value="${seguro(value ?? '')}" ${extra}>
      </label>
    `;
  }

  function selectEditor(label, name, value, options) {
    return `
      <label class="admin-editor-campo">
        <span>${label}</span>
        <select name="${name}">
          ${options.map(([v, t]) => `
            <option value="${v}" ${String(value) === v ? 'selected' : ''}>${t}</option>
          `).join('')}
        </select>
      </label>
    `;
  }

  function abrirEditor(tipo, item) {
    editorActual = {
      tipo,
      item
    };

    let html = '';

    if (tipo === 'usuario') {
      html =
        campoEditor('Nombre de usuario', 'nombre_usuario', item.nombre_usuario, 'text', 'maxlength="30" required') +
        campoEditor('Correo electrónico', 'correo', item.correo, 'email', 'maxlength="120" required') +
        selectEditor('Rol', 'rol', item.rol, [
          ['jugador', 'Jugador'],
          ['organizador', 'Organizador'],
          ['admin', 'Administrador']
        ]) +
        selectEditor('Estado de la cuenta', 'activo', String(item.activo), [
          ['1', 'Activo'],
          ['0', 'Inactivo']
        ]);
    } else if (tipo === 'equipo') {
      html =
        campoEditor('Nombre del equipo', 'nombre', item.nombre, 'text', 'maxlength="50" required') +
        selectEditor('Estado', 'activo', String(item.activo), [
          ['1', 'Activo'],
          ['0', 'Inactivo']
        ]);
    } else {
      html =
        campoEditor('Nombre del torneo', 'nombre', item.nombre, 'text', 'maxlength="100" required') +
        `
          <label class="admin-editor-campo admin-editor-ancho">
            <span>Descripción</span>
            <textarea name="descripcion" rows="3">${seguro(item.descripcion || '')}</textarea>
          </label>
        ` +
        selectEditor('Modalidad', 'modalidad', item.modalidad, [
          ['individual', 'Individual'],
          ['equipos', 'Equipos']
        ]) +
        campoEditor('Cupo máximo', 'max_participantes', item.max_participantes, 'number', 'min="1" required') +
        campoEditor('Jugadores por equipo', 'jugadores_por_equipo', item.jugadores_por_equipo || 5, 'number', 'min="1"') +
        campoEditor('Inicio de inscripciones', 'inscripcion_inicio', valorFecha(item.inscripcion_inicio), 'datetime-local', 'required') +
        campoEditor('Cierre de inscripciones', 'inscripcion_fin', valorFecha(item.inscripcion_fin), 'datetime-local', 'required') +
        campoEditor('Fecha de inicio', 'fecha_inicio', valorFecha(item.fecha_inicio), 'datetime-local', 'required') +
        campoEditor('Fecha de finalización', 'fecha_fin', valorFecha(item.fecha_fin), 'datetime-local') +
        `
          <label class="admin-editor-campo admin-editor-ancho">
            <span>Indicaciones</span>
            <textarea name="indicaciones" rows="3">${seguro(item.indicaciones || '')}</textarea>
          </label>
        ` +
        selectEditor('Estado del torneo', 'estado', item.estado, [
          ['borrador', 'Borrador'],
          ['publicado', 'Publicado'],
          ['cancelado', 'Cancelado'],
          ['finalizado', 'Finalizado']
        ]) +
        selectEditor('Visibilidad', 'activo', String(item.activo), [
          ['1', 'Activo'],
          ['0', 'Inactivo']
        ]);
    }

    document.getElementById('titulo-editor-admin').textContent =
      tipo === 'usuario' ? 'Actualizar usuario' :
      tipo === 'equipo' ? 'Actualizar equipo' :
      'Actualizar torneo';

    camposEditor.innerHTML = html;

    const campoJugadores = formularioEditor.elements.jugadores_por_equipo;

    if (campoJugadores) {
      campoJugadores.closest('label').hidden = item.modalidad !== 'equipos';
    }

    modalEditor.classList.add('is-visible');
    modalEditor.setAttribute('aria-hidden', 'false');

    document.body.style.overflow = 'hidden';

    camposEditor.querySelector('input,select,textarea')?.focus();
  }

  function cerrarEditor() {
    modalEditor.classList.remove('is-visible');
    modalEditor.setAttribute('aria-hidden', 'true');

    document.body.style.overflow = '';

    formularioEditor.reset();
    editorActual = null;
  }

  document.getElementById('cerrar-editor-admin').addEventListener('click', cerrarEditor);
  document.getElementById('cancelar-editor-admin').addEventListener('click', cerrarEditor);

  modalEditor.addEventListener('click', e => {
    if (e.target === modalEditor) cerrarEditor();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && editorActual) cerrarEditor();
  });

  camposEditor.addEventListener('change', e => {
    if (e.target.name === 'modalidad') {
      const jugadores = formularioEditor.elements.jugadores_por_equipo;

      if (jugadores) {
        jugadores.closest('label').hidden = e.target.value !== 'equipos';
      }
    }
  });

  formularioEditor.addEventListener('submit', async e => {
    e.preventDefault();

    if (!editorActual) return;

    const { tipo, item } = editorActual;
    const fd = new FormData(formularioEditor);
    const payload = Object.fromEntries(fd.entries());

    payload.activo = Number(payload.activo);

    let ruta, datosEnvio;

    if (tipo === 'usuario') {
      ruta = `/admin/usuarios/${item.id}`;
      datosEnvio = payload;
    } else if (tipo === 'equipo') {
      ruta = `/admin/equipos/${item.id}`;
      datosEnvio = payload;
    } else {
      payload.max_participantes = Number(payload.max_participantes);

      payload.jugadores_por_equipo = payload.modalidad === 'equipos'
        ? Number(payload.jugadores_por_equipo) || null
        : null;

      ['inscripcion_inicio', 'inscripcion_fin', 'fecha_inicio', 'fecha_fin'].forEach(k => {
        if (payload[k]) {
          payload[k] = payload[k].replace('T', ' ') + ':00';
        } else {
          payload[k] = null;
        }
      });

      ruta = `/admin/torneos/${item.id}`;
      datosEnvio = payload;
    }

    const guardar = formularioEditor.querySelector('[type="submit"]');

    guardar.disabled = true;
    guardar.textContent = 'Guardando...';

    const resultado = await llamarApi(ruta, {
      metodo: 'PATCH',
      datos: datosEnvio
    });

    guardar.disabled = false;
    guardar.textContent = 'Guardar / Actualizar';

    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || 'No se pudieron guardar los cambios.', true);
      return;
    }

    cerrarEditor();
    mostrarMensaje(resultado.mensaje || 'Cambios guardados correctamente.');

    await cargarPanel();
  });

  function pintarTorneos(lista = datos.torneos) {
    const tb = document.getElementById('tabla-torneos');
    const tpl = document.getElementById('plantilla-fila-torneo');

    tb.innerHTML = '';

    if (!lista.length) {
      return filaVacia(tb, 6, 'No hay torneos que coincidan con los filtros.');
    }

    lista.forEach(t => {
      const tr = tpl.content.firstElementChild.cloneNode(true);

      tr.querySelector('[data-torneo-nombre]').textContent = t.nombre;
      tr.querySelector('[data-torneo-juego]').textContent = t.juego;
      tr.querySelector('[data-torneo-organizador]').textContent = t.organizador;
      tr.querySelector('[data-torneo-estado]').textContent = Number(t.activo) ? t.estado : 'Inactivo';
      tr.querySelector('[data-torneo-fecha]').textContent = fecha(t.fecha_inicio);

      tr.querySelector('[data-torneo-accion]').onclick = () => alert(
        `Torneo: ${t.nombre}\nJuego: ${t.juego}\nOrganizador: ${t.organizador}\nInscritos: ${t.inscritos}\nEstado: ${t.estado}`
      );

      tr.querySelector('[data-torneo-editar]').onclick = () => editarTorneo(t);

      tr.dataset.estado = String(t.activo);

      tb.append(tr);
    });

    aplicarFiltros('torneos');
  }

  function editarTorneo(t) {
    abrirEditor('torneo', t);
  }

  function pintarEquipos(lista = datos.equipos) {
    const tb = document.getElementById('tabla-equipos');
    const tpl = document.getElementById('plantilla-fila-equipo');

    tb.innerHTML = '';

    if (!lista.length) {
      return filaVacia(tb, 6, 'No hay equipos que coincidan con los filtros.');
    }

    lista.forEach(e => {
      const tr = tpl.content.firstElementChild.cloneNode(true);
      const img = tr.querySelector('[data-equipo-logo]');

      img.src = e.logo || '../img/logo-favicon.png';

      img.onerror = () => {
        img.src = '../img/logo-favicon.png';
      };

      tr.querySelector('[data-equipo-nombre]').textContent = e.nombre;
      tr.querySelector('[data-equipo-lider]').textContent = e.lider || 'Sin líder';
      tr.querySelector('[data-equipo-miembros]').textContent = numero(e.miembros);
      tr.querySelector('[data-equipo-estado]').textContent = Number(e.activo) ? 'Activo' : 'Inactivo';
      tr.querySelector('[data-equipo-fecha]').textContent = fecha(e.creado_en);

      tr.querySelector('[data-equipo-ver]').onclick = () => alert(
        `Equipo: ${e.nombre}\nLíder: ${e.lider || 'Sin líder'}\nMiembros activos: ${e.miembros}\nEstado: ${Number(e.activo) ? 'Activo' : 'Inactivo'}`
      );

      tr.querySelector('[data-equipo-editar]').onclick = () => editarEquipo(e);

      tr.dataset.estado = String(e.activo);

      tb.append(tr);
    });

    aplicarFiltros('equipos');
  }

  function editarEquipo(e) {
    abrirEditor('equipo', e);
  }

  function pintarSolicitudes(lista) {
    const box = document.getElementById('lista-solicitudes');
    const tpl = document.getElementById('plantilla-solicitud');

    box.innerHTML = '';

    if (!lista.length) {
      const d = document.createElement('div');
      d.className = 'admin-vacio';
      d.textContent = 'Todavía no hay solicitudes de organizador.';

      box.append(d);
      return;
    }

    lista.forEach(s => {
      const card = tpl.content.firstElementChild.cloneNode(true);

      card.querySelector('[data-solicitud-usuario]').textContent = `${s.nombre_usuario} · ${s.correo}`;
      card.querySelector('[data-solicitud-detalle]').textContent = s.mensaje;
      card.querySelector('[data-solicitud-fecha]').textContent = `Enviada: ${fecha(s.creada_en)} · Estado: ${s.estado}`;

      const a = card.querySelector('[data-solicitud-aprobar]');
      const r = card.querySelector('[data-solicitud-rechazar]');
      const pend = s.estado === 'pendiente';

      a.hidden = !pend;
      r.hidden = !pend;

      const resolver = async estado => {
        a.disabled = r.disabled = true;

        const out = await llamarApi(`/admin/solicitudes/${s.id}`, {
          metodo: 'PATCH',
          datos: { estado }
        });

        mostrarMensaje(out.mensaje, !out.ok);

        if (out.ok) {
          await cargarPanel();
        } else {
          a.disabled = r.disabled = false;
        }
      };

      a.onclick = () => resolver('aprobada');
      r.onclick = () => resolver('rechazada');

      box.append(card);
    });
  }

  function aplicarFiltros(tipo) {
    const q = (document.getElementById(`buscar-${tipo}`)?.value || '').trim().toLocaleLowerCase('es');
    const estado = document.getElementById(`filtro-estado-${tipo}`)?.value || '';
    const rol = document.getElementById('filtro-rol-usuarios')?.value || '';

    const tb = document.getElementById(`tabla-${tipo}`);

    if (!tb) return;

    tb.querySelectorAll('tr:not(.admin-fila-vacia)').forEach(tr => {
      tr.hidden = !(
        tr.textContent.toLocaleLowerCase('es').includes(q) &&
        (!estado || tr.dataset.estado === estado) &&
        (tipo !== 'usuarios' || !rol || tr.dataset.rol === rol)
      );
    });
  }

  ['usuarios', 'torneos', 'equipos'].forEach(tipo => {
    document.getElementById(`buscar-${tipo}`)?.addEventListener('input', () => aplicarFiltros(tipo));

    document.getElementById(`filtro-estado-${tipo}`)?.addEventListener('change', () => aplicarFiltros(tipo));
  });

  document.getElementById('filtro-rol-usuarios')?.addEventListener('change', () => aplicarFiltros('usuarios'));

  async function cargarEstadisticas() {
    const desde = document.getElementById('estadisticas-desde').value;
    const hasta = document.getElementById('estadisticas-hasta').value;

    if (desde && hasta && desde > hasta) {
      mostrarMensaje('La fecha inicial no puede ser posterior a la fecha final.', true);
      return;
    }

    const params = new URLSearchParams();

    if (desde) params.set('desde', desde);
    if (hasta) params.set('hasta', hasta);

    const r = await llamarApi(`/admin/estadisticas${params.toString() ? `?${params}` : ''}`);

    if (!r.ok) {
      mostrarMensaje(r.mensaje || 'No se pudieron cargar las estadísticas.', true);
      return;
    }

    pintarEstadisticas(r.estadisticas);
    mostrarMensaje('Estadísticas actualizadas para el periodo seleccionado.');
  }

  function pintarEstadisticas(r) {
    const vals = {
      'estadistica-jugadores': r.jugadores,
      'estadistica-organizadores': r.organizadores,
      'estadistica-admins': r.administradores,
      'estadistica-miembros': r.miembros,
      'estadistica-inscripciones': r.inscripciones,
      'estadistica-atendidas': r.solicitudes_atendidas
    };

    Object.entries(vals).forEach(([id, v]) => {
      const n = document.getElementById(id);

      if (n) n.textContent = numero(v);
    });
  }

  document.getElementById('btn-filtrar-estadisticas').addEventListener('click', cargarEstadisticas);

  document.getElementById('btn-limpiar-estadisticas').addEventListener('click', () => {
    document.getElementById('estadisticas-desde').value = '';
    document.getElementById('estadisticas-hasta').value = '';

    cargarEstadisticas();
  });

  async function cargarPanel() {
    mostrarMensaje('Cargando información del servidor...');

    const [r, u, t, e, s] = await Promise.all([
      llamarApi('/admin/resumen'),
      llamarApi('/admin/usuarios'),
      llamarApi('/admin/torneos'),
      llamarApi('/admin/equipos'),
      llamarApi('/admin/solicitudes')
    ]);

    const error = [r, u, t, e, s].find(x => !x.ok);

    if (error) {
      mostrarMensaje(error.mensaje || 'No se pudo cargar la información administrativa.', true);
      return;
    }

    datos = {
      usuarios: u.usuarios || [],
      torneos: t.torneos || [],
      equipos: e.equipos || []
    };

    pintarResumen(r.resumen);
    pintarEstadisticas(r.resumen);
    pintarUsuarios();
    pintarTorneos();
    pintarEquipos();
    pintarSolicitudes(s.solicitudes || []);

    mostrarMensaje('Información actualizada desde la base de datos.');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const usuario = typeof obtenerUsuario === 'function' ? obtenerUsuario() : null;

    if (!usuario) {
      location.href = '../../index.html?abrir=login';
      return;
    }

    if (usuario.rol !== 'admin') {
      location.href = '../../index.html';
      return;
    }

    cargarPanel();
  });
})();
