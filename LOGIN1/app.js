// =====================================================
// APP.JS --> TODA LA LÓGICA DE LA SPA EN UN SOLO ARCHIVO
// =====================================================


// =====================================================
// SECCIÓN 1 --> UTILIDADES (hash de contraseñas)
// =====================================================

// --> HASHEAR CONTRASEÑA CON SHA-256
// Convierte la contraseña en un código irreversible antes de guardarla
const hashPassword = async (password) => {
  const encoder = new TextEncoder();         // --> Convierte texto a bytes
  const data = encoder.encode(password);     // --> Codifica la contraseña
  const hashBuffer = await crypto.subtle.digest("SHA-256", data); // --> Aplica SHA-256
  const hashArray = Array.from(new Uint8Array(hashBuffer));       // --> Convierte a arreglo
  const hashHex = hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join(""); // --> Convierte a texto hexadecimal
  return hashHex;
};


// =====================================================
// SECCIÓN 2 --> AUTENTICACIÓN (usuarios y sesión)
// =====================================================

// --> OBTENER UN USUARIO DEL LOCAL STORAGE POR SU EMAIL
const getUser = (email) => {
  const users = JSON.parse(localStorage.getItem("spa_users") || "{}"); // --> Si no hay nada, usa objeto vacío
  return users[email] || null; // --> Retorna el usuario o null si no existe
};

// --> GUARDAR UN USUARIO EN LOCAL STORAGE
const saveUser = (email, userData) => {
  const users = JSON.parse(localStorage.getItem("spa_users") || "{}");
  users[email] = userData;                                         // --> Agrega o sobreescribe el usuario
  localStorage.setItem("spa_users", JSON.stringify(users));        // --> Guarda como texto en localStorage
};

// --> GUARDAR LA SESIÓN ACTIVA (quien está logueado)
const saveSession = (email) => {
  const user = getUser(email);
  localStorage.setItem("spa_session", JSON.stringify({ email, name: user.name || email }));
};

// --> OBTENER LA SESIÓN ACTIVA
const getSession = () => {
  const raw = localStorage.getItem("spa_session");
  if (!raw) return null; // --> Si no hay sesión, retorna null
  try {
    return JSON.parse(raw); // --> Convierte el texto a objeto
  } catch {
    return null;
  }
};

// --> CERRAR SESIÓN (borra la sesión del localStorage)
const clearSession = () => {
  localStorage.removeItem("spa_session");
};

// --> REGISTRAR UN NUEVO USUARIO
const registerUser = async (name, email, password, country, message, termsAccepted) => {
  // --> Validaciones: verificar que los campos no estén vacíos
  if (!name || !email || !password || !country) return { ok: false, msg: "Completa todos los campos obligatorios." };
  if (!termsAccepted) return { ok: false, msg: "Debes aceptar los términos y condiciones." };
  if (password.length < 8) return { ok: false, msg: "La contraseña debe tener al menos 8 caracteres." };

  // --> Validar formato de email con expresión regular
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return { ok: false, msg: "Ingresa un correo electrónico válido." };

  // --> Verificar que el correo no esté ya registrado
  if (getUser(email)) return { ok: false, msg: "Ese correo ya está registrado." };

  // --> Hashear la contraseña antes de guardarla
  const hashed = await hashPassword(password);

  // --> Guardar el usuario con todos sus datos
  saveUser(email, { name, email, password: hashed, country, message });

  return { ok: true, msg: "Registro exitoso. Ahora puedes iniciar sesión." };
};

// --> INICIAR SESIÓN
const loginUser = async (email, password) => {
  if (!email || !password) return { ok: false, msg: "Completa todos los campos." };

  const user = getUser(email); // --> Buscar el usuario por email
  if (!user) return { ok: false, msg: "Correo no registrado." };

  // --> Hashear la contraseña ingresada y comparar con la guardada
  const hashed = await hashPassword(password);
  if (hashed !== user.password) return { ok: false, msg: "Contraseña incorrecta." };

  saveSession(email); // --> Guardar la sesión
  return { ok: true, msg: "Sesión iniciada.", name: user.name };
};


// =====================================================
// SECCIÓN 3 --> PRODUCTOS (CRUD)
// =====================================================

const STORAGE_KEY = "spa_products"; // --> Clave para guardar productos en localStorage

