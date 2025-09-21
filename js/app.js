// Main Application JavaScript for Biblioteca SAN JOSE
import { auth, db } from '../firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    updateDoc, 
    query, 
    where, 
    orderBy,
    getDoc,
    setDoc,
    serverTimestamp,
    limit 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Application State
let currentUser = null;
let books = [];
let loans = [];
let users = [];

// DOM Elements
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userMenu = document.getElementById('userMenu');
const userName = document.getElementById('userName');
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const bookModal = document.getElementById('bookModal');
const loading = document.getElementById('loading');

// Navigation
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');

// Forms
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

// Search and Filter
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const booksGrid = document.getElementById('booksGrid');

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
    initializeApp();
    setupEventListeners();
    await initializeBooks();
    
    // Setup admin user
    try {
        const { autoSetupAdmin } = await import('./admin-setup.js');
        await autoSetupAdmin();
    } catch (error) {
        console.log('Admin setup module not available:', error);
    }
});

// Initialize Firebase Auth State Listener
function initializeApp() {
    console.log('Initializing app...');
    
    // Test Firebase connection
    onAuthStateChanged(auth, (user) => {
        console.log('Auth state changed:', user ? 'User logged in' : 'User logged out');
        if (user) {
            currentUser = user;
            console.log('Current user:', user.email);
            updateUIForLoggedInUser();
            loadUserData();
        } else {
            currentUser = null;
            updateUIForLoggedOutUser();
        }
    }, (error) => {
        console.error('Auth state change error:', error);
        showToast('Error de conexión con Firebase: ' + error.message, 'error');
    });
}

// Setup Event Listeners
function setupEventListeners() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = e.target.getAttribute('href').substring(1);
            showSection(targetSection);
            updateActiveNavLink(e.target);
        });
    });

    // Auth buttons
    loginBtn.addEventListener('click', () => showModal(loginModal));
    registerBtn.addEventListener('click', () => showModal(registerModal));
    logoutBtn.addEventListener('click', handleLogout);

    // Modal close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            hideModal(modal);
        });
    });

    // Modal background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal);
            }
        });
    });

    // Forms
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);

    // Search and Filter
    searchInput.addEventListener('input', filterBooks);
    categoryFilter.addEventListener('change', filterBooks);
    
    // Add Book functionality (Admin only)
    const addBookBtn = document.getElementById('addBookBtn');
    const addBookModal = document.getElementById('addBookModal');
    const addBookForm = document.getElementById('addBookForm');
    const cancelAddBook = document.getElementById('cancelAddBook');
    
    if (addBookBtn) {
        console.log('✅ Event listener añadido al botón "Agregar Libro"');
        addBookBtn.addEventListener('click', (e) => {
            console.log('🔄 Click en botón "Agregar Libro"');
            e.preventDefault();
            if (addBookModal) {
                console.log('📝 Abriendo modal de agregar libro');
                showModal(addBookModal);
            } else {
                console.error('❌ Modal "addBookModal" no encontrado');
            }
        });
    } else {
        console.error('❌ Botón "addBookBtn" no encontrado durante setup');
    }
    
    if (cancelAddBook) {
        cancelAddBook.addEventListener('click', () => hideModal(addBookModal));
    }
    
    if (addBookForm) {
        addBookForm.addEventListener('submit', handleAddBook);
    }
}

// Navigation Functions
async function showSection(sectionId) {
    console.log('🔄 Navegando a sección:', sectionId);
    
    try {
        sections.forEach(section => {
            section.classList.remove('active');
        });
        
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
            console.log('✅ Sección activada:', sectionId);
        } else {
            console.error('❌ Sección no encontrada:', sectionId);
            return;
        }
        
        // Update navigation links
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + sectionId) {
                link.classList.add('active');
            }
        });
        
        // Load specific data when navigating to sections
        if (sectionId === 'reportes' && currentUser) {
            console.log('📊 Cargando reportes...');
            await loadReports();
        } else if (sectionId === 'mis-prestamos' && currentUser) {
            console.log('📋 Recargando préstamos al navegar...');
            await loadUserLoans();
        } else if (sectionId === 'catalogo') {
            console.log('📚 Cargando catálogo...');
            await loadBooks();
        }
    } catch (error) {
        console.error('❌ Error en showSection:', error);
    }
}

function updateActiveNavLink(activeLink) {
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
    activeLink.classList.add('active');
}

// Modal Functions
function showModal(modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideModal(modal) {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Authentication Functions
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Validaciones básicas
    if (!email || !password) {
        showToast('Por favor completa todos los campos', 'warning');
        return;
    }

    if (!isValidEmail(email)) {
        showToast('Por favor ingresa un email válido', 'warning');
        return;
    }

    showLoading();
    try {
        console.log('Attempting login for:', email);
        await signInWithEmailAndPassword(auth, email, password);
        hideModal(loginModal);
        showToast('Inicio de sesión exitoso', 'success');
        loginForm.reset();
        console.log('Login successful');
    } catch (error) {
        console.error('Login error:', error);
        let errorMessage = 'Error al iniciar sesión';
        
        switch (error.code) {
            case 'auth/user-not-found':
                errorMessage = 'Usuario no encontrado';
                break;
            case 'auth/wrong-password':
                errorMessage = 'Contraseña incorrecta';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Email inválido';
                break;
            case 'auth/too-many-requests':
                errorMessage = 'Demasiados intentos. Intenta más tarde';
                break;
            default:
                errorMessage = error.message;
        }
        
        showToast(errorMessage, 'error');
    }
    hideLoading();
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;

    // Validaciones
    if (!name || !email || !password || !role) {
        showToast('Por favor completa todos los campos', 'warning');
        return;
    }

    if (name.length < 2) {
        showToast('El nombre debe tener al menos 2 caracteres', 'warning');
        return;
    }

    if (!isValidEmail(email)) {
        showToast('Por favor ingresa un email válido', 'warning');
        return;
    }

    if (password.length < 6) {
        showToast('La contraseña debe tener al menos 6 caracteres', 'warning');
        return;
    }

    // Validar que solo se permitan roles de estudiante y docente
    if (role !== 'estudiante' && role !== 'docente') {
        showToast('Solo se permite registro como Estudiante o Docente', 'error');
        return;
    }

    showLoading();
    try {
        console.log('Attempting registration for:', email);
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Save user profile to Firestore
        await setDoc(doc(db, 'users', user.uid), {
            name: name,
            email: email,
            role: role,
            createdAt: serverTimestamp(),
            isActive: true
        });

        console.log('User registered successfully:', user.uid);
        hideModal(registerModal);
        showToast('Registro exitoso. ¡Bienvenido a la Biblioteca SAN JOSE!', 'success');
        registerForm.reset();
    } catch (error) {
        console.error('Registration error:', error);
        let errorMessage = 'Error al registrarse';
        
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage = 'Este email ya está registrado';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Email inválido';
                break;
            case 'auth/weak-password':
                errorMessage = 'La contraseña es muy débil';
                break;
            default:
                errorMessage = error.message;
        }
        
        showToast(errorMessage, 'error');
    }
    hideLoading();
}

