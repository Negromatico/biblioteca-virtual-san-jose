// Utility functions for Biblioteca SAN JOSE

// Date utilities
export function formatDate(date, options = {}) {
    if (!date) return '';
    
    const dateObj = date.toDate ? date.toDate() : new Date(date);
    const defaultOptions = {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    
    return dateObj.toLocaleDateString('es-ES', { ...defaultOptions, ...options });
}

export function formatDateTime(date) {
    return formatDate(date, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export function isOverdue(dueDate) {
    if (!dueDate) return false;
    const due = dueDate.toDate ? dueDate.toDate() : new Date(dueDate);
    return due < new Date();
}

export function getDaysUntilDue(dueDate) {
    if (!dueDate) return null;
    const due = dueDate.toDate ? dueDate.toDate() : new Date(dueDate);
    const now = new Date();
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Validation utilities
export function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

export function isValidName(name) {
    const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    return nameRegex.test(name) && name.length >= 2 && name.length <= 50;
}

export function isValidPassword(password) {
    return password && password.length >= 6 && password.length <= 50;
}

// String utilities
export function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function truncateText(text, maxLength = 100) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

export function slugify(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove accents
        .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/-+/g, '-') // Replace multiple hyphens with single
        .trim('-'); // Remove leading/trailing hyphens
}

// Search utilities
export function searchBooks(books, query, category = '') {
    if (!query && !category) return books;
    
    const normalizedQuery = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    
    return books.filter(book => {
        const matchesQuery = !query || 
            book.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(normalizedQuery) ||
            book.author.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(normalizedQuery) ||
            book.category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(normalizedQuery);
            
        const matchesCategory = !category || book.category === category;
        
        return matchesQuery && matchesCategory;
    });
}

// Array utilities
export function sortBy(array, key, direction = 'asc') {
    return [...array].sort((a, b) => {
        const aVal = a[key];
        const bVal = b[key];
        
        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });
}

export function groupBy(array, key) {
    return array.reduce((groups, item) => {
        const group = item[key];
        groups[group] = groups[group] || [];
        groups[group].push(item);
        return groups;
    }, {});
}

// Local storage utilities
export function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Error saving to storage:', error);
        return false;
    }
}

export function loadFromStorage(key, defaultValue = null) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultValue;
    } catch (error) {
        console.error('Error loading from storage:', error);
        return defaultValue;
    }
}

export function removeFromStorage(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch (error) {
        console.error('Error removing from storage:', error);
        return false;
    }
}

// DOM utilities
export function createElement(tag, className = '', content = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
}

export function show(element) {
    if (element) element.style.display = 'block';
}

export function hide(element) {
    if (element) element.style.display = 'none';
}

export function toggle(element) {
    if (!element) return;
    element.style.display = element.style.display === 'none' ? 'block' : 'none';
}

// Debounce utility
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle utility
export function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Error handling utilities
export function handleError(error, context = '') {
    console.error(`Error in ${context}:`, error);
    
    // Return user-friendly error message
    if (error.code) {
        switch (error.code) {
            case 'auth/user-not-found':
                return 'Usuario no encontrado';
            case 'auth/wrong-password':
                return 'Contraseña incorrecta';
            case 'auth/email-already-in-use':
                return 'Este email ya está registrado';
            case 'auth/weak-password':
                return 'La contraseña es muy débil';
            case 'auth/invalid-email':
                return 'Email inválido';
            case 'auth/too-many-requests':
                return 'Demasiados intentos. Intenta más tarde';
            case 'permission-denied':
                return 'No tienes permisos para realizar esta acción';
            case 'unavailable':
                return 'Servicio no disponible. Intenta más tarde';
            default:
                return error.message || 'Ha ocurrido un error inesperado';
        }
    }
    
    return error.message || 'Ha ocurrido un error inesperado';
}

// Analytics utilities (placeholder for future implementation)
export function trackEvent(eventName, parameters = {}) {
    console.log('Track event:', eventName, parameters);
    // TODO: Implement analytics tracking
}

export function trackPageView(pageName) {
    console.log('Track page view:', pageName);
    // TODO: Implement page view tracking
}

// Export all utilities as default object
export default {
    formatDate,
    formatDateTime,
    isOverdue,
    getDaysUntilDue,
    isValidEmail,
    isValidName,
    isValidPassword,
    capitalizeFirst,
    truncateText,
    slugify,
    searchBooks,
    sortBy,
    groupBy,
    saveToStorage,
    loadFromStorage,
    removeFromStorage,
    createElement,
    show,
    hide,
    toggle,
    debounce,
    throttle,
    handleError,
    trackEvent,
    trackPageView
};