// --> OBTENER TODOS LOS PRODUCTOS
const getProducts = () => {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); // --> Si no hay nada, retorna arreglo vacío
};

// --> GUARDAR LA LISTA DE PRODUCTOS
const saveProducts = (products) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
};

// --> GENERAR UN ID ÚNICO PARA CADA PRODUCTO
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// --> AGREGAR UN PRODUCTO NUEVO
const addProduct = (name, price, category, stock) => {
  if (!name || !price) return { ok: false, msg: "Nombre y precio son requeridos." };

  const products = getProducts();
  const newProduct = {
    id: generateId(),
    name: name.trim(),
    price: parseFloat(price),
    category: category.trim() || "General",
    stock: parseInt(stock) || 0,
    createdAt: new Date().toISOString(),
  };

  products.push(newProduct);   // --> Agrega el producto al arreglo
  saveProducts(products);      // --> Guarda el arreglo actualizado
  return { ok: true, msg: "Producto agregado.", product: newProduct };
};

// --> ACTUALIZAR UN PRODUCTO EXISTENTE
const updateProduct = (id, name, price, category, stock) => {
  if (!name || !price) return { ok: false, msg: "Nombre y precio son requeridos." };

  const products = getProducts();
  const index = products.findIndex((p) => p.id === id); // --> Busca el índice del producto por id
  if (index === -1) return { ok: false, msg: "Producto no encontrado." };

  // --> Reemplaza los datos del producto manteniendo el id y fecha de creación
  products[index] = {
    ...products[index],
    name: name.trim(),
    price: parseFloat(price),
    category: category.trim() || "General",
    stock: parseInt(stock) || 0,
  };

  saveProducts(products);
  return { ok: true, msg: "Producto actualizado." };
};

// --> ELIMINAR UN PRODUCTO POR SU ID
const deleteProduct = (id) => {
  const products = getProducts();
  const filtered = products.filter((p) => p.id !== id); // --> Retorna todos menos el eliminado
  saveProducts(filtered);
  return { ok: true, msg: "Producto eliminado." };
};