async function handleLogout() {
    try {
        await signOut(auth);
        showToast('Sesión cerrada correctamente', 'success');
        showSection('inicio');
        updateActiveNavLink(document.querySelector('a[href="#inicio"]'));
    } catch (error) {
        showToast('Error al cerrar sesión: ' + error.message, 'error');
    }
}

// UI Update Functions
function updateUIForLoggedInUser() {
    loginBtn.style.display = 'none';
    registerBtn.style.display = 'none';
    userMenu.style.display = 'flex';
    
    // Show user-specific navigation
    document.getElementById('misPrestamosLink').style.display = 'block';
    
    loadUserProfile();
}

function updateUIForLoggedOutUser() {
    loginBtn.style.display = 'block';
    registerBtn.style.display = 'block';
    userMenu.style.display = 'none';
    
    // Hide user-specific navigation
    document.getElementById('misPrestamosLink').style.display = 'none';
    document.getElementById('reportesLink').style.display = 'none';
    document.getElementById('addBookBtn').style.display = 'none';
    
    // Show user view for non-logged users
    updateHomeView('user');
    loadSampleBooks(); // Usar libros de ejemplo en lugar de Firebase
}

async function loadUserProfile() {
    if (!currentUser) return;
    
    try {
        console.log('🔍 Cargando perfil de usuario:', currentUser.email);
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log('👤 Datos del usuario:', userData);
            userName.textContent = userData.name;
            
            // Show different home views based on user role
            if (userData.role === 'bibliotecario') {
                console.log('👑 Usuario es bibliotecario - Habilitando funciones de admin');
                document.getElementById('reportesLink').style.display = 'block';
                
                const addBookBtn = document.getElementById('addBookBtn');
                if (addBookBtn) {
                    addBookBtn.style.display = 'block';
                    console.log('✅ Botón "Agregar Libro" habilitado');
                } else {
                    console.error('❌ Botón "Agregar Libro" no encontrado en el DOM');
                }
                
                updateHomeView('admin');
                loadAdminStats();
            } else {
                console.log('👤 Usuario normal - Vista estándar');
                updateHomeView('user');
                loadFeaturedBooks();
            }
        } else {
            console.error('❌ Documento de usuario no existe para:', currentUser.email);
            // Crear usuario si no existe
            await createUserIfNotExists();
        }
    } catch (error) {
        console.error('❌ Error loading user profile:', error);
        // En caso de error, asumir usuario normal
        updateHomeView('user');
        loadFeaturedBooks();
    }
}

// Función para crear usuario si no existe
async function createUserIfNotExists() {
    try {
        console.log('🔧 Creando usuario en base de datos...');
        const userData = {
            name: currentUser.displayName || currentUser.email.split('@')[0],
            email: currentUser.email,
            role: currentUser.email === 'estebanber24@gmail.com' || currentUser.email === 'estebanber666@gmail.com' ? 'bibliotecario' : 'estudiante',
            createdAt: serverTimestamp()
        };
        
        await setDoc(doc(db, 'users', currentUser.uid), userData);
        console.log('✅ Usuario creado exitosamente:', userData);
        
        // Recargar perfil
        await loadUserProfile();
    } catch (error) {
        console.error('❌ Error creando usuario:', error);
    }
}

