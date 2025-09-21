# 🚀 Guía de Despliegue - Biblioteca Virtual SAN JOSE

## 📋 Checklist Pre-Despliegue

### ✅ Archivos de Configuración
- [ ] `firebase-config.js` configurado con tus credenciales
- [ ] `firestore.rules` desplegadas en Firebase
- [ ] Variables de entorno configuradas (si usas .env)
- [ ] Usuario administrador creado en Firestore

### ✅ Archivos Sensibles Excluidos
Verifica que estos archivos NO estén en tu repositorio:
- [ ] `firebase-config.js`
- [ ] `biblioteca-*.json`
- [ ] `*firebase-adminsdk*.json`
- [ ] `config.js`
- [ ] Archivos HTML de configuración administrativa

## 🔧 Configuración de Firebase

### 1. Crear Proyecto Firebase
```bash
# Instalar Firebase CLI
npm install -g firebase-tools

# Login a Firebase
firebase login

# Inicializar proyecto
firebase init
```

### 2. Configurar Firestore
```javascript
// En Firebase Console > Firestore Database
// Crear las siguientes colecciones:

// Colección: users
{
  "email": "admin@sanjose.edu.co",
  "name": "Administrador",
  "role": "bibliotecario",
  "createdAt": "timestamp"
}

// Colección: books
{
  "title": "Ejemplo de Libro",
  "author": "Autor Ejemplo",
  "category": "Literatura",
  "totalCopies": 3,
  "availableCopies": 3,
  "enabled": true,
  "createdAt": "timestamp"
}

// Colección: loans (se crea automáticamente)
```

### 3. Reglas de Firestore
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Libros - lectura para todos, escritura solo admin
    match /books/{bookId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'bibliotecario';
    }
    
    // Usuarios - cada uno ve el suyo, admin ve todos
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'bibliotecario';
    }
    
    // Préstamos - usuarios ven los suyos, admin ve todos
    match /loans/{loanId} {
      allow read, write: if request.auth != null && 
                            (resource.data.userId == request.auth.uid || 
                             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'bibliotecario');
    }
  }
}
```

## 🌐 Opciones de Despliegue

### Opción 1: Firebase Hosting (Recomendado)
```bash
# Configurar hosting
firebase init hosting

# Desplegar
firebase deploy
```

**Ventajas:**
- Integración perfecta con Firebase
- HTTPS automático
- CDN global
- Fácil configuración

### Opción 2: Netlify
1. Conecta tu repositorio GitHub
2. Configura build settings:
   - Build command: `npm run build` (si tienes)
   - Publish directory: `/` (raíz del proyecto)
3. Configura variables de entorno en Netlify dashboard

### Opción 3: Vercel
```bash
# Instalar Vercel CLI
npm install -g vercel

# Desplegar
vercel
```

### Opción 4: GitHub Pages
1. Ve a Settings > Pages en tu repositorio
2. Selecciona source: Deploy from branch
3. Branch: main, folder: / (root)

**Nota:** GitHub Pages solo sirve archivos estáticos, asegúrate de que tu configuración de Firebase sea compatible.

## 🔐 Variables de Entorno

### Para Netlify/Vercel
Configura estas variables en el dashboard:
```
FIREBASE_API_KEY=tu_api_key
FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
FIREBASE_PROJECT_ID=tu-proyecto-id
FIREBASE_STORAGE_BUCKET=tu-proyecto.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=123456789
FIREBASE_APP_ID=1:123456789:web:abcdef123456
FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

## 📊 Datos Iniciales

### Crear Usuario Administrador
```javascript
// En Firebase Console > Authentication
// Crear usuario con email/password

// En Firestore > users collection
{
  "email": "admin@sanjose.edu.co",
  "name": "Administrador Sistema",
  "role": "bibliotecario",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### Libros de Ejemplo
```javascript
// Ejecutar en la consola del navegador después del despliegue
// O usar el archivo init-books.html (no incluido en GitHub)

const librosEjemplo = [
  {
    title: "Cien años de soledad",
    author: "Gabriel García Márquez",
    category: "Literatura",
    totalCopies: 3,
    availableCopies: 3,
    enabled: true
  },
  // ... más libros
];
```

## 🔍 Verificación Post-Despliegue

### Checklist de Funcionalidades
- [ ] Registro de usuarios funciona
- [ ] Login/logout funciona
- [ ] Catálogo de libros se carga
- [ ] Búsqueda y filtros funcionan
- [ ] Reserva de libros funciona
- [ ] Panel de admin visible para bibliotecarios
- [ ] Agregar libros funciona (admin)
- [ ] Reportes se cargan correctamente

### Pruebas de Usuario
1. **Usuario Normal:**
   - Registrarse como estudiante
   - Buscar y reservar un libro
   - Ver "Mis Préstamos"

2. **Administrador:**
   - Login como bibliotecario
   - Ver panel de administración
   - Agregar un libro nuevo
   - Ver reportes de préstamos

## 🐛 Solución de Problemas

### Error: "Firebase not configured"
- Verifica que `firebase-config.js` existe y tiene la configuración correcta
- Revisa que las variables de entorno estén configuradas

### Error: "Permission denied"
- Verifica las reglas de Firestore
- Asegúrate de que el usuario tenga el rol correcto

### Error: "Module not found"
- Ejecuta `npm install`
- Verifica que todas las dependencias estén instaladas

### Libros no se cargan
- Revisa la consola del navegador
- Verifica que la colección 'books' existe en Firestore
- Confirma que las reglas permiten lectura

## 📞 Soporte

Si encuentras problemas durante el despliegue:
1. Revisa los logs de la consola del navegador
2. Verifica la configuración de Firebase
3. Consulta la documentación oficial de Firebase
4. Revisa que todos los archivos sensibles estén excluidos del repositorio

---

**¡Éxito en tu despliegue! 🚀**