// --> BUSCAR PRODUCTOS POR NOMBRE O CATEGORÍA
const searchProducts = (query) => {
  const products = getProducts();
  if (!query) return products;
  const q = query.toLowerCase();
  return products.filter(
    (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
};

// --> OBTENER UN PRODUCTO POR SU ID
const getProductById = (id) => {
  return getProducts().find((p) => p.id === id) || null;
};


// =====================================================
// SECCIÓN 4 --> VISTAS (HTML como template literals)
// =====================================================

// --> VISTA DE AUTENTICACIÓN (login + registro)
const authView = () => `
  <div class="auth-wrapper">
    <div class="auth-card">

      <div class="auth-brand">
        <i class="fa-solid fa-boxes-stacked brand-icon"></i>
        <h1 class="brand-title">StockHub</h1>
        <p class="brand-sub">Gestión de inventario simplificada</p>
      </div>

      <div class="tab-bar">
        <button class="tab-btn active" data-tab="login">
          <i class="fa-solid fa-right-to-bracket"></i> Ingresar
        </button>
        <button class="tab-btn" data-tab="register">
          <i class="fa-solid fa-user-plus"></i> Registrarse
        </button>
      </div>

      <!-- TAB LOGIN -->
      <div class="tab-content active" id="tab-login">
        <div class="form-group">
          <label class="form-label"><i class="fa-solid fa-envelope"></i> Correo electrónico</label>
          <input type="email" id="login-email" class="form-input" placeholder="juan@correo.com" autocomplete="off"/>
        </div>
        <div class="form-group">
          <label class="form-label"><i class="fa-solid fa-lock"></i> Contraseña</label>
          <div class="input-wrapper">
            <input type="password" id="login-password" class="form-input" placeholder="Tu contraseña"/>
            <button class="toggle-pass" data-target="login-password" type="button">
              <i class="fa-solid fa-eye"></i>
            </button>
          </div>
        </div>
        <div id="login-msg" class="form-msg hidden"></div>
        <button id="btn-login" class="btn-primary">
          <span>Ingresar</span>
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>

      <!-- TAB REGISTRO -->
      <div class="tab-content" id="tab-register">
        <div class="register-header">
          <h2 class="register-title">Crear cuenta</h2>
          <p class="register-sub">Rellena los datos para registrarte.</p>
        </div>
        <div class="form-group">
          <label class="form-label">Nombre completo</label>
          <input type="text" id="register-name" class="form-input" placeholder="Ej: Juan Pérez" autocomplete="off"/>
        </div>
        <div class="form-group">
          <label class="form-label">Correo electrónico</label>
          <input type="email" id="register-email" class="form-input" placeholder="juan@correo.com" autocomplete="off"/>
        </div>
        <div class="form-group">
          <label class="form-label">Contraseña</label>
          <div class="input-wrapper">
            <input type="password" id="register-password" class="form-input" placeholder="Mínimo 8 caracteres"/>
            <button class="toggle-pass" data-target="register-password" type="button">
              <i class="fa-solid fa-eye"></i>
            </button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">País</label>
          <select id="register-country" class="form-input form-select">
            <option value="">Selecciona un país</option>
            <option value="Colombia" selected>Colombia</option>
            <option value="México">México</option>
            <option value="Argentina">Argentina</option>
            <option value="Chile">Chile</option>
            <option value="Perú">Perú</option>
            <option value="Venezuela">Venezuela</option>
            <option value="Ecuador">Ecuador</option>
            <option value="España">España</option>
            <option value="Otro">Otro</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Mensaje <span class="form-optional">(opcional)</span></label>
          <textarea id="register-message" class="form-input form-textarea" placeholder="Cuéntanos algo..."></textarea>
        </div>
        <div class="form-group checkbox-group">
          <input type="checkbox" id="register-terms" class="form-checkbox"/>
          <label for="register-terms" class="checkbox-label">
            Acepto los <span class="link-text">términos y condiciones</span>
          </label>
        </div>
        <div id="register-msg" class="form-msg hidden"></div>
        <button id="btn-register" class="btn-primary">
          <span>Registrarme</span>
          <i class="fa-solid fa-check"></i>
        </button>
      </div>

    </div>
  </div>
`;

// --> CARD DE UN PRODUCTO
const productCard = (product) => `
  <div class="product-card" data-id="${product.id}">
    <div class="card-header">
      <span class="card-category">
        <i class="fa-solid fa-tag"></i> ${product.category}
      </span>
      <div class="card-actions">
        <button class="action-btn edit-btn" data-id="${product.id}" title="Editar">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="action-btn delete-btn" data-id="${product.id}" title="Eliminar">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
    <div class="card-body">
      <h3 class="card-name">${product.name}</h3>
      <div class="card-meta">
        <span class="card-price">
          <i class="fa-solid fa-dollar-sign"></i>
          ${parseFloat(product.price).toLocaleString("es-CO", { minimumFractionDigits: 2 })}
        </span>
        <span class="card-stock ${product.stock === 0 ? "out-of-stock" : ""}">
          <i class="fa-solid fa-cubes"></i> ${product.stock} en stock
        </span>
      </div>
    </div>
  </div>
`;

// --> ESTADO VACÍO (cuando no hay productos)
const emptyState = () => `
  <div class="empty-state">
    <i class="fa-solid fa-box-open empty-icon"></i>
    <p>No hay productos registrados.</p>
    <span>Agrega tu primer producto para comenzar.</span>
  </div>
`;

// --> VISTA HOME (inventario)
const homeView = (username) => `
  <div class="home-wrapper">

    <nav class="navbar">
      <div class="nav-brand">
        <i class="fa-solid fa-boxes-stacked"></i>
        <span>StockHub</span>
      </div>
      <div class="nav-right">
        <span class="nav-user">
          <i class="fa-solid fa-circle-user"></i> ${username}
        </span>
        <button id="btn-logout" class="btn-logout">
          <i class="fa-solid fa-right-from-bracket"></i> Cerrar sesión
        </button>
      </div>
    </nav>

    <main class="main-content">

      <div class="toolbar">
        <div class="search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input type="text" id="search-input" class="search-input" placeholder="Buscar por nombre o categoría..."/>
          <button id="btn-clear-search" class="clear-search hidden">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <button id="btn-add-product" class="btn-add">
          <i class="fa-solid fa-plus"></i>
          <span>Nuevo producto</span>
        </button>
      </div>

      <div class="stats-bar" id="stats-bar"></div>
      <div class="products-grid" id="products-grid"></div>

    </main>
  </div>

  <!-- MODAL PRODUCTO -->
  <div class="modal-overlay hidden" id="product-modal">
    <div class="modal">
      <div class="modal-header">
        <h2 id="modal-title"><i class="fa-solid fa-box"></i> Producto</h2>
        <button class="modal-close" id="modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <input type="hidden" id="product-id"/>
        <div class="form-group">
          <label class="form-label"><i class="fa-solid fa-cube"></i> Nombre</label>
          <input type="text" id="product-name" class="form-input" placeholder="Nombre del producto"/>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-dollar-sign"></i> Precio</label>
            <input type="number" id="product-price" class="form-input" placeholder="0.00" min="0" step="0.01"/>
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-cubes"></i> Stock</label>
            <input type="number" id="product-stock" class="form-input" placeholder="0" min="0"/>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label"><i class="fa-solid fa-tag"></i> Categoría</label>
          <input type="text" id="product-category" class="form-input" placeholder="General"/>
        </div>
        <div id="modal-msg" class="form-msg hidden"></div>
        <div class="modal-footer">
          <button id="btn-cancel-modal" class="btn-secondary">
            <i class="fa-solid fa-xmark"></i> Cancelar
          </button>
          <button id="btn-save-product" class="btn-primary">
            <i class="fa-solid fa-floppy-disk"></i> <span>Guardar</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL CONFIRMAR ELIMINAR -->
  <div class="modal-overlay hidden" id="confirm-modal">
    <div class="modal modal-sm">
      <div class="modal-header">
        <h2><i class="fa-solid fa-triangle-exclamation"></i> Confirmar</h2>
        <button class="modal-close" id="confirm-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="confirm-text">¿Seguro que deseas eliminar este producto? Esta acción no se puede deshacer.</p>
        <div class="modal-footer">
          <button id="btn-cancel-delete" class="btn-secondary">
            <i class="fa-solid fa-xmark"></i> Cancelar
          </button>
          <button id="btn-confirm-delete" class="btn-danger">
            <i class="fa-solid fa-trash"></i> Eliminar
          </button>
        </div>
      </div>
    </div>
  </div>
`;


// =====================================================
// SECCIÓN 5 --> CONTROLADOR DE AUTH (eventos login/registro)
// =====================================================

// --> MOSTRAR MENSAJE DE ERROR O ÉXITO EN EL FORMULARIO
const showMsg = (id, msg, isError = true) => {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `form-msg ${isError ? "msg-error" : "msg-success"}`;
};

// --> INICIALIZAR LOS TABS (Ingresar / Registrarse)
const initTabs = () => {
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab; // --> Lee el atributo data-tab del botón

      // --> Quita la clase active de todos y se la pone solo al clickeado
      tabBtns.forEach((b) => b.classList.remove("active"));
      tabContents.forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${target}`).classList.add("active");
    });
  });
};

// --> MOSTRAR U OCULTAR CONTRASEÑA
const initPasswordToggles = () => {
  document.querySelectorAll(".toggle-pass").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      const icon = btn.querySelector("i");
      const ES_OCULTA = input.type === "password";
      input.type = ES_OCULTA ? "text" : "password";
      icon.className = ES_OCULTA ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
    });
  });
};

// --> INICIALIZAR TODA LA VISTA DE AUTH
const initAuth = () => {
  initTabs();
  initPasswordToggles();

  // --> BOTÓN INGRESAR
  const btnLogin = document.getElementById("btn-login");
  btnLogin.addEventListener("click", async () => {
    const email    = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    btnLogin.disabled = true;
    btnLogin.querySelector("span").textContent = "Verificando...";

    const result = await loginUser(email, password);

    if (result.ok) {
      showMsg("login-msg", result.msg, false);
      setTimeout(() => renderHome(), 600); // --> Si todo bien, ir al home
    } else {
      showMsg("login-msg", result.msg, true);
      btnLogin.disabled = false;
      btnLogin.querySelector("span").textContent = "Ingresar";
    }
  });

  // --> ENTER EN EL CAMPO DE CONTRASEÑA DE LOGIN
  document.getElementById("login-password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") btnLogin.click();
  });

  // --> BOTÓN REGISTRARSE
  const btnRegister = document.getElementById("btn-register");
  btnRegister.addEventListener("click", async () => {
    const name     = document.getElementById("register-name").value.trim();
    const email    = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const country  = document.getElementById("register-country").value;
    const message  = document.getElementById("register-message").value.trim();
    const terms    = document.getElementById("register-terms").checked;

    btnRegister.disabled = true;
    btnRegister.querySelector("span").textContent = "Creando cuenta...";

    const result = await registerUser(name, email, password, country, message, terms);
    showMsg("register-msg", result.msg, !result.ok);

    if (result.ok) {
      // --> Si el registro fue exitoso, cambia al tab de login con el email prellenado
      setTimeout(() => {
        document.querySelector('[data-tab="login"]').click();
        document.getElementById("login-email").value = email;
      }, 800);
    }

    btnRegister.disabled = false;
    btnRegister.querySelector("span").textContent = "Registrarme";
  });
};


// =====================================================
// SECCIÓN 6 --> CONTROLADOR DE HOME (productos)
// =====================================================

let pendingDeleteId = null; // --> Guarda el id del producto a eliminar

// --> RENDERIZAR LAS ESTADÍSTICAS ARRIBA DEL GRID
const renderStats = () => {
  const products = getProducts();
  const total    = products.length;
  const stock    = products.reduce((acc, p) => acc + p.stock, 0);
  const valor    = products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const sinStock = products.filter((p) => p.stock === 0).length;

  document.getElementById("stats-bar").innerHTML = `
    <div class="stat-item"><i class="fa-solid fa-boxes-stacked"></i> <span><strong>${total}</strong> productos</span></div>
    <div class="stat-item"><i class="fa-solid fa-cubes"></i> <span><strong>${stock}</strong> unidades</span></div>
    <div class="stat-item"><i class="fa-solid fa-dollar-sign"></i> <span>Valor: <strong>$${valor.toLocaleString("es-CO", { minimumFractionDigits: 2 })}</strong></span></div>
    ${sinStock > 0 ? `<div class="stat-item stat-warning"><i class="fa-solid fa-triangle-exclamation"></i> <span><strong>${sinStock}</strong> sin stock</span></div>` : ""}
  `;
};

// --> RENDERIZAR EL GRID DE PRODUCTOS
const renderGrid = (query = "") => {
  const products = query ? searchProducts(query) : getProducts();
  const grid = document.getElementById("products-grid");
  grid.innerHTML = products.length === 0 ? emptyState() : products.map(productCard).join("");
  renderStats();

  // --> ADJUNTAR EVENTOS A LOS BOTONES DE CADA CARD
  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => openProductModal(btn.dataset.id));
  });
  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => openConfirmModal(btn.dataset.id));
  });
};

// --> ABRIR MODAL (nuevo o editar)
const openProductModal = (id = null) => {
  const modal   = document.getElementById("product-modal");
  const title   = document.getElementById("modal-title");
  const btnSave = document.getElementById("btn-save-product");

  // --> Limpiar campos del modal
  document.getElementById("modal-msg").className = "form-msg hidden";
  document.getElementById("product-id").value       = "";
  document.getElementById("product-name").value     = "";
  document.getElementById("product-price").value    = "";
  document.getElementById("product-stock").value    = "";
  document.getElementById("product-category").value = "";

  if (id) {
    // --> Modo edición: prellenar con los datos del producto
    const product = getProductById(id);
    if (product) {
      title.innerHTML = `<i class="fa-solid fa-pen"></i> Editar producto`;
      btnSave.querySelector("span").textContent = "Actualizar";
      document.getElementById("product-id").value       = product.id;
      document.getElementById("product-name").value     = product.name;
      document.getElementById("product-price").value    = product.price;
      document.getElementById("product-stock").value    = product.stock;
      document.getElementById("product-category").value = product.category;
    }
  } else {
    // --> Modo nuevo
    title.innerHTML = `<i class="fa-solid fa-plus"></i> Nuevo producto`;
    btnSave.querySelector("span").textContent = "Guardar";
  }

  modal.classList.remove("hidden");
  document.getElementById("product-name").focus();
};

// --> CERRAR MODAL DE PRODUCTO
const closeProductModal = () => {
  document.getElementById("product-modal").classList.add("hidden");
};

// --> ABRIR MODAL DE CONFIRMACIÓN DE ELIMINACIÓN
const openConfirmModal = (id) => {
  pendingDeleteId = id;
  document.getElementById("confirm-modal").classList.remove("hidden");
};

// --> CERRAR MODAL DE CONFIRMACIÓN
const closeConfirmModal = () => {
  pendingDeleteId = null;
  document.getElementById("confirm-modal").classList.add("hidden");
};

// --> INICIALIZAR TODA LA VISTA HOME
const initHome = () => {
  const searchQuery = { value: "" }; // --> Estado de la búsqueda activa

  renderGrid(); // --> Renderizar productos al entrar

  // --> CERRAR SESIÓN
  document.getElementById("btn-logout").addEventListener("click", () => {
    clearSession();
    renderAuth_view(); // --> Volver al login
  });

  // --> ABRIR MODAL PARA NUEVO PRODUCTO
  document.getElementById("btn-add-product").addEventListener("click", () => openProductModal(null));

  // --> CERRAR MODALES
  document.getElementById("modal-close").addEventListener("click", closeProductModal);
  document.getElementById("btn-cancel-modal").addEventListener("click", closeProductModal);
  document.getElementById("confirm-close").addEventListener("click", closeConfirmModal);
  document.getElementById("btn-cancel-delete").addEventListener("click", closeConfirmModal);

  // --> CERRAR AL HACER CLIC FUERA DEL MODAL
  document.getElementById("product-modal").addEventListener("click", (e) => {
    if (e.target.id === "product-modal") closeProductModal();
  });
  document.getElementById("confirm-modal").addEventListener("click", (e) => {
    if (e.target.id === "confirm-modal") closeConfirmModal();
  });

  // --> GUARDAR PRODUCTO (nuevo o edición)
  document.getElementById("btn-save-product").addEventListener("click", () => {
    const id       = document.getElementById("product-id").value;
    const name     = document.getElementById("product-name").value.trim();
    const price    = document.getElementById("product-price").value;
    const stock    = document.getElementById("product-stock").value;
    const category = document.getElementById("product-category").value.trim();

    // --> Si hay id es edición, si no es nuevo
    const result = id
      ? updateProduct(id, name, price, category, stock)
      : addProduct(name, price, category, stock);

    if (result.ok) {
      const msgEl = document.getElementById("modal-msg");
      msgEl.textContent = result.msg;
      msgEl.className = "form-msg msg-success";
      setTimeout(() => {
        closeProductModal();
        renderGrid(searchQuery.value);
      }, 500);
    } else {
      const msgEl = document.getElementById("modal-msg");
      msgEl.textContent = result.msg;
      msgEl.className = "form-msg msg-error";
    }
  });

  // --> CONFIRMAR ELIMINACIÓN
  document.getElementById("btn-confirm-delete").addEventListener("click", () => {
    if (!pendingDeleteId) return;
    deleteProduct(pendingDeleteId);
    closeConfirmModal();
    renderGrid(searchQuery.value);
  });

  // --> BÚSQUEDA EN TIEMPO REAL
  const searchInput  = document.getElementById("search-input");
  const clearSearch  = document.getElementById("btn-clear-search");

  searchInput.addEventListener("input", () => {
    searchQuery.value = searchInput.value.trim();
    clearSearch.classList.toggle("hidden", searchQuery.value === "");
    renderGrid(searchQuery.value);
  });

  clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery.value = "";
    clearSearch.classList.add("hidden");
    renderGrid();
  });

  // --> ESC CIERRA MODALES
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductModal();
      closeConfirmModal();
    }
  });
};


// =====================================================
// SECCIÓN 7 --> ENRUTADOR (controla qué vista se muestra)
// =====================================================

const app = document.getElementById("app"); // --> Contenedor principal

// --> MOSTRAR VISTA DE AUTH
const renderAuth_view = () => {
  app.innerHTML = authView(); // --> Inserta el HTML del login/registro
  initAuth();                 // --> Activa los eventos
};

// --> MOSTRAR VISTA DE HOME
const renderHome = () => {
  const session = getSession(); // --> Verifica si hay sesión activa
  if (!session) {
    renderAuth_view();
    return;
  }
  app.innerHTML = homeView(session.name); // --> Inserta el HTML del inventario
  initHome();                             // --> Activa los eventos
};

// --> ARRANCAR LA APP
// Verifica si hay sesión guardada y muestra la vista correspondiente
const session = getSession();
if (session) {
  renderHome();      // --> Ya está logueado, ir al home
} else {
  renderAuth_view(); // --> No hay sesión, mostrar login
}