async function loadUserData() {
    if (!currentUser) return;
    
    try {
        await Promise.all([
            loadUserLoans(),
            updateStats()
        ]);
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Books Management
async function initializeBooks() {
    console.log('Initializing books...');
    const booksData = [
        {
            title: "Cien años de soledad",
            author: "Gabriel García Márquez",
            category: "Literatura",
            isbn: "978-84-376-0494-7",
            status: "disponible",
            description: "Una obra maestra del realismo mágico que narra la historia de la familia Buendía."
        },
        {
            title: "Don Quijote de la Mancha",
            author: "Miguel de Cervantes",
            category: "Literatura",
            isbn: "978-84-376-0495-4",
            status: "disponible",
            description: "La obra cumbre de la literatura española y universal."
        },
        {
            title: "1984",
            author: "George Orwell",
            category: "Ficción",
            isbn: "978-84-376-0496-1",
            status: "disponible",
            description: "Una distopía que explora temas de totalitarismo y control social."
        },
        {
            title: "El Principito",
            author: "Antoine de Saint-Exupéry",
            category: "Ficción",
            isbn: "978-84-376-0497-8",
            status: "disponible",
            description: "Una fábula poética sobre la amistad, el amor y la pérdida de la inocencia."
        },
        {
            title: "Sapiens",
            author: "Yuval Noah Harari",
            category: "Historia",
            isbn: "978-84-376-0498-5",
            status: "disponible",
            description: "Una breve historia de la humanidad desde la Edad de Piedra hasta el presente."
        },
        {
            title: "El origen de las especies",
            author: "Charles Darwin",
            category: "Ciencia",
            isbn: "978-84-376-0499-2",
            status: "disponible",
            description: "La obra fundamental sobre la teoría de la evolución."
        },
        {
            title: "Steve Jobs",
            author: "Walter Isaacson",
            category: "Biografía",
            isbn: "978-84-376-0500-5",
            status: "disponible",
            description: "La biografía autorizada del cofundador de Apple."
        },
        {
            title: "El arte de la guerra",
            author: "Sun Tzu",
            category: "Filosofía",
            isbn: "978-84-376-0501-2",
            status: "disponible",
            description: "Tratado militar chino sobre estrategia y táctica."
        },
        {
            title: "Introducción a los algoritmos",
            author: "Thomas H. Cormen",
            category: "Tecnología",
            isbn: "978-84-376-0502-9",
            status: "disponible",
            description: "Texto fundamental sobre algoritmos y estructuras de datos."
        },
        {
            title: "La historia del arte",
            author: "E.H. Gombrich",
            category: "Arte",
            isbn: "978-84-376-0503-6",
            status: "disponible",
            description: "Una introducción accesible a la historia del arte occidental."
        },
        {
            title: "Rayuela",
            author: "Julio Cortázar",
            category: "Literatura",
            isbn: "978-84-376-0504-3",
            status: "disponible",
            description: "Novela experimental que revolucionó la narrativa latinoamericana."
        },
        {
            title: "Fahrenheit 451",
            author: "Ray Bradbury",
            category: "Ficción",
            isbn: "978-84-376-0505-0",
            status: "disponible",
            description: "Distopía sobre la censura y la quema de libros."
        },
        {
            title: "Una breve historia del tiempo",
            author: "Stephen Hawking",
            category: "Ciencia",
            isbn: "978-84-376-0506-7",
            status: "disponible",
            description: "Exploración de los conceptos fundamentales del universo."
        },
        {
            title: "El segundo sexo",
            author: "Simone de Beauvoir",
            category: "Filosofía",
            isbn: "978-84-376-0507-4",
            status: "disponible",
            description: "Obra fundamental del feminismo moderno."
        },
        {
            title: "Homo Deus",
            author: "Yuval Noah Harari",
            category: "Historia",
            isbn: "978-84-376-0508-1",
            status: "disponible",
            description: "Una breve historia del mañana y el futuro de la humanidad."
        },
        {
            title: "Clean Code",
            author: "Robert C. Martin",
            category: "Tecnología",
            isbn: "978-84-376-0509-8",
            status: "disponible",
            description: "Manual de buenas prácticas para escribir código limpio."
        },
        {
            title: "Leonardo da Vinci",
            author: "Walter Isaacson",
            category: "Biografía",
            isbn: "978-84-376-0510-4",
            status: "disponible",
            description: "Biografía del genio renacentista."
        },
        {
            title: "El nacimiento de Venus",
            author: "Sarah Dunant",
            category: "Arte",
            isbn: "978-84-376-0511-1",
            status: "disponible",
            description: "Novela histórica ambientada en el Renacimiento florentino."
        },
        {
            title: "Meditaciones",
            author: "Marco Aurelio",
            category: "Filosofía",
            isbn: "978-84-376-0512-8",
            status: "disponible",
            description: "Reflexiones filosóficas del emperador romano."
        },
        {
            title: "El gen egoísta",
            author: "Richard Dawkins",
            category: "Ciencia",
            isbn: "978-84-376-0513-5",
            status: "disponible",
            description: "Teoría evolutiva desde la perspectiva de los genes."
        }
    ];

    showLoading();
    try {
        console.log('🔍 Verificando libros existentes...');
        // Check if books already exist
        const booksSnapshot = await getDocs(collection(db, 'books'));
        console.log('📊 Libros encontrados:', booksSnapshot.size);
        
        if (booksSnapshot.empty) {
            console.log('📚 No hay libros, iniciando proceso de inicialización...');
            showToast('⚠️ Base de datos vacía. Ve a /init-books.html para inicializar', 'warning');
            
            // Try to initialize automatically
            let bookCount = 0;
            for (const book of booksData) {
                try {
                    await addDoc(collection(db, 'books'), {
                        ...book,
                        createdAt: serverTimestamp(),
                        copies: 3, // Each book has 3 copies
                        availableCopies: 3
                    });
                    bookCount++;
                    console.log(`✅ Libro agregado ${bookCount}/20: ${book.title}`);
                } catch (bookError) {
                    console.error(`❌ Error agregando libro ${book.title}:`, bookError);
                }
            }
            
            if (bookCount > 0) {
                console.log(`🎉 Biblioteca inicializada exitosamente con ${bookCount} libros`);
                showToast(`✅ Biblioteca inicializada con ${bookCount} libros`, 'success');
            } else {
                console.log('❌ No se pudieron agregar libros automáticamente');
                showToast('❌ Error inicializando libros. Ve a /init-books.html', 'error');
            }
        } else {
            console.log('✅ Libros ya existen, cargando catálogo...');
            showToast(`📚 Catálogo cargado: ${booksSnapshot.size} libros disponibles`, 'success');
        }
        
        await loadBooks();
        await updateStats();
    } catch (error) {
        console.error('❌ Error inicializando biblioteca:', error);
        showToast('❌ Error de conexión. Ve a /init-books.html para inicializar manualmente', 'error');
        
        // Try to load books anyway in case some exist
        try {
            await loadBooks();
        } catch (loadError) {
            console.error('❌ Error cargando libros:', loadError);
        }
    }
    hideLoading();
}

async function loadBooks() {
    try {
        const booksSnapshot = await getDocs(collection(db, 'books'));
        books = booksSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        displayBooks(books);
    } catch (error) {
        console.error('Error loading books:', error);
        showToast('Error al cargar los libros', 'error');
    }
}

function displayBooks(booksToShow) {
    booksGrid.innerHTML = '';
    
    booksToShow.forEach(book => {
        const bookCard = createBookCard(book);
        booksGrid.appendChild(bookCard);
    });
}

function createBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.onclick = () => showBookDetails(book);
    
    // Determinar el estado del libro
    let statusClass, statusText;
    const isEnabled = book.enabled !== false; // Por defecto true si no existe el campo
    
    if (!isEnabled) {
        statusClass = 'status-disabled';
        statusText = 'Deshabilitado';
    } else if (book.availableCopies > 0) {
        statusClass = 'status-available';
        statusText = 'Disponible';
    } else {
        statusClass = 'status-borrowed';
        statusText = 'No disponible';
    }
    
    // Verificar si el usuario actual es administrador
    const isAdmin = currentUser && document.getElementById('addBookBtn').style.display !== 'none';
    
    card.innerHTML = `
        <div class="book-cover">
            <i class="fas fa-book"></i>
        </div>
        <div class="book-info">
            <h3 class="book-title">${book.title}</h3>
            <p class="book-author">por ${book.author}</p>
            <span class="book-category">${book.category}</span>
            <div class="book-status">
                <span class="status-badge ${statusClass}">${statusText}</span>
                <span class="copies-info">${book.availableCopies}/${book.totalCopies || book.copies} disponibles</span>
            </div>
            <div class="book-actions">
                ${book.availableCopies > 0 && currentUser && isEnabled ? 
                    `<button class="btn btn-primary" onclick="event.stopPropagation(); reserveBook('${book.id}')">
                        <i class="fas fa-bookmark"></i> Reservar
                    </button>` : 
                    ''
                }
                ${isAdmin ? `
                    <div class="admin-controls">
                        <button class="btn btn-sm ${isEnabled ? 'btn-warning' : 'btn-success'}" 
                                onclick="event.stopPropagation(); toggleBookStatus('${book.id}', ${!isEnabled})"
                                title="${isEnabled ? 'Deshabilitar préstamo' : 'Habilitar préstamo'}">
                            <i class="fas ${isEnabled ? 'fa-ban' : 'fa-check'}"></i>
                            ${isEnabled ? 'Deshabilitar' : 'Habilitar'}
                        </button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

function filterBooks() {
    const searchTerm = searchInput.value.toLowerCase();
    const selectedCategory = categoryFilter.value;
    
    let filteredBooks = books.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchTerm) ||
                            book.author.toLowerCase().includes(searchTerm) ||
                            book.category.toLowerCase().includes(searchTerm);
        
        const matchesCategory = !selectedCategory || book.category === selectedCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    displayBooks(filteredBooks);
}

// Book Details Modal
function showBookDetails(book) {
    const bookDetails = document.getElementById('bookDetails');
    document.getElementById('bookModalTitle').textContent = book.title;
    
    const statusClass = book.availableCopies > 0 ? 'status-available' : 'status-borrowed';
    const statusText = book.availableCopies > 0 ? 'Disponible' : 'No disponible';
    
    bookDetails.innerHTML = `
        <div class="book-detail-content">
            <div class="book-detail-cover">
                <i class="fas fa-book"></i>
            </div>
            <div class="book-detail-info">
                <h4>${book.title}</h4>
                <p><strong>Autor:</strong> ${book.author}</p>
                <p><strong>Categoría:</strong> ${book.category}</p>
                <p><strong>ISBN:</strong> ${book.isbn}</p>
                <p><strong>Estado:</strong> <span class="status-badge ${statusClass}">${statusText}</span></p>
                <p><strong>Copias disponibles:</strong> ${book.availableCopies}/${book.copies}</p>
                <p><strong>Descripción:</strong> ${book.description}</p>
                
                ${book.availableCopies > 0 && currentUser ? 
                    `<div class="book-actions" style="margin-top: 1rem;">
                        <button class="btn btn-primary" onclick="reserveBook('${book.id}')">
                            <i class="fas fa-bookmark"></i> Reservar Libro
                        </button>
                    </div>` : 
                    ''
                }
            </div>
        </div>
    `;
    
    showModal(bookModal);
}

// Loan Management
async function reserveBook(bookId) {
    if (!currentUser) {
        showToast('Debes iniciar sesión para reservar libros', 'warning');
        return;
    }
    
    showLoading();
    try {
        console.log('Attempting to reserve book:', bookId);
        
        // Check if user already has this book reserved or borrowed
        const existingLoanQuery = query(
            collection(db, 'loans'),
            where('userId', '==', currentUser.uid),
            where('bookId', '==', bookId),
            where('status', 'in', ['reservado', 'prestado'])
        );
        
        const existingLoans = await getDocs(existingLoanQuery);
        if (!existingLoans.empty) {
            showToast('Ya tienes este libro reservado o prestado', 'warning');
            hideLoading();
            return;
        }
        
        // Check user's total active loans (limit to 5)
        const userActiveLoansQuery = query(
            collection(db, 'loans'),
            where('userId', '==', currentUser.uid),
            where('status', 'in', ['reservado', 'prestado'])
        );
        
        const userActiveLoans = await getDocs(userActiveLoansQuery);
        if (userActiveLoans.size >= 5) {
            showToast('Has alcanzado el límite máximo de 5 préstamos activos', 'warning');
            hideLoading();
            return;
        }
        
        // Get book data
        const bookDoc = await getDoc(doc(db, 'books', bookId));
        if (!bookDoc.exists()) {
            showToast('El libro no existe', 'error');
            hideLoading();
            return;
        }
        
        const bookData = bookDoc.data();
        
        // Check if book is enabled for loans
        if (bookData.enabled === false) {
            showToast('Este libro está temporalmente deshabilitado para préstamos', 'warning');
            hideLoading();
            return;
        }
        
        if (bookData.availableCopies <= 0) {
            showToast('Este libro no está disponible en este momento', 'error');
            hideLoading();
            return;
        }
        
        // Create loan record
        const loanData = {
            userId: currentUser.uid,
            bookId: bookId,
            status: 'reservado',
            reservedAt: serverTimestamp(),
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        };
        
        await addDoc(collection(db, 'loans'), loanData);
        console.log('Loan created successfully');
        
        // Update book availability
        await updateDoc(doc(db, 'books', bookId), {
            availableCopies: bookData.availableCopies - 1
        });
        console.log('Book availability updated');
        
        showToast(`"${bookData.title}" reservado exitosamente`, 'success');
        hideModal(bookModal);
        await Promise.all([
            loadBooks(),
            loadUserLoans(),
            updateStats()
        ]);
        
    } catch (error) {
        console.error('Error reserving book:', error);
        showToast('Error al reservar el libro: ' + error.message, 'error');
    }
    hideLoading();
}

async function loadUserLoans() {
    if (!currentUser) {
        console.log('❌ No hay usuario autenticado');
        return;
    }
    
    console.log('🔍 Cargando préstamos para usuario:', currentUser.uid);
    
    try {
        // Try without orderBy first in case there's no index
        const loansQuery = query(
            collection(db, 'loans'),
            where('userId', '==', currentUser.uid)
        );
        
        console.log('📊 Ejecutando consulta de préstamos...');
        const loansSnapshot = await getDocs(loansQuery);
        console.log('📋 Préstamos encontrados:', loansSnapshot.size);
        
        const userLoans = [];
        
        for (const loanDoc of loansSnapshot.docs) {
            const loanData = loanDoc.data();
            console.log('📖 Procesando préstamo:', loanDoc.id, loanData);
            
            try {
                const bookDoc = await getDoc(doc(db, 'books', loanData.bookId));
                
                if (bookDoc.exists()) {
                    userLoans.push({
                        id: loanDoc.id,
                        ...loanData,
                        book: bookDoc.data()
                    });
                    console.log('✅ Préstamo agregado:', bookDoc.data().title);
                } else {
                    console.warn('⚠️ Libro no encontrado para préstamo:', loanData.bookId);
                }
            } catch (bookError) {
                console.error('❌ Error cargando libro:', bookError);
            }
        }
        
        console.log('📚 Total préstamos procesados:', userLoans.length);
        
        // Sort manually by date
        userLoans.sort((a, b) => {
            const dateA = a.reservedAt?.toDate?.() || new Date(a.reservedAt) || new Date(0);
            const dateB = b.reservedAt?.toDate?.() || new Date(b.reservedAt) || new Date(0);
            return dateB - dateA;
        });
        
        displayUserLoans(userLoans);
    } catch (error) {
        console.error('❌ Error loading user loans:', error);
        
        // Try alternative approach without where clause
        try {
            console.log('🔄 Intentando método alternativo...');
            const allLoansSnapshot = await getDocs(collection(db, 'loans'));
            const userLoans = [];
            
            for (const loanDoc of allLoansSnapshot.docs) {
                const loanData = loanDoc.data();
                if (loanData.userId === currentUser.uid) {
                    try {
                        const bookDoc = await getDoc(doc(db, 'books', loanData.bookId));
                        if (bookDoc.exists()) {
                            userLoans.push({
                                id: loanDoc.id,
                                ...loanData,
                                book: bookDoc.data()
                            });
                        }
                    } catch (bookError) {
                        console.error('Error loading book:', bookError);
                    }
                }
            }
            
            console.log('📚 Préstamos encontrados con método alternativo:', userLoans.length);
            displayUserLoans(userLoans);
            
        } catch (altError) {
            console.error('❌ Error con método alternativo:', altError);
            showToast('Error cargando préstamos. Intenta recargar la página.', 'error');
        }
    }
}

function displayUserLoans(loans) {
    const loansContainer = document.getElementById('loansContainer');
    
    console.log('🖥️ Mostrando préstamos en UI:', loans.length);
    
    if (!loansContainer) {
        console.error('❌ No se encontró el contenedor de préstamos');
        return;
    }
    
    if (loans.length === 0) {
        loansContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #6b7280;">
                <i class="fas fa-book-open" style="font-size: 3rem; margin-bottom: 20px; color: #d1d5db;"></i>
                <h3>No tienes préstamos activos</h3>
                <p>Ve al <a href="#catalogo" style="color: #2563eb;">catálogo</a> para reservar libros</p>
            </div>
        `;
        return;
    }
    
    try {
        loansContainer.innerHTML = loans.map(loan => {
            // Safe date formatting
            const formatDate = (date) => {
                if (!date) return 'Fecha no disponible';
                try {
                    if (date.toDate) {
                        return date.toDate().toLocaleDateString('es-ES');
                    } else if (date instanceof Date) {
                        return date.toLocaleDateString('es-ES');
                    } else {
                        return new Date(date).toLocaleDateString('es-ES');
                    }
                } catch (e) {
                    return 'Fecha inválida';
                }
            };
            
            // Safe status formatting
            const statusText = {
                'reservado': 'Reservado',
                'prestado': 'Prestado',
                'devuelto': 'Devuelto',
                'cancelado': 'Cancelado'
            }[loan.status] || loan.status || 'Estado desconocido';
            
            return `
                <div class="loan-card">
                    <div class="loan-info">
                        <div class="loan-details">
                            <h4>${loan.book?.title || 'Título no disponible'}</h4>
                            <p>por ${loan.book?.author || 'Autor desconocido'}</p>
                            <div class="loan-meta">
                                <span class="status-badge status-${loan.status || 'unknown'}">${statusText}</span>
                                <span>Reservado: ${formatDate(loan.reservedAt)}</span>
                                ${loan.dueDate ? `<span>Vence: ${formatDate(loan.dueDate)}</span>` : ''}
                            </div>
                        </div>
                        <div class="loan-actions">
                            ${loan.status === 'reservado' ? 
                                `<button class="btn btn-danger" onclick="cancelReservation('${loan.id}', '${loan.bookId}')">
                                    <i class="fas fa-times"></i> Cancelar Reserva
                                </button>` : 
                                ''
                            }
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        console.log('✅ Préstamos mostrados correctamente en la UI');
        
    } catch (error) {
        console.error('❌ Error mostrando préstamos:', error);
        loansContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #ef4444;">
                <h3>Error cargando préstamos</h3>
                <p>Intenta recargar la página</p>
                <button class="btn btn-primary" onclick="location.reload()">Recargar</button>
            </div>
        `;
    }
}

async function cancelReservation(loanId, bookId) {
    showLoading();
    try {
        // Delete loan record
        await updateDoc(doc(db, 'loans', loanId), {
            status: 'cancelado',
            cancelledAt: serverTimestamp()
        });
        
        // Update book availability
        const bookDoc = await getDoc(doc(db, 'books', bookId));
        if (bookDoc.exists()) {
            await updateDoc(doc(db, 'books', bookId), {
                availableCopies: bookDoc.data().availableCopies + 1
            });
        }
        
        showToast('Reserva cancelada exitosamente', 'success');
        await loadBooks();
        await loadUserLoans();
        await updateStats();
        
    } catch (error) {
        console.error('Error cancelling reservation:', error);
        showToast('Error al cancelar la reserva', 'error');
    }
    hideLoading();
}

// Statistics
async function updateStats() {
    try {
        // Total books
        const booksSnapshot = await getDocs(collection(db, 'books'));
        const totalBooks = booksSnapshot.docs.reduce((total, doc) => {
            return total + (doc.data().availableCopies || 0);
        }, 0);
        document.getElementById('totalLibros').textContent = totalBooks;
        
        // Total users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        document.getElementById('totalUsuarios').textContent = usersSnapshot.size;
        
        // Active loans
        const activeLoansQuery = query(
            collection(db, 'loans'),
            where('status', 'in', ['reservado', 'prestado'])
        );
        const activeLoansSnapshot = await getDocs(activeLoansQuery);
        document.getElementById('prestamosActivos').textContent = activeLoansSnapshot.size;
        
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Utility Functions
function showLoading() {
    loading.style.display = 'flex';
}

function hideLoading() {
    loading.style.display = 'none';
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function formatDate(date) {
    if (!date) return '';
    if (date.toDate) {
        return date.toDate().toLocaleDateString('es-ES');
    }
    return new Date(date).toLocaleDateString('es-ES');
}

function isOverdue(dueDate) {
    if (!dueDate) return false;
    const due = dueDate.toDate ? dueDate.toDate() : new Date(dueDate);
    return due < new Date();
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <p>${message}</p>
        </div>
    `;
    
    document.getElementById('toastContainer').appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// Reports Management (for bibliotecarios)
async function loadReports() {
    const currentUserDoc = await getDoc(doc(db, 'users', currentUser.uid));
    if (!currentUserDoc.exists() || currentUserDoc.data().role !== 'bibliotecario') {
        return;
    }
    
    try {
        console.log('🔄 Cargando reportes...');
        
        // Get all loans without complex queries to avoid index issues
        const allLoansQuery = collection(db, 'loans');
        const loansSnapshot = await getDocs(allLoansQuery);
        
        console.log(`📊 Total de préstamos encontrados: ${loansSnapshot.docs.length}`);
        
        const reports = [];
        
        // Filter and process loans in memory
        for (const loanDoc of loansSnapshot.docs) {
            const loanData = loanDoc.data();
            
            // Only include active loans (reservado or prestado)
            if (loanData.status === 'reservado' || loanData.status === 'prestado') {
                console.log(`📋 Procesando préstamo activo: ${loanDoc.id} - Status: ${loanData.status}`);
                
                const bookDoc = await getDoc(doc(db, 'books', loanData.bookId));
                const userDoc = await getDoc(doc(db, 'users', loanData.userId));
                
                if (bookDoc.exists() && userDoc.exists()) {
                    reports.push({
                        id: loanDoc.id,
                        ...loanData,
                        book: bookDoc.data(),
                        user: userDoc.data()
                    });
                    console.log(`✅ Préstamo agregado: ${bookDoc.data().title}`);
                } else {
                    console.log(`❌ Datos faltantes para préstamo: ${loanDoc.id}`);
                }
            }
        }
        
        // Sort all reports by reservedAt date (newest first)
        reports.sort((a, b) => {
            const dateA = a.reservedAt?.toDate() || new Date(0);
            const dateB = b.reservedAt?.toDate() || new Date(0);
            return dateB - dateA;
        });
        
        console.log(`📈 Total de reportes procesados: ${reports.length}`);
        displayReports(reports);
    } catch (error) {
        console.error('Error loading reports:', error);
        showToast('Error al cargar los reportes', 'error');
    }
}

function displayReports(reports) {
    const reportsContainer = document.getElementById('reportsContainer');
    
    if (reports.length === 0) {
        reportsContainer.innerHTML = '<p>No hay préstamos activos en este momento.</p>';
        return;
    }
    
    // Create summary statistics
    const totalLoans = reports.length;
    const reservedCount = reports.filter(r => r.status === 'reservado').length;
    const borrowedCount = reports.filter(r => r.status === 'prestado').length;
    const overdueCount = reports.filter(r => {
        if (r.dueDate && r.dueDate.toDate) {
            return r.dueDate.toDate() < new Date();
        }
        return false;
    }).length;
    
    reportsContainer.innerHTML = `
        <div class="reports-summary">
            <h3>Resumen de Préstamos Activos</h3>
            <div class="summary-stats">
                <div class="summary-stat">
                    <span class="stat-number">${totalLoans}</span>
                    <span class="stat-label">Total Activos</span>
                </div>
                <div class="summary-stat">
                    <span class="stat-number">${reservedCount}</span>
                    <span class="stat-label">Reservados</span>
                </div>
                <div class="summary-stat">
                    <span class="stat-number">${borrowedCount}</span>
                    <span class="stat-label">Prestados</span>
                </div>
                <div class="summary-stat">
                    <span class="stat-number">${overdueCount}</span>
                    <span class="stat-label">Vencidos</span>
                </div>
            </div>
        </div>
        
        <div class="reports-list">
            <h3>Detalle de Préstamos</h3>
            ${reports.map(report => {
                const isOverdue = report.dueDate && report.dueDate.toDate && report.dueDate.toDate() < new Date();
                const overdueClass = isOverdue ? 'overdue' : '';
                
                return `
                    <div class="report-card ${overdueClass}">
                        <div class="report-info">
                            <div class="report-details">
                                <h4>${report.book.title}</h4>
                                <p><strong>Usuario:</strong> ${report.user.name} (${report.user.role})</p>
                                <p><strong>Email:</strong> ${report.user.email}</p>
                                <p><strong>Autor:</strong> ${report.book.author}</p>
                                <p><strong>Categoría:</strong> ${report.book.category}</p>
                                <div class="report-meta">
                                    <span class="status-badge status-${report.status}">${report.status}</span>
                                    <span>Reservado: ${new Date(report.reservedAt.toDate()).toLocaleDateString()}</span>
                                    ${report.dueDate ? `<span class="${isOverdue ? 'overdue-date' : ''}">Vence: ${new Date(report.dueDate.toDate()).toLocaleDateString()}</span>` : ''}
                                    ${isOverdue ? '<span class="overdue-label">¡VENCIDO!</span>' : ''}
                                </div>
                            </div>
                            <div class="report-actions">
                                ${report.status === 'reservado' ? 
                                    `<button class="btn btn-success" onclick="markAsLent('${report.id}')">
                                        <i class="fas fa-check"></i> Marcar como Prestado
                                    </button>` : 
                                    ''
                                }
                                ${report.status === 'prestado' ? 
                                    `<button class="btn btn-primary" onclick="markAsReturned('${report.id}', '${report.bookId}')">
                                        <i class="fas fa-undo"></i> Marcar como Devuelto
                                    </button>` : 
                                    ''
                                }
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

async function markAsLent(loanId) {
    showLoading();
    try {
        await updateDoc(doc(db, 'loans', loanId), {
            status: 'prestado',
            lentAt: serverTimestamp()
        });
        
        showToast('Libro marcado como prestado', 'success');
        await loadReports();
        await updateStats();
        
    } catch (error) {
        console.error('Error marking as lent:', error);
        showToast('Error al marcar como prestado', 'error');
    }
    hideLoading();
}

async function markAsReturned(loanId, bookId) {
    showLoading();
    try {
        // Update loan status
        await updateDoc(doc(db, 'loans', loanId), {
            status: 'devuelto',
            returnedAt: serverTimestamp()
        });
        
        // Update book availability
        const bookDoc = await getDoc(doc(db, 'books', bookId));
        if (bookDoc.exists()) {
            await updateDoc(doc(db, 'books', bookId), {
                availableCopies: bookDoc.data().availableCopies + 1
            });
        }
        
        showToast('Libro marcado como devuelto', 'success');
        await loadReports();
        await loadBooks();
        await updateStats();
        
    } catch (error) {
        console.error('Error marking as returned:', error);
        showToast('Error al marcar como devuelto', 'error');
    }
    hideLoading();
}

// Update loadUserData to include reports for bibliotecarios
async function loadUserDataUpdated() {
    if (!currentUser) return;
    
    try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists() && userDoc.data().role === 'bibliotecario') {
            await loadReports();
        }
        
        await Promise.all([
            loadUserLoans(),
            updateStats()
        ]);
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Update navigation to load reports when clicking on reports section
function setupEventListenersUpdated() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', async (e) => {
            e.preventDefault();
            const targetSection = e.target.getAttribute('href').substring(1);
            showSection(targetSection);
            updateActiveNavLink(e.target);
            
            // Load specific data when navigating to sections
            if (targetSection === 'reportes' && currentUser) {
                await loadReports();
            } else if (targetSection === 'mis-prestamos' && currentUser) {
                console.log(' Recargando préstamos al navegar...');
                await loadUserLoans();
            }
        });
    });

    // Auth buttons
    loginBtn.addEventListener('click', () => showModal(loginModal));
    registerBtn.addEventListener('click', () => showModal(registerModal));
    logoutBtn.addEventListener('click', handleLogout);

    // Modal close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            hideModal(modal);
        });
    });

    // Modal background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal);
            }
        });
    });

    // Forms
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);

    // Search and Filter
    searchInput.addEventListener('input', filterBooks);
    categoryFilter.addEventListener('change', filterBooks);
}

