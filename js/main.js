/* ==========================================================================
   OSMI BAKERY — Lógica interactiva y plugins jQuery (T11, T12, T13)
   ========================================================================== */

(function ($) {
  'use strict';

  // Plugin personalizado de jQuery (T11): Contador animado al entrar en pantalla
  $.fn.sendaCounter = function (options) {
    const settings = $.extend({ duration: 1500 }, options);
    return this.each(function () {
      const $el = $(this);
      const target = parseFloat($el.data('target')) || 0;
      const suffix = $el.data('suffix') || '';
      const isDecimal = String(target).includes('.');

      $({ countNum: 0 }).animate(
        { countNum: target },
        {
          duration: settings.duration,
          easing: 'swing',
          step: function () {
            $el.text((isDecimal ? this.countNum.toFixed(1) : Math.floor(this.countNum)) + suffix);
          },
          complete: function () {
            $el.text((isDecimal ? target.toFixed(1) : target) + suffix);
          }
        }
      );
    });
  };

  // Estado del carrito guardado en localStorage
  const CART_KEY = 'osmiBakeryCart';

  function loadCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {
      // Fallback silencioso si el almacenamiento está restringido
    }
  }

  function renderCart() {
    const cart = loadCart();
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    $('.cart-count-badge').text(totalItems).toggleClass('d-none', totalItems === 0);

    const $container = $('#cartItemsContainer');
    const $totalEl = $('#cartTotalAmount');
    const $checkoutBtn = $('#checkoutBtn');

    if (!$container.length) return;

    if (cart.length === 0) {
      $container.html(`
        <div class="text-center py-5 text-muted">
          <i class="bi bi-cup-hot display-4 d-block mb-3 text-secondary opacity-50"></i>
          <p class="mb-1 fw-semibold">Tu pedido está vacío</p>
          <p class="small">Explora nuestro catálogo y agrega tus granos o bebidas favoritas.</p>
        </div>
      `);
      $totalEl.text('S/ 0.00');
      $checkoutBtn.prop('disabled', true);
      return;
    }

    let html = '<ul class="list-group list-group-flush">';
    cart.forEach((item, index) => {
      html += `
        <li class="list-group-item px-0 py-3 d-flex align-items-center justify-content-between gap-2">
          <div>
            <h6 class="mb-1 fw-bold">${item.name}</h6>
            <small class="text-muted">S/ ${item.price.toFixed(2)} c/u</small>
          </div>
          <div class="d-flex align-items-center gap-2">
            <button class="btn btn-sm btn-outline-secondary cart-qty-btn" data-index="${index}" data-delta="-1" aria-label="Disminuir cantidad">−</button>
            <span class="fw-semibold px-1">${item.qty}</span>
            <button class="btn btn-sm btn-outline-secondary cart-qty-btn" data-index="${index}" data-delta="1" aria-label="Aumentar cantidad">+</button>
            <button class="btn btn-sm btn-outline-danger cart-remove-btn ms-1" data-index="${index}" aria-label="Eliminar producto">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </li>
      `;
    });
    html += '</ul>';

    $container.html(html);
    $totalEl.text(`S/ ${totalPrice.toFixed(2)}`);
    $checkoutBtn.prop('disabled', false);
  }

  function showToast(message) {
    const toastEl = document.getElementById('liveCartToast');
    if (!toastEl || typeof bootstrap === 'undefined') return;
    $('#liveCartToastBody').text(message);
    const toast = bootstrap.Toast.getOrCreateInstance(toastEl);
    toast.show();
  }

  $(function () {
    // 1. Navbar con sombra al desplazarse y botón Volver Arriba
    const $navbar = $('.navbar-senda');
    const $backToTop = $('#btn-back-to-top');

    $(window).on('scroll', function () {
      const y = $(this).scrollTop();
      $navbar.toggleClass('scrolled', y > 30);
      $backToTop.toggleClass('show', y > 320);
    });

    $backToTop.on('click', function () {
      $('html, body').animate({ scrollTop: 0 }, 450);
    });

    // 2. Contadores animados con jQuery al aparecer en el viewport (index.html)
    const $counters = $('.senda-counter');
    if ($counters.length) {
      let animated = false;
      const triggerCounters = () => {
        if (animated) return;
        const top = $counters.first().offset().top;
        if ($(window).scrollTop() + $(window).height() >= top + 40) {
          animated = true;
          $counters.sendaCounter({ duration: 1600 });
        }
      };
      $(window).on('scroll', triggerCounters);
      triggerCounters();
    }

    // 3. Carrito interactivo (todas las páginas)
    renderCart();

    $(document).on('click', '.btn-add-cart', function () {
      const $btn = $(this);
      const name = $btn.data('name');
      const price = parseFloat($btn.data('price'));
      if (!name || Number.isNaN(price)) return;

      const cart = loadCart();
      const existing = cart.find((item) => item.name === name);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ name, price, qty: 1 });
      }
      saveCart(cart);
      renderCart();
      showToast(`"${name}" se agregó a tu pedido.`);
    });

    $(document).on('click', '.cart-qty-btn', function () {
      const idx = parseInt($(this).data('index'), 10);
      const delta = parseInt($(this).data('delta'), 10);
      const cart = loadCart();
      if (!cart[idx]) return;
      cart[idx].qty += delta;
      if (cart[idx].qty <= 0) {
        cart.splice(idx, 1);
      }
      saveCart(cart);
      renderCart();
    });

    $(document).on('click', '.cart-remove-btn', function () {
      const idx = parseInt($(this).data('index'), 10);
      const cart = loadCart();
      cart.splice(idx, 1);
      saveCart(cart);
      renderCart();
    });

    $('#checkoutBtn').on('click', function () {
      saveCart([]);
      renderCart();
      $('#cartFeedback').removeClass('d-none').hide().fadeIn(300);
    });

    // 4. Filtro de catálogo por categoría y buscador en productos.html
    function filterCatalog() {
      const activeCat = $('.filter-btn.active').data('category') || 'all';
      const query = ($('#productSearchInput').val() || '').toLowerCase().trim();
      let visibleCount = 0;

      $('.catalog-item').each(function () {
        const $item = $(this);
        const itemCat = $item.data('category');
        const text = $item.text().toLowerCase();
        const matchesCat = activeCat === 'all' || itemCat === activeCat;
        const matchesSearch = !query || text.includes(query);

        if (matchesCat && matchesSearch) {
          $item.stop(true, true).fadeIn(220);
          visibleCount++;
        } else {
          $item.stop(true, true).hide();
        }
      });

      $('#noProductsFound').toggleClass('d-none', visibleCount > 0);
    }

    $('.filter-btn').on('click', function () {
      $('.filter-btn').removeClass('active');
      $(this).addClass('active');
      filterCatalog();
    });

    $('#productSearchInput').on('input', filterCatalog);

    // 5. Modal de vista rápida de producto (productos.html)
    $(document).on('click', '.btn-quick-view', function () {
      const $btn = $(this);
      $('#quickViewTitle').text($btn.data('name'));
      $('#quickViewImg').attr('src', $btn.data('img')).attr('alt', $btn.data('name'));
      $('#quickViewCategory').text($btn.data('categoryLabel'));
      $('#quickViewDesc').text($btn.data('desc'));
      $('#quickViewOrigin').text($btn.data('origin'));
      $('#quickViewPrice').text(`S/ ${parseFloat($btn.data('price')).toFixed(2)}`);
      $('#quickViewAddBtn')
        .data('name', $btn.data('name'))
        .data('price', $btn.data('price'));
    });

    // 6. Plugin jQuery DataTables en la tabla de horarios (contacto.html)
    if ($('#horariosTable').length && $.fn.DataTable) {
      $('#horariosTable').DataTable({
        language: {
          search: 'Buscar sede o actividad:',
          lengthMenu: 'Mostrar _MENU_ registros',
          info: 'Mostrando _START_ a _END_ de _TOTAL_ registros',
          zeroRecords: 'No se encontraron coincidencias',
          paginate: {
            previous: 'Anterior',
            next: 'Siguiente'
          }
        },
        pageLength: 6,
        lengthChange: false,
        info: false,
        paging: false
      });
    }

    // 7. Validación de formulario de contacto con Bootstrap + respuesta dinámica (contacto.html)
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', function (event) {
        event.preventDefault();
        event.stopPropagation();

        if (contactForm.checkValidity()) {
          const nombre = $('#nombreInput').val().trim();
          const motivo = $('#motivoSelect').val();
          $('#contactSuccessMsg').html(
            `<strong>¡Gracias, ${$('<div>').text(nombre).html()}!</strong> Recibimos tu solicitud sobre <em>${$('<div>').text(motivo).html()}</em>. Nuestro equipo te responderá en menos de 24 horas.`
          );
          $('#contactSuccessAlert').removeClass('d-none').hide().slideDown(300);
          contactForm.reset();
          contactForm.classList.remove('was-validated');
        } else {
          contactForm.classList.add('was-validated');
        }
      });
    }
  });
})(jQuery);
