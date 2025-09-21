# 📚 Biblioteca Virtual SAN JOSE

Sistema de gestión de biblioteca virtual desarrollado para la institución educativa SAN JOSE. Permite a estudiantes, docentes y bibliotecarios gestionar préstamos de libros de manera eficiente y moderna.

## 🚀 Características Principales

### Para Estudiantes y Docentes
- ✅ **Registro y autenticación** segura
- ✅ **Búsqueda avanzada** de libros por título, autor o categoría
- ✅ **Reserva de libros** disponibles
- ✅ **Gestión de préstamos** personales
- ✅ **Historial de préstamos** completo
- ✅ **Límite de 5 préstamos** activos simultáneos

### Para Bibliotecarios
- ✅ **Panel de administración** completo
- ✅ **Agregar nuevos libros** al catálogo
- ✅ **Habilitar/Deshabilitar libros** para préstamo
- ✅ **Control de préstamos** y devoluciones
- ✅ **Reportes detallados** de actividad
- ✅ **Estadísticas en tiempo real**

## 🛠️ Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase (Authentication, Firestore)
- **Estilos**: CSS Grid, Flexbox, Variables CSS
- **Iconos**: Font Awesome 6
- **Fuentes**: Google Fonts (Inter)
- **Servidor de desarrollo**: Live Server

## ⚙️ Instalación y Configuración

### 1. Prerrequisitos
- Node.js (versión 14 o superior)
- Cuenta de Firebase
- Git

### 2. Clonar el Repositorio
   ```javascript
   {
     title: "Título del libro",
     author: "Autor",
     category: "Categoría",
     isbn: "ISBN",
     description: "Descripción",
     copies: 3,
     availableCopies: 3,
     status: "disponible",
     createdAt: timestamp
   }
   ```

3. **loans** - Registro de préstamos
   ```javascript
   {
     userId: "ID del usuario",
     bookId: "ID del libro",
     status: "reservado|prestado|devuelto|cancelado",
     reservedAt: timestamp,
     dueDate: timestamp
   }
   ```

## Libros Incluidos (20 títulos)

El sistema incluye una biblioteca inicial con 20 libros de diversas categorías:

- **Literatura**: Cien años de soledad, Don Quijote, Rayuela
- **Ficción**: 1984, El Principito, Fahrenheit 451
- **Ciencia**: El origen de las especies, Una breve historia del tiempo, El gen egoísta
- **Historia**: Sapiens, Homo Deus
- **Tecnología**: Introducción a los algoritmos, Clean Code
- **Biografía**: Steve Jobs, Leonardo da Vinci
- **Filosofía**: El arte de la guerra, El segundo sexo, Meditaciones
- **Arte**: La historia del arte, El nacimiento de Venus

## Funcionalidades Destacadas

### Interfaz de Usuario
- Diseño moderno y responsive
- Navegación intuitiva
- Búsqueda en tiempo real
- Filtros por categoría
- Modales para detalles y formularios

### Gestión de Estado
- Autenticación persistente
- Sincronización en tiempo real
- Notificaciones toast
- Loading states
- Manejo de errores

### Seguridad
- Autenticación con Firebase
- Validación de formularios
- Protección de rutas
- Cifrado de contraseñas

## Desarrollo y Mantenimiento

### Scripts Disponibles
```bash
npm start    # Iniciar servidor de desarrollo
npm run dev  # Modo desarrollo con watch
npm run build # Construir para producción
```

### Estructura de Archivos
- `index.html`: Estructura principal de la aplicación
- `styles/main.css`: Estilos CSS con variables CSS y responsive design
- `js/app.js`: Lógica principal con módulos ES6
- `firebase-config.js`: Configuración de Firebase

## Soporte y Contacto

Para soporte técnico o consultas sobre el sistema:
- Institución: SAN JOSE
- Sistema: Biblioteca Virtual
- Versión: 1.0.0

## Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo LICENSE para más detalles.

---

**Desarrollado para la Institución Educativa SAN JOSE**  
*Sistema de Gestión de Biblioteca Virtual - 2024*