// Replace the original functions
loadUserData = loadUserDataUpdated;
setupEventListeners = setupEventListenersUpdated;

// Reload user loans function
async function reloadUserLoans() {
    console.log('🔄 Recargando préstamos manualmente...');
    const reloadBtn = document.getElementById('reloadLoansBtn');
    
    if (reloadBtn) {
        reloadBtn.disabled = true;
        reloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cargando...';
    }
    
    try {
        await loadUserLoans();
        showToast('Préstamos actualizados', 'success');
    } catch (error) {
        console.error('Error recargando préstamos:', error);
        showToast('Error al actualizar préstamos', 'error');
    }
    
    if (reloadBtn) {
        reloadBtn.disabled = false;
        reloadBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Actualizar';
    }
}

// Make functions globally available
// Home View Management
function updateHomeView(viewType) {
    const heroUser = document.getElementById('heroUser');
    const heroAdmin = document.getElementById('heroAdmin');
    
    if (viewType === 'admin') {
        heroUser.style.display = 'none';
        heroAdmin.style.display = 'block';
    } else {
        heroUser.style.display = 'block';
        heroAdmin.style.display = 'none';
    }
}

// Featured Books Carousel
let currentCarouselIndex = 0;
let carouselBooks = [];
const booksPerView = 4;

// Función para cargar libros de ejemplo (usuarios no autenticados)
function loadSampleBooks() {
    console.log('📚 Cargando libros de ejemplo...');
    
    // Libros de ejemplo para mostrar cuando no hay usuario autenticado
    carouselBooks = [
        {
            id: 'sample1',
            title: 'Cien años de soledad',
            author: 'Gabriel García Márquez',
            category: 'Literatura',
            available: true
        },
        {
            id: 'sample2',
            title: '1984',
            author: 'George Orwell',
            category: 'Ficción',
            available: true
        },
        {
            id: 'sample3',
            title: 'El origen de las especies',
            author: 'Charles Darwin',
            category: 'Ciencia',
            available: true
        },
        {
            id: 'sample4',
            title: 'Don Quijote de la Mancha',
            author: 'Miguel de Cervantes',
            category: 'Literatura',
            available: true
        },
        {
            id: 'sample5',
            title: 'Breve historia del tiempo',
            author: 'Stephen Hawking',
            category: 'Ciencia',
            available: true
        },
        {
            id: 'sample6',
            title: 'El arte de la guerra',
            author: 'Sun Tzu',
            category: 'Filosofía',
            available: true
        },
        {
            id: 'sample7',
            title: 'Sapiens',
            author: 'Yuval Noah Harari',
            category: 'Historia',
            available: true
        },
        {
            id: 'sample8',
            title: 'Steve Jobs',
            author: 'Walter Isaacson',
            category: 'Biografía',
            available: true
        }
    ];
    
    console.log(`📖 Libros de ejemplo cargados: ${carouselBooks.length}`);
    displayCarouselBooks();
    setupCarouselControls();
}

// Función para cargar libros reales de Firebase (usuarios autenticados)
async function loadFeaturedBooks() {
    try {
        console.log('🔄 Cargando libros destacados desde Firebase...');
        const booksQuery = query(collection(db, 'books'), limit(12));
        const booksSnapshot = await getDocs(booksQuery);
        
        carouselBooks = [];
        booksSnapshot.forEach(doc => {
            carouselBooks.push({ id: doc.id, ...doc.data() });
        });
        
        console.log(`📚 Libros cargados para carrusel: ${carouselBooks.length}`);
        
        if (carouselBooks.length > 0) {
            displayCarouselBooks();
            setupCarouselControls();
        } else {
            // Si no hay libros en Firebase, usar libros de ejemplo
            console.log('📚 No hay libros en Firebase, usando libros de ejemplo...');
            loadSampleBooks();
        }
    } catch (error) {
        console.error('Error loading featured books:', error);
        // En caso de error, usar libros de ejemplo
        console.log('📚 Error con Firebase, usando libros de ejemplo...');
        loadSampleBooks();
    }
}

function displayCarouselBooks() {
    const carouselTrack = document.getElementById('carouselTrack');
    if (!carouselTrack) return;
    
    carouselTrack.innerHTML = '';
    
    carouselBooks.forEach(book => {
        const bookElement = document.createElement('div');
        bookElement.className = 'carousel-book';
        
        // Solo permitir click en libros reales (no de ejemplo)
        if (!book.id.startsWith('sample')) {
            bookElement.onclick = () => showBookDetails(book.id);
            bookElement.style.cursor = 'pointer';
        } else {
            // Para libros de ejemplo, mostrar mensaje al hacer click
            bookElement.onclick = () => {
                showToast('Inicia sesión para ver los detalles del libro y hacer reservas', 'info');
            };
            bookElement.style.cursor = 'pointer';
        }
        
        // Generate book icon based on category
        const bookIcon = getBookIcon(book.category);
        
        bookElement.innerHTML = `
            <div class="carousel-book-cover">
                <i class="fas ${bookIcon}"></i>
            </div>
            <div class="carousel-book-info">
                <div class="carousel-book-title">${book.title}</div>
                <div class="carousel-book-author">por ${book.author}</div>
                <div class="carousel-book-category">${book.category}</div>
            </div>
        `;
        
        carouselTrack.appendChild(bookElement);
    });
    
    updateCarouselPosition();
}

function getBookIcon(category) {
    const icons = {
        'Ficción': 'fa-dragon',
        'Ciencia': 'fa-flask',
        'Historia': 'fa-landmark',
        'Tecnología': 'fa-microchip',
        'Literatura': 'fa-feather-alt',
        'Filosofía': 'fa-brain',
        'Arte': 'fa-palette',
        'Biografía': 'fa-user-circle'
    };
    return icons[category] || 'fa-book';
}

function setupCarouselControls() {
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');
    
    if (prevBtn) {
        prevBtn.onclick = () => moveCarousel(-1);
    }
    
    if (nextBtn) {
        nextBtn.onclick = () => moveCarousel(1);
    }
    
    updateCarouselButtons();
}

function moveCarousel(direction) {
    const maxIndex = Math.max(0, carouselBooks.length - booksPerView);
    currentCarouselIndex += direction;
    
    if (currentCarouselIndex < 0) {
        currentCarouselIndex = 0;
    } else if (currentCarouselIndex > maxIndex) {
        currentCarouselIndex = maxIndex;
    }
    
    updateCarouselPosition();
    updateCarouselButtons();
}

function updateCarouselPosition() {
    const carouselTrack = document.getElementById('carouselTrack');
    if (!carouselTrack) return;
    
    const bookWidth = 200 + 16; // book width + gap
    const translateX = -currentCarouselIndex * bookWidth;
    carouselTrack.style.transform = `translateX(${translateX}px)`;
}

function updateCarouselButtons() {
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');
    const maxIndex = Math.max(0, carouselBooks.length - booksPerView);
    
    if (prevBtn) {
        prevBtn.disabled = currentCarouselIndex <= 0;
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentCarouselIndex >= maxIndex;
    }
}

// Admin Stats Loading
async function loadAdminStats() {
    try {
        // Load total books
        const booksSnapshot = await getDocs(collection(db, 'books'));
        document.getElementById('totalLibros').textContent = booksSnapshot.size;
        
        // Load total users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        document.getElementById('totalUsuarios').textContent = usersSnapshot.size;
        
        // Load active loans
        const loansQuery = query(
            collection(db, 'loans'),
            where('status', 'in', ['reservado', 'prestado'])
        );
        const loansSnapshot = await getDocs(loansQuery);
        document.getElementById('prestamosActivos').textContent = loansSnapshot.size;
    } catch (error) {
        console.error('Error loading admin stats:', error);
    }
}

// Add Book Function (Admin only)
async function handleAddBook(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Debes iniciar sesión para agregar libros', 'error');
        return;
    }
    
    // Verify user is admin
    try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'bibliotecario') {
            showToast('No tienes permisos para agregar libros', 'error');
            return;
        }
    } catch (error) {
        showToast('Error verificando permisos', 'error');
        return;
    }
    
    const formData = new FormData(e.target);
    const bookData = {
        title: document.getElementById('bookTitle').value.trim(),
        author: document.getElementById('bookAuthor').value.trim(),
        category: document.getElementById('bookCategory').value,
        description: document.getElementById('bookDescription').value.trim() || '',
        isbn: document.getElementById('bookISBN').value.trim() || '',
        totalCopies: parseInt(document.getElementById('bookCopies').value),
        availableCopies: parseInt(document.getElementById('bookCopies').value),
        enabled: true, // Los libros nuevos están habilitados por defecto
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid
    };
    
    // Validation
    if (!bookData.title || !bookData.author || !bookData.category) {
        showToast('Por favor completa todos los campos obligatorios', 'error');
        return;
    }
    
    if (bookData.totalCopies < 1 || bookData.totalCopies > 10) {
        showToast('El número de copias debe estar entre 1 y 10', 'error');
        return;
    }
    
    try {
        console.log('📚 Agregando nuevo libro:', bookData.title);
        
        // Add book to Firebase
        const docRef = await addDoc(collection(db, 'books'), bookData);
        
        console.log('✅ Libro agregado con ID:', docRef.id);
        showToast(`Libro "${bookData.title}" agregado exitosamente`, 'success');
        
        // Close modal and reset form
        hideModal(document.getElementById('addBookModal'));
        document.getElementById('addBookForm').reset();
        
        // Reload books if we're in the catalog section
        const currentSection = document.querySelector('.section.active');
        if (currentSection && currentSection.id === 'catalogo') {
            await loadBooks();
        }
        
        // Update admin stats if we're in admin view
        if (document.getElementById('heroAdmin').style.display !== 'none') {
            await loadAdminStats();
        }
        
    } catch (error) {
        console.error('Error adding book:', error);
        showToast('Error al agregar el libro: ' + error.message, 'error');
    }
}

// Toggle Book Status Function (Admin only)
async function toggleBookStatus(bookId, newStatus) {
    if (!currentUser) {
        showToast('Debes iniciar sesión para realizar esta acción', 'error');
        return;
    }
    
    // Verify user is admin
    try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'bibliotecario') {
            showToast('No tienes permisos para modificar el estado de los libros', 'error');
            return;
        }
    } catch (error) {
        showToast('Error verificando permisos', 'error');
        return;
    }
    
    try {
        console.log(`🔄 ${newStatus ? 'Habilitando' : 'Deshabilitando'} libro:`, bookId);
        
        // Update book status in Firebase
        await updateDoc(doc(db, 'books', bookId), {
            enabled: newStatus,
            lastModified: serverTimestamp(),
            modifiedBy: currentUser.uid
        });
        
        const statusText = newStatus ? 'habilitado' : 'deshabilitado';
        console.log(`✅ Libro ${statusText} exitosamente`);
        showToast(`Libro ${statusText} para préstamos`, 'success');
        
        // Reload books to reflect changes
        await loadBooks();
        
        // Update admin stats
        await loadAdminStats();
        
    } catch (error) {
        console.error('Error toggling book status:', error);
        showToast('Error al cambiar el estado del libro: ' + error.message, 'error');
    }
}

// Global function exports
window.reserveBook = reserveBook;
window.cancelReservation = cancelReservation;
window.showBookDetails = showBookDetails;
window.markAsLent = markAsLent;
window.markAsReturned = markAsReturned;
window.reloadUserLoans = reloadUserLoans;
window.updateHomeView = updateHomeView;
window.loadFeaturedBooks = loadFeaturedBooks;
window.loadSampleBooks = loadSampleBooks;
window.handleAddBook = handleAddBook;
window.showSection = showSection;
window.toggleBookStatus = toggleBookStatus;
window.createUserIfNotExists = createUserIfNotExists;
